'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check, Watch, BellRing, Plus, Trash2 } from 'lucide-react';
import { playSuccessChime, playPopSound } from '../lib/sound';
import { getAlarms, addAlarm, removeAlarm } from '../lib/alarms';

export default function FocusTimerWidget({ tasks = [], onCompleteSession }) {
  const [tab, setTab] = useState('sprint'); // 'sprint' | 'alarms'
  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');

  // Alarms state
  const [alarms, setAlarms] = useState([]);
  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmTime, setAlarmTime] = useState('');

  const pendingTasks = tasks.filter((t) => t.status !== 'completed');

  useEffect(() => {
    const syncAlarms = () => setAlarms(getAlarms().filter((a) => !a.fired));
    syncAlarms();
    window.addEventListener('zenspace-alarms-updated', syncAlarms);
    return () => window.removeEventListener('zenspace-alarms-updated', syncAlarms);
  }, []);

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

  const handleQuickAlarm = (mins) => {
    playPopSound();
    addAlarm({
      title: alarmTitle.trim() || `${mins}m Focus Check-In`,
      minutesFromNow: mins,
    });
    setAlarmTitle('');
  };

  const handleCustomAlarm = (e) => {
    e.preventDefault();
    if (!alarmTime) return;
    playPopSound();
    addAlarm({
      title: alarmTitle.trim() || 'Scheduled Reminder',
      time: alarmTime,
    });
    setAlarmTitle('');
    setAlarmTime('');
  };

  const totalSec = presetMins * 60;
  const pct = Math.max(0, Math.min(100, ((totalSec - secondsLeft) / totalSec) * 100));
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="card-duo p-5 space-y-4 overflow-hidden">
      {/* Header + Clean Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-duo-blueDark dark:text-duo-blue flex items-center gap-1">
            {tab === 'sprint' ? <Watch className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5 text-duo-amber" />}
            {tab === 'sprint' ? 'Focus Watch' : 'Smart Alarms'}
          </span>
          <h3 className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark">
            {tab === 'sprint' ? 'Focus Sprint' : 'Cute Reminders'}
          </h3>
        </div>

        <div className="flex items-center gap-1 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark">
          <button
            type="button"
            onClick={() => setTab('sprint')}
            className={`px-3 py-1 rounded-lg text-xs font-display font-extrabold transition ${
              tab === 'sprint'
                ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-xs'
                : 'text-ink-muted-light dark:text-ink-muted-dark'
            }`}
          >
            Timer
          </button>
          <button
            type="button"
            onClick={() => setTab('alarms')}
            className={`px-3 py-1 rounded-lg text-xs font-display font-extrabold transition flex items-center gap-1 ${
              tab === 'alarms'
                ? 'bg-white dark:bg-surface-dark text-duo-amberDark dark:text-duo-amber shadow-xs'
                : 'text-ink-muted-light dark:text-ink-muted-dark'
            }`}
          >
            <span>Alarms</span>
            {alarms.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-duo-amber text-white">
                {alarms.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {tab === 'sprint' ? (
        <div className="space-y-3.5">
          {/* Presets row */}
          <div className="grid grid-cols-4 gap-1.5 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl">
            {[5, 15, 25, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPreset(m)}
                className={`py-1.5 rounded-lg text-xs font-mono font-bold transition ${
                  presetMins === m
                    ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-xs'
                    : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          {/* Dial + Clean Wrapped Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 88 88" className="w-full h-full -rotate-90">
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="rgba(28, 176, 246, 0.16)"
                  strokeWidth="7"
                />
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="#1cb0f6"
                  strokeWidth="7"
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
                  {running ? 'Active' : 'Ready'}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-[160px] space-y-2.5">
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
                  className="btn-duo-blue flex-1 min-w-0 py-2 px-3 text-xs uppercase flex items-center justify-center gap-1.5"
                >
                  {running ? <Pause className="w-3.5 h-3.5 fill-current shrink-0" /> : <Play className="w-3.5 h-3.5 fill-current shrink-0" />}
                  <span>{running ? 'Pause' : 'Start'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset timer"
                  className="btn-duo-white p-2 rounded-xl shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleLogSprint}
                  title={`Log +${presetMins}m to Focus Ring`}
                  className="btn-duo-green p-2 rounded-xl shrink-0"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Cute Alarms Tab */
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Alarm label (e.g. Study Math, Drink Water)..."
            value={alarmTitle}
            onChange={(e) => setAlarmTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none"
          />

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-display font-bold text-ink-muted-light mr-1">Quick:</span>
            {[1, 5, 15, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleQuickAlarm(m)}
                className="px-2.5 py-1 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-xs font-display font-extrabold hover:opacity-85 transition"
              >
                +{m}m
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomAlarm} className="flex items-center gap-2">
            <input
              type="time"
              required
              value={alarmTime}
              onChange={(e) => setAlarmTime(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs font-mono rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark outline-none"
            />
            <button type="submit" className="btn-duo-green px-3.5 py-1.5 text-xs uppercase flex items-center gap-1 shrink-0">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Set</span>
            </button>
          </form>

          {alarms.length > 0 && (
            <div className="space-y-1.5 max-h-28 overflow-y-auto pt-1">
              {alarms.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-duo-amberDark dark:text-duo-amber mr-2">
                      {a.displayTime}
                    </span>
                    <span className="font-semibold truncate">{a.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAlarm(a.id)}
                    className="text-ink-muted-light hover:text-duo-coral shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
