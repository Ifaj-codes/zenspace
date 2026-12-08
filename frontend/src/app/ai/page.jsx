'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api, getFocusStats, saveFocusStats } from '../../lib/api';
import { addAlarm } from '../../lib/alarms';
import { playPopSound, playSuccessChime } from '../../lib/sound';
import Navbar from '../../components/Navbar';
import ZenMascot from '../../components/ZenMascot';
import MarkdownMessage from '../../components/MarkdownMessage';
import CelebrationToast from '../../components/CelebrationToast';
import QuickAddModal from '../../components/QuickAddModal';
import {
  MessageCircle,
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
  Globe,
  Brain,
  Zap,
  Users,
  Paperclip,
  Mic,
  MicOff,
  Volume2,
  Square,
  RotateCcw,
  Download,
  Wand2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Database,
  FileText,
  Image as ImageIcon,
  Wrench,
} from 'lucide-react';

const THREADS_KEY = 'zenspace_ai_threads_v1';
const AI_SETTINGS_KEY = 'zenspace_ai_settings_v1';
const AI_MEMORY_KEY = 'zenspace_ai_memory_v1';

const MODES = [
  { id: 'fast', label: 'Fast', icon: Zap, desc: 'Instant sharp answers' },
  { id: 'think', label: 'Deep Think', icon: Brain, desc: 'Step-by-step reasoning' },
  { id: 'search', label: 'Web Search', icon: Globe, desc: 'Live web + citations' },
  { id: 'council', label: '3-AI Council', icon: Users, desc: '3 experts debate & synthesize' },
];

const STARTER_PROMPTS = [
  {
    title: 'Interactive HTML Widget (Live Artifact)',
    mode: 'fast',
    prompt: 'Create a beautiful self-contained HTML+JS interactive scientific calculator / physics simulator so I can test it in Live Preview.',
  },
  {
    title: 'Live Web Research + Citations',
    mode: 'search',
    prompt: 'Search the web for the key differences between WebSockets, Server-Sent Events (SSE), and Long Polling with a comparison table.',
  },
  {
    title: '3-Expert Council Debate',
    mode: 'council',
    prompt: 'I want to finish a tough semester project in 5 days without burning out. Have the 3-AI Council plan the optimal strategy and add my top tasks.',
  },
  {
    title: 'Solve Exact Math & Explain',
    mode: 'think',
    prompt: 'Calculate sqrt(144) + (25 * 4) / 2 and explain how time complexity O(n log n) compares to O(n^2) with Python examples.',
  },
];

