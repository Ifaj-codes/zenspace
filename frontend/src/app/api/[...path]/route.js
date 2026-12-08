import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const getUserFromReq = (request) => {
  const authHeader = request.headers.get('authorization');
  return db.verifyToken(authHeader);
};

export async function GET(request, { params }) {
  try {
    const path = params.path || [];
    const fullPath = path.join('/');
    const { searchParams } = new URL(request.url);

    // Health check
    if (fullPath === 'health') {
      return NextResponse.json({
        status: 'healthy',
        project: 'ZenSpace — Smart Focus & Productivity Hub',
        database: db.isPostgres() ? 'neon-postgres' : 'memory',
        timestamp: new Date().toISOString(),
      });
    }

    const user = getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    // Auth me
    if (fullPath === 'auth/me') {
      const found = await db.findUserById(user.id);
      if (!found) {
        return NextResponse.json({ success: false, message: 'User not found' }, { status: 401 });
      }
      return NextResponse.json({
        success: true,
        data: {
          id: found.id,
          name: found.name,
          email: found.email,
          role: found.role,
          workspace: found.workspace,
          focusStats: found.focusStats,
        },
      });
    }

    if (fullPath === 'focus-stats') {
      const stats = await db.getFocusStats(user.id);
      return NextResponse.json({ success: true, data: stats });
    }

    if (fullPath === 'sync/overview') {
      const today = new Date().toISOString().split('T')[0];
      const [userTasks, userEvents, userNotes] = await Promise.all([
        db.listTasks(user.id),
        db.listEvents(user.id),
        db.listNotes(user.id),
      ]);

      const totalTasks = userTasks.length;
      const completedTasks = userTasks.filter((t) => t.status === 'completed').length;
      const pendingTasks = userTasks.filter((t) => t.status === 'pending');
      const highPriorityPending = pendingTasks.filter((t) => t.priority === 'High').length;
      const todayTasks = userTasks.filter((t) => t.dueDate === today);
      const todayEvents = userEvents.filter((e) => e.date === today);

      return NextResponse.json({
        success: true,
        data: {
          summary: {
            totalTasks,
            completedTasks,
            pendingTasksCount: pendingTasks.length,
            highPriorityPending,
            todayTasksCount: todayTasks.length,
            todayEventsCount: todayEvents.length,
            totalNotes: userNotes.length,
            completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
          },
          todaySchedule: {
            date: today,
            events: todayEvents,
            tasksDue: todayTasks,
          },
          recentNotes: userNotes.slice(0, 4),
          pinnedNotes: userNotes.filter((n) => n.isPinned),
        },
      });
    }

    if (fullPath === 'sync/calendar') {
      const month = searchParams.get('month');
      let [events, tasks] = await Promise.all([db.listEvents(user.id), db.listTasks(user.id)]);

      if (month) {
        events = events.filter((e) => e.date && e.date.startsWith(month));
        tasks = tasks.filter((t) => t.dueDate && t.dueDate.startsWith(month));
      }

      const taskDeadlines = tasks.map((t) => ({
        _id: `task-deadline-${t._id}`,
        originalTaskId: t._id,
        itemType: 'task-deadline',
        title: t.title,
        description: t.description,
        date: t.dueDate,
        priority: t.priority,
        status: t.status,
        courseCode: t.courseCode,
        category: 'Deadline',
        isTaskDeadline: true,
      }));

      const formattedEvents = events.map((e) => ({
        _id: e._id,
        itemType: 'event',
        title: e.title,
        description: e.description,
        date: e.date,
        startTime: e.startTime,
        endTime: e.endTime,
        category: e.category,
        location: e.location,
        isTaskDeadline: false,
      }));

      return NextResponse.json({
        success: true,
        data: {
          events: formattedEvents,
          taskDeadlines,
          combined: [...formattedEvents, ...taskDeadlines],
        },
      });
    }

    if (fullPath === 'tasks') {
      const priority = searchParams.get('priority');
      const status = searchParams.get('status');
      const search = searchParams.get('search');

      let list = await db.listTasks(user.id);
      if (priority && priority !== 'All') list = list.filter((t) => t.priority === priority);
      if (status && status !== 'All') list = list.filter((t) => t.status === status);
      if (search) {
        const s = search.toLowerCase();
        list = list.filter((t) => t.title.toLowerCase().includes(s));
      }
      return NextResponse.json({ success: true, data: list });
    }

    if (fullPath === 'events') {
      const category = searchParams.get('category');
      let list = await db.listEvents(user.id);
      if (category && category !== 'All') list = list.filter((e) => e.category === category);
      return NextResponse.json({ success: true, data: list });
    }

    if (fullPath === 'notes') {
      const tag = searchParams.get('tag');
      const search = searchParams.get('search');
      let list = await db.listNotes(user.id);
      const tagsSet = new Set();
      list.forEach((n) => n.tags?.forEach((t) => tagsSet.add(t)));

      if (tag && tag !== 'All') list = list.filter((n) => n.tags && n.tags.includes(tag));
      if (search) {
        const s = search.toLowerCase();
        list = list.filter(
          (n) => n.title.toLowerCase().includes(s) || n.content.toLowerCase().includes(s)
        );
      }

      return NextResponse.json({
        success: true,
        availableTags: Array.from(tagsSet),
        data: list,
      });
    }

    return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
  } catch (err) {
    console.error('GET /api error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const path = params.path || [];
    const fullPath = path.join('/');
    const body = await request.json().catch(() => ({}));

    if (fullPath === 'auth/login') {
      const { email, password } = body;
      if (!email || !password) {
        return NextResponse.json(
          { success: false, message: 'Email and password are required' },
          { status: 400 }
        );
      }
      const found = await db.findUserByEmail(email);
      if (!found) {
        return NextResponse.json(
          { success: false, message: 'Invalid email or password' },
          { status: 401 }
        );
      }
      const match = bcrypt.compareSync(password, found.passwordHash);
      if (!match) {
        return NextResponse.json(
          { success: false, message: 'Invalid email or password' },
          { status: 401 }
        );
      }
      const token = db.signToken(found);
      return NextResponse.json({
        success: true,
        data: {
          token,
          user: {
            id: found.id,
            name: found.name,
            email: found.email,
            role: found.role,
            workspace: found.workspace,
            focusStats: found.focusStats,
          },
        },
      });
    }

    if (fullPath === 'auth/register') {
      const { name, email, password, role, workspace } = body;
      if (!name || !email || !password) {
        return NextResponse.json(
          { success: false, message: 'Missing required fields' },
          { status: 400 }
        );
      }
      if (String(password).length < 6) {
        return NextResponse.json(
          { success: false, message: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      const existing = await db.findUserByEmail(email);
      if (existing) {
        return NextResponse.json(
          { success: false, message: 'Email already registered' },
          { status: 409 }
        );
      }
      const passwordHash = bcrypt.hashSync(password, 10);
      const newUser = await db.createUser({
        name: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        passwordHash,
        role: role || 'Explorer',
        workspace: workspace || 'Personal & Study',
      });

      const token = db.signToken(newUser);
      return NextResponse.json({
        success: true,
        data: {
          token,
          user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            workspace: newUser.workspace,
            focusStats: newUser.focusStats,
          },
        },
      });
    }

    const user = getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (fullPath === 'auth/reseed') {
      await db.reseedUser(user.id);
      return NextResponse.json({ success: true, message: 'Workspace reset' });
    }

    if (fullPath === 'tasks') {
      if (!body.title || !String(body.title).trim()) {
        return NextResponse.json({ success: false, message: 'Title is required' }, { status: 400 });
      }
      const newTask = await db.createTask(user.id, body);
      return NextResponse.json({ success: true, data: newTask }, { status: 201 });
    }

    if (fullPath === 'events') {
      if (!body.title || !String(body.title).trim()) {
        return NextResponse.json({ success: false, message: 'Title is required' }, { status: 400 });
      }
      const newEvent = await db.createEvent(user.id, body);
      return NextResponse.json({ success: true, data: newEvent }, { status: 201 });
    }

    if (fullPath === 'notes') {
      if (!body.title || !String(body.title).trim()) {
        return NextResponse.json({ success: false, message: 'Title is required' }, { status: 400 });
      }
      const newNote = await db.createNote(user.id, body);
      return NextResponse.json({ success: true, data: newNote }, { status: 201 });
    }

    return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
  } catch (err) {
    console.error('POST /api error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const path = params.path || [];
    const fullPath = path.join('/');
    const user = getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));

    if (fullPath === 'auth/profile') {
      const updated = await db.updateUserProfile(user.id, body);
      if (!updated) {
        return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        data: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          workspace: updated.workspace,
        },
      });
    }

    if (fullPath === 'focus-stats') {
      const next = await db.updateFocusStats(user.id, body);
      return NextResponse.json({ success: true, data: next });
    }

    if (path[0] === 'tasks' && path[1]) {
      const updated = await db.updateTask(user.id, path[1], body);
      if (updated) return NextResponse.json({ success: true, data: updated });
    }

    if (path[0] === 'events' && path[1]) {
      const updated = await db.updateEvent(user.id, path[1], body);
      if (updated) return NextResponse.json({ success: true, data: updated });
    }

    if (path[0] === 'notes' && path[1]) {
      const updated = await db.updateNote(user.id, path[1], body);
      if (updated) return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ success: false, message: 'Entity not found' }, { status: 404 });
  } catch (err) {
    console.error('PUT /api error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const path = params.path || [];
    const user = getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (path[0] === 'tasks' && path[1] && path[2] === 'toggle') {
      const task = await db.toggleTask(user.id, path[1]);
      if (task) return NextResponse.json({ success: true, data: task });
    }

    return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('PATCH /api error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const path = params.path || [];
    const user = getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (path[0] === 'tasks' && path[1]) {
      const deleted = await db.deleteTask(user.id, path[1]);
      if (deleted) return NextResponse.json({ success: true, message: 'Deleted' });
    }

    if (path[0] === 'events' && path[1]) {
      const deleted = await db.deleteEvent(user.id, path[1]);
      if (deleted) return NextResponse.json({ success: true, message: 'Deleted' });
    }

    if (path[0] === 'notes' && path[1]) {
      const deleted = await db.deleteNote(user.id, path[1]);
      if (deleted) return NextResponse.json({ success: true, message: 'Deleted' });
    }

    return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('DELETE /api error:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
