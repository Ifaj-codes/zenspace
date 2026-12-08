'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Send, Plus, ArrowUpRight, Loader2, BellRing } from 'lucide-react';
import ZenMascot from './ZenMascot';
import MarkdownMessage from './MarkdownMessage';
import { api, getFocusStats } from '../lib/api';
import { addAlarm } from '../lib/alarms';
import { playSuccessChime } from '../lib/sound';

export default function FocusCoach({
  userName = 'there',
  tasks = [],
  events = [],
  focusMinutes = 25,
  focusGoal = 60,
  onAddMicroTasks,
  onAlarmAdded,
}) {
  const [reply, setReply] = useState(null);
  const [microSteps, setMicroSteps] = useState([]);
  const [alarmConfirm, setAlarmConfirm] = useState('');
  const [prompt, setPrompt] = useState('');
  const [thinking, setThinking] = useState(false);

  const pending = tasks.filter((t) => t.status !== 'completed');

  const askRealAI = async (questionText) => {
    setThinking(true);
    setMicroSteps([]);
    setAlarmConfirm('');
    try {
      let settings = { provider: 'auto' };
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('zenspace_ai_settings_v1');
        if (raw) settings = JSON.parse(raw);
      }

      const res = await api.chatWithAI({
        messages: [{ role: 'user', content: questionText }],
        context: {
          userName,
          todayDate: new Date().toISOString().split('T')[0],
          tasks,
          events,
          focusStats: getFocusStats(),
        },
        settings,
      });

      if (res?.success && res.data?.reply) {
        setReply(res.data.reply);
        if (Array.isArray(res.data.actions) && res.data.actions.length > 0) {
          const steps = res.data.actions
            .filter((a) => a.type === 'create_task' && a.title)
            .map((a) => a.title);
          if (steps.length > 0) setMicroSteps(steps);

          // Automatically execute set_alarm actions right away
          const alarmActs = res.data.actions.filter((a) => a.type === 'set_alarm');
          alarmActs.forEach((a) => {
            const created = addAlarm({
              title: a.title || 'Focus Reminder',
              time: a.time || '',
              minutesFromNow: a.minutesFromNow || 0,
              motivation: a.motivation || '',
            });
            playSuccessChime();
            setAlarmConfirm(`⏰ Alarm set for ${created.displayTime}: ${created.title}`);
            if (onAlarmAdded) onAlarmAdded(created);
          });
        }
      }
    } catch {
      setReply('Network hiccup — ekbar abar try koro!');
    } finally {
      setThinking(false);
    }
  };

  const runPlanMyDay = () => {
    askRealAI(
      'Give me a short, friendly 3-bullet action plan for today based on my tasks and rings.'
    );
  };

  const runBreakDownTask = () => {
    const target = pending.find((t) => t.priority === 'High') || pending[0];
    if (!target) {
      setMicroSteps([]);
      setReply('Add a task first, tarpor ami oitake 3ta choto step-e bhenge dibo!');
      return;
    }
    askRealAI(
      `Break down "${target.title}" into 3 quick tiny steps and emit <zenspace-actions> create_task items.`
    );
  };

  const runMotivateMe = () => {
    askRealAI(
      `Give me a short, energetic motivational pep talk (2 sentences) based on my progress (${focusMinutes}/${focusGoal} focus mins, ${pending.length} pending tasks).`
    );
  };

  const handleAsk = (e) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q || thinking) return;
    setPrompt('');
    askRealAI(q);
  };

  const handleImportSteps = () => {
    if (onAddMicroTasks && microSteps.length > 0) {
      onAddMicroTasks(microSteps);
      setMicroSteps([]);
      setReply('Added those 3 tiny steps! Knock out Step 1 right now.');
    }
  };

  return (
    <div className="card-duo p-5 space-y-3.5 bg-gradient-to-br from-white to-[#f2faf4] dark:from-[#18241d] dark:to-[#13211a] flex flex-col justify-between overflow-hidden">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ZenMascot size={36} mood="happy" className="shrink-0" />
            <div className="min-w-0">
              <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-greenDark dark:text-duo-green flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Zen AI Coach</span>
              </span>
              <h3 className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark truncate">
                Smart Helper & Alarms
              </h3>
            </div>
          </div>

          <Link
            href="/ai"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green text-xs font-display font-extrabold hover:opacity-90 transition shrink-0"
          >
            <span>Full Chat</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 1-Tap AI Chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={thinking}
            onClick={runPlanMyDay}
            className="px-3 py-1.5 rounded-xl bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green text-xs font-display font-extrabold hover:opacity-90 transition disabled:opacity-50"
          >
            Plan my day
          </button>
          <button
            type="button"
            disabled={thinking}
            onClick={runBreakDownTask}
            className="px-3 py-1.5 rounded-xl bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue text-xs font-display font-extrabold hover:opacity-90 transition disabled:opacity-50"
          >
            Break down task
          </button>
          <button
            type="button"
            disabled={thinking}
            onClick={runMotivateMe}
            className="px-3 py-1.5 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-xs font-display font-extrabold hover:opacity-90 transition disabled:opacity-50"
          >
            Motivate me
          </button>
        </div>

        {/* Clean Unclipped Speech Bubble */}
        <div className="p-3.5 rounded-2xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-xs leading-relaxed text-ink-primary-light dark:text-ink-primary-dark max-h-44 overflow-y-auto">
          {thinking ? (
            <div className="flex items-center gap-2 py-2 text-duo-greenDark dark:text-duo-green font-display font-bold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Zen AI chinta kortese...</span>
            </div>
          ) : reply ? (
            <MarkdownMessage content={reply} />
          ) : (
            <p className="text-ink-secondary-light dark:text-ink-secondary-dark font-medium">
              Hey {userName}! Banglish, বাংলা, ba English-e bolo — amar kache alarm set korte bolo, study plan chao, ba{' '}
              <Link href="/ai" className="font-bold text-duo-greenDark dark:text-duo-green underline">
                Full Chat
              </Link>{' '}
              open koro!
            </p>
          )}

          {alarmConfirm && (
            <div className="mt-2.5 p-2 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber font-display font-extrabold text-[11px] flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span>{alarmConfirm}</span>
            </div>
          )}

          {!thinking && microSteps.length > 0 && (
            <div className="mt-3 space-y-1.5 pt-2.5 border-t border-border-subtle-light dark:border-border-subtle-dark">
              {microSteps.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] font-semibold">
                  <span className="w-4 h-4 rounded-full bg-duo-green text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={handleImportSteps}
                className="btn-duo-green mt-2 w-full py-2 px-3 text-[11px] uppercase flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add steps to my tasks</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Ask AI Input */}
      <form onSubmit={handleAsk} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Banglish/English-e jiggesh koro or alarm dao..."
          className="flex-1 min-w-0 px-3.5 py-2 text-xs rounded-xl bg-surface-light dark:bg-surface-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none text-ink-primary-light dark:text-ink-primary-dark"
        />
        <button
          type="submit"
          disabled={!prompt.trim() || thinking}
          className="btn-duo-green p-2.5 rounded-xl disabled:opacity-40 shrink-0"
          aria-label="Ask AI"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
