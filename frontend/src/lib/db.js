import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { serverStore } from './serverStore';

const DEFAULT_FOCUS_STATS = {
  focusMinutesToday: 25,
  dailyTaskGoal: 4,
  dailyFocusGoal: 60,
  dailyNotesGoal: 2,
  weeklyMinutes: [30, 45, 25, 60, 50, 40, 25],
};

const DEMO_USER_ID = '664f1a2b3c4d5e6f7a8b9c01';
const DEMO_EMAIL = 'demo@zenspace.app';

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'zenspace_universal_jwt_secret_2026_secure';

const getSql = () => {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL;
  if (!url) return null;
  return neon(url);
};

const toIso = (val) => {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
};

const parseJsonCol = (val, fallback) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
};

const mapUser = (row) => {
  if (!row) return null;
  const stats = parseJsonCol(row.focus_stats, {});
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role || 'Explorer',
    workspace: row.workspace || 'Personal & Study',
    focusStats: { ...DEFAULT_FOCUS_STATS, ...stats },
    createdAt: toIso(row.created_at),
  };
};

const mapTask = (row) => ({
  _id: row.id,
  userId: row.user_id,
  title: row.title,
  description: row.description || '',
  priority: row.priority || 'Medium',
  dueDate: row.due_date || '',
  status: row.status || 'pending',
  courseCode: row.course_code || 'General',
  createdAt: toIso(row.created_at),
  completedAt: toIso(row.completed_at),
});

const mapEvent = (row) => ({
  _id: row.id,
  userId: row.user_id,
  title: row.title,
  description: row.description || '',
  date: row.date || '',
  startTime: row.start_time || '09:00',
  endTime: row.end_time || '10:00',
  category: row.category || 'Focus',
  location: row.location || '',
  createdAt: toIso(row.created_at),
});

const mapNote = (row) => ({
  _id: row.id,
  userId: row.user_id,
  title: row.title,
  content: row.content || '',
  tags: Array.isArray(parseJsonCol(row.tags, [])) ? parseJsonCol(row.tags, []) : [],
  isPinned: Boolean(row.is_pinned),
  color: row.color || 'default',
  createdAt: toIso(row.created_at),
  updatedAt: toIso(row.updated_at),
});

