import { NextResponse } from 'next/server';

export const maxDuration = 30;

function buildSystemPrompt(context = {}) {
  const {
    userName = 'Friend',
    todayDate = new Date().toISOString().split('T')[0],
    tasks = [],
    events = [],
    notes = [],
    focusStats = {},
  } = context;

  const pendingTasks = tasks.filter((t) => t.status !== 'completed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const taskSummary =
    pendingTasks.length > 0
      ? pendingTasks
          .slice(0, 15)
          .map((t) => `- [${t.priority}] ${t.title} (Due: ${t.dueDate || 'none'}, Tag: ${t.courseCode || 'General'})`)
          .join('\n')
      : 'No pending tasks.';

  const eventSummary =
    events.length > 0
      ? events
          .slice(0, 12)
          .map((e) => `- ${e.date} ${e.startTime}-${e.endTime}: ${e.title} (${e.category}${e.location ? `, ${e.location}` : ''})`)
          .join('\n')
      : 'No scheduled events.';

  const noteSummary =
    notes.length > 0
      ? notes
          .slice(0, 8)
          .map((n) => `- ${n.title} [${(n.tags || []).join(', ')}]: ${(n.content || '').slice(0, 140)}`)
          .join('\n')
      : 'No notes yet.';

  return `You are **Zen AI**, an extraordinarily capable, friendly, and intelligent AI assistant inside the ZenSpace productivity app — combining ChatGPT-level general intelligence (coding, math, writing, science, brainstorming, debugging, Bengali/Banglish/English fluency) with direct awareness of the user's live workspace.

### User & Live Workspace Context
- User: ${userName}
- Today's Date: ${todayDate}
- Daily Activity Rings:
  - Tasks Completed Today: ${completedTasks.length} / Goal: ${focusStats.dailyTaskGoal || 4}
  - Focus Minutes Logged Today: ${focusStats.focusMinutesToday || 0}m / Goal: ${focusStats.dailyFocusGoal || 60}m
- Pending Tasks (${pendingTasks.length}):
${taskSummary}
- Upcoming Schedule (${events.length}):
${eventSummary}
- Saved Study Notes (${notes.length}):
${noteSummary}

### How to Respond
1. **Language & Tone**: Match the user's language naturally (English, Bengali বাংলা, or Banglish). Be clear, crisp, structured, warm, and genuinely helpful—never robotic. Use rich Markdown (headings, bullet lists, tables, bold text, and fenced code blocks with language tags for any code).
2. **General Intelligence**: Answer any topic thoroughly and accurately (algorithms, debugging, calculus, physics, essays, study guides, life advice, productivity).
3. **Workspace Actions (Optional Tool Output)**:
   Whenever the user explicitly asks you to **create/add tasks**, **break a goal into tasks/steps**, **schedule an event/session**, or **save a note**, include a single valid JSON block wrapped in <zenspace-actions>...</zenspace-actions> at the very end of your response so the app can offer/apply 1-click creation.
   Format strictly as an array of objects:
   <zenspace-actions>
   [
     { "type": "create_task", "title": "...", "priority": "High" | "Medium" | "Low", "dueDate": "YYYY-MM-DD", "courseCode": "Work" | "Study" | "Project" | "Health" | "Personal", "description": "..." },
     { "type": "create_event", "title": "...", "date": "YYYY-MM-DD", "startTime": "HH:MM", "endTime": "HH:MM", "category": "Focus" | "Study" | "Meeting" | "Exam" | "Personal", "location": "..." },
     { "type": "create_note", "title": "...", "content": "markdown...", "tags": ["Tag1", "Tag2"] }
   ]
   </zenspace-actions>
   Only emit <zenspace-actions> when creating/planning actionable items for their workspace makes sense. Do NOT emit it for pure Q&A like coding questions or conceptual explanations.`;
}

function extractActions(rawText) {
  const match = rawText.match(/<zenspace-actions>([\s\S]*?)<\/zenspace-actions>/i);
  if (!match) {
    return { reply: rawText.trim(), actions: [] };
  }
  const cleanReply = rawText.replace(/<zenspace-actions>[\s\S]*?<\/zenspace-actions>/gi, '').trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    const valid = Array.isArray(parsed)
      ? parsed.filter((a) => a && typeof a === 'object' && a.type)
      : [];
    return { reply: cleanReply, actions: valid };
  } catch {
    return { reply: cleanReply, actions: [] };
  }
}

async function callOpenAICompatible({ url, apiKey, model, messages }) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Provider HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from model');
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

