'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, Plus, ArrowRight, Loader2, Bell } from 'lucide-react';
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

  const askAssistant = async (questionText) => {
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

          const alarmActs = res.data.actions.filter((a) => a.type === 'set_alarm');
          alarmActs.forEach((a) => {
            const created = addAlarm({
              title: a.title || 'Focus Reminder',
              time: a.time || '',
              minutesFromNow: a.minutesFromNow || 0,
              motivation: a.motivation || '',
            });
            playSuccessChime();
            setAlarmConfirm(`Alarm set for ${created.displayTime}: ${created.title}`);
            if (onAlarmAdded) onAlarmAdded(created);
          });
        }
      }
    } catch {
      setReply('Connection hiccup — please try again.');
    } finally {
      setThinking(false);
    }
  };

  const runPlanMyDay = () => {
    askAssistant(
      'Give me a short, practical 3-bullet plan for today based on my tasks and focus goals.'
    );
  };

  const runBreakDownTask = () => {
    const target = pending.find((t) => t.priority === 'High') || pending[0];
    if (!target) {
      setMicroSteps([]);
      setReply('Add a task below first, then I can split it into 3 small steps for you.');
      return;
    }
    askAssistant(
      `Break down "${target.title}" into 3 quick tiny steps and emit <zenspace-actions> create_task items.`
    );
  };

  const runMotivateMe = () => {
    askAssistant(
      `Give me a short, encouraging 2-sentence note based on my progress (${focusMinutes}/${focusGoal} focus mins, ${pending.length} tasks left).`
    );
  };

  const handleAsk = (e) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q || thinking) return;
    setPrompt('');
    askAssistant(q);
  };

  const handleImportSteps = () => {
    if (onAddMicroTasks && microSteps.length > 0) {
      onAddMicroTasks(microSteps);
      setMicroSteps([]);
      setReply('Added those 3 steps to your list. Start with step 1 whenever you are ready.');
    }
  };

  return (
    <div className="card-duo p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
      <div className="space-y-3">
        {/* Crisp 1-line aligned header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircle className="w-[18px] h-[18px] text-duo-greenDark dark:text-duo-green shrink-0" />
            <h3 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark truncate">
              Quick Assistant
            </h3>
          </div>

          <Link
            href="/ai"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green text-xs font-display font-bold hover:opacity-90 transition shrink-0"
          >
            <span>Open chat</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Clean Action Chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={thinking}
            onClick={runPlanMyDay}
            className="px-3 py-1.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark hover:bg-duo-greenTint dark:hover:bg-duo-greenTintDark text-ink-primary-light dark:text-ink-primary-dark text-xs font-display font-bold transition disabled:opacity-50"
          >
            Plan day
          </button>
          <button
            type="button"
            disabled={thinking}
            onClick={runBreakDownTask}
            className="px-3 py-1.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark hover:bg-duo-blueTint dark:hover:bg-[#172e3a] text-ink-primary-light dark:text-ink-primary-dark text-xs font-display font-bold transition disabled:opacity-50"
          >
            Break task
          </button>
          <button
            type="button"
            disabled={thinking}
            onClick={runMotivateMe}
            className="px-3 py-1.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark hover:bg-duo-amberTint dark:hover:bg-[#2f2412] text-ink-primary-light dark:text-ink-primary-dark text-xs font-display font-bold transition disabled:opacity-50"
          >
            Motivate
          </button>
        </div>

        {/* Unclipped Clean Message Box */}
        <div className="p-3.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-xs leading-relaxed text-ink-primary-light dark:text-ink-primary-dark max-h-40 overflow-y-auto">
          {thinking ? (
            <div className="flex items-center gap-2 py-1 text-duo-greenDark dark:text-duo-green font-medium">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Thinking...</span>
            </div>
          ) : reply ? (
            <MarkdownMessage content={reply} />
          ) : (
            <p className="text-ink-secondary-light dark:text-ink-secondary-dark">
              Ask in English, বাংলা, or Banglish — get a study plan, split up a hard task, or set an alarm in seconds.
            </p>
          )}

          {alarmConfirm && (
            <div className="mt-2.5 p-2 rounded-lg bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber font-semibold text-xs flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>{alarmConfirm}</span>
            </div>
          )}

          {!thinking && microSteps.length > 0 && (
            <div className="mt-3 space-y-1.5 pt-2.5 border-t border-border-subtle-light dark:border-border-subtle-dark">
              {microSteps.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <span className="w-4 h-4 rounded-full bg-duo-green text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={handleImportSteps}
                className="btn-duo-green mt-2 w-full h-9 px-3 text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                <span>Add steps to list</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Aligned Input Row */}
      <form onSubmit={handleAsk} className="flex items-center gap-2">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask or set an alarm..."
          className="flex-1 min-w-0 h-10 px-3.5 text-xs rounded-xl bg-canvas-light dark:bg-canvas-dark border border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none text-ink-primary-light dark:text-ink-primary-dark"
        />
        <button
          type="submit"
          disabled={!prompt.trim() || thinking}
          className="btn-duo-green w-10 h-10 flex items-center justify-center disabled:opacity-40 shrink-0"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