export default function ZenAIPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('fast');
  const [autoRunActions, setAutoRunActions] = useState(false);

  // Streaming & Status
  const [sending, setSending] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [enhancing, setEnhancing] = useState(false);
  const abortRef = useRef(null);

  // Attachments (Files & Images)
  const [attachedFiles, setAttachedFiles] = useState([]); // { name, content, isImage, dataUrl }
  const fileInputRef = useRef(null);

  // Voice Input & Speech Output
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const recognitionRef = useRef(null);

  // Live workspace context
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [notes, setNotes] = useState([]);

  // Cross-chat Memory Vault
  const [memories, setMemories] = useState([]);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [newMemoryText, setNewMemoryText] = useState('');

  // Settings Modal (Optional BYOK)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState({
    provider: 'auto',
    apiKey: '',
    model: '',
  });

  const [expandedCouncils, setExpandedCouncils] = useState({});
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', xp: 15 });
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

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
      if (rawSettings) setAiSettings(JSON.parse(rawSettings));

      const rawMem = localStorage.getItem(AI_MEMORY_KEY);
      if (rawMem) setMemories(JSON.parse(rawMem));
    } catch {
      // ignore
    }
  }, []);

  const persistThreads = (nextThreads) => {
    setThreads(nextThreads);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(THREADS_KEY, JSON.stringify(nextThreads.slice(0, 25)));
      } catch {
        // ignore
      }
    }
  };

  const persistMemories = (nextMem) => {
    setMemories(nextMem);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(AI_MEMORY_KEY, JSON.stringify(nextMem.slice(0, 30)));
      } catch {
        // ignore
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
  }, [messages.length, sending, liveStatus]);

  const showToast = (message, xp = 15) => {
    setToast({ visible: true, message, xp });
    setTimeout(() => setToast((p) => ({ ...p, visible: false })), 2400);
  };

  // Workspace Action Executor (Full CRUD + Memory + Timer + Rings)
  const executeSingleAction = async (msgId, actionIdx, action, currentThreadsSnapshot) => {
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
      } else if (action.type === 'complete_task') {
        const q = (action.titleMatch || action.title || '').toLowerCase();
        const match = tasks.find((t) => t.title.toLowerCase().includes(q) && t.status !== 'completed');
        if (match) await api.toggleTask(match._id);
      } else if (action.type === 'delete_task') {
        const q = (action.titleMatch || action.title || '').toLowerCase();
        const match = tasks.find((t) => t.title.toLowerCase().includes(q));
        if (match) await api.deleteTask(match._id);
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
      } else if (action.type === 'update_ring_goals') {
        saveFocusStats({
          ...(action.dailyTaskGoal ? { dailyTaskGoal: Number(action.dailyTaskGoal) } : {}),
          ...(action.dailyFocusGoal ? { dailyFocusGoal: Number(action.dailyFocusGoal) } : {}),
        });
      } else if (action.type === 'start_focus_timer') {
        const mins = Number(action.minutes) || 25;
        const stats = getFocusStats();
        saveFocusStats({ focusMinutesToday: stats.focusMinutesToday + mins });
      } else if (action.type === 'set_alarm') {
        addAlarm({
          title: action.title || 'Focus Alarm',
          time: action.time || '',
          minutesFromNow: action.minutesFromNow || 0,
          motivation: action.motivation || '',
        });
      } else if (action.type === 'save_memory' && action.fact) {
        if (!memories.includes(action.fact)) {
          persistMemories([action.fact, ...memories]);
        }
      }

      playSuccessChime();
      showToast('Executed in ZenSpace!', 15);
      loadWorkspaceContext();

      const sourceList = currentThreadsSnapshot || threads;
      const next = sourceList.map((t) =>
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

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setAttachedFiles((prev) => [
            ...prev,
            { name: file.name, isImage: true, dataUrl: reader.result, content: '' },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '').slice(0, 14000);
          setAttachedFiles((prev) => [
            ...prev,
            { name: file.name, isImage: false, content: text, dataUrl: '' },
          ]);
        };
        reader.readAsText(file);
      }
    });
    e.target.value = '';
  };

  const toggleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice recognition is supported in Chrome, Edge, and Safari.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join('');
      setInput(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const toggleSpeakMessage = (msgId, text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/```[\s\S]*?```/g, ' code block ').replace(/[#*`>]/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText.slice(0, 1200));
    utter.onend = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const handleEnhancePrompt = async () => {
    const raw = input.trim();
    if (!raw || enhancing || sending) return;
    setEnhancing(true);
    playPopSound();
    try {
      const res = await api.chatWithAI({
        mode: 'fast',
        messages: [
          {
            role: 'user',
            content: `Rewrite this short user prompt into a crisp, detailed, high-leverage prompt (keep it 2-4 sentences, return ONLY the improved prompt text, nothing else):\n"${raw}"`,
          },
        ],
        settings: aiSettings,
      });
      if (res?.data?.reply) {
        setInput(res.data.reply.replace(/^["']|["']$/g, '').trim());
      }
    } catch {
      // ignore silently
    } finally {
      setEnhancing(false);
    }
  };

  const handleStopGenerating = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setSending(false);
    setLiveStatus('');
  };

  const handleSend = async (customText, overrideMode) => {
    const baseText = (typeof customText === 'string' ? customText : input).trim();
    if ((!baseText && attachedFiles.length === 0) || sending) return;

    const activeMode = overrideMode || mode;
    if (overrideMode) setMode(overrideMode);
    if (typeof customText !== 'string') setInput('');
    playPopSound();

    // Merge attached text files cleanly into user prompt
    const textAttachments = attachedFiles
      .filter((f) => !f.isImage && f.content)
      .map((f) => `\n\n--- Attached File: ${f.name} ---\n\`\`\`\n${f.content}\n\`\`\``)
      .join('');
    const imageUrls = attachedFiles.filter((f) => f.isImage && f.dataUrl).map((f) => f.dataUrl);
    const displayFiles = attachedFiles.map((f) => f.name);
    setAttachedFiles([]);

    const finalPrompt = (baseText || 'Analyze the attached file(s).') + textAttachments;

    const userMsg = {
      id: 'u-' + Date.now(),
      role: 'user',
      content: finalPrompt,
      displayText: baseText || `Attached: ${displayFiles.join(', ')}`,
      files: displayFiles,
      images: imageUrls,
    };

    const assistantId = 'a-' + (Date.now() + 1);
    const placeholderAssistant = {
      id: assistantId,
      role: 'assistant',
      content: '',
      actions: [],
      appliedActions: [],
      sources: [],
      toolsUsed: [],
      councilOpinions: [],
    };

    let currentId = activeThreadId;
    let workingThreads = [...threads];

    if (!currentId) {
      currentId = 'chat-' + Date.now();
      const titleSource = baseText || displayFiles[0] || 'New Chat';
      const newThread = {
        id: currentId,
        title: titleSource.slice(0, 40) + (titleSource.length > 40 ? '...' : ''),
        updatedAt: new Date().toISOString(),
        messages: [userMsg, placeholderAssistant],
      };
      workingThreads = [newThread, ...workingThreads];
      setActiveThreadId(currentId);
    } else {
      workingThreads = workingThreads.map((t) =>
        t.id === currentId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              messages: [...t.messages, userMsg, placeholderAssistant],
            }
          : t
      );
    }

    persistThreads(workingThreads);
    setSending(true);
    setLiveStatus('Connecting...');

    const historyForApi =
      workingThreads
        .find((t) => t.id === currentId)
        ?.messages.filter((m) => m.id !== assistantId) || [userMsg];

    const controller = new AbortController();
    abortRef.current = controller;

    let latestContent = '';
    let latestMeta = {};

    const updateAssistantInThreads = (updater) => {
      workingThreads = workingThreads.map((t) =>
        t.id === currentId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              messages: t.messages.map((m) => (m.id === assistantId ? updater(m) : m)),
            }
          : t
      );
      persistThreads(workingThreads);
    };

    try {
      await api.streamChatWithAI(
        {
          messages: historyForApi,
          mode: activeMode,
          memories,
          context: {
            userName: user?.name || 'Friend',
            todayDate: new Date().toISOString().split('T')[0],
            tasks,
            events,
            notes,
            focusStats: getFocusStats(),
          },
          settings: aiSettings,
        },
        {
          signal: controller.signal,
          onStatus: (status) => setLiveStatus(status),
          onMeta: (meta) => {
            latestMeta = meta;
            updateAssistantInThreads((m) => ({
              ...m,
              actions: meta.actions || [],
              sources: meta.sources || [],
              toolsUsed: meta.toolsUsed || [],
              councilOpinions: meta.councilOpinions || [],
              providerUsed: meta.providerUsed,
              modeUsed: meta.modeUsed,
            }));
          },
          onToken: (token) => {
            latestContent += token;
            setLiveStatus('');
            updateAssistantInThreads((m) => ({ ...m, content: latestContent }));
          },
          onError: (errMsg) => {
            updateAssistantInThreads((m) => ({
              ...m,
              content: m.content || `Error: ${errMsg}`,
            }));
          },
        }
      );

      // Auto-save any memory actions automatically, and auto-run all if Auto-Run toggle is ON
      const generatedActions = latestMeta.actions || [];
      if (generatedActions.length > 0) {
        const latestMsgObj = workingThreads
          .find((t) => t.id === currentId)
          ?.messages.find((m) => m.id === assistantId);

        if (autoRunActions && latestMsgObj) {
          for (let i = 0; i < generatedActions.length; i++) {
            await executeSingleAction(assistantId, i, generatedActions[i], workingThreads);
          }
        } else {
          // Always persist save_memory silently so Zen AI remembers user facts
          for (let i = 0; i < generatedActions.length; i++) {
            if (generatedActions[i].type === 'save_memory' && generatedActions[i].fact) {
              const fact = generatedActions[i].fact;
              if (!memories.includes(fact)) {
                persistMemories([fact, ...memories]);
              }
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        updateAssistantInThreads((m) => ({
          ...m,
          content: m.content || `Network error: ${err.message}. Please try again!`,
        }));
      }
    } finally {
      setSending(false);
      setLiveStatus('');
      abortRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (!activeThread || sending) return;
    const lastUser = [...activeThread.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const trimmed = activeThread.messages.slice(0, -1);
    const updated = threads.map((t) => (t.id === activeThreadId ? { ...t, messages: trimmed } : t));
    persistThreads(updated);
    handleSend(lastUser.displayText || lastUser.content);
  };

  const handleExportMarkdown = () => {
    if (!activeThread) return;
    const md = activeThread.messages
      .map((m) => `## ${m.role === 'user' ? 'User' : 'Assistant'}\n\n${m.displayText || m.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zen-ai-chat-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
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

      {/* MAIN AI STUDIO */}
      <div className="flex-1 flex flex-col lg:flex-row h-[calc(100vh-56px)] md:h-screen overflow-hidden pb-16 md:pb-0">
        {/* Chat History Rail (Desktop lg+) */}
        <aside className="hidden lg:flex flex-col w-64 border-r-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/60 dark:bg-surface-dark/60 p-4 space-y-3">
          <button
            onClick={handleNewChat}
            className="btn-duo-green w-full py-2.5 px-3 text-xs uppercase flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Chat</span>
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark px-1 mb-1">
              Conversations
            </p>
            {threads.length === 0 ? (
              <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark px-2 py-4">
                Start a new conversation.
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

          <div className="space-y-2 pt-2 border-t-2 border-border-subtle-light dark:border-border-subtle-dark">
            <button
              onClick={() => setMemoryOpen(true)}
              className="btn-duo-white w-full py-2 px-3 text-xs flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-duo-blue" />
                <span>Memory Vault</span>
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue">
                {memories.length}
              </span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="btn-duo-white w-full py-2 px-3 text-xs flex items-center justify-center gap-2"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>AI Engine Settings</span>
            </button>
          </div>
        </aside>

        {/* Active Conversation Column */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {/* Top Bar */}
          <div className="px-4 sm:px-6 py-3 border-b-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/85 dark:bg-surface-dark/85 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-duo-greenTint dark:bg-duo-greenTintDark flex items-center justify-center border border-[#b7ea96] dark:border-[#3c6e26]">
                <MessageCircle className="w-4 h-4 text-duo-greenDark dark:text-duo-green" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark leading-tight">
                  ZenSpace Assistant
                </h1>
                <p className="text-[11px] font-medium text-ink-muted-light dark:text-ink-muted-dark">
                  Web search, file reader, alarms, and workspace actions
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoRunActions(!autoRunActions)}
                title="Automatically execute workspace actions suggested by AI"
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold border-2 transition ${
                  autoRunActions
                    ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878]'
                    : 'bg-surface-muted-light dark:bg-surface-muted-dark border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark'
                }`}
              >
                Auto-Run: {autoRunActions ? 'ON' : 'OFF'}
              </button>

              {activeThread && (
                <button
                  onClick={handleExportMarkdown}
                  title="Export chat as Markdown"
                  className="btn-duo-white p-2 rounded-xl"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                onClick={() => setMemoryOpen(true)}
                className="lg:hidden btn-duo-white p-2 rounded-xl"
                title="Memory Vault"
              >
                <Database className="w-3.5 h-3.5 text-duo-blue" />
              </button>

              <button
                onClick={handleNewChat}
                className="lg:hidden btn-duo-white px-2.5 py-1.5 text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>

              <button
                onClick={() => setSettingsOpen(true)}
                className="lg:hidden btn-duo-white p-2 rounded-xl"
                aria-label="AI Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-5">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto py-6 space-y-6 text-center">
                <ZenMascot mood="happy" size={82} className="mx-auto animate-wiggle" />
                <div className="space-y-1.5">
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-ink-primary-light dark:text-ink-primary-dark">
                    How can I help today?
                  </h2>
                  <p className="text-sm text-ink-secondary-light dark:text-ink-secondary-dark max-w-lg mx-auto">
                    Ask a question, search the web, upload code or notes, or tell me to set alarms and organize your tasks.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      onClick={() => handleSend(item.prompt, item.mode)}
                      className="card-duo p-4 hover:border-duo-green transition text-left group"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="font-display font-extrabold text-sm text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green">
                          {item.title}
                        </p>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface-muted-light dark:bg-surface-muted-dark text-ink-muted-light">
                          {item.mode}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark line-clamp-2">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-5">
                {messages.map((msg, msgIndex) => {
                  const isLastAssistant =
                    msg.role === 'assistant' && msgIndex === messages.length - 1;
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="shrink-0 mt-1">
                          <ZenMascot
                            size={36}
                            mood="happy"
                            className={sending && isLastAssistant ? 'animate-wiggle' : ''}
                          />
                        </div>
                      )}

                      <div
                        className={`max-w-[90%] sm:max-w-[84%] ${
                          msg.role === 'user'
                            ? 'bg-duo-green text-white px-4 py-3 rounded-2xl rounded-br-md border-b-4 border-duo-greenDark font-medium text-sm shadow-xs space-y-2'
                            : 'card-duo px-4 sm:px-5 py-4 space-y-3'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <>
                            {Array.isArray(msg.images) && msg.images.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {msg.images.map((src, i) => (
                                  <img
                                    key={i}
                                    src={src}
                                    alt="Uploaded"
                                    className="w-24 h-24 object-cover rounded-xl border-2 border-white/40"
                                  />
                                ))}
                              </div>
                            )}
                            {Array.isArray(msg.files) && msg.files.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {msg.files.map((fname, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/15 text-[11px] font-mono"
                                  >
                                    <Paperclip className="w-3 h-3" />
                                    <span>{fname}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="whitespace-pre-wrap leading-relaxed">
                              {msg.displayText || msg.content}
                            </p>
                          </>
                        ) : (
                          <>
                            {/* Tools Used Badges */}
                            {Array.isArray(msg.toolsUsed) && msg.toolsUsed.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {msg.toolsUsed.map((tool) => (
                                  <span
                                    key={tool}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue"
                                  >
                                    <Wrench className="w-2.5 h-2.5" />
                                    <span>{tool.replace(/_/g, ' ')}</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Live Status while streaming initial pipeline */}
                            {sending && isLastAssistant && liveStatus && !msg.content && (
                              <div className="flex items-center gap-2 py-2 text-xs font-display font-bold text-duo-greenDark dark:text-duo-green">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{liveStatus}</span>
                              </div>
                            )}

                            {msg.content && <MarkdownMessage content={msg.content} />}

                            {/* 3-AI Council Debate Accordion */}
                            {Array.isArray(msg.councilOpinions) && msg.councilOpinions.length > 0 && (
                              <div className="rounded-2xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-muted-light/60 dark:bg-surface-muted-dark/60 overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCouncils((p) => ({ ...p, [msg.id]: !p[msg.id] }))
                                  }
                                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-display font-extrabold text-ink-primary-light dark:text-ink-primary-dark"
                                >
                                  <span className="flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-duo-green" />
                                    View 3-Expert Council Debate
                                  </span>
                                  {expandedCouncils[msg.id] ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </button>
                                {expandedCouncils[msg.id] && (
                                  <div className="px-3.5 pb-3.5 space-y-2.5 border-t border-border-subtle-light dark:border-border-subtle-dark pt-2.5">
                                    {msg.councilOpinions.map((op) => (
                                      <div
                                        key={op.expert}
                                        className="p-2.5 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-subtle-light dark:border-border-subtle-dark text-xs space-y-1"
                                      >
                                        <span className="font-display font-black text-duo-greenDark dark:text-duo-green">
                                          {op.expert}
                                        </span>
                                        <p className="text-ink-secondary-light dark:text-ink-secondary-dark whitespace-pre-line">
                                          {op.opinion}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Live Web Sources */}
                            {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <p className="text-[10px] font-display font-extrabold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                                  Verified Sources ({msg.sources.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {msg.sources.map((src, i) => (
                                    <a
                                      key={i}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-[11px] font-semibold text-duo-blueDark dark:text-duo-blue hover:border-duo-blue transition max-w-[230px]"
                                    >
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                      <span className="truncate">{src.title}</span>
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Interactive Workspace Actions */}
                            {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                              <div className="p-3 rounded-2xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-greenDark dark:text-duo-green">
                                    Workspace Actions ({msg.actions.length})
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
                                          <CheckSquare className="w-3.5 h-3.5 text-duo-green shrink-0" />
                                          <span className="font-semibold truncate">
                                            {act.title || act.fact || act.titleMatch || act.type}
                                          </span>
                                          <span className="text-[10px] font-mono text-ink-muted-light shrink-0">
                                            {act.type}
                                          </span>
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
                                          {isDone ? '✓ Done' : '+ Run'}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Utility Footer */}
                            {msg.content && (
                              <div className="pt-2 border-t border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between flex-wrap gap-2 text-[11px] text-ink-muted-light dark:text-ink-muted-dark">
                                <span className="font-mono">
                                  {msg.providerUsed || 'zen-ultra-cloud'} · {msg.modeUsed || mode}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleSpeakMessage(msg.id, msg.content)}
                                    title="Read aloud"
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition ${
                                      speakingMsgId === msg.id ? 'text-duo-green font-bold' : ''
                                    }`}
                                  >
                                    <Volume2 className="w-3 h-3" />
                                    <span>{speakingMsgId === msg.id ? 'Stop' : 'Speak'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyReply(msg.id, msg.content)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
                                  >
                                    {copiedMsgId === msg.id ? (
                                      <Check className="w-3 h-3 text-duo-green" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                                  </button>

                                  {isLastAssistant && !sending && (
                                    <button
                                      type="button"
                                      onClick={handleRegenerate}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Retry</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleSaveReplyAsNote(msg.content)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark text-duo-greenDark dark:text-duo-green font-bold transition"
                                  >
                                    <BookOpen className="w-3 h-3" />
                                    <span>Save Note</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Power Mode Selector + Multimodal Input Dock */}
          <div className="p-3 sm:p-4 border-t-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/95 dark:bg-surface-dark/95 space-y-2.5">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 flex-wrap">
              {/* 4 Intelligence Mode Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      title={m.desc}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-display font-extrabold transition shrink-0 border-2 ${
                        active
                          ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878] dark:border-[#3c6e26]'
                          : 'bg-surface-muted-light dark:bg-surface-muted-dark border-transparent text-ink-secondary-light dark:text-ink-secondary-dark hover:border-border-subtle-light'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Magic Prompt Enhancer */}
              <button
                type="button"
                disabled={!input.trim() || enhancing || sending}
                onClick={handleEnhancePrompt}
                title="Upgrade your rough prompt into a structured super-prompt"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-[11px] font-display font-extrabold disabled:opacity-40 hover:opacity-90 transition"
              >
                <Wand2 className={`w-3 h-3 ${enhancing ? 'animate-spin' : ''}`} />
                <span>{enhancing ? 'Enhancing...' : 'Enhance Prompt'}</span>
              </button>
            </div>

            {/* Attached File Chips */}
            {attachedFiles.length > 0 && (
              <div className="max-w-3xl mx-auto flex flex-wrap gap-2">
                {attachedFiles.map((f, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate max-w-[160px]">
                      {f.isImage ? <ImageIcon className="w-3.5 h-3.5 shrink-0" /> : <FileText className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{f.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="hover:text-duo-coral"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="max-w-3xl mx-auto flex items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.js,.ts,.jsx,.tsx,.py,.cpp,.c,.java,.json,.csv,.html,.css,image/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach code, text file, or image"
                className="btn-duo-white p-3 rounded-2xl shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                title={listening ? 'Stop listening' : 'Speak your prompt'}
                className={`p-3 rounded-2xl border-2 border-b-4 shrink-0 transition ${
                  listening
                    ? 'bg-duo-coral text-white border-duo-coralDark animate-pulse'
                    : 'btn-duo-white'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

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
                placeholder={
                  listening
                    ? 'Listening... speak now'
                    : 'Ask anything, paste a URL, upload code, or command your workspace...'
                }
                className="flex-1 px-4 py-3 text-sm rounded-2xl bg-canvas-light dark:bg-canvas-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none resize-none max-h-36 text-ink-primary-light dark:text-ink-primary-dark placeholder:text-ink-muted-light"
              />

              {sending ? (
                <button
                  type="button"
                  onClick={handleStopGenerating}
                  title="Stop generating"
                  className="bg-duo-coral hover:opacity-90 text-white p-3.5 rounded-2xl border-b-4 border-duo-coralDark shrink-0"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && attachedFiles.length === 0}
                  className="btn-duo-green p-3.5 rounded-2xl disabled:opacity-40 shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Persistent Cross-Chat Memory Vault Modal */}
      {memoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="card-duo w-full max-w-md overflow-hidden shadow-2xl animate-pop">
            <div className="px-5 py-3.5 border-b-2 border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between">
              <span className="font-display font-black text-base flex items-center gap-2">
                <Database className="w-4 h-4 text-duo-blue" />
                Zen Memory Vault
              </span>
              <button onClick={() => setMemoryOpen(false)} className="p-1.5 rounded-xl hover:bg-surface-muted-light">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-ink-secondary-light dark:text-ink-secondary-dark leading-relaxed">
                Zen AI remembers these facts & preferences across <strong>every conversation</strong>. Tell Zen AI <em>&quot;Remember I prefer Python...&quot;</em> or add facts manually below.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMemoryText.trim()) return;
                  persistMemories([newMemoryText.trim(), ...memories]);
                  setNewMemoryText('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  placeholder="Add a preference or goal to remember..."
                  value={newMemoryText}
                  onChange={(e) => setNewMemoryText(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark outline-none focus:border-duo-green"
                />
                <button type="submit" className="btn-duo-green px-3.5 py-2 uppercase">
                  Add
                </button>
              </form>

              <div className="max-h-56 overflow-y-auto space-y-2">
                {memories.length === 0 ? (
                  <p className="text-center text-ink-muted-light py-4">No memories saved yet.</p>
                ) : (
                  memories.map((mem, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark"
                    >
                      <span className="font-medium leading-snug">{mem}</span>
                      <button
                        onClick={() => persistMemories(memories.filter((_, i) => i !== idx))}
                        className="text-ink-muted-light hover:text-duo-coral shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Engine Settings Modal (Optional BYOK) */}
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
                <strong>Built-in Free Cloud AI</strong> works automatically with zero API key. Add a free Gemini, Groq, or OpenAI key anytime for Image Vision or even faster inference (saved locally in your browser).
              </p>

              <div>
                <label className="block font-display font-extrabold mb-1">Provider</label>
                <select
                  value={aiSettings.provider}
                  onChange={(e) => setAiSettings({ ...aiSettings, provider: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark font-display font-bold outline-none"
                >
                  <option value="auto">Built-in Free Cloud AI (Default)</option>
                  <option value="gemini">Google Gemini 2.5 Flash (Supports Image Vision)</option>
                  <option value="openai">OpenAI GPT-4o Mini (Supports Image Vision)</option>
                  <option value="groq">Groq Llama 3.3 70B (Ultra-Fast)</option>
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
