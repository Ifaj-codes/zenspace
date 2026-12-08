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
import {
  Check,
  Clock,
  MapPin,
  Pin,
  Sparkles,
  CalendarDays,
  BookOpen,
  ArrowRight,
  Zap,
  Trophy,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [notes, setNotes] = useState([]);
  const [focusStats, setFocusStats] = useState(getFocusStats());
  const [loading, setLoading] = useState(true);

  // Quick task input
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [quickCategory, setQuickCategory] = useState('Work');
  const [filterPriority, setFilterPriority] = useState('All');

  // Celebration Toast
  const [toast, setToast] = useState({ visible: false, message: '', xp: 20 });

  // Modals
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
      router.push('/login');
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
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const [tRes, eRes, nRes] = await Promise.all([
        api.getTasks(),
        api.getEvents(),
        api.getNotes(),
      ]);
      if (tRes.success) setTasks(tRes.data);
      if (eRes.success) setEvents(eRes.data);
      if (nRes.success) setNotes(nRes.data);
      setFocusStats(getFocusStats());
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
      const cheers = ['Ring progress up!', 'Crushed it!', 'Momentum locked!', 'Awesome job!'];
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
    showCelebration(`+${minutes}m Focus Logged!`, minutes * 2);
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
    showCelebration('Tiny steps added!', 15);
  };

  if (authLoading || (!isAuthenticated && loading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas-light dark:bg-canvas-dark gap-3">
        <ZenMascot size={72} className="animate-wiggle" />
        <p className="font-display font-extrabold text-base text-duo-greenDark dark:text-duo-green">
          Opening your ZenSpace...
        </p>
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
  const xpEarned =
    completedTasks.reduce((sum, t) => sum + (t.priority === 'High' ? 30 : 20), 0) +
    focusStats.focusMinutesToday;
  const goalXp = Math.max(120, totalTasks * 25 + focusStats.dailyFocusGoal);
  const progressPercent = Math.min(100, Math.round((xpEarned / goalXp) * 100));

  const todayEvents = events.filter((e) => e.date === todayStr);
  const upcomingEvents = events.filter((e) => e.date > todayStr).slice(0, 3);
  const allDone = totalTasks > 0 && tasks.every((t) => t.status === 'completed');

  const firstName = (user?.name || 'there').split(' ')[0];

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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-7 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        {/* HERO BANNER: Mascot + Daily XP */}
        <section className="card-duo p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-gradient-to-br from-white to-[#f2faee] dark:from-[#18241d] dark:to-[#142019]">
          <div className="flex items-center gap-4">
            <ZenMascot mood={allDone ? 'celebrate' : 'happy'} size={66} className="shrink-0 animate-wiggle" />
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green text-xs font-display font-extrabold mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-ink-primary-light dark:text-ink-primary-dark">
                {allDone ? `Rings closed, ${firstName}!` : `Hey ${firstName}, keep your momentum!`}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary-light dark:text-ink-secondary-dark mt-0.5 font-medium">
                {pendingTasks.length === 0
                  ? 'All tasks finished today. Start a reading sprint or relax.'
                  : `${pendingTasks.length} task${pendingTasks.length > 1 ? 's' : ''} left • ${focusStats.focusMinutesToday}m focused today`}
              </p>
            </div>
          </div>

          <div className="w-full lg:w-72 bg-surface-muted-light dark:bg-surface-muted-dark p-3.5 rounded-2xl border-2 border-border-subtle-light dark:border-border-subtle-dark shrink-0">
            <div className="flex items-center justify-between text-xs font-display font-extrabold mb-2">
              <span className="flex items-center gap-1.5 text-ink-primary-light dark:text-ink-primary-dark">
                <Trophy className="w-4 h-4 text-duo-gold fill-current" />
                Daily XP
              </span>
              <span className="text-duo-greenDark dark:text-duo-green font-mono">
                {xpEarned} / {goalXp} XP
              </span>
            </div>

            <div className="w-full h-4 bg-[#dfe9db] dark:bg-[#27382e] rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-duo-green rounded-full transition-all duration-500 ease-out relative"
                style={{ width: `${Math.max(progressPercent, 8)}%` }}
              >
                <div className="absolute top-0.5 left-2 right-2 h-1 bg-white/35 rounded-full" />
              </div>
            </div>

            <div className="flex items-center justify-between mt-2 text-[11px] font-bold text-ink-muted-light dark:text-ink-muted-dark">
              <span>{completedTasks.length} tasks • {focusStats.focusMinutesToday}m focus</span>
              <span>{progressPercent}%</span>
            </div>
          </div>
        </section>

        {/* FITNESS-WATCH TELEMETRY ROW: Activity Rings + Live Sprint Timer + Energy Wave & Mapping */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-5">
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
          </div>

          <div className="lg:col-span-4">
            <FocusWaveMap
              tasks={tasks}
              weeklyMinutes={focusStats.weeklyMinutes}
              focusMinutesToday={focusStats.focusMinutesToday}
            />
          </div>

          <div className="lg:col-span-4">
            <FocusCoach
              userName={firstName}
              tasks={tasks}
              events={events}
              focusMinutes={focusStats.focusMinutesToday}
              focusGoal={focusStats.dailyFocusGoal}
              onAddMicroTasks={handleAddMicroTasks}
            />
          </div>
        </section>

        {/* INSTANT QUICK ADD BAR */}
        <section>
          <form
            onSubmit={handleCreateQuickTask}
            className="card-duo p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              placeholder="Add a task for today... (Press Enter to save)"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm font-medium rounded-xl bg-surface-muted-light/70 dark:bg-surface-muted-dark border-2 border-transparent focus:border-duo-green outline-none transition text-ink-primary-light dark:text-ink-primary-dark placeholder:text-ink-muted-light"
            />

            <div className="flex items-center gap-2">
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="px-3 py-2.5 text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark outline-none text-ink-secondary-light dark:text-ink-secondary-dark"
              >
                <option value="Work">Work</option>
                <option value="Study">Study</option>
                <option value="Project">Project</option>
                <option value="Health">Health</option>
                <option value="Personal">Personal</option>
              </select>

              <select
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value)}
                className="px-3 py-2.5 text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border-2 border-border-subtle-light dark:border-border-subtle-dark outline-none text-ink-secondary-light dark:text-ink-secondary-dark"
              >
                <option value="High">🔥 High</option>
                <option value="Medium">⚡ Medium</option>
                <option value="Low">🌿 Low</option>
              </select>

              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="btn-duo-green px-5 py-2.5 text-xs uppercase disabled:opacity-40"
              >
                Add
              </button>
            </div>
          </form>
        </section>

        {/* TASKS + SCHEDULE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* TASKS (7 cols) */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-black text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
                <span>Today's Tasks</span>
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
                        ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs'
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
                <ZenMascot mood="celebrate" size={56} className="mx-auto" />
                <p className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark">
                  Nothing pending here!
                </p>
                <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark">
                  Add a new task above or use Zen Coach to plan your next sprint.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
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
                      title="Complete (+XP)"
                      className="mt-0.5 w-7 h-7 rounded-xl border-2 border-[#b5ceb0] dark:border-[#3e5c4a] border-b-4 bg-canvas-light dark:bg-canvas-dark hover:border-duo-green hover:bg-duo-greenTint dark:hover:bg-duo-greenTintDark flex items-center justify-center transition active:translate-y-[2px] active:border-b-2 shrink-0"
                    >
                      <Check className="w-4 h-4 text-transparent group-hover:text-duo-green transition stroke-[3]" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-extrabold text-[15px] text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green transition leading-snug">
                          {task.title}
                        </h3>
                        <span
                          className={`text-[11px] font-display font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${priorityStyle(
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

                      <div className="flex items-center flex-wrap gap-2 mt-2.5 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded-lg bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue font-display">
                          {task.courseCode || 'General'}
                        </span>
                        <span className="text-ink-muted-light dark:text-ink-muted-dark font-mono">
                          Due {task.dueDate}
                        </span>
                        <span className="ml-auto text-duo-amber font-display font-extrabold flex items-center gap-0.5">
                          <Zap className="w-3 h-3 fill-current" />+{task.priority === 'High' ? 30 : 20} XP
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {completedTasks.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-display font-extrabold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark mb-2">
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
                          className="w-5 h-5 rounded-lg bg-duo-green text-white flex items-center justify-center shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <span className="text-xs font-semibold line-through text-ink-muted-light dark:text-ink-muted-dark truncate">
                          {task.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-duo-greenDark dark:text-duo-green shrink-0">
                        Done
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SCHEDULE (5 cols) */}
          <section className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-black text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-duo-blue" />
                  <span>Today's Schedule</span>
                </h2>
                <Link
                  href="/calendar"
                  className="text-xs font-display font-extrabold text-duo-blueDark dark:text-duo-blue hover:underline flex items-center gap-1"
                >
                  <span>Full Calendar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {todayEvents.length === 0 ? (
                <div className="card-duo p-6 text-center space-y-1.5">
                  <p className="font-display font-extrabold text-sm text-ink-primary-light dark:text-ink-primary-dark">
                    Open schedule today!
                  </p>
                  <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                    Use a Focus Sprint or add an event on your calendar.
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
                      className="card-duo p-4 border-l-[6px] border-l-duo-blue cursor-pointer hover:border-duo-blue transition"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-duo-blueDark dark:text-duo-blue">
                          <Clock className="w-3.5 h-3.5" />
                          {evt.startTime} – {evt.endTime}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-display font-extrabold bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue">
                          {evt.category}
                        </span>
                      </div>
                      <h3 className="font-display font-extrabold text-sm text-ink-primary-light dark:text-ink-primary-dark">
                        {evt.title}
                      </h3>
                      {evt.location && (
                        <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark mt-1.5 flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-duo-teal shrink-0" />
                          {evt.location}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {upcomingEvents.length > 0 && (
              <div>
                <h3 className="font-display font-extrabold text-sm uppercase tracking-wide text-ink-secondary-light dark:text-ink-secondary-dark mb-3">
                  Coming Up
                </h3>
                <div className="card-duo divide-y-2 divide-border-subtle-light dark:divide-border-subtle-dark overflow-hidden">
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
                      <span className="px-2.5 py-1 rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark font-mono text-[11px] font-bold text-ink-secondary-light dark:text-ink-secondary-dark shrink-0">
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
            <h2 className="font-display font-black text-lg text-ink-primary-light dark:text-ink-primary-dark flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-duo-teal" />
              <span>Pinned Notes</span>
            </h2>
            <Link
              href="/notes"
              className="text-xs font-display font-extrabold text-duo-greenDark dark:text-duo-green hover:underline flex items-center gap-1"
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
                    <h3 className="font-display font-extrabold text-sm text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green line-clamp-1 transition">
                      {note.title}
                    </h3>
                    {note.isPinned && <Pin className="w-3.5 h-3.5 text-duo-amber fill-current shrink-0" />}
                  </div>
                  <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark line-clamp-3 leading-relaxed">
                    {note.content.replace(/[#*`>-]/g, '').trim()}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between text-[11px]">
                  <span className="px-2 py-0.5 rounded-lg bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green font-mono font-bold">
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
