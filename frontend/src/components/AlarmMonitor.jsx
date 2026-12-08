'use client';

import React, { useState, useEffect } from 'react';
import { getAlarms, saveAlarms, snoozeAlarm, removeAlarm } from '../lib/alarms';
import { playAlarmMelody } from '../lib/sound';
import ZenMascot from './ZenMascot';
import { BellRing, Clock, Check, X } from 'lucide-react';

export default function AlarmMonitor() {
  const [ringingAlarm, setRingingAlarm] = useState(null);

  useEffect(() => {
    const checkAlarms = () => {
      const now = Date.now();
      const alarms = getAlarms();
      const due = alarms.find((a) => !a.fired && a.targetMs <= now);
      if (due) {
        // Mark fired so it doesn't re-trigger infinitely
        const updated = alarms.map((a) => (a.id === due.id ? { ...a, fired: true } : a));
        saveAlarms(updated);
        setRingingAlarm(due);
        playAlarmMelody();

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`⏰ ZenSpace Alarm: ${due.title}`, {
              body: due.motivation || 'Time to check in on your focus goal!',
            });
          } catch {
            // ignore notification errors
          }
        }
      }
    };

    checkAlarms();
    const interval = setInterval(checkAlarms, 1500);
    return () => clearInterval(interval);
  }, []);

  // Gentle repeating chime every 4 seconds while popup is open
  useEffect(() => {
    if (!ringingAlarm) return;
    const loop = setInterval(() => {
      playAlarmMelody();
    }, 4000);
    return () => clearInterval(loop);
  }, [ringingAlarm]);

  if (!ringingAlarm) return null;

  const handleDismiss = () => {
    removeAlarm(ringingAlarm.id);
    setRingingAlarm(null);
  };

  const handleSnooze = () => {
    snoozeAlarm(ringingAlarm.id, 5);
    setRingingAlarm(null);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div className="card-duo w-full max-w-sm p-6 text-center space-y-4 shadow-2xl animate-pop bg-gradient-to-b from-white to-[#f2faee] dark:from-[#18241d] dark:to-[#13211a]">
        <div className="flex justify-end">
          <button
            onClick={handleDismiss}
            className="p-1.5 rounded-xl text-ink-muted-light hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ZenMascot mood="celebrate" size={84} className="mx-auto animate-wiggle" />

        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-duo-amberTint dark:bg-[#2f2412] text-duo-amberDark dark:text-duo-amber text-xs font-display font-extrabold">
            <BellRing className="w-3.5 h-3.5 animate-bounce" />
            <span>{ringingAlarm.displayTime} Alarm</span>
          </span>
          <h3 className="font-display font-black text-xl text-ink-primary-light dark:text-ink-primary-dark">
            {ringingAlarm.title}
          </h3>
          <p className="text-xs font-medium text-ink-secondary-light dark:text-ink-secondary-dark px-2">
            &ldquo;{ringingAlarm.motivation}&rdquo;
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={handleSnooze}
            className="btn-duo-white py-2.5 px-3 text-xs flex items-center justify-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-duo-blue" />
            <span>Snooze 5m</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="btn-duo-green py-2.5 px-3 text-xs uppercase flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Got it!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
