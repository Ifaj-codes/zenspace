'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check, Clock, Bell, Plus, Trash2 } from 'lucide-react';
import { playSuccessChime, playPopSound } from '../lib/sound';
import { getAlarms, addAlarm, removeAlarm } from '../lib/alarms';
import CleanSelect from './CleanSelect';

export default function FocusTimerWidget({ tasks = [], onCompleteSession }) {
  const [tab, setTab] = useState('sprint');
  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');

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
      title: alarmTitle.trim() || `${mins}m Check-In`,
      minutesFromNow: mins,
    });
    setAlarmTitle('');
  };

  const handleCustomAlarm = (e) => {
    e.preventDefault();
    if (!alarmTime) return;
    playPopSound();
    addAlarm({
      title: alarmTitle.trim() || 'Reminder',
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
    <div className="card-duo p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
      {/* Crisp 1-line aligned header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {tab === 'sprint' ? (
            <Clock className="w-[18px] h-[18px] text-duo-blueDark dark:text-duo-blue shrink-0" />
          ) : (
            <Bell className="w-[18px] h-[18px] text-duo-amberDark dark:text-duo-amber shrink-0" />
          )}
          <h3 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark truncate">
            {tab === 'sprint' ? 'Focus Timer' : 'Alarms'}
          </h3>
        </div>

        <div className="flex items-center gap-1 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark shrink-0">
          <button
            type="button"
            onClick={() => setTab('sprint')}
            className={`px-3 py-1 rounded-lg text-xs font-display font-bold transition ${
              tab === 'sprint'
                ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-sm'
                : 'text-ink-muted-light dark:text-ink-muted-dark'
            }`}
          >
            Timer
          </button>
          <button
            type="button"
            onClick={() => setTab('alarms')}
            className={`px-3 py-1 rounded-lg text-xs font-display font-bold transition flex items-center gap-1.5 ${
              tab === 'alarms'
                ? 'bg-white dark:bg-surface-dark text-duo-amberDark dark:text-duo-amber shadow-sm'
                : 'text-ink-muted-light dark:text-ink-muted-dark'
            }`}
          >
            <span>Alarms</span>
            {alarms.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-duo-amber text-white leading-tight">
                {alarms.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {tab === 'sprint' ? (
        <div className="space-y-3.5">
          <div className="grid grid-cols-4 gap-1.5 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl">
            {[5, 15, 25, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPreset(m)}
                className={`py-1.5 rounded-lg text-xs font-mono font-bold transition ${
                  presetMins === m
                    ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-sm'
                    : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <div className="flex items-center gap-5">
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
                <span className="font-mono font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark leading-none tabular-nums">
                  {mins}:{secs}
                </span>
                <span className="text-[10px] font-semibold text-ink-muted-light dark:text-ink-muted-dark mt-1">
                  {running ? 'Running' : 'Ready'}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <CleanSelect
                value={linkedTaskId}
                onChange={setLinkedTaskId}
                ariaLabel="Linked task"
                buttonClassName="h-9 px-3 text-xs font-medium rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-primary-light dark:text-ink-primary-dark cursor-pointer hover:border-border-strong-light"
                options={[
                  { value: '', label: 'General Focus Session' },
                  ...pendingTasks.map((t) => ({ value: t._id, label: t.title })),
                ]}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggle}
                  className="btn-duo-blue flex-1 h-10 px-3 text-xs uppercase flex items-center justify-center gap-1.5 min-w-0"
                >
                  {running ? <Pause className="w-3.5 h-3.5 fill-current shrink-0" /> : <Play className="w-3.5 h-3.5 fill-current shrink-0" />}
                  <span>{running ? 'Pause' : 'Start'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset timer"
                  className="btn-duo-white w-10 h-10 flex items-center justify-center shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleLogSprint}
                  title={`Log +${presetMins}m to Focus Ring`}
                  className="btn-duo-green w-10 h-10 flex items-center justify-center shrink-0"
                >
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Reminder label (e.g. Math review, Take break)..."
            value={alarmTitle}
            onChange={(e) => setAlarmTitle(e.target.value)}
            className="w-full h-9 px-3 text-xs rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none"
          />

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-ink-muted-light mr-1">Quick set:</span>
            {[1, 5, 15, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleQuickAlarm(m)}
                className="px-2.5 py-1 rounded-lg bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-xs font-mono font-bold hover:opacity-85 transition"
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
              className="flex-1 h-9 px-3 text-xs font-mono rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark outline-none"
            />
            <button type="submit" className="btn-duo-green h-9 px-3.5 text-xs uppercase flex items-center gap-1 shrink-0">
              <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
              <span>Set</span>
            </button>
          </form>

          {alarms.length > 0 && (
            <div className="space-y-1.5 max-h-24 overflow-y-auto pt-1">
              {alarms.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-duo-amberDark dark:text-duo-amber shrink-0">
                      {a.displayTime}
                    </span>
                    <span className="font-medium truncate">{a.title}</span>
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
