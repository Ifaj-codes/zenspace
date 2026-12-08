'use client';

import React, { useState } from 'react';
import { SlidersHorizontal, CheckCircle2, Timer, BookOpen } from 'lucide-react';

export default function ActivityRings({
  tasksCompleted = 0,
  taskGoal = 4,
  focusMinutes = 25,
  focusGoal = 60,
  notesCount = 0,
  notesGoal = 2,
  onUpdateGoals,
}) {
  const [editingGoals, setEditingGoals] = useState(false);
  const [tGoal, setTGoal] = useState(taskGoal);
  const [fGoal, setFGoal] = useState(focusGoal);

  const calcPct = (val, goal) => Math.min(100, Math.round((val / Math.max(1, goal)) * 100));

  const taskPct = calcPct(tasksCompleted, taskGoal);
  const focusPct = calcPct(focusMinutes, focusGoal);
  const rhythmPct = calcPct(notesCount + (tasksCompleted > 0 ? 1 : 0), Math.max(2, notesGoal + 1));

  // SVG Ring Geometry (center 70,70)
  const rings = [
    {
      radius: 56,
      stroke: 10,
      pct: taskPct,
      color: '#58cc02',
      track: 'rgba(88, 204, 2, 0.16)',
      label: 'Tasks',
      valueText: `${tasksCompleted}/${taskGoal}`,
    },
    {
      radius: 42,
      stroke: 10,
      pct: focusPct,
      color: '#1cb0f6',
      track: 'rgba(28, 176, 246, 0.16)',
      label: 'Focus',
      valueText: `${focusMinutes}/${focusGoal}m`,
    },
    {
      radius: 28,
      stroke: 10,
      pct: rhythmPct,
      color: '#ff9600',
      track: 'rgba(255, 150, 0, 0.18)',
      label: 'Rhythm',
      valueText: `${rhythmPct}%`,
    },
  ];

  const handleSave = (e) => {
    e.preventDefault();
    if (onUpdateGoals) {
      onUpdateGoals({
        dailyTaskGoal: Math.max(1, Number(tGoal) || 4),
        dailyFocusGoal: Math.max(10, Number(fGoal) || 60),
      });
    }
    setEditingGoals(false);
  };

  return (
    <div className="card-duo p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
            Daily Activity Rings
          </span>
          <h3 className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark">
            Close Your Rings
          </h3>
        </div>

        <button
          type="button"
          onClick={() => {
            setTGoal(taskGoal);
            setFGoal(focusGoal);
            setEditingGoals(!editingGoals);
          }}
          title="Customize daily ring goals"
          className="p-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark text-ink-secondary-light dark:text-ink-secondary-dark transition"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>

      {editingGoals ? (
        <form onSubmit={handleSave} className="p-3.5 rounded-2xl bg-surface-muted-light dark:bg-surface-muted-dark space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Tasks / day
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={tGoal}
                onChange={(e) => setTGoal(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light dark:bg-surface-dark font-mono font-bold outline-none"
              />
            </div>
            <div>
              <label className="block font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Focus mins / day
              </label>
              <input
                type="number"
                min={10}
                max={300}
                step={5}
                value={fGoal}
                onChange={(e) => setFGoal(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light dark:bg-surface-dark font-mono font-bold outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingGoals(false)}
              className="btn-duo-white px-3 py-1 text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-duo-green px-3.5 py-1 text-xs">
              Save Goals
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-5">
          {/* Concentric Apple-Watch-Style SVG Rings */}
          <div className="relative w-[136px] h-[136px] shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              {rings.map((ring) => {
                const circumference = 2 * Math.PI * ring.radius;
                const offset = circumference - (ring.pct / 100) * circumference;
                return (
                  <g key={ring.label}>
                    <circle
                      cx="70"
                      cy="70"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.track}
                      strokeWidth={ring.stroke}
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth={ring.stroke}
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      className="transition-all duration-700 ease-out"
                    />
                  </g>
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display font-black text-sm text-ink-primary-light dark:text-ink-primary-dark leading-none">
                {Math.round((taskPct + focusPct + rhythmPct) / 3)}%
              </span>
              <span className="text-[9px] font-bold uppercase text-ink-muted-light dark:text-ink-muted-dark mt-0.5">
                Rings
              </span>
            </div>
          </div>

          {/* Crisp Telemetry Legend */}
          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark">
                <CheckCircle2 className="w-4 h-4 text-[#58cc02] shrink-0" />
                Tasks
              </span>
              <span className="font-mono font-bold text-[#46a302] dark:text-[#58cc02]">
                {tasksCompleted}/{taskGoal}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark">
                <Timer className="w-4 h-4 text-[#1cb0f6] shrink-0" />
                Focus
              </span>
              <span className="font-mono font-bold text-[#1899d6] dark:text-[#1cb0f6]">
                {focusMinutes}/{focusGoal}m
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark">
                <BookOpen className="w-4 h-4 text-[#ff9600] shrink-0" />
                Rhythm
              </span>
              <span className="font-mono font-bold text-[#e08400] dark:text-[#ff9600]">
                {rhythmPct}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