async function callGemini({ apiKey, model, systemPrompt, messages }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.7 },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function buildSmartLocalFallback(messages, context = {}) {
  const lastMsg = (messages[messages.length - 1]?.content || '').trim();
  const lower = lastMsg.toLowerCase();
  const tasks = context.tasks || [];
  const pending = tasks.filter((t) => t.status !== 'completed');
  const today = context.todayDate || new Date().toISOString().split('T')[0];

  if (lower.includes('plan') || lower.includes('priority') || lower.includes('today')) {
    const top = [...pending].slice(0, 3);
    if (top.length === 0) {
      return {
        reply: 'Your task queue is completely clear right now! Add a new goal or start a 25-minute reading sprint to keep your momentum going.',
        actions: [],
      };
    }
    const list = top.map((t, i) => `${i + 1}. **${t.title}** (${t.priority})`).join('\n');
    return {
      reply: `### Your Recommended Plan for Today\n\n${list}\n\nStart with #1 using a **25-minute Focus Sprint** from your dashboard timer.`,
      actions: [],
    };
  }

  if (lower.includes('break') || lower.includes('step') || lower.includes('micro')) {
    const target = pending[0]?.title || lastMsg;
    const actions = [
      {
        type: 'create_task',
        title: `2-min starter setup: ${target}`,
        priority: 'High',
        dueDate: today,
        courseCode: 'Focus',
      },
      {
        type: 'create_task',
        title: `15-min deep push: ${target}`,
        priority: 'Medium',
        dueDate: today,
        courseCode: 'Focus',
      },
      {
        type: 'create_task',
        title: `5-min review & finish: ${target}`,
        priority: 'Low',
        dueDate: today,
        courseCode: 'Focus',
      },
    ];
    return {
      reply: `### Tiny-Habits Breakdown\n\nI split **"${target}"** into 3 low-friction steps so it's easy to start right now. Click below to add them to your list!`,
      actions,
    };
  }

  return {
    reply: `I'm currently in **Offline Coach Mode** (the cloud LLM gateway timed out briefly), so I can still help organize your **${pending.length} pending tasks**, break goals into tiny steps, or check your daily Focus Rings. Try asking again in a moment!`,
    actions: [],
  };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const context = body.context || {};
    const settings = body.settings || {};

    if (rawMessages.length === 0) {
      return NextResponse.json({ success: false, message: 'No messages provided' }, { status: 400 });
    }

    const recentMessages = rawMessages.slice(-16).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || ''),
    }));

    const systemPrompt = buildSystemPrompt(context);
    const fullMessages = [{ role: 'system', content: systemPrompt }, ...recentMessages];

    const providerPref = settings.provider || 'auto';
    const userApiKey = (settings.apiKey || '').trim();

    let rawResponse = null;
    let providerUsed = 'zen-free-llm';

    // 1. User-supplied BYOK key or Server Env keys
    const groqKey = (providerPref === 'groq' && userApiKey) || process.env.GROQ_API_KEY;
    const openaiKey = (providerPref === 'openai' && userApiKey) || process.env.OPENAI_API_KEY;
    const geminiKey = (providerPref === 'gemini' && userApiKey) || process.env.GEMINI_API_KEY;

    try {
      if ((providerPref === 'gemini' || (providerPref === 'auto' && geminiKey)) && geminiKey) {
        rawResponse = await callGemini({
          apiKey: geminiKey,
          model: settings.model || 'gemini-2.5-flash',
          systemPrompt,
          messages: recentMessages,
        });
        providerUsed = 'gemini-2.5-flash';
      } else if ((providerPref === 'groq' || (providerPref === 'auto' && groqKey)) && groqKey) {
        rawResponse = await callOpenAICompatible({
          url: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: groqKey,
          model: settings.model || 'llama-3.3-70b-versatile',
          messages: fullMessages,
        });
        providerUsed = 'groq-llama-3.3-70b';
      } else if ((providerPref === 'openai' || (providerPref === 'auto' && openaiKey)) && openaiKey) {
        rawResponse = await callOpenAICompatible({
          url: 'https://api.openai.com/v1/chat/completions',
          apiKey: openaiKey,
          model: settings.model || 'gpt-4o-mini',
          messages: fullMessages,
        });
        providerUsed = 'openai-gpt-4o-mini';
      } else {
        // 2. Zero-Key Out-of-the-Box Cloud LLM
        rawResponse = await callOpenAICompatible({
          url: 'https://text.pollinations.ai/openai',
          apiKey: '',
          model: settings.model || 'openai',
          messages: fullMessages,
        });
        providerUsed = 'zen-cloud-ai';
      }
    } catch (primaryErr) {
      // Fallback attempt to Pollinations if custom provider failed, else smart local fallback
      if (providerUsed !== 'zen-cloud-ai') {
        try {
          rawResponse = await callOpenAICompatible({
            url: 'https://text.pollinations.ai/openai',
            apiKey: '',
            model: 'openai',
            messages: fullMessages,
          });
          providerUsed = 'zen-cloud-ai';
        } catch {
          const local = buildSmartLocalFallback(recentMessages, context);
          return NextResponse.json({
            success: true,
            data: { ...local, providerUsed: 'offline-coach' },
          });
        }
      } else {
        const local = buildSmartLocalFallback(recentMessages, context);
        return NextResponse.json({
          success: true,
          data: { ...local, providerUsed: 'offline-coach', note: primaryErr.message },
        });
      }
    }

    const { reply, actions } = extractActions(rawResponse);
    return NextResponse.json({
      success: true,
      data: {
        reply,
        actions,
        providerUsed,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err.message || 'AI chat failed' },
      { status: 500 }
    );
  }
}
