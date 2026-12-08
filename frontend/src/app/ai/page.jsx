'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api, getFocusStats } from '../../lib/api';
import { playPopSound, playSuccessChime } from '../../lib/sound';
import Navbar from '../../components/Navbar';
import ZenMascot from '../../components/ZenMascot';
import MarkdownMessage from '../../components/MarkdownMessage';
import CelebrationToast from '../../components/CelebrationToast';
import QuickAddModal from '../../components/QuickAddModal';
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  Settings,
  Check,
  Copy,
  BookOpen,
  CalendarPlus,
  CheckSquare,
  MessageSquare,
  X,
  Loader2,
} from 'lucide-react';

const THREADS_KEY = 'zenspace_ai_threads_v1';
const AI_SETTINGS_KEY = 'zenspace_ai_settings_v1';

const STARTER_PROMPTS = [
  {
    title: 'Plan my day smartly',
    prompt: 'Analyze my pending tasks, schedule, and Focus Rings, then create a clear prioritized plan for today.',
  },
  {
    title: 'Break down a big goal',
    prompt: 'Pick my highest-priority task and break it into 4 actionable sub-tasks I can add right now.',
  },
  {
    title: 'Explain or debug code',
    prompt: 'Explain binary search with clean Python code, time complexity, and a quick example.',
  },
  {
    title: 'Create a study guide note',
    prompt: 'Write a concise, exam-ready summary note on how Pomodoro + spaced repetition work together, and save it as a note.',
  },
];

