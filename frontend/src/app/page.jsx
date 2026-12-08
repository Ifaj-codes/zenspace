'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { api, getFocusStats, saveFocusStats } from '../lib/api';
import { playSuccessChime, playPopSound } from '../lib/sound';
import Navbar from '../components/Navbar';
import ZenMascot from '../components/ZenMascot';
import ActivityRings from '../components/ActivityRings';
import FocusWaveMap from '../components/FocusWaveMap';
import FocusTimerWidget from '../components/FocusTimerWidget';
import FocusCoach from '../components/FocusCoach';
import CelebrationToast from '../components/CelebrationToast';
import QuickAddModal from '../components/QuickAddModal';
import TaskModal from '../components/TaskModal';
import EventModal from '../components/EventModal';
import NoteModal from '../components/NoteModal';
import CleanSelect from '../components/CleanSelect';
import {
  Check,
  Clock,
  MapPin,
  Pin,
  Calendar,
  FileText,
  ArrowRight,
  Award,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [notes, setNotes] = useState([]);
  const [focusStats, setFocusStats] = useState(getFocusStats());
  const [loading, setLoading] = useState(true);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [quickCategory, setQuickCategory] = useState('Work');
  const [filterPriority, setFilterPriority] = useState('All');

  const [toast, setToast] = useState({ visible: false, message: '', xp: 20 });

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddInitialTab, setQuickAddInitialTab] = useState('task');
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      const fallbackTimer = setTimeout(() => {
        if (typeof window !== 'undefined' && window.location.pathname === '/') {
          window.location.assign('/login');
        }
      }, 1200);
      return () => clearTimeout(fallbackTimer);
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setQuickAddInitialTab('task');
        setQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [tRes, eRes, nRes, remoteStats] = await Promise.all([
        api.getTasks(),
        api.getEvents(),
        api.getNotes(),
        api.getFocusStatsRemote(),
      ]);
      if (tRes.success) setTasks(tRes.data);
      if (eRes.success) setEvents(eRes.data);
      if (nRes.success) setNotes(nRes.data);
      setFocusStats(remoteStats || getFocusStats());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showCelebration = (message, xp = 20) => {
    setToast({ visible: true, message, xp });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2400);
  };

  const handleToggleTask = async (taskId, e) => {
    if (e) e.stopPropagation();
    const target = tasks.find((t) => t._id === taskId);
    if (!target) return;
    const willComplete = target.status !== 'completed';

    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId ? { ...t, status: willComplete ? 'completed' : 'pending' } : t
      )
    );

    if (willComplete) {
      playSuccessChime();
      const cheers = ['Nice work!', 'Task completed!', 'Keep going!', 'Well done!'];
      const msg = cheers[Math.floor(Math.random() * cheers.length)];
      showCelebration(msg, target.priority === 'High' ? 30 : 20);
    } else {
      playPopSound();
    }

    try {
      await api.toggleTask(taskId);
    } catch (err) {
      console.error(err);
      loadData();
    }
  };

  const handleCreateQuickTask = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const title = quickTitle.trim();
    const todayISO = new Date().toISOString().split('T')[0];

    playPopSound();
    setQuickTitle('');

    try {
      const res = await api.createTask({
        title,
        priority: quickPriority,
        dueDate: todayISO,
        courseCode: quickCategory,
      });
      if (res.success) {
        setTasks((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleCompleteFocusSession = (minutes) => {
    const nextMins = focusStats.focusMinutesToday + minutes;
    const todayIdx = (new Date().getDay() + 6) % 7;
    const nextWeekly = focusStats.weeklyMinutes.map((v, i) => (i === todayIdx ? nextMins : v));
    const updated = saveFocusStats({
      focusMinutesToday: nextMins,
      weeklyMinutes: nextWeekly,
    });
    setFocusStats(updated);
    showCelebration(`+${minutes}m focused!`, minutes * 2);
  };

  const handleUpdateRingGoals = (goalUpdates) => {
    const updated = saveFocusStats(goalUpdates);
    setFocusStats(updated);
    playPopSound();
  };

  const handleAddMicroTasks = async (steps) => {
    const todayISO = new Date().toISOString().split('T')[0];
    playPopSound();
    for (let i = steps.length - 1; i >= 0; i--) {
      const res = await api.createTask({
        title: steps[i],
        priority: i === 0 ? 'High' : 'Medium',
        dueDate: todayISO,
        courseCode: 'Focus',
      });
      if (res.success) {
        setTasks((prev) => [res.data, ...prev]);
      }
    }
    showCelebration('Steps added!', 15);
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas-light dark:bg-canvas-dark gap-3">
        <ZenMascot size={64} />
        <p className="font-display font-bold text-sm text-ink-secondary-light dark:text-ink-secondary-dark">
          {authLoading ? 'Loading ZenSpace...' : 'Opening Sign In...'}
        </p>
        {!authLoading && !isAuthenticated && (
          <Link href="/login" className="btn-duo-green px-4 py-2 text-xs">
            Continue to Login
          </Link>
        )}
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const pendingTasks = tasks.filter((t) => {
    if (t.status === 'completed') return false;
    if (filterPriority !== 'All') return t.priority === filterPriority;
    return true;
  });
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const totalTasks = tasks.length;
  const pointsEarned =
    completedTasks.reduce((sum, t) => sum + (t.priority === 'High' ? 30 : 20), 0) +
    focusStats.focusMinutesToday;
  const goalPoints = Math.max(120, totalTasks * 25 + focusStats.dailyFocusGoal);
  const progressPercent = Math.min(100, Math.round((pointsEarned / goalPoints) * 100));

  const todayEvents = events.filter((e) => e.date === todayStr);
  const upcomingEvents = events.filter((e) => e.date > todayStr).slice(0, 3);
  const allDone = totalTasks > 0 && tasks.every((t) => t.status === 'completed');

  const firstName = (user?.name || 'there').split(' ')[0];
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const priorityStyle = (p) => {
    if (p === 'High') {
      return 'bg-duo-coralTint dark:bg-rose-950/50 text-duo-coral border-[#ffc5c5] dark:border-rose-800/60';
    }
    if (p === 'Medium') {
      return 'bg-duo-amberTint dark:bg-amber-950/40 text-duo-amberDark dark:text-amber-300 border-[#ffe0a6] dark:border-amber-800/50';
    }
    return 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#bce99c] dark:border-[#345c22]';
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark transition-colors">
      <Navbar
        streakCount={Math.max(1, focusStats.weeklyMinutes.filter((m) => m >= 20).length)}
        onOpenQuickAdd={() => {
          setQuickAddInitialTab('task');
          setQuickAddOpen(true);
        }}
        onDataRefresh={loadData}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-7 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        {/* CLEAN EDITORIAL HEADER CARD */}
        <section className="card-duo p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <ZenMascot mood={allDone ? 'celebrate' : 'happy'} size={60} className="shrink-0" />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-duo-greenDark dark:text-duo-green mb-1">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <h1 className="font-display font-black text-2xl sm:text-[28px] tracking-tight text-ink-primary-light dark:text-ink-primary-dark leading-tight">
                {allDone ? `All caught up, ${firstName}!` : `${timeGreeting}, ${firstName}`}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary-light dark:text-ink-secondary-dark mt-1">
                {pendingTasks.length === 0
                  ? 'No pending tasks right now. Start a focus sprint or review your notes.'
                  : `${pendingTasks.length} task${pendingTasks.length > 1 ? 's' : ''} remaining · ${focusStats.focusMinutesToday}m focused today`}
              </p>
            </div>
          </div>

          <div className="w-full lg:w-72 bg-surface-muted-light dark:bg-surface-muted-dark p-4 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark shrink-0">
            <div className="flex items-center justify-between text-xs font-display font-bold mb-2">
              <span className="flex items-center gap-1.5 text-ink-primary-light dark:text-ink-primary-dark">
                <Award className="w-4 h-4 text-duo-amber" />
                <span>Daily Goal</span>
              </span>
              <span className="text-duo-greenDark dark:text-duo-green font-mono tabular-nums">
                {pointsEarned} / {goalPoints} pts
              </span>
            </div>

            <div className="w-full h-3 bg-[#dfe9db] dark:bg-[#27382e] rounded-full overflow-hidden">
              <div
                className="h-full bg-duo-green rounded-full transition-all duration-500 ease-out"
                style={{ width: `${Math.max(progressPercent, 6)}%` }}
              />
            </div>

            <div className="flex items-center justify-between mt-2 text-[11px] font-medium text-ink-muted-light dark:text-ink-muted-dark">
              <span>{completedTasks.length} done · {focusStats.focusMinutesToday}m focus</span>
              <span className="font-mono">{progressPercent}%</span>
            </div>
          </div>
        </section>

        {/* BALANCED 2x2 TELEMETRY & TOOLS GRID */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ActivityRings
            tasksCompleted={completedTasks.length}
            taskGoal={focusStats.dailyTaskGoal}
            focusMinutes={focusStats.focusMinutesToday}
            focusGoal={focusStats.dailyFocusGoal}
            notesCount={notes.length}
            notesGoal={focusStats.dailyNotesGoal}
            onUpdateGoals={handleUpdateRingGoals}
          />

          <FocusTimerWidget
            tasks={tasks}
            onCompleteSession={handleCompleteFocusSession}
          />

          <FocusWaveMap
            tasks={tasks}
            weeklyMinutes={focusStats.weeklyMinutes}
            focusMinutesToday={focusStats.focusMinutesToday}
          />

          <FocusCoach
            userName={firstName}
            tasks={tasks}
            events={events}
            focusMinutes={focusStats.focusMinutesToday}
            focusGoal={focusStats.dailyFocusGoal}
            onAddMicroTasks={handleAddMicroTasks}
            onAlarmAdded={(a) => showCelebration(`Alarm set: ${a.displayTime}`, 10)}
          />
        </section>

        {/* PIXEL-ALIGNED QUICK ADD BAR */}
        <section>
          <form
            onSubmit={handleCreateQuickTask}
            className="card-duo p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <input
              type="text"
              placeholder="Add a task for today... (Press Enter to save)"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="flex-1 h-11 px-3.5 text-sm font-medium rounded-xl bg-surface-muted-light/70 dark:bg-surface-muted-dark border border-transparent focus:border-duo-green outline-none transition text-ink-primary-light dark:text-ink-primary-dark placeholder:text-ink-muted-light"
            />

            <div className="flex items-center gap-2">
              <CleanSelect
                value={quickCategory}
                onChange={setQuickCategory}
                ariaLabel="Category"
                buttonClassName="h-11 px-3 min-w-[96px] text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark cursor-pointer hover:border-border-strong-light"
                options={[
                  { value: 'Work', label: 'Work' },
                  { value: 'Study', label: 'Study' },
                  { value: 'Project', label: 'Project' },
                  { value: 'Health', label: 'Health' },
                  { value: 'Personal', label: 'Personal' },
                ]}
              />

              <CleanSelect
                value={quickPriority}
                onChange={setQuickPriority}
                ariaLabel="Priority"
                buttonClassName="h-11 px-3 min-w-[92px] text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark cursor-pointer hover:border-border-strong-light"
                options={[
                  { value: 'High', label: 'High' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Low', label: 'Low' },
                ]}
              />

              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="btn-duo-green h-11 px-5 text-xs uppercase disabled:bg-surface-muted-light dark:disabled:bg-surface-muted-dark disabled:text-ink-muted-light disabled:border-border-subtle-light dark:disabled:border-border-subtle-dark disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
          </form>
        </section>

        {/* TASKS + SCHEDULE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-extrabold text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
                <span>Today&apos;s Tasks</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green font-mono">
                  {pendingTasks.length}
                </span>
              </h2>

              <div className="flex items-center gap-1 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark">
                {['All', 'High', 'Medium', 'Low'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setFilterPriority(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-display font-bold transition ${
                      filterPriority === p
                        ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-sm'
                        : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {pendingTasks.length === 0 ? (
              <div className="card-duo p-8 text-center space-y-2">
                <ZenMascot mood="celebrate" size={52} className="mx-auto" />
                <p className="font-display font-bold text-sm text-ink-primary-light dark:text-ink-primary-dark">
                  No pending tasks
                </p>
                <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                  Add a task above or ask your assistant to plan the day.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingTasks.map((task) => (
                  <div
                    key={task._id}
                    onClick={() => {
                      setSelectedTask(task);
                      setTaskModalOpen(true);
                    }}
                    className="card-duo p-4 flex items-start gap-3.5 cursor-pointer hover:border-[#a5e878] dark:hover:border-[#4b8532] transition group"
                  >
                    <button
                      onClick={(e) => handleToggleTask(task._id, e)}
                      title="Mark complete"
                      className="mt-0.5 w-6 h-6 rounded-lg border-2 border-[#b5ceb0] dark:border-[#3e5c4a] bg-canvas-light dark:bg-canvas-dark hover:border-duo-green hover:bg-duo-greenTint flex items-center justify-center transition shrink-0"
                    >
                      <Check className="w-3.5 h-3.5 text-transparent group-hover:text-duo-green transition stroke-[2.75]" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-[15px] text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green transition leading-snug">
                          {task.title}
                        </h3>
                        <span
                          className={`text-[11px] font-display font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${priorityStyle(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      {task.description && (
                        <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark line-clamp-1 mt-1">
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 mt-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue font-semibold">
                            {task.courseCode || 'General'}
                          </span>
                          <span className="text-ink-muted-light dark:text-ink-muted-dark font-mono">
                            Due {task.dueDate}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-duo-amberDark dark:text-duo-amber">
                          +{task.priority === 'High' ? 30 : 20} pts
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {completedTasks.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-display font-bold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark mb-2">
                  Completed ({completedTasks.length})
                </p>
                <div className="space-y-2">
                  {completedTasks.slice(0, 4).map((task) => (
                    <div
                      key={task._id}
                      onClick={() => {
                        setSelectedTask(task);
                        setTaskModalOpen(true);
                      }}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-muted-light/70 dark:bg-surface-muted-dark/70 border border-border-subtle-light dark:border-border-subtle-dark cursor-pointer hover:opacity-90"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          onClick={(e) => handleToggleTask(task._id, e)}
                          className="w-5 h-5 rounded-md bg-duo-green text-white flex items-center justify-center shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                        </button>
                        <span className="text-xs font-medium line-through text-ink-muted-light dark:text-ink-muted-dark truncate">
                          {task.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-duo-greenDark dark:text-duo-green shrink-0">
                        Done
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="font-display font-extrabold text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
                  <Calendar className="w-[18px] h-[18px] text-duo-blue" />
                  <span>Today&apos;s Schedule</span>
                </h2>
                <Link
                  href="/calendar"
                  className="text-xs font-display font-bold text-duo-blueDark dark:text-duo-blue hover:underline flex items-center gap-1"
                >
                  <span>Full Calendar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {todayEvents.length === 0 ? (
                <div className="card-duo p-6 text-center space-y-1">
                  <p className="font-display font-bold text-sm text-ink-primary-light dark:text-ink-primary-dark">
                    Open schedule today
                  </p>
                  <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                    Add an event on your calendar whenever you want.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayEvents.map((evt) => (
                    <div
                      key={evt._id}
                      onClick={() => {
                        setSelectedEvent(evt);
                        setEventModalOpen(true);
                      }}
                      className="card-duo p-4 border-l-4 border-l-duo-blue cursor-pointer hover:border-duo-blue transition"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-duo-blueDark dark:text-duo-blue">
                          <Clock className="w-3.5 h-3.5" />
                          {evt.startTime} – {evt.endTime}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-display font-bold bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue">
                          {evt.category}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-sm text-ink-primary-light dark:text-ink-primary-dark">
                        {evt.title}
                      </h3>
                      {evt.location && (
                        <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark mt-1.5 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-duo-teal shrink-0" />
                          <span>{evt.location}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {upcomingEvents.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-ink-secondary-light dark:text-ink-secondary-dark mb-3">
                  Coming Up
                </h3>
                <div className="card-duo divide-y divide-border-subtle-light dark:divide-border-subtle-dark overflow-hidden">
                  {upcomingEvents.map((evt) => (
                    <div
                      key={evt._id}
                      onClick={() => {
                        setSelectedEvent(evt);
                        setEventModalOpen(true);
                      }}
                      className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-surface-muted-light/60 dark:hover:bg-surface-muted-dark/60 transition"
                    >
                      <div className="min-w-0">
                        <p className="font-display font-bold text-xs text-ink-primary-light dark:text-ink-primary-dark truncate">
                          {evt.title}
                        </p>
                        <p className="text-[11px] text-ink-muted-light dark:text-ink-muted-dark truncate mt-0.5">
                          {evt.location || evt.category}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-surface-muted-light dark:bg-surface-muted-dark font-mono text-[11px] font-semibold text-ink-secondary-light dark:text-ink-secondary-dark shrink-0">
                        {new Date(evt.date + 'T00:00:00').toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* PINNED NOTES */}
        <section className="pt-2">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display font-extrabold text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
              <FileText className="w-[18px] h-[18px] text-duo-teal" />
              <span>Pinned Notes</span>
            </h2>
            <Link
              href="/notes"
              className="text-xs font-display font-bold text-duo-greenDark dark:text-duo-green hover:underline flex items-center gap-1"
            >
              <span>All Notes ({notes.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {notes.slice(0, 3).map((note) => (
              <div
                key={note._id}
                onClick={() => {
                  setSelectedNote(note);
                  setNoteModalOpen(true);
                }}
                className="card-duo p-4 cursor-pointer hover:border-[#a5e878] dark:hover:border-[#4b8532] transition flex flex-col justify-between min-h-[135px] group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="font-display font-bold text-sm text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green line-clamp-1 transition">
                      {note.title}
                    </h3>
                    {note.isPinned && <Pin className="w-3.5 h-3.5 text-duo-amber fill-current shrink-0" />}
                  </div>
                  <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark line-clamp-3 leading-relaxed">
                    {note.content.replace(/^[#>*\s-]+/gm, '').replace(/[*`]/g, '').trim()}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green font-mono font-semibold">
                    {note.tags?.[0] ? `#${note.tags[0]}` : '#note'}
                  </span>
                  <span className="font-mono text-ink-muted-light dark:text-ink-muted-dark">
                    {new Date(note.updatedAt || note.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <CelebrationToast visible={toast.visible} message={toast.message} xp={toast.xp} />

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialTab={quickAddInitialTab}
        onCreated={() => {
          playPopSound();
          loadData();
        }}
      />

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={selectedTask}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />

      <EventModal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        event={selectedEvent}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />

      <NoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        note={selectedNote}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />
    </div>
  );
}
