'use client';

// LocalStorage-backed Alarm & Cute Reminder store (works across all pages + AI)
const ALARMS_KEY = 'zenspace_alarms_v1';

export const MOTIVATION_NOTES = [
  "Choto choto step-ei boro gol achieve hoy — just start 2 mins!",
  "You don't need to be perfect today, just consistent.",
  "Tumi parbe! Ekta focus sprint complete kore ring ta close koro.",
  "Small progress every day beats intensity once a month.",
  "Breathe, sip some water, and knock out your next tiny win!",
];

export function getAlarms() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ALARMS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveAlarms(alarms) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
    window.dispatchEvent(new Event('zenspace-alarms-updated'));
  } catch {
    // ignore
  }
}

export function addAlarm({ title = 'Focus Reminder', time = '', minutesFromNow = 0, motivation = '' }) {
  let targetMs;
  if (minutesFromNow && Number(minutesFromNow) > 0) {
    targetMs = Date.now() + Number(minutesFromNow) * 60 * 1000;
  } else if (time && /^\d{1,2}:\d{2}$/.test(time.trim())) {
    const [hh, mm] = time.trim().split(':').map(Number);
    const now = new Date();
    const target = new Date(now);
    target.setHours(hh, mm, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    targetMs = target.getTime();
  } else {
    targetMs = Date.now() + 10 * 60 * 1000;
  }

  const targetDate = new Date(targetMs);
  const formattedTime = targetDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const newAlarm = {
    id: 'alm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    title: title.trim() || 'Study & Focus Alarm',
    targetMs,
    displayTime: formattedTime,
    motivation:
      motivation || MOTIVATION_NOTES[Math.floor(Math.random() * MOTIVATION_NOTES.length)],
    fired: false,
  };

  const current = getAlarms();
  saveAlarms([newAlarm, ...current]);

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }

  return newAlarm;
}

export function removeAlarm(id) {
  const next = getAlarms().filter((a) => a.id !== id);
  saveAlarms(next);
  return next;
}

export function snoozeAlarm(id, mins = 5) {
  const nextMs = Date.now() + mins * 60 * 1000;
  const formattedTime = new Date(nextMs).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const next = getAlarms().map((a) =>
    a.id === id ? { ...a, targetMs: nextMs, displayTime: formattedTime, fired: false } : a
  );
  saveAlarms(next);
  return next;
}
