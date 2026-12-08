const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

const getAuthToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('zenspace_token');
  }
  return null;
};

export const setAuthToken = (token) => {
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('zenspace_token', token);
    } else {
      localStorage.removeItem('zenspace_token');
    }
  }
};

// Local-first browser cache so serverless cold-starts never erase a user's items
const getUserStorageKey = () => {
  if (typeof window === 'undefined') return 'zenspace_cache_guest';
  try {
    const raw = localStorage.getItem('zenspace_user');
    const u = raw ? JSON.parse(raw) : null;
    return `zenspace_cache_${u?.email || 'guest'}`;
  } catch {
    return 'zenspace_cache_guest';
  }
};

export const readLocalCache = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(getUserStorageKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writeLocalCache = (patch) => {
  if (typeof window === 'undefined') return;
  try {
    const existing = readLocalCache() || {};
    localStorage.setItem(getUserStorageKey(), JSON.stringify({ ...existing, ...patch }));
  } catch {
    // ignore quota errors
  }
};

export const clearLocalCache = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(getUserStorageKey());
  } catch {
    // ignore
  }
};

// Watch-style Focus Telemetry & Goals stored per user
export const getFocusStats = () => {
  const fallback = {
    focusMinutesToday: 25,
    dailyTaskGoal: 4,
    dailyFocusGoal: 60,
    dailyNotesGoal: 2,
    weeklyMinutes: [30, 45, 25, 60, 50, 40, 25], // Mon..Sun baseline wave
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const cache = readLocalCache();
    return cache?.focusStats ? { ...fallback, ...cache.focusStats } : fallback;
  } catch {
    return fallback;
  }
};

export const saveFocusStats = (updates) => {
  const current = getFocusStats();
  const next = { ...current, ...updates };
  writeLocalCache({ focusStats: next });
  return next;
};