export default function ZenAIPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Live workspace context for RAG-like prompt grounding
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [notes, setNotes] = useState([]);

  // Settings Modal (Optional BYOK or Free Cloud AI)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState({
    provider: 'auto',
    apiKey: '',
    model: '',
  });

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', xp: 15 });
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Load saved threads and settings
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawThreads = localStorage.getItem(THREADS_KEY);
      if (rawThreads) {
        const parsed = JSON.parse(rawThreads);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setThreads(parsed);
          setActiveThreadId(parsed[0].id);
        }
      }
      const rawSettings = localStorage.getItem(AI_SETTINGS_KEY);
      if (rawSettings) {
        setAiSettings(JSON.parse(rawSettings));
      }
    } catch {
      // ignore storage read errors
    }
  }, []);

  const persistThreads = (nextThreads) => {
    setThreads(nextThreads);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(THREADS_KEY, JSON.stringify(nextThreads.slice(0, 20)));
      } catch {
        // ignore quota errors
      }
    }
  };

  const loadWorkspaceContext = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [tRes, eRes, nRes] = await Promise.all([
        api.getTasks(),
        api.getEvents(),
        api.getNotes(),
      ]);
      if (tRes.success) setTasks(tRes.data);
      if (eRes.success) setEvents(eRes.data);
      if (nRes.success) setNotes(nRes.data);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWorkspaceContext();
  }, [loadWorkspaceContext]);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;
  const messages = activeThread?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const showToast = (message, xp = 15) => {
    setToast({ visible: true, message, xp });
    setTimeout(() => setToast((p) => ({ ...p, visible: false })), 2400);
  };

  const handleNewChat = () => {
    setActiveThreadId(null);
    playPopSound();
  };

  const handleDeleteThread = (id, e) => {
    e.stopPropagation();
    const next = threads.filter((t) => t.id !== id);
    persistThreads(next);
    if (activeThreadId === id) {
      setActiveThreadId(next[0]?.id || null);
    }
  };

  const handleSend = async (customText) => {
    const text = (typeof customText === 'string' ? customText : input).trim();
    if (!text || sending) return;

    if (typeof customText !== 'string') setInput('');
    playPopSound();

    const userMsg = {
      id: 'u-' + Date.now(),
      role: 'user',
      content: text,
    };

    let currentId = activeThreadId;
    let workingThreads = [...threads];

    if (!currentId) {
      currentId = 'chat-' + Date.now();
      const newThread = {
        id: currentId,
        title: text.slice(0, 42) + (text.length > 42 ? '...' : ''),
        updatedAt: new Date().toISOString(),
        messages: [userMsg],
      };
      workingThreads = [newThread, ...workingThreads];
      setActiveThreadId(currentId);
    } else {
      workingThreads = workingThreads.map((t) =>
        t.id === currentId
          ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, userMsg] }
          : t
      );
    }

    persistThreads(workingThreads);
    setSending(true);

    const historyForApi = workingThreads.find((t) => t.id === currentId)?.messages || [userMsg];

    try {
      const res = await api.chatWithAI({
        messages: historyForApi,
        context: {
          userName: user?.name || 'Friend',
          todayDate: new Date().toISOString().split('T')[0],
          tasks,
          events,
          notes,
          focusStats: getFocusStats(),
        },
        settings: aiSettings,
      });

      const assistantMsg = {
        id: 'a-' + Date.now(),
        role: 'assistant',
        content: res?.data?.reply || 'Sorry, I could not generate a response.',
        actions: res?.data?.actions || [],
        appliedActions: [],
        providerUsed: res?.data?.providerUsed || 'zen-cloud-ai',
      };

      const afterThreads = workingThreads.map((t) =>
        t.id === currentId
          ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, assistantMsg] }
          : t
      );
      persistThreads(afterThreads);
    } catch (err) {
      const errMsg = {
        id: 'err-' + Date.now(),
        role: 'assistant',
        content: `I ran into a network issue: ${err.message}. Please try again!`,
        actions: [],
      };
      persistThreads(
        workingThreads.map((t) =>
          t.id === currentId ? { ...t, messages: [...t.messages, errMsg] } : t
        )
      );
    } finally {
      setSending(false);
    }
  };

  const executeSingleAction = async (msgId, actionIdx, action) => {
    const todayISO = new Date().toISOString().split('T')[0];
    try {
      if (action.type === 'create_task') {
        await api.createTask({
          title: action.title || 'New AI Task',
          priority: action.priority || 'Medium',
          dueDate: action.dueDate || todayISO,
          courseCode: action.courseCode || 'Study',
          description: action.description || '',
        });
      } else if (action.type === 'create_event') {
        await api.createEvent({
          title: action.title || 'Scheduled Session',
          date: action.date || todayISO,
          startTime: action.startTime || '10:00',
          endTime: action.endTime || '11:00',
          category: action.category || 'Focus',
          location: action.location || '',
        });
      } else if (action.type === 'create_note') {
        await api.createNote({
          title: action.title || 'AI Study Note',
          content: action.content || '',
          tags: action.tags || ['ZenAI'],
          isPinned: false,
        });
      }

      playSuccessChime();
      showToast('Applied to ZenSpace!', 15);
      loadWorkspaceContext();

      // Mark action applied
      const next = threads.map((t) =>
        t.id === activeThreadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId
                  ? { ...m, appliedActions: [...(m.appliedActions || []), actionIdx] }
                  : m
              ),
            }
          : t
      );
      persistThreads(next);
    } catch (e) {
      alert('Action failed: ' + e.message);
    }
  };

  const executeAllActions = async (msg) => {
    for (let i = 0; i < (msg.actions || []).length; i++) {
      if (!(msg.appliedActions || []).includes(i)) {
        await executeSingleAction(msg.id, i, msg.actions[i]);
      }
    }
  };

  const handleSaveReplyAsNote = async (content) => {
    const titleLine = content.split('\n').find((l) => l.trim()) || 'Zen AI Note';
    const cleanTitle = titleLine.replace(/[#*`]/g, '').trim().slice(0, 60);
    await api.createNote({
      title: cleanTitle || 'Zen AI Insight',
      content,
      tags: ['ZenAI'],
      isPinned: false,
    });
    playSuccessChime();
    showToast('Saved to Study Notes!', 15);
    loadWorkspaceContext();
  };

  const handleCopyReply = (id, content) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(content);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1600);
    }
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(aiSettings));
    }
    setSettingsOpen(false);
    playSuccessChime();
    showToast('AI Engine updated!', 10);
  };

  if (authLoading) return null;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark transition-colors">
      <Navbar onOpenQuickAdd={() => setQuickAddOpen(true)} onDataRefresh={loadWorkspaceContext} />

      {/* MAIN AI WORKSPACE */}
      <div className="flex-1 flex flex-col lg:flex-row h-[calc(100vh-56px)] md:h-screen overflow-hidden pb-16 md:pb-0">
        {/* Chat History Rail (Desktop lg+) */}
        <aside className="hidden lg:flex flex-col w-64 border-r-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/60 dark:bg-surface-dark/60 p-4 space-y-4">
          <button
            onClick={handleNewChat}
            className="btn-duo-green w-full py-2.5 px-3 text-xs uppercase flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Chat</span>
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark px-1 mb-1">
              Recent Chats
            </p>
            {threads.length === 0 ? (
              <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark px-2 py-4">
                No conversations yet.
              </p>
            ) : (
              threads.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setActiveThreadId(t.id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-xs font-semibold transition border-2 ${
                    t.id === activeThreadId
                      ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878] dark:border-[#3c6e26]'
                      : 'border-transparent hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark text-ink-secondary-light dark:text-ink-secondary-dark'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.title}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteThread(t.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-ink-muted-light hover:text-duo-coral transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => setSettingsOpen(true)}
            className="btn-duo-white w-full py-2 px-3 text-xs flex items-center justify-center gap-2"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>AI Engine Settings</span>
          </button>
        </aside>

        {/* Active Conversation Column */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {/* Top Bar */}
          <div className="px-4 sm:px-6 py-3 border-b-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/85 dark:bg-surface-dark/85 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-duo-greenTint dark:bg-duo-greenTintDark flex items-center justify-center border border-[#a5e878] dark:border-[#3c6e26]">
                <Sparkles className="w-4 h-4 text-duo-green" />
              </div>
              <div>
                <h1 className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark leading-tight">
                  Zen AI Assistant
                </h1>
                <p className="text-[11px] font-semibold text-ink-muted-light dark:text-ink-muted-dark">
                  Connected to your {tasks.length} tasks, {events.length} events & {notes.length} notes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleNewChat}
                className="lg:hidden btn-duo-white px-3 py-1.5 text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className="lg:hidden btn-duo-white p-2 rounded-xl"
                aria-label="AI Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-5">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto py-8 space-y-6 text-center">
                <ZenMascot mood="happy" size={80} className="mx-auto animate-wiggle" />
                <div className="space-y-1.5">
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-ink-primary-light dark:text-ink-primary-dark">
                    Ask me anything, {user?.name?.split(' ')[0] || 'friend'}!
                  </h2>
                  <p className="text-sm text-ink-secondary-light dark:text-ink-secondary-dark max-w-md mx-auto">
                    Write code, solve math, brainstorm ideas, or tell me to add tasks, schedule blocks, and save study notes straight into ZenSpace.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      onClick={() => handleSend(item.prompt)}
                      className="card-duo p-4 hover:border-duo-green transition text-left group"
                    >
                      <p className="font-display font-extrabold text-sm text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green">
                        {item.title}
                      </p>
                      <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark line-clamp-2 mt-1">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="shrink-0 mt-1">
                        <ZenMascot size={36} mood="happy" />
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] sm:max-w-[82%] ${
                        msg.role === 'user'
                          ? 'bg-duo-green text-white px-4 py-3 rounded-2xl rounded-br-md border-b-4 border-duo-greenDark font-medium text-sm shadow-xs'
                          : 'card-duo px-4 sm:px-5 py-4 space-y-3'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      ) : (
                        <>
                          <MarkdownMessage content={msg.content} />

                          {/* Interactive Workspace Actions generated by AI */}
                          {msg.actions && msg.actions.length > 0 && (
                            <div className="p-3 rounded-2xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-greenDark dark:text-duo-green">
                                  Suggested Workspace Actions ({msg.actions.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => executeAllActions(msg)}
                                  className="btn-duo-green px-3 py-1 text-[11px] uppercase"
                                >
                                  Apply All
                                </button>
                              </div>

                              <div className="space-y-1.5">
                                {msg.actions.map((act, idx) => {
                                  const isDone = (msg.appliedActions || []).includes(idx);
                                  return (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-subtle-light dark:border-border-subtle-dark text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        {act.type === 'create_task' && <CheckSquare className="w-3.5 h-3.5 text-duo-green shrink-0" />}
                                        {act.type === 'create_event' && <CalendarPlus className="w-3.5 h-3.5 text-duo-blue shrink-0" />}
                                        {act.type === 'create_note' && <BookOpen className="w-3.5 h-3.5 text-duo-teal shrink-0" />}
                                        <span className="font-semibold truncate">{act.title}</span>
                                      </div>

                                      <button
                                        type="button"
                                        disabled={isDone}
                                        onClick={() => executeSingleAction(msg.id, idx, act)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-display font-extrabold shrink-0 transition ${
                                          isDone
                                            ? 'bg-duo-greenTint text-duo-greenDark'
                                            : 'bg-duo-green text-white hover:opacity-90'
                                        }`}
                                      >
                                        {isDone ? '✓ Added' : '+ Add'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Message Utility Footer */}
                          <div className="pt-2 border-t border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between text-[11px] text-ink-muted-light dark:text-ink-muted-dark">
                            <span className="font-mono">{msg.providerUsed || 'zen-cloud-ai'}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCopyReply(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
                              >
                                {copiedMsgId === msg.id ? <Check className="w-3 h-3 text-duo-green" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveReplyAsNote(msg.content)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark text-duo-greenDark dark:text-duo-green font-bold transition"
                              >
                                <BookOpen className="w-3 h-3" />
                                <span>Save to Notes</span>
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="flex items-center gap-3">
                    <ZenMascot size={36} mood="happy" className="animate-wiggle" />
                    <div className="card-duo px-4 py-3 flex items-center gap-2 text-xs font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark">
                      <Loader2 className="w-4 h-4 animate-spin text-duo-green" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Chat Input Dock */}
          <div className="p-3 sm:p-4 border-t-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/90 dark:bg-surface-dark/90">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="max-w-3xl mx-auto flex items-end gap-2"
            >
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask Zen AI anything (English, বাংলা, Banglish, code, planning)..."
                className="flex-1 px-4 py-3 text-sm rounded-2xl bg-canvas-light dark:bg-canvas-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none resize-none max-h-36 text-ink-primary-light dark:text-ink-primary-dark placeholder:text-ink-muted-light"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="btn-duo-green p-3.5 rounded-2xl disabled:opacity-40 shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* AI Settings Modal (Optional BYOK) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="card-duo w-full max-w-md overflow-hidden shadow-2xl animate-pop">
            <div className="px-5 py-3.5 border-b-2 border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between">
              <span className="font-display font-black text-base">AI Engine Settings</span>
              <button onClick={() => setSettingsOpen(false)} className="p-1.5 rounded-xl hover:bg-surface-muted-light">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="p-5 space-y-4 text-xs">
              <p className="text-ink-secondary-light dark:text-ink-secondary-dark leading-relaxed">
                Zen AI works <strong>free out-of-the-box</strong> with Built-in Cloud AI. Power users can also plug in their own OpenAI, Groq, or Gemini API key (stored only in your browser).
              </p>

              <div>
                <label className="block font-display font-extrabold mb-1">Provider</label>
                <select
                  value={aiSettings.provider}
                  onChange={(e) => setAiSettings({ ...aiSettings, provider: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark font-display font-bold outline-none"
                >
                  <option value="auto">Built-in Free Cloud AI (Default)</option>
                  <option value="groq">Groq (Llama 3.3 70B - Super Fast)</option>
                  <option value="gemini">Google Gemini (2.5 Flash)</option>
                  <option value="openai">OpenAI (GPT-4o Mini)</option>
                </select>
              </div>

              {aiSettings.provider !== 'auto' && (
                <div>
                  <label className="block font-display font-extrabold mb-1">Your API Key</label>
                  <input
                    type="password"
                    placeholder="Paste your API key..."
                    value={aiSettings.apiKey}
                    onChange={(e) => setAiSettings({ ...aiSettings, apiKey: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark font-mono outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSettingsOpen(false)} className="btn-duo-white px-4 py-2">
                  Cancel
                </button>
                <button type="submit" className="btn-duo-green px-5 py-2 uppercase">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CelebrationToast visible={toast.visible} message={toast.message} xp={toast.xp} />

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialTab="task"
        onCreated={() => {
          playPopSound();
          loadWorkspaceContext();
        }}
      />
    </div>
  );
}
