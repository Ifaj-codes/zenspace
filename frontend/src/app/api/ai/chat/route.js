import { NextResponse } from 'next/server';
import {
  extractUrls,
  readWebpage,
  runWebSearch,
  detectMathExpression,
  shouldAutoSearch,
} from '../../../../lib/aiTools';

export const maxDuration = 30;

function buildSystemPrompt({ context = {}, mode = 'fast', toolContext = '', memories = [] }) {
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
          .slice(0, 14)
          .map(
            (t) =>
              `- [${t.priority}] ${t.title} (Due: ${t.dueDate || 'none'}, Tag: ${t.courseCode || 'General'})`
          )
          .join('\n')
      : 'No pending tasks.';

  const eventSummary =
    events.length > 0
      ? events
          .slice(0, 10)
          .map(
            (e) =>
              `- ${e.date} ${e.startTime}-${e.endTime}: ${e.title} (${e.category}${
                e.location ? `, ${e.location}` : ''
              })`
          )
          .join('\n')
      : 'No scheduled events.';

  const noteSummary =
    notes.length > 0
      ? notes
          .slice(0, 6)
          .map((n) => `- ${n.title} [${(n.tags || []).join(', ')}]: ${(n.content || '').slice(0, 120)}`)
          .join('\n')
      : 'No notes yet.';

  const memoryBlock =
    memories.length > 0
      ? `### Long-Term User Memory\n${memories.map((m) => `- ${m}`).join('\n')}`
      : '';

  const modeDirective =
    mode === 'think'
      ? 'MODE: **DEEP REASONING**. Think carefully step-by-step, verify edge cases, and deliver an authoritative, crystal-clear answer.'
      : mode === 'search'
      ? 'MODE: **LIVE WEB & RESEARCH**. Prioritize the verified live search & webpage data provided below. Cite sources cleanly by title/URL.'
      : mode === 'council'
      ? `MODE: **3-EXPERT AI COUNCIL**. First write brief expert takes wrapped in:
<council-strategist>2-3 sharp strategic bullets</council-strategist>
<council-builder>2-3 concrete execution/code bullets</council-builder>
<council-critic>2-3 risk/edge-case bullets</council-critic>
Then write your **final synthesized master answer** outside those tags.`
      : 'MODE: **FAST & SHARP**. Be clear, structured, accurate, and high-signal.';

  return `You are **Zen AI Ultra**, an extraordinary agentic AI assistant built into ZenSpace. You combine top-tier reasoning, coding, math, research, and writing intelligence with real-time tools and full control over the user's workspace.

${modeDirective}

### Live User Workspace Context
- User: ${userName}
- Today's Date: ${todayDate}
- Activity Rings: Tasks ${completedTasks.length}/${focusStats.dailyTaskGoal || 4} | Focus ${
    focusStats.focusMinutesToday || 0
  }m/${focusStats.dailyFocusGoal || 60}m
- Pending Tasks (${pendingTasks.length}):
${taskSummary}
- Upcoming Schedule (${events.length}):
${eventSummary}
- Study Notes (${notes.length}):
${noteSummary}
${memoryBlock}
${toolContext ? `\n### Verified Live Tool Results\n${toolContext}` : ''}

### Rules & Capabilities
1. **Strict Language Mirroring (CRITICAL)**:
   - If the user writes in **Banglish** (Bengali words in English/Latin letters like "ajke ki korbo", "kmn aso", "alarm set kre dao", "tumi ke", "motivation dao"), you MUST reply in **natural, friendly Banglish** (Latin script Bengali, e.g., *"Ami bhalo asi! Cholo tomar ajker kajgulo sort kore feli..."*) while keeping tech/UI words in English. Do NOT switch to English unless they wrote in English!
   - If the user writes in **Bengali script (বাংলা)**, reply in natural **বাংলা**.
   - If the user writes in **English**, reply in **English**.
2. **Rich Markdown & Live Artifacts**: Use clean headings, tables, bold text, and fenced code blocks with language tags (\`\`\`python, \`\`\`html, \`\`\`svg, \`\`\`javascript, etc.). When asked for interactive widgets, diagrams, or mini-UIs, provide self-contained \`\`\`html\`\`\` or \`\`\`svg\`\`\` so Live Preview renders it immediately.
3. **Full Workspace & Alarm Control**:
   Whenever the user asks to add/complete/delete tasks, schedule events, set an alarm/reminder, motivate them with a scheduled reminder, save notes, start a focus timer, update ring goals, or remember a fact/preference, emit ONE valid JSON array inside <zenspace-actions>...</zenspace-actions> at the very end:
   <zenspace-actions>
   [
     { "type": "set_alarm", "title": "Study Session Reminder", "minutesFromNow": 10, "time": "", "motivation": "Tumi parbe! Ekta focus sprint start koro!" },
     { "type": "create_task", "title": "...", "priority": "High" | "Medium" | "Low", "dueDate": "YYYY-MM-DD", "courseCode": "Work" | "Study" | "Project" | "Health" | "Personal", "description": "..." },
     { "type": "complete_task", "titleMatch": "substring" },
     { "type": "delete_task", "titleMatch": "substring" },
     { "type": "create_event", "title": "...", "date": "YYYY-MM-DD", "startTime": "HH:MM", "endTime": "HH:MM", "category": "Focus" | "Study" | "Meeting" | "Exam" | "Personal", "location": "..." },
     { "type": "create_note", "title": "...", "content": "markdown...", "tags": ["Tag1"] },
     { "type": "start_focus_timer", "title": "Start 25m Focus Sprint", "minutes": 25 },
     { "type": "update_ring_goals", "title": "Update Daily Goals", "dailyTaskGoal": 5, "dailyFocusGoal": 90 },
     { "type": "save_memory", "title": "Remember preference", "fact": "Concise fact" }
   ]
   </zenspace-actions>`;
}

function extractStructuredBlocks(rawText) {
  let working = rawText || '';
  const councilOpinions = [];

  const councilTags = [
    { tag: 'council-strategist', expert: 'Strategist' },
    { tag: 'council-builder', expert: 'Builder' },
    { tag: 'council-critic', expert: 'Critic' },
  ];

  for (const { tag, expert } of councilTags) {
    const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const m = working.match(regex);
    if (m) {
      councilOpinions.push({ expert, opinion: m[1].trim() });
      working = working.replace(new RegExp(`<${tag}>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
    }
  }

  let actions = [];
  const actMatch = working.match(/<zenspace-actions>([\s\S]*?)<\/zenspace-actions>/i);
  if (actMatch) {
    working = working.replace(/<zenspace-actions>[\s\S]*?<\/zenspace-actions>/gi, '');
    try {
      const parsed = JSON.parse(actMatch[1].trim());
      if (Array.isArray(parsed)) {
        actions = parsed.filter((a) => a && typeof a === 'object' && a.type);
      }
    } catch {
      actions = [];
    }
  }

  return { reply: working.trim(), actions, councilOpinions };
}

function formatMessagesForOpenAI(messages, allowImages) {
  return messages.map((m) => {
    if (allowImages && Array.isArray(m.images) && m.images.length > 0 && m.role === 'user') {
      return {
        role: 'user',
        content: [
          { type: 'text', text: m.content || 'Analyze this image.' },
          ...m.images.map((url) => ({ type: 'image_url', image_url: { url } })),
        ],
      };
    }
    return {
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || ''),
    };
  });
}

async function callOpenAICompatible({ url, apiKey, model, messages, temperature = 0.65 }) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ model, messages, temperature }),
    });

    const rawBody = await res.text();
    if (!res.ok) {
      const err = new Error(`Provider HTTP ${res.status}: ${rawBody.slice(0, 150)}`);
      err.status = res.status;
      throw err;
    }

    if (!rawBody || !rawBody.trim()) {
      throw new Error('Empty response body from provider');
    }

    const data = JSON.parse(rawBody);
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty model content');
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

async function callGemini({ apiKey, model, systemPrompt, messages }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const contents = messages.map((m) => {
      const parts = [{ text: String(m.content || '') }];
      if (Array.isArray(m.images) && m.images.length > 0 && m.role === 'user') {
        m.images.forEach((dataUrl) => {
          const match = dataUrl.match(/^data:(image\/[\w+.-]+);base64,(.+)$/);
          if (match) {
            parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
          }
        });
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.65 },
        }),
      }
    );

    const rawBody = await res.text();
    if (!res.ok) {
      const err = new Error(`Gemini HTTP ${res.status}: ${rawBody.slice(0, 150)}`);
      err.status = res.status;
      throw err;
    }

    const data = JSON.parse(rawBody);
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function resolveProvider({ settings = {} }) {
  const providerPref = settings.provider || 'auto';
  const userApiKey = (settings.apiKey || '').trim();
  const groqKey = (providerPref === 'groq' && userApiKey) || process.env.GROQ_API_KEY;
  const openaiKey = (providerPref === 'openai' && userApiKey) || process.env.OPENAI_API_KEY;
  const geminiKey = (providerPref === 'gemini' && userApiKey) || process.env.GEMINI_API_KEY;

  if ((providerPref === 'gemini' || (providerPref === 'auto' && geminiKey)) && geminiKey) {
    return { kind: 'gemini', apiKey: geminiKey, model: settings.model || 'gemini-2.5-flash', label: 'gemini-2.5-flash', isFreePublic: false, supportsVision: true };
  }
  if ((providerPref === 'groq' || (providerPref === 'auto' && groqKey)) && groqKey) {
    return {
      kind: 'openai-compat',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model: settings.model || 'llama-3.3-70b-versatile',
      label: 'groq-llama-3.3-70b',
      isFreePublic: false,
      supportsVision: false,
    };
  }
  if ((providerPref === 'openai' || (providerPref === 'auto' && openaiKey)) && openaiKey) {
    return {
      kind: 'openai-compat',
      url: 'https://api.openai.com/v1/chat/completions',
      apiKey: openaiKey,
      model: settings.model || 'gpt-4o-mini',
      label: 'openai-gpt-4o-mini',
      isFreePublic: false,
      supportsVision: true,
    };
  }
  return {
    kind: 'openai-compat',
    url: 'https://text.pollinations.ai/openai',
    apiKey: '',
    model: 'openai',
    label: 'zen-ultra-cloud',
    isFreePublic: true,
    supportsVision: false,
  };
}

async function callPollinationsGet({ systemPrompt, messages }) {
  const history = messages
    .slice(-6)
    .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`)
    .join('\n\n');
  const promptText = history.slice(0, 1800);
  const sysText = systemPrompt.slice(0, 1400);
  const seed = Math.floor(Math.random() * 100000);
  const url = `https://text.pollinations.ai/${encodeURIComponent(
    promptText
  )}?system=${encodeURIComponent(sysText)}&seed=${seed}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const text = await res.text();
    if (!res.ok || !text || !text.trim() || text.trim().startsWith('{"status":402')) {
      throw new Error(`Pollinations GET ${res.status}`);
    }
    return text.trim();
  } finally {
    clearTimeout(timeout);
  }
}

async function runSingleLLMCall({ provider, systemPrompt, messages, temperature = 0.65 }) {
  if (provider.kind === 'gemini') {
    return await callGemini({
      apiKey: provider.apiKey,
      model: provider.model,
      systemPrompt,
      messages,
    });
  }
  const formatted = [
    { role: 'system', content: systemPrompt },
    ...formatMessagesForOpenAI(messages, provider.supportsVision),
  ];
  try {
    return await callOpenAICompatible({
      url: provider.url,
      apiKey: provider.apiKey,
      model: provider.model,
      messages: formatted,
      temperature,
    });
  } catch (err) {
    if (provider.isFreePublic) {
      return await callPollinationsGet({ systemPrompt, messages });
    }
    throw err;
  }
}

async function runParallelCouncilDebate({ provider, userPrompt, context, toolContext, memories }) {
  const roles = [
    {
      name: 'Strategist',
      instruction:
        'You are the Chief Strategist. Focus on first principles, clarity, optimal structure, and high-leverage insights. Be concise (4-5 bullets).',
    },
    {
      name: 'Builder',
      instruction:
        'You are the Pragmatic Builder. Focus on concrete implementation steps, working code or exact schedules. Be concise (4-5 bullets).',
    },
    {
      name: 'Critic',
      instruction:
        'You are the Ruthless Critic. Identify hidden edge cases, pitfalls, or blind spots and give exact fixes. Be concise (4-5 bullets).',
    },
  ];

  const userMsgs = [{ role: 'user', content: userPrompt }];
  const opinions = await Promise.all(
    roles.map(async (r) => {
      const text = await runSingleLLMCall({
        provider,
        systemPrompt: `${r.instruction}\n${toolContext ? `Context:\n${toolContext}` : ''}`,
        messages: userMsgs,
        temperature: 0.55,
      });
      return { expert: r.name, opinion: text.trim() };
    })
  );

  const debateDigest = opinions.map((o) => `### ${o.expert}'s Take\n${o.opinion}`).join('\n\n');
  const synthPrompt = buildSystemPrompt({
    context,
    mode: 'fast',
    toolContext: `${toolContext}\n\n### 3-Expert Council Debate Input\n${debateDigest}`,
    memories,
  });

  const finalRaw = await runSingleLLMCall({
    provider,
    systemPrompt: synthPrompt,
    messages: userMsgs,
    temperature: 0.5,
  });

  return { finalRaw, opinions };
}

function buildVerifiedToolSummaryFallback({ lastText, sources, mathRes, context }) {
  const parts = [];
  if (mathRes) {
    parts.push(`### Exact Verified Calculation\n- **\`${mathRes.expr}\` = \`${mathRes.value}\`**`);
  }
  if (sources && sources.length > 0) {
    const list = sources
      .map((s, i) => `${i + 1}. **[${s.title}](${s.url})**\n   ${s.snippet}`)
      .join('\n');
    parts.push(`### Live Web Research Findings\n${list}`);
  }
  if (parts.length === 0) {
    const pending = (context?.tasks || []).filter((t) => t.status !== 'completed');
    parts.push(
      `### Zen AI Cooldown / Tool Mode\nThe shared free cloud AI gateway is cooling down briefly (~30s). Meanwhile, your workspace has **${pending.length} pending tasks**. Wait a few seconds and retry, or add a free **Gemini / Groq key** in **AI Engine Settings** for unlimited instant speed!`
    );
  } else {
    parts.push(
      `> *Note: Live web search & math tools completed above; the shared free LLM gateway had a brief cooldown.*`
    );
  }
  return parts.join('\n\n');
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const context = body.context || {};
  const settings = body.settings || {};
  const memories = Array.isArray(body.memories) ? body.memories.slice(0, 20) : [];
  const mode = body.mode || 'fast';
  const wantStream = Boolean(body.stream);

  if (rawMessages.length === 0) {
    return NextResponse.json({ success: false, message: 'No messages provided' }, { status: 400 });
  }

  const recentMessages = rawMessages.slice(-14).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || ''),
    images: Array.isArray(m.images) ? m.images.slice(0, 3) : [],
  }));

  const lastUserMsg = recentMessages[recentMessages.length - 1];
  const lastText = lastUserMsg?.content || '';
  const hasImages = (lastUserMsg?.images?.length || 0) > 0;
  const provider = resolveProvider({ settings });

  const executePipeline = async (emitStatus = () => {}) => {
    const toolsUsed = [];
    let sources = [];
    const toolChunks = [];

    // 1. Live URL Reader
    const urls = extractUrls(lastText);
    if (urls.length > 0) {
      emitStatus(`Reading ${urls.length} webpage${urls.length > 1 ? 's' : ''}...`);
      const pages = (await Promise.all(urls.map(readWebpage))).filter(Boolean);
      if (pages.length > 0) {
        toolsUsed.push('read_webpage');
        pages.forEach((p) => {
          sources.push({ title: p.title, url: p.url, snippet: p.content.slice(0, 200), source: 'Webpage' });
          toolChunks.push(`Webpage [${p.title}](${p.url}):\n${p.content}`);
        });
      }
    }

    // 2. Live Web Search
    if (shouldAutoSearch(lastText, mode)) {
      emitStatus('Searching live web & references...');
      const searchResults = await runWebSearch(lastText);
      if (searchResults.length > 0) {
        toolsUsed.push('web_search');
        sources = [...sources, ...searchResults];
        const formatted = searchResults
          .map((s, i) => `[${i + 1}] ${s.title} (${s.url}): ${s.snippet}`)
          .join('\n');
        toolChunks.push(`Live Web Search Results:\n${formatted}`);
      }
    }

    // 3. Deterministic Math Verifier
    const mathRes = detectMathExpression(lastText);
    if (mathRes) {
      toolsUsed.push('math_verifier');
      toolChunks.push(`Verified Exact Calculation: ${mathRes.expr} = ${mathRes.value}`);
    }

    if (hasImages && !provider.supportsVision && provider.kind !== 'gemini') {
      toolChunks.push(
        'Note: User attached an image, but the active free cloud model is text-only. Mention they can add a free Google Gemini or OpenAI key in AI Engine Settings to analyze images directly.'
      );
    }

    const toolContext = toolChunks.join('\n\n');
    const systemPrompt = buildSystemPrompt({ context, mode, toolContext, memories });

    try {
      let rawOutput = '';
      let councilOpinions = [];

      if (mode === 'council' && !provider.isFreePublic) {
        emitStatus('Convening 3-Expert AI Council in parallel...');
        const councilRes = await runParallelCouncilDebate({
          provider,
          userPrompt: lastText,
          context,
          toolContext,
          memories,
        });
        rawOutput = councilRes.finalRaw;
        councilOpinions = councilRes.opinions;
        toolsUsed.push('ai_council_3x');
      } else {
        if (mode === 'council') {
          emitStatus('Synthesizing 3-Expert AI Council debate...');
          toolsUsed.push('ai_council_3x');
        } else if (mode === 'think') {
          emitStatus('Deep reasoning step-by-step...');
        } else {
          emitStatus('Generating response...');
        }
        rawOutput = await runSingleLLMCall({
          provider,
          systemPrompt,
          messages: recentMessages,
          temperature: mode === 'think' ? 0.45 : 0.65,
        });
      }

      const parsed = extractStructuredBlocks(rawOutput);
      const mergedCouncil = councilOpinions.length > 0 ? councilOpinions : parsed.councilOpinions;

      return {
        reply: parsed.reply,
        actions: parsed.actions,
        sources,
        toolsUsed,
        councilOpinions: mergedCouncil,
        providerUsed: provider.label,
        modeUsed: mode,
        fallbackToBrowserDirect: false,
      };
    } catch (llmErr) {
      // If free cloud server IP hit rate limit (402), let client complete directly from user's browser IP!
      if (provider.isFreePublic) {
        return {
          reply: buildVerifiedToolSummaryFallback({ lastText, sources, mathRes, context }),
          actions: [],
          sources,
          toolsUsed,
          councilOpinions: [],
          providerUsed: 'zen-tool-fallback',
          modeUsed: mode,
          fallbackToBrowserDirect: true,
          browserDirectPayload: {
            systemPrompt,
            messages: recentMessages.map((m) => ({ role: m.role, content: m.content })),
          },
          upstreamNote: llmErr.message,
        };
      }
      throw llmErr;
    }
  };

  if (!wantStream) {
    try {
      const result = await executePipeline();
      return NextResponse.json({ success: true, data: result });
    } catch (err) {
      return NextResponse.json(
        { success: false, message: err.message || 'AI execution failed' },
        { status: 500 }
      );
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event, data) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        const result = await executePipeline((statusText) => {
          sendEvent('status', { status: statusText });
        });

        sendEvent('meta', {
          actions: result.actions,
          sources: result.sources,
          toolsUsed: result.toolsUsed,
          councilOpinions: result.councilOpinions,
          providerUsed: result.providerUsed,
          modeUsed: result.modeUsed,
          fallbackToBrowserDirect: result.fallbackToBrowserDirect,
          browserDirectPayload: result.browserDirectPayload,
        });

        if (!result.fallbackToBrowserDirect) {
          const tokens = result.reply.match(/\S+\s*|\n+/g) || [result.reply];
          const batchSize = tokens.length > 180 ? 4 : 2;
          for (let i = 0; i < tokens.length; i += batchSize) {
            const chunk = tokens.slice(i, i + batchSize).join('');
            sendEvent('token', { token: chunk });
            await new Promise((r) => setTimeout(r, 12));
          }
        } else {
          sendEvent('token', { token: result.reply });
        }

        sendEvent('done', { ok: true });
      } catch (err) {
        sendEvent('error', { message: err.message || 'AI stream error' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
