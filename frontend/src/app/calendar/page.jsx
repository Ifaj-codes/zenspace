'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playSuccessChime, playPopSound } from '../../lib/sound';
import Navbar from '../../components/Navbar';
import QuickAddModal from '../../components/QuickAddModal';
import EventModal from '../../components/EventModal';
import TaskModal from '../../components/TaskModal';
import CelebrationToast from '../../components/CelebrationToast';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  CalendarDays,
} from 'lucide-react';

export default function CalendarPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState({ events: [], taskDeadlines: [], combined: [] });
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [toast, setToast] = useState({ visible: false, message: '', xp: 20 });
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await api.getCalendarSync({ month: monthStr });
      if (res.success && res.data) {
        setCalendarData(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, monthStr]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else {
      const d = new Date(currentDate);
      d.setDate(d.getDate() - 7);
      setCurrentDate(d);
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + 7);
      setCurrentDate(d);
    }
  };

  const handleToggleTask = async (taskId, e) => {
    e.stopPropagation();
    playSuccessChime();
    setToast({ visible: true, message: 'Deadline cleared!', xp: 20 });
    setTimeout(() => setToast((p) => ({ ...p, visible: false })), 2200);
    try {
      await api.toggleTask(taskId);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const todayISO = new Date().toISOString().split('T')[0];

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const getISO = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const filterItems = (items) => {
    if (selectedCategory === 'All') return items;
    if (selectedCategory === 'Deadlines') return items.filter((i) => i.isTaskDeadline);
    return items.filter((i) => i.category === selectedCategory);
  };

  const getWeekDates = () => {
    const curr = new Date(currentDate);
    const day = curr.getDay();
    const diff = curr.getDate() - day;
    const weekStart = new Date(curr.setDate(diff));
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const weekDates = getWeekDates();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark transition-colors">
      <Navbar onOpenQuickAdd={() => setQuickAddOpen(true)} onDataRefresh={loadData} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-7 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        {/* Header Bar */}
        <div className="card-duo p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold text-duo-blueDark dark:text-duo-blue px-2.5 py-0.5 rounded-full bg-duo-blueTint dark:bg-[#172e3a] mb-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              Class & Deadline Sync
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight">
              {monthNames[month]} {year}
            </h1>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            {/* View Mode */}
            <div className="flex items-center bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl border border-border-subtle-light dark:border-border-subtle-dark text-xs font-display font-bold">
              <button
                onClick={() => setViewMode('month')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs'
                    : 'text-ink-muted-light dark:text-ink-muted-dark'
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'week'
                    ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs'
                    : 'text-ink-muted-light dark:text-ink-muted-dark'
                }`}
              >
                Week
              </button>
            </div>

            {/* Navigation */}
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrev}
                className="btn-duo-white p-2 rounded-xl"
                aria-label="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className="btn-duo-white px-3 py-1.5 text-xs rounded-xl"
              >
                Today
              </button>
              <button
                onClick={handleNext}
                className="btn-duo-white p-2 rounded-xl"
                aria-label="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => setQuickAddOpen(true)}
              className="btn-duo-blue inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Event</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
          {[
            { id: 'All', label: 'All' },
            { id: 'Deadlines', label: 'Deadlines' },
            { id: 'Focus', label: 'Focus Blocks' },
            { id: 'Study', label: 'Study' },
            { id: 'Meeting', label: 'Meetings' },
            { id: 'Exam', label: 'Milestones' },
            { id: 'Personal', label: 'Personal' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl font-display font-extrabold transition shrink-0 border-2 ${
                selectedCategory === cat.id
                  ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878] dark:border-[#3c6e26]'
                  : 'bg-surface-light dark:bg-surface-dark border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark hover:border-border-strong-light'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Month View Grid */}
        {viewMode === 'month' && (
          <div className="card-duo overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 border-b-2 border-border-subtle-light dark:border-border-subtle-dark text-center py-3 text-xs font-display font-extrabold uppercase tracking-wider text-ink-secondary-light dark:text-ink-secondary-dark bg-surface-muted-light/60 dark:bg-surface-muted-dark/60">
                <span>Sun</span>
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
              </div>

              <div className="grid grid-cols-7 auto-rows-[122px] divide-x-2 divide-y-2 divide-border-subtle-light dark:divide-border-subtle-dark">
                {Array.from({ length: firstDay }).map((_, i) => (
                  <div key={`blank-${i}`} className="bg-canvas-light/50 dark:bg-canvas-dark/50 p-2" />
                ))}

                {Array.from({ length: totalDays }).map((_, i) => {
                  const dayNum = i + 1;
                  const iso = getISO(dayNum);
                  const isToday = iso === todayISO;
                  const dayItems = filterItems(calendarData.combined.filter((item) => item.date === iso));

                  return (
                    <div
                      key={`day-${dayNum}`}
                      className={`p-2 flex flex-col justify-between overflow-hidden transition ${
                        isToday ? 'bg-duo-greenTint/45 dark:bg-duo-greenTintDark/45' : 'hover:bg-surface-muted-light/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-display font-extrabold ${
                            isToday
                              ? 'w-6 h-6 rounded-full bg-duo-green text-white flex items-center justify-center shadow-xs'
                              : 'text-ink-secondary-light dark:text-ink-secondary-dark'
                          }`}
                        >
                          {dayNum}
                        </span>
                      </div>

                      <div className="space-y-1 mt-1 overflow-y-auto max-h-[84px]">
                        {dayItems.map((item) => {
                          if (item.isTaskDeadline) {
                            return (
                              <div
                                key={item._id}
                                onClick={() => {
                                  setSelectedTask({
                                    _id: item.originalTaskId,
                                    title: item.title,
                                    description: item.description,
                                    priority: item.priority,
                                    dueDate: item.date,
                                    status: item.status,
                                    courseCode: item.courseCode,
                                  });
                                  setTaskModalOpen(true);
                                }}
                                className="px-2 py-1 rounded-lg text-[11px] font-display font-bold bg-duo-coralTint dark:bg-rose-950/50 text-duo-coral border border-[#ffc5c5] dark:border-rose-800/60 truncate cursor-pointer flex items-center justify-between gap-1"
                              >
                                <span className={`truncate ${item.status === 'completed' ? 'line-through opacity-50' : ''}`}>
                                  {item.title}
                                </span>
                                <button
                                  onClick={(e) => handleToggleTask(item.originalTaskId, e)}
                                  className="shrink-0"
                                >
                                  {item.status === 'completed' && <Check className="w-3 h-3 text-duo-green stroke-[3]" />}
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={item._id}
                              onClick={() => {
                                setSelectedEvent(item);
                                setEventModalOpen(true);
                              }}
                              className="px-2 py-1 rounded-lg text-[11px] bg-duo-blueTint dark:bg-[#172e3a] border border-[#b4e6fd] dark:border-[#244a5d] text-duo-blueDark dark:text-duo-blue truncate cursor-pointer hover:opacity-90 font-semibold"
                            >
                              <span className="font-mono text-[10px] mr-1">{item.startTime}</span>
                              <span className="truncate">{item.title}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Week View Grid */}
        {viewMode === 'week' && (
          <div className="card-duo overflow-x-auto">
            <div className="min-w-[680px] grid grid-cols-7 divide-x-2 divide-border-subtle-light dark:divide-border-subtle-dark min-h-[420px]">
              {weekDates.map((d) => {
                const iso = d.toISOString().split('T')[0];
                const isToday = iso === todayISO;
                const dayItems = filterItems(calendarData.combined.filter((item) => item.date === iso));

                return (
                  <div
                    key={iso}
                    className={`flex flex-col ${isToday ? 'bg-duo-greenTint/35 dark:bg-duo-greenTintDark/35' : ''}`}
                  >
                    <div className="p-3 border-b-2 border-border-subtle-light dark:border-border-subtle-dark text-center bg-surface-muted-light/50 dark:bg-surface-muted-dark/50">
                      <p className="text-[11px] font-display font-extrabold text-ink-muted-light dark:text-ink-muted-dark uppercase tracking-wider">
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p
                        className={`text-base font-display font-black mt-0.5 ${
                          isToday ? 'text-duo-greenDark dark:text-duo-green' : 'text-ink-primary-light dark:text-ink-primary-dark'
                        }`}
                      >
                        {d.getDate()}
                      </p>
                    </div>

                    <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                      {dayItems.length === 0 ? (
                        <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark text-center pt-8 font-medium">
                          Free day
                        </p>
                      ) : (
                        dayItems.map((item) => (
                          <div
                            key={item._id}
                            onClick={() => {
                              if (item.isTaskDeadline) {
                                setSelectedTask({
                                  _id: item.originalTaskId,
                                  title: item.title,
                                  description: item.description,
                                  priority: item.priority,
                                  dueDate: item.date,
                                  status: item.status,
                                  courseCode: item.courseCode,
                                });
                                setTaskModalOpen(true);
                              } else {
                                setSelectedEvent(item);
                                setEventModalOpen(true);
                              }
                            }}
                            className={`p-2.5 rounded-xl text-xs cursor-pointer transition border-2 ${
                              item.isTaskDeadline
                                ? 'bg-duo-coralTint dark:bg-rose-950/50 border-[#ffc5c5] dark:border-rose-800/60 text-duo-coral'
                                : 'bg-duo-blueTint dark:bg-[#172e3a] border-[#b4e6fd] dark:border-[#244a5d] text-duo-blueDark dark:text-duo-blue'
                            }`}
                          >
                            <div className="font-mono text-[10px] font-bold mb-0.5">
                              {item.startTime ? `${item.startTime} – ${item.endTime}` : 'Deadline'}
                            </div>
                            <p className="font-display font-extrabold line-clamp-2">{item.title}</p>
                            {item.location && (
                              <p className="text-[10px] opacity-80 mt-1">{item.location}</p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <CelebrationToast visible={toast.visible} message={toast.message} xp={toast.xp} />

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialTab="event"
        onCreated={() => {
          playPopSound();
          loadData();
        }}
      />

      <EventModal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        event={selectedEvent}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={selectedTask}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />
    </div>
  );
}