const request = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const url = `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'An error occurred during API request.');
  }

  return data;
};

export const api = {
  // Auth
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  getMe: () => request('/auth/me'),

  reseedDemo: async () => {
    clearLocalCache();
    return request('/auth/reseed', { method: 'POST' });
  },

  // Tasks (with local-first durability across serverless cold-starts)
  getTasks: async (params = {}) => {
    const cache = readLocalCache();
    let list = cache?.tasks;
    if (!list) {
      const res = await request('/tasks');
      list = res.data || [];
      writeLocalCache({ tasks: list });
    }
    let filtered = [...list];
    if (params.priority && params.priority !== 'All') {
      filtered = filtered.filter((t) => t.priority === params.priority);
    }
    if (params.status && params.status !== 'All') {
      filtered = filtered.filter((t) => t.status === params.status);
    }
    if (params.search) {
      const s = params.search.toLowerCase();
      filtered = filtered.filter((t) => t.title.toLowerCase().includes(s));
    }
    return { success: true, data: filtered };
  },

  createTask: async (taskData) => {
    let created;
    try {
      const res = await request('/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData),
      });
      created = res.data;
    } catch {
      created = {
        _id: 'local-' + Date.now().toString(36),
        ...taskData,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
    }
    const cache = readLocalCache() || {};
    const nextTasks = [created, ...(cache.tasks || [])];
    writeLocalCache({ tasks: nextTasks });
    return { success: true, data: created };
  },

  updateTask: async (id, updates) => {
    const cache = readLocalCache() || {};
    const list = cache.tasks || [];
    let updatedItem = null;
    const nextTasks = list.map((t) => {
      if (t._id === id) {
        updatedItem = { ...t, ...updates };
        return updatedItem;
      }
      return t;
    });
    writeLocalCache({ tasks: nextTasks });
    request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => {});
    return { success: true, data: updatedItem || { _id: id, ...updates } };
  },

  toggleTask: async (id) => {
    const cache = readLocalCache() || {};
    const list = cache.tasks || [];
    let toggled = null;
    const nextTasks = list.map((t) => {
      if (t._id === id) {
        toggled = { ...t, status: t.status === 'completed' ? 'pending' : 'completed' };
        return toggled;
      }
      return t;
    });
    writeLocalCache({ tasks: nextTasks });
    request(`/tasks/${id}/toggle`, { method: 'PATCH' }).catch(() => {});
    return { success: true, data: toggled };
  },

  deleteTask: async (id) => {
    const cache = readLocalCache() || {};
    const nextTasks = (cache.tasks || []).filter((t) => t._id !== id);
    writeLocalCache({ tasks: nextTasks });
    request(`/tasks/${id}`, { method: 'DELETE' }).catch(() => {});
    return { success: true, message: 'Deleted' };
  },

  // Events
  getEvents: async (params = {}) => {
    const cache = readLocalCache();
    let list = cache?.events;
    if (!list) {
      const res = await request('/events');
      list = res.data || [];
      writeLocalCache({ events: list });
    }
    let filtered = [...list];
    if (params.category && params.category !== 'All') {
      filtered = filtered.filter((e) => e.category === params.category);
    }
    return { success: true, data: filtered };
  },

  createEvent: async (eventData) => {
    let created;
    try {
      const res = await request('/events', {
        method: 'POST',
        body: JSON.stringify(eventData),
      });
      created = res.data;
    } catch {
      created = {
        _id: 'local-evt-' + Date.now().toString(36),
        ...eventData,
        createdAt: new Date().toISOString(),
      };
    }
    const cache = readLocalCache() || {};
    writeLocalCache({ events: [created, ...(cache.events || [])] });
    return { success: true, data: created };
  },

  updateEvent: async (id, updates) => {
    const cache = readLocalCache() || {};
    let updatedItem = null;
    const nextEvents = (cache.events || []).map((e) => {
      if (e._id === id) {
        updatedItem = { ...e, ...updates };
        return updatedItem;
      }
      return e;
    });
    writeLocalCache({ events: nextEvents });
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => {});
    return { success: true, data: updatedItem || { _id: id, ...updates } };
  },

  deleteEvent: async (id) => {
    const cache = readLocalCache() || {};
    writeLocalCache({ events: (cache.events || []).filter((e) => e._id !== id) });
    request(`/events/${id}`, { method: 'DELETE' }).catch(() => {});
    return { success: true, message: 'Deleted' };
  },

  // Notes
  getNotes: async (params = {}) => {
    const cache = readLocalCache();
    let list = cache?.notes;
    if (!list) {
      const res = await request('/notes');
      list = res.data || [];
      writeLocalCache({ notes: list });
    }
    const tagsSet = new Set();
    list.forEach((n) => n.tags?.forEach((t) => tagsSet.add(t)));

    let filtered = [...list];
    if (params.tag && params.tag !== 'All') {
      filtered = filtered.filter((n) => n.tags && n.tags.includes(params.tag));
    }
    if (params.search) {
      const s = params.search.toLowerCase();
      filtered = filtered.filter(
        (n) => n.title.toLowerCase().includes(s) || n.content.toLowerCase().includes(s)
      );
    }
    return {
      success: true,
      availableTags: Array.from(tagsSet),
      data: filtered,
    };
  },

  createNote: async (noteData) => {
    const cleanTags = Array.isArray(noteData.tags)
      ? noteData.tags
      : typeof noteData.tags === 'string'
      ? noteData.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
    let created;
    try {
      const res = await request('/notes', {
        method: 'POST',
        body: JSON.stringify({ ...noteData, tags: cleanTags }),
      });
      created = res.data;
    } catch {
      created = {
        _id: 'local-note-' + Date.now().toString(36),
        ...noteData,
        tags: cleanTags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    const cache = readLocalCache() || {};
    writeLocalCache({ notes: [created, ...(cache.notes || [])] });
    return { success: true, data: created };
  },

  updateNote: async (id, updates) => {
    const cache = readLocalCache() || {};
    let updatedItem = null;
    const nextNotes = (cache.notes || []).map((n) => {
      if (n._id === id) {
        updatedItem = { ...n, ...updates, updatedAt: new Date().toISOString() };
        return updatedItem;
      }
      return n;
    });
    writeLocalCache({ notes: nextNotes });
    request(`/notes/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => {});
    return { success: true, data: updatedItem || { _id: id, ...updates } };
  },

  deleteNote: async (id) => {
    const cache = readLocalCache() || {};
    writeLocalCache({ notes: (cache.notes || []).filter((n) => n._id !== id) });
    request(`/notes/${id}`, { method: 'DELETE' }).catch(() => {});
    return { success: true, message: 'Deleted' };
  },

  // Synchronization & Dashboard (computed cleanly from unified cache)
  getCalendarSync: async (params = {}) => {
    const [eRes, tRes] = await Promise.all([api.getEvents(), api.getTasks()]);
    let events = eRes.data || [];
    let tasks = tRes.data || [];

    if (params.month) {
      events = events.filter((e) => e.date && e.date.startsWith(params.month));
      tasks = tasks.filter((t) => t.dueDate && t.dueDate.startsWith(params.month));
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

    return {
      success: true,
      data: {
        events: formattedEvents,
        taskDeadlines,
        combined: [...formattedEvents, ...taskDeadlines],
      },
    };
  },

  getDashboardOverview: async () => {
    const [tRes, eRes, nRes] = await Promise.all([
      api.getTasks(),
      api.getEvents(),
      api.getNotes(),
    ]);
    const tasks = tRes.data || [];
    const events = eRes.data || [];
    const notes = nRes.data || [];
    const today = new Date().toISOString().split('T')[0];

    const completedTasks = tasks.filter((t) => t.status === 'completed').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'completed');

    return {
      success: true,
      data: {
        summary: {
          totalTasks: tasks.length,
          completedTasks,
          pendingTasksCount: pendingTasks.length,
          highPriorityPending: pendingTasks.filter((t) => t.priority === 'High').length,
          todayTasksCount: tasks.filter((t) => t.dueDate === today).length,
          todayEventsCount: events.filter((e) => e.date === today).length,
          totalNotes: notes.length,
          completionRate: tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0,
        },
        todaySchedule: {
          date: today,
          events: events.filter((e) => e.date === today),
          tasksDue: tasks.filter((t) => t.dueDate === today),
        },
        recentNotes: notes.slice(0, 4),
        pinnedNotes: notes.filter((n) => n.isPinned),
      },
    };
  },

  getHealth: () => request('/health'),

  // AI Assistant Chat (JSON & SSE Streaming)
  chatWithAI: async (payload) => {
    const res = await request('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res?.data?.fallbackToBrowserDirect && res?.data?.browserDirectPayload) {
      const { systemPrompt, messages } = res.data.browserDirectPayload;
      const lastContent = messages?.[messages.length - 1]?.content || '';
      const seed = Math.floor(Math.random() * 100000);
      try {
        let rawText = '';
        const postRes = await fetch('https://text.pollinations.ai/openai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai',
            messages: [{ role: 'system', content: systemPrompt }, ...messages],
          }),
        });
        const postBody = await postRes.text();
        if (postRes.ok && postBody) {
          rawText = JSON.parse(postBody)?.choices?.[0]?.message?.content || '';
        }
        if (!rawText) {
          const getRes = await fetch(
            `https://text.pollinations.ai/${encodeURIComponent(
              lastContent.slice(0, 1500)
            )}?system=${encodeURIComponent(systemPrompt.slice(0, 1200))}&seed=${seed}`
          );
          if (getRes.ok) {
            rawText = await getRes.text();
          }
        }
        if (rawText && !rawText.trim().startsWith('{"status":402')) {
          let actions = [];
          const actM = rawText.match(/<zenspace-actions>([\s\S]*?)<\/zenspace-actions>/i);
          if (actM) {
            rawText = rawText.replace(/<zenspace-actions>[\s\S]*?<\/zenspace-actions>/gi, '');
            try {
              actions = JSON.parse(actM[1].trim());
            } catch {
              actions = [];
            }
          }
          return {
            success: true,
            data: {
              ...res.data,
              reply: rawText.trim(),
              actions: Array.isArray(actions) ? actions : [],
              providerUsed: 'zen-browser-direct',
              fallbackToBrowserDirect: false,
            },
          };
        }
      } catch {
        // Fall through to verified tool answer
      }
    }

    return res;
  },

  streamChatWithAI: async (payload, { signal, onStatus, onMeta, onToken, onDone, onError } = {}) => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ...payload, stream: true }),
    });

    if (!res.ok || !res.body) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'AI stream request failed');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let directFallbackPayload = null;
    let fallbackReplyBuffer = '';
    let currentMeta = {};

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const chunk of chunks) {
        const lines = chunk.split('\n');
        let evtName = 'message';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event:')) evtName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;
        try {
          const parsed = JSON.parse(dataStr);
          if (evtName === 'status' && onStatus) onStatus(parsed.status);
          else if (evtName === 'meta') {
            currentMeta = parsed;
            if (parsed.fallbackToBrowserDirect && parsed.browserDirectPayload) {
              directFallbackPayload = parsed.browserDirectPayload;
            }
            if (onMeta) onMeta(parsed);
          } else if (evtName === 'token') {
            if (directFallbackPayload) {
              fallbackReplyBuffer += parsed.token;
            } else if (onToken) {
              onToken(parsed.token);
            }
          } else if (evtName === 'error' && onError) {
            onError(parsed.message);
          }
        } catch {
          // ignore partial JSON chunk
        }
      }
    }

    // If server IP hit Pollinations 402 cooldown, retry seamlessly from user's own browser IP (CORS: *)
    if (directFallbackPayload) {
      if (onStatus) onStatus('Connecting directly from browser...');
      try {
        const directRes = await fetch('https://text.pollinations.ai/openai', {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai',
            messages: [
              { role: 'system', content: directFallbackPayload.systemPrompt },
              ...directFallbackPayload.messages,
            ],
            temperature: 0.65,
          }),
        });
        const directText = await directRes.text();
        let rawReply = '';
        if (directRes.ok && directText) {
          rawReply = JSON.parse(directText)?.choices?.[0]?.message?.content || '';
        }
        if (!rawReply) {
          const lastMsg = directFallbackPayload.messages?.[directFallbackPayload.messages.length - 1]?.content || '';
          const seed = Math.floor(Math.random() * 100000);
          const getRes = await fetch(
            `https://text.pollinations.ai/${encodeURIComponent(
              lastMsg.slice(0, 1500)
            )}?system=${encodeURIComponent(directFallbackPayload.systemPrompt.slice(0, 1200))}&seed=${seed}`,
            { signal }
          );
          if (getRes.ok) rawReply = await getRes.text();
        }
        if (rawReply && !rawReply.trim().startsWith('{"status":402')) {
            // Parse council & action blocks cleanly client-side
            const councilOpinions = [];
            for (const [tag, expert] of [
              ['council-strategist', 'Strategist'],
              ['council-builder', 'Builder'],
              ['council-critic', 'Critic'],
            ]) {
              const m = rawReply.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
              if (m) {
                councilOpinions.push({ expert, opinion: m[1].trim() });
                rawReply = rawReply.replace(new RegExp(`<${tag}>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
              }
            }
            let actions = [];
            const actM = rawReply.match(/<zenspace-actions>([\s\S]*?)<\/zenspace-actions>/i);
            if (actM) {
              rawReply = rawReply.replace(/<zenspace-actions>[\s\S]*?<\/zenspace-actions>/gi, '');
              try {
                actions = JSON.parse(actM[1].trim());
              } catch {
                actions = [];
              }
            }
            rawReply = rawReply.trim();
            if (onMeta) {
              onMeta({
                ...currentMeta,
                actions: Array.isArray(actions) ? actions : [],
                councilOpinions: councilOpinions.length ? councilOpinions : currentMeta.councilOpinions,
                providerUsed: 'zen-browser-direct',
              });
            }
            const tokens = rawReply.match(/\S+\s*|\n+/g) || [rawReply];
            for (let i = 0; i < tokens.length; i += 3) {
              if (onToken) onToken(tokens.slice(i, i + 3).join(''));
              await new Promise((r) => setTimeout(r, 12));
            }
            if (onDone) onDone({ ok: true });
            return;
        }
      } catch {
        // Fall through to verified tool answer if browser direct also failed
      }
      if (fallbackReplyBuffer && onToken) {
        onToken(fallbackReplyBuffer);
      }
    }

    if (onDone) onDone({ ok: true });
  },
};
