'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check, Watch } from 'lucide-react';
import { playSuccessChime, playPopSound } from '../lib/sound';

export default function FocusTimerWidget({ tasks = [], onCompleteSession }) {
  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');

  const pendingTasks = tasks.filter((t) => t.status !== 'completed');

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setRunning(false);
          playSuccessChime();
          if (onCompleteSession) {
            onCompleteSession(presetMins, linkedTaskId);
          }
          return presetMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, presetMins, linkedTaskId, onCompleteSession]);

  const selectPreset = (mins) => {
    setRunning(false);
    setPresetMins(mins);
    setSecondsLeft(mins * 60);
    playPopSound();
  };

  const handleToggle = () => {
    playPopSound();
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(presetMins * 60);
  };

  const handleLogSprint = () => {
    const elapsedSeconds = presetMins * 60 - secondsLeft;
    const loggedMins = Math.max(5, Math.round(elapsedSeconds / 60) || presetMins);
    setRunning(false);
    setSecondsLeft(presetMins * 60);
    playSuccessChime();
    if (onCompleteSession) {
      onCompleteSession(loggedMins, linkedTaskId);
    }
  };

  const totalSec = presetMins * 60;
  const pct = Math.max(0, Math.min(100, ((totalSec - secondsLeft) / totalSec) * 100));
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="card-duo p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-blueDark dark:text-duo-blue flex items-center gap-1">
            <Watch className="w-3.5 h-3.5" />
            Live Focus Sprint
          </span>
          <h3 className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark">
            Workout for Your Mind
          </h3>
        </div>

        {/* Preset Pills */}
        <div className="flex items-center gap-1 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl">
          {[5, 15, 25, 45].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => selectPreset(m)}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition ${
                presetMins === m
                  ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-xs'
                  : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      {/* Watch Dial + Controls */}
      <div className="flex items-center gap-4">
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 92 92" className="w-full h-full -rotate-90">
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="rgba(28, 176, 246, 0.16)"
              strokeWidth="8"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="#1cb0f6"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark leading-none">
              {mins}:{secs}
            </span>
            <span className="text-[9px] font-display font-bold uppercase text-ink-muted-light dark:text-ink-muted-dark mt-1">
              {running ? 'Focusing' : 'Ready'}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 min-w-0">
          {pendingTasks.length > 0 && (
            <select
              value={linkedTaskId}
              onChange={(e) => setLinkedTaskId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark outline-none text-ink-primary-light dark:text-ink-primary-dark truncate"
            >
              <option value="">General Focus Session</option>
              {pendingTasks.map((t) => (
                <option key={t._id} value={t._id}>
                  🎯 {t.title}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggle}
              className="btn-duo-blue flex-1 py-2 px-3 text-xs uppercase flex items-center justify-center gap-1.5"
            >
              {running ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{running ? 'Pause' : 'Start'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reset dial"
              className="btn-duo-white p-2 rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleLogSprint}
              title={`Log +${presetMins}m to Focus Ring`}
              className="btn-duo-green p-2 rounded-xl"
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
