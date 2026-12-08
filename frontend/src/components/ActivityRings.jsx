'use client';

import React, { useState } from 'react';
import { SlidersHorizontal, CheckCircle2, Clock, FileText, Target } from 'lucide-react';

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

  const rings = [
    {
      radius: 50,
      stroke: 9,
      pct: taskPct,
      color: '#58cc02',
      track: 'rgba(88, 204, 2, 0.16)',
      label: 'Tasks',
    },
    {
      radius: 37,
      stroke: 9,
      pct: focusPct,
      color: '#1cb0f6',
      track: 'rgba(28, 176, 246, 0.16)',
      label: 'Focus',
    },
    {
      radius: 24,
      stroke: 9,
      pct: rhythmPct,
      color: '#ff9600',
      track: 'rgba(255, 150, 0, 0.18)',
      label: 'Rhythm',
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
    <div className="card-duo p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
      {/* Crisp 1-line aligned header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Target className="w-[18px] h-[18px] text-duo-greenDark dark:text-duo-green shrink-0" />
          <h3 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark truncate">
            Daily Rings
          </h3>
        </div>

        <button
          type="button"
          onClick={() => {
            setTGoal(taskGoal);
            setFGoal(focusGoal);
            setEditingGoals(!editingGoals);
          }}
          title="Adjust daily goals"
          className="p-2 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark text-ink-secondary-light dark:text-ink-secondary-dark transition shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>

      {editingGoals ? (
        <form onSubmit={handleSave} className="p-4 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Tasks per day
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={tGoal}
                onChange={(e) => setTGoal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark bg-surface-light dark:bg-surface-dark font-mono font-bold outline-none"
              />
            </div>
            <div>
              <label className="block font-display font-bold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Focus mins per day
              </label>
              <input
                type="number"
                min={10}
                max={300}
                step={5}
                value={fGoal}
                onChange={(e) => setFGoal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark bg-surface-light dark:bg-surface-dark font-mono font-bold outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingGoals(false)}
              className="btn-duo-white px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="btn-duo-green px-3.5 py-1.5 text-xs">
              Save
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-6">
          <div className="relative w-[116px] h-[116px] shrink-0">
            <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90">
              {rings.map((ring) => {
                const circumference = 2 * Math.PI * ring.radius;
                const offset = circumference - (ring.pct / 100) * circumference;
                return (
                  <g key={ring.label}>
                    <circle
                      cx="62"
                      cy="62"
                      r={ring.radius}
                      fill="none"
                      stroke={ring.track}
                      strokeWidth={ring.stroke}
                    />
                    <circle
                      cx="62"
                      cy="62"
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
              <span className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark leading-none tabular-nums">
                {Math.round((taskPct + focusPct + rhythmPct) / 3)}%
              </span>
            </div>
          </div>

          {/* Spacious, strictly aligned 3-row metric table */}
          <div className="flex-1 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark">
                <CheckCircle2 className="w-4 h-4 text-[#58cc02] shrink-0" />
                <span>Tasks</span>
              </span>
              <span className="font-mono font-bold text-[#46a302] dark:text-[#58cc02] tabular-nums whitespace-nowrap">
                {tasksCompleted} / {taskGoal}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark">
                <Clock className="w-4 h-4 text-[#1cb0f6] shrink-0" />
                <span>Focus</span>
              </span>
              <span className="font-mono font-bold text-[#1899d6] dark:text-[#1cb0f6] tabular-nums whitespace-nowrap">
                {focusMinutes} / {focusGoal}m
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark">
                <FileText className="w-4 h-4 text-[#ff9600] shrink-0" />
                <span>Notes</span>
              </span>
              <span className="font-mono font-bold text-[#e08400] dark:text-[#ff9600] tabular-nums whitespace-nowrap">
                {notesCount} / {notesGoal}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