async function seedStarterItemsPg(sql, userId) {
  const starter = serverStore.createStarterDataForUser(userId);
  for (const t of starter.tasks) {
    await sql`
      INSERT INTO zenspace_tasks (id, user_id, title, description, priority, due_date, status, course_code, created_at, completed_at)
      VALUES (${t._id}, ${userId}, ${t.title}, ${t.description || ''}, ${t.priority}, ${t.dueDate}, ${t.status}, ${t.courseCode}, ${t.createdAt}, ${t.completedAt || null})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  for (const e of starter.events) {
    await sql`
      INSERT INTO zenspace_events (id, user_id, title, description, date, start_time, end_time, category, location, created_at)
      VALUES (${e._id}, ${userId}, ${e.title}, ${e.description || ''}, ${e.date}, ${e.startTime}, ${e.endTime}, ${e.category}, ${e.location || ''}, ${e.createdAt})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  for (const n of starter.notes) {
    await sql`
      INSERT INTO zenspace_notes (id, user_id, title, content, tags, is_pinned, color, created_at, updated_at)
      VALUES (${n._id}, ${userId}, ${n.title}, ${n.content}, ${JSON.stringify(n.tags || [])}::jsonb, ${Boolean(n.isPinned)}, ${n.color || 'default'}, ${n.createdAt}, ${n.updatedAt})
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

async function initSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS zenspace_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Explorer',
      workspace TEXT NOT NULL DEFAULT 'Personal & Study',
      focus_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS zenspace_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES zenspace_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'Medium',
      due_date TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      course_code TEXT NOT NULL DEFAULT 'General',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS zenspace_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES zenspace_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL DEFAULT '',
      start_time TEXT NOT NULL DEFAULT '09:00',
      end_time TEXT NOT NULL DEFAULT '10:00',
      category TEXT NOT NULL DEFAULT 'Focus',
      location TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS zenspace_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES zenspace_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
      color TEXT NOT NULL DEFAULT 'default',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_zenspace_tasks_user ON zenspace_tasks (user_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_zenspace_events_user ON zenspace_events (user_id, date ASC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_zenspace_notes_user ON zenspace_notes (user_id, is_pinned DESC, updated_at DESC)`;

  // Idempotent seed for Demo account
  const existingDemo = await sql`
    SELECT id FROM zenspace_users WHERE id = ${DEMO_USER_ID} OR LOWER(email) = ${DEMO_EMAIL} LIMIT 1
  `;

  if (existingDemo.length === 0) {
    const demoHash = bcrypt.hashSync('password123', 10);
    await sql`
      INSERT INTO zenspace_users (id, name, email, password_hash, role, workspace, focus_stats)
      VALUES (
        ${DEMO_USER_ID},
        'Alex Rivera',
        ${DEMO_EMAIL},
        ${demoHash},
        'Explorer',
        'Personal & Study',
        ${JSON.stringify(DEFAULT_FOCUS_STATS)}::jsonb
      )
      ON CONFLICT (email) DO NOTHING
    `;
    await seedStarterItemsPg(sql, DEMO_USER_ID);
  }
}

async function ensureReady() {
  const sql = getSql();
  if (!sql) return null;
  if (!globalThis.__zenspacePgReadyPromise) {
    globalThis.__zenspacePgReadyPromise = initSchema(sql).catch((err) => {
      globalThis.__zenspacePgReadyPromise = null;
      throw err;
    });
  }
  await globalThis.__zenspacePgReadyPromise;
  return sql;
}

export const db = {
  isPostgres: () => Boolean(getSql()),
  DEFAULT_FOCUS_STATS,
  generateId: serverStore.generateId,

  verifyToken: (authHeader) => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    try {
      return jwt.verify(token, getJwtSecret());
    } catch {
      return null;
    }
  },

  signToken: (user) =>
    jwt.sign(
      {
        id: user.id || user._id,
        email: user.email,
        name: user.name,
        role: user.role || 'Explorer',
        workspace: user.workspace || 'Personal & Study',
      },
      getJwtSecret(),
      { expiresIn: '30d' }
    ),

  async findUserByEmail(email) {
    const normalized = (email || '').trim().toLowerCase();
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const found =
        store.users.find((u) => u.email.toLowerCase() === normalized) ||
        (normalized === 'student@baiust.edu.bd' ? store.users[0] : null);
      return found
        ? { ...found, id: found._id, focusStats: found.focusStats || DEFAULT_FOCUS_STATS }
        : null;
    }
    const lookupEmail = normalized === 'student@baiust.edu.bd' ? DEMO_EMAIL : normalized;
    const rows = await sql`
      SELECT * FROM zenspace_users WHERE LOWER(email) = ${lookupEmail} LIMIT 1
    `;
    return mapUser(rows[0]);
  },

  async findUserById(id) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const found = store.users.find((u) => u._id === id);
      return found
        ? { ...found, id: found._id, focusStats: found.focusStats || DEFAULT_FOCUS_STATS }
        : null;
    }
    const rows = await sql`SELECT * FROM zenspace_users WHERE id = ${id} LIMIT 1`;
    return mapUser(rows[0]);
  },

  async createUser({ name, email, passwordHash, role, workspace }) {
    const id = serverStore.generateId();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = role || 'Explorer';
    const cleanWorkspace = workspace || 'Personal & Study';
    const sql = await ensureReady();

    if (!sql) {
      const store = serverStore.getStore();
      const newUser = {
        _id: id,
        name,
        email: cleanEmail,
        passwordHash,
        role: cleanRole,
        workspace: cleanWorkspace,
        focusStats: { ...DEFAULT_FOCUS_STATS },
        createdAt: new Date().toISOString(),
      };
      store.users.push(newUser);
      const starter = serverStore.createStarterDataForUser(id);
      store.tasks.push(...starter.tasks);
      store.events.push(...starter.events);
      store.notes.push(...starter.notes);
      return { ...newUser, id };
    }

    const inserted = await sql`
      INSERT INTO zenspace_users (id, name, email, password_hash, role, workspace, focus_stats)
      VALUES (${id}, ${name}, ${cleanEmail}, ${passwordHash}, ${cleanRole}, ${cleanWorkspace}, ${JSON.stringify(DEFAULT_FOCUS_STATS)}::jsonb)
      RETURNING *
    `;
    await seedStarterItemsPg(sql, id);
    return mapUser(inserted[0]);
  },

  async updateUserProfile(userId, updates) {
    const sql = await ensureReady();
    const existing = await this.findUserById(userId);
    if (!existing) return null;

    const nextName = updates.name !== undefined ? String(updates.name).trim() || existing.name : existing.name;
    const nextRole = updates.role !== undefined ? String(updates.role).trim() || existing.role : existing.role;
    const nextWorkspace =
      updates.workspace !== undefined ? String(updates.workspace).trim() || existing.workspace : existing.workspace;

    if (!sql) {
      const store = serverStore.getStore();
      const u = store.users.find((x) => x._id === userId);
      if (u) {
        u.name = nextName;
        u.role = nextRole;
        u.workspace = nextWorkspace;
      }
      return { ...existing, name: nextName, role: nextRole, workspace: nextWorkspace };
    }

    const rows = await sql`
      UPDATE zenspace_users
      SET name = ${nextName}, role = ${nextRole}, workspace = ${nextWorkspace}
      WHERE id = ${userId}
      RETURNING *
    `;
    return mapUser(rows[0]);
  },

  async getFocusStats(userId) {
    const user = await this.findUserById(userId);
    return user?.focusStats || { ...DEFAULT_FOCUS_STATS };
  },

  async updateFocusStats(userId, updates) {
    const current = await this.getFocusStats(userId);
    const next = { ...DEFAULT_FOCUS_STATS, ...current, ...updates };
    const sql = await ensureReady();

    if (!sql) {
      const store = serverStore.getStore();
      const u = store.users.find((x) => x._id === userId);
      if (u) u.focusStats = next;
      return next;
    }

    await sql`
      UPDATE zenspace_users
      SET focus_stats = ${JSON.stringify(next)}::jsonb
      WHERE id = ${userId}
    `;
    return next;
  },

  async reseedUser(userId) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      store.tasks = store.tasks.filter((t) => t.userId !== userId);
      store.events = store.events.filter((e) => e.userId !== userId);
      store.notes = store.notes.filter((n) => n.userId !== userId);
      const starter = serverStore.createStarterDataForUser(userId);
      store.tasks.push(...starter.tasks);
      store.events.push(...starter.events);
      store.notes.push(...starter.notes);
      return true;
    }

    await sql`DELETE FROM zenspace_tasks WHERE user_id = ${userId}`;
    await sql`DELETE FROM zenspace_events WHERE user_id = ${userId}`;
    await sql`DELETE FROM zenspace_notes WHERE user_id = ${userId}`;
    await seedStarterItemsPg(sql, userId);
    await this.updateFocusStats(userId, DEFAULT_FOCUS_STATS);
    return true;
  },

  // TASKS
  async listTasks(userId) {
    const sql = await ensureReady();
    if (!sql) {
      return serverStore.getStore().tasks.filter((t) => t.userId === userId);
    }
    const rows = await sql`
      SELECT * FROM zenspace_tasks WHERE user_id = ${userId} ORDER BY created_at DESC
    `;
    return rows.map(mapTask);
  },

  async createTask(userId, data) {
    const id = serverStore.generateId();
    const now = new Date().toISOString();
    const sql = await ensureReady();

    if (!sql) {
      const item = {
        _id: id,
        userId,
        title: data.title,
        description: data.description || '',
        priority: data.priority || 'Medium',
        dueDate: data.dueDate || '',
        status: data.status || 'pending',
        courseCode: data.courseCode || 'General',
        createdAt: now,
        completedAt: data.status === 'completed' ? now : null,
      };
      serverStore.getStore().tasks.unshift(item);
      return item;
    }

    const rows = await sql`
      INSERT INTO zenspace_tasks (id, user_id, title, description, priority, due_date, status, course_code, created_at, completed_at)
      VALUES (
        ${id},
        ${userId},
        ${data.title},
        ${data.description || ''},
        ${data.priority || 'Medium'},
        ${data.dueDate || ''},
        ${data.status || 'pending'},
        ${data.courseCode || 'General'},
        ${now},
        ${data.status === 'completed' ? now : null}
      )
      RETURNING *
    `;
    return mapTask(rows[0]);
  },

  async updateTask(userId, id, updates) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const idx = store.tasks.findIndex((t) => t._id === id && t.userId === userId);
      if (idx === -1) return null;
      store.tasks[idx] = { ...store.tasks[idx], ...updates };
      return store.tasks[idx];
    }

    const existingRows = await sql`
      SELECT * FROM zenspace_tasks WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `;
    if (existingRows.length === 0) return null;
    const cur = mapTask(existingRows[0]);
    const nextStatus = updates.status !== undefined ? updates.status : cur.status;
    const completedAt =
      nextStatus === 'completed'
        ? cur.completedAt || new Date().toISOString()
        : null;

    const rows = await sql`
      UPDATE zenspace_tasks
      SET
        title = ${updates.title !== undefined ? updates.title : cur.title},
        description = ${updates.description !== undefined ? updates.description : cur.description},
        priority = ${updates.priority !== undefined ? updates.priority : cur.priority},
        due_date = ${updates.dueDate !== undefined ? updates.dueDate : cur.dueDate},
        status = ${nextStatus},
        course_code = ${updates.courseCode !== undefined ? updates.courseCode : cur.courseCode},
        completed_at = ${completedAt}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `;
    return mapTask(rows[0]);
  },

  async toggleTask(userId, id) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const task = store.tasks.find((t) => t._id === id && t.userId === userId);
      if (!task) return null;
      task.status = task.status === 'completed' ? 'pending' : 'completed';
      task.completedAt = task.status === 'completed' ? new Date().toISOString() : null;
      return task;
    }

    const existingRows = await sql`
      SELECT * FROM zenspace_tasks WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `;
    if (existingRows.length === 0) return null;
    const nextStatus = existingRows[0].status === 'completed' ? 'pending' : 'completed';
    const completedAt = nextStatus === 'completed' ? new Date().toISOString() : null;

    const rows = await sql`
      UPDATE zenspace_tasks
      SET status = ${nextStatus}, completed_at = ${completedAt}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `;
    return mapTask(rows[0]);
  },

  async deleteTask(userId, id) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const before = store.tasks.length;
      store.tasks = store.tasks.filter((t) => !(t._id === id && t.userId === userId));
      return store.tasks.length < before;
    }
    const rows = await sql`
      DELETE FROM zenspace_tasks WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `;
    return rows.length > 0;
  },

  // EVENTS
  async listEvents(userId) {
    const sql = await ensureReady();
    if (!sql) {
      return serverStore.getStore().events.filter((e) => e.userId === userId);
    }
    const rows = await sql`
      SELECT * FROM zenspace_events WHERE user_id = ${userId} ORDER BY date ASC, start_time ASC
    `;
    return rows.map(mapEvent);
  },

  async createEvent(userId, data) {
    const id = serverStore.generateId();
    const now = new Date().toISOString();
    const sql = await ensureReady();

    if (!sql) {
      const item = {
        _id: id,
        userId,
        title: data.title,
        description: data.description || '',
        date: data.date || '',
        startTime: data.startTime || '09:00',
        endTime: data.endTime || '10:00',
        category: data.category || 'Focus',
        location: data.location || '',
        createdAt: now,
      };
      serverStore.getStore().events.unshift(item);
      return item;
    }

    const rows = await sql`
      INSERT INTO zenspace_events (id, user_id, title, description, date, start_time, end_time, category, location, created_at)
      VALUES (
        ${id},
        ${userId},
        ${data.title},
        ${data.description || ''},
        ${data.date || ''},
        ${data.startTime || '09:00'},
        ${data.endTime || '10:00'},
        ${data.category || 'Focus'},
        ${data.location || ''},
        ${now}
      )
      RETURNING *
    `;
    return mapEvent(rows[0]);
  },

  async updateEvent(userId, id, updates) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const idx = store.events.findIndex((e) => e._id === id && e.userId === userId);
      if (idx === -1) return null;
      store.events[idx] = { ...store.events[idx], ...updates };
      return store.events[idx];
    }

    const existingRows = await sql`
      SELECT * FROM zenspace_events WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `;
    if (existingRows.length === 0) return null;
    const cur = mapEvent(existingRows[0]);

    const rows = await sql`
      UPDATE zenspace_events
      SET
        title = ${updates.title !== undefined ? updates.title : cur.title},
        description = ${updates.description !== undefined ? updates.description : cur.description},
        date = ${updates.date !== undefined ? updates.date : cur.date},
        start_time = ${updates.startTime !== undefined ? updates.startTime : cur.startTime},
        end_time = ${updates.endTime !== undefined ? updates.endTime : cur.endTime},
        category = ${updates.category !== undefined ? updates.category : cur.category},
        location = ${updates.location !== undefined ? updates.location : cur.location}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `;
    return mapEvent(rows[0]);
  },

  async deleteEvent(userId, id) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const before = store.events.length;
      store.events = store.events.filter((e) => !(e._id === id && e.userId === userId));
      return store.events.length < before;
    }
    const rows = await sql`
      DELETE FROM zenspace_events WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `;
    return rows.length > 0;
  },

  // NOTES
  async listNotes(userId) {
    const sql = await ensureReady();
    if (!sql) {
      return serverStore.getStore().notes.filter((n) => n.userId === userId);
    }
    const rows = await sql`
      SELECT * FROM zenspace_notes WHERE user_id = ${userId} ORDER BY is_pinned DESC, updated_at DESC
    `;
    return rows.map(mapNote);
  },

  async createNote(userId, data) {
    const id = serverStore.generateId();
    const now = new Date().toISOString();
    const cleanTags = Array.isArray(data.tags)
      ? data.tags
      : typeof data.tags === 'string'
        ? data.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];
    const sql = await ensureReady();

    if (!sql) {
      const item = {
        _id: id,
        userId,
        title: data.title,
        content: data.content || '',
        tags: cleanTags,
        isPinned: Boolean(data.isPinned),
        color: data.color || 'default',
        createdAt: now,
        updatedAt: now,
      };
      serverStore.getStore().notes.unshift(item);
      return item;
    }

    const rows = await sql`
      INSERT INTO zenspace_notes (id, user_id, title, content, tags, is_pinned, color, created_at, updated_at)
      VALUES (
        ${id},
        ${userId},
        ${data.title},
        ${data.content || ''},
        ${JSON.stringify(cleanTags)}::jsonb,
        ${Boolean(data.isPinned)},
        ${data.color || 'default'},
        ${now},
        ${now}
      )
      RETURNING *
    `;
    return mapNote(rows[0]);
  },

  async updateNote(userId, id, updates) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const idx = store.notes.findIndex((n) => n._id === id && n.userId === userId);
      if (idx === -1) return null;
      store.notes[idx] = { ...store.notes[idx], ...updates, updatedAt: new Date().toISOString() };
      return store.notes[idx];
    }

    const existingRows = await sql`
      SELECT * FROM zenspace_notes WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `;
    if (existingRows.length === 0) return null;
    const cur = mapNote(existingRows[0]);

    const cleanTags =
      updates.tags !== undefined
        ? Array.isArray(updates.tags)
          ? updates.tags
          : typeof updates.tags === 'string'
            ? updates.tags.split(',').map((t) => t.trim()).filter(Boolean)
            : []
        : cur.tags;

    const now = new Date().toISOString();
    const rows = await sql`
      UPDATE zenspace_notes
      SET
        title = ${updates.title !== undefined ? updates.title : cur.title},
        content = ${updates.content !== undefined ? updates.content : cur.content},
        tags = ${JSON.stringify(cleanTags)}::jsonb,
        is_pinned = ${updates.isPinned !== undefined ? Boolean(updates.isPinned) : cur.isPinned},
        color = ${updates.color !== undefined ? updates.color : cur.color},
        updated_at = ${now}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `;
    return mapNote(rows[0]);
  },

  async deleteNote(userId, id) {
    const sql = await ensureReady();
    if (!sql) {
      const store = serverStore.getStore();
      const before = store.notes.length;
      store.notes = store.notes.filter((n) => !(n._id === id && n.userId === userId));
      return store.notes.length < before;
    }
    const rows = await sql`
      DELETE FROM zenspace_notes WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `;
    return rows.length > 0;
  },
};
