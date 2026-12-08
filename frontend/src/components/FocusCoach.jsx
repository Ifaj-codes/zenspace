'use client';

import React, { useState } from 'react';
import { Sparkles, Send, Plus, Wand2 } from 'lucide-react';
import ZenMascot from './ZenMascot';

export default function FocusCoach({
  userName = 'there',
  tasks = [],
  events = [],
  focusMinutes = 25,
  focusGoal = 60,
  onAddMicroTasks,
}) {
  const [reply, setReply] = useState(null);
  const [microSteps, setMicroSteps] = useState([]);
  const [prompt, setPrompt] = useState('');

  const pending = tasks.filter((t) => t.status !== 'completed');
  const completed = tasks.filter((t) => t.status === 'completed');
  const todayStr = new Date().toISOString().split('T')[0];
  const todayEvents = events.filter((e) => e.date === todayStr);

  const runPlanMyDay = () => {
    setMicroSteps([]);
    if (pending.length === 0) {
      setReply(
        `Awesome work, ${userName}! Your task list is empty. Add one small goal for tomorrow or log a 15-min reading sprint to close your blue Focus Ring.`
      );
      return;
    }

    const sorted = [...pending].sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
    });
    const top = sorted.slice(0, 3);
    const eventNote =
      todayEvents.length > 0
        ? `You have ${todayEvents.length} scheduled block${todayEvents.length > 1 ? 's' : ''} today (next: "${todayEvents[0].title}" at ${todayEvents[0].startTime}).`
        : 'Your calendar is open today—perfect for deep work.';

    setReply(
      `Here's your fastest win plan:\n1) Start with "${top[0].title}" (${top[0].priority}) using a 25-min Focus Sprint.\n${
        top[1] ? `2) Next up: "${top[1].title}".\n` : ''
      }${top[2] ? `3) Bonus win: "${top[2].title}".\n` : ''}${eventNote}`
    );
  };

  const runBreakDownTask = () => {
    const target = pending.find((t) => t.priority === 'High') || pending[0];
    if (!target) {
      setMicroSteps([]);
      setReply('Add a task first, and I will break it into effortless 2-minute tiny steps!');
      return;
    }

    const generated = [
      `Open workspace & outline first 2 mins of: ${target.title}`,
      `15-min deep sprint on core part of: ${target.title}`,
      `Final 5-min polish & review: ${target.title}`,
    ];
    setMicroSteps(generated);
    setReply(
      `Tiny Habits Breakdown for "${target.title}": Shrink the start friction so it feels effortless!`
    );
  };

  const runReadinessCheck = () => {
    setMicroSteps([]);
    const remainingFocus = Math.max(0, focusGoal - focusMinutes);
    const focusMsg =
      remainingFocus === 0
        ? `Your Focus Ring is 100% closed (${focusMinutes}m logged)!`
        : `You're ${remainingFocus} mins away from closing today's Focus Ring—just one quick sprint!`;

    setReply(
      `Daily Telemetry Check: ${completed.length} task${completed.length === 1 ? '' : 's'} done and ${pending.length} left. ${focusMsg}`
    );
  };

  const handleAsk = (e) => {
    e.preventDefault();
    const q = prompt.trim().toLowerCase();
    if (!q) return;
    setPrompt('');

    if (q.includes('break') || q.includes('split') || q.includes('step') || q.includes('hard') || q.includes('overwhelm')) {
      runBreakDownTask();
      return;
    }
    if (q.includes('ring') || q.includes('ready') || q.includes('status') || q.includes('how')) {
      runReadinessCheck();
      return;
    }
    runPlanMyDay();
  };

  const handleImportSteps = () => {
    if (onAddMicroTasks && microSteps.length > 0) {
      onAddMicroTasks(microSteps);
      setMicroSteps([]);
      setReply('Added those 3 tiny steps to your quest list! Knock out Step 1 right now.');
    }
  };

  return (
    <div className="card-duo p-5 space-y-3.5 bg-gradient-to-br from-white to-[#f2faf4] dark:from-[#18241d] dark:to-[#13211a]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <ZenMascot size={36} mood="happy" />
          <div>
            <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-greenDark dark:text-duo-green flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Zen Coach Helper
            </span>
            <h3 className="font-display font-black text-sm text-ink-primary-light dark:text-ink-primary-dark">
              Smart Daily Guidance
            </h3>
          </div>
        </div>
      </div>

      {/* 1-Tap Coaching Chips */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={runPlanMyDay}
          className="px-3 py-1.5 rounded-xl bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green text-xs font-display font-extrabold hover:opacity-90 transition"
        >
          Plan my day
        </button>
        <button
          type="button"
          onClick={runBreakDownTask}
          className="px-3 py-1.5 rounded-xl bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue text-xs font-display font-extrabold hover:opacity-90 transition"
        >
          Break down a task
        </button>
        <button
          type="button"
          onClick={runReadinessCheck}
          className="px-3 py-1.5 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-xs font-display font-extrabold hover:opacity-90 transition"
        >
          Check rings
        </button>
      </div>

      {/* Coach Speech Bubble */}
      <div className="p-3.5 rounded-2xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-xs leading-relaxed text-ink-primary-light dark:text-ink-primary-dark whitespace-pre-line">
        {reply ||
          `Hey ${userName}! Tap a quick helper above or ask me what to tackle next. I analyze your live tasks, schedule, and activity rings.`}

        {microSteps.length > 0 && (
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
              <span>Add these 3 tiny steps to my tasks</span>
            </button>
          </div>
        )}
      </div>

      {/* Ask Coach Input */}
      <form onSubmit={handleAsk} className="flex items-center gap-2">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask coach: 'What should I do next?'"
          className="flex-1 px-3 py-2 text-xs rounded-xl bg-surface-light dark:bg-surface-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none text-ink-primary-light dark:text-ink-primary-dark"
        />
        <button
          type="submit"
          disabled={!prompt.trim()}
          className="btn-duo-green p-2 rounded-xl disabled:opacity-40"
          aria-label="Ask coach"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
