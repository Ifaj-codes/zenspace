'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playSuccessChime, playPopSound } from '../../lib/sound';
import Navbar from '../../components/Navbar';
import ZenMascot from '../../components/ZenMascot';
import CelebrationToast from '../../components/CelebrationToast';
import QuickAddModal from '../../components/QuickAddModal';
import TaskModal from '../../components/TaskModal';
import CleanSelect from '../../components/CleanSelect';
import {
  Check,
  Plus,
  Search,
  CheckSquare,
  Zap,
} from 'lucide-react';

export default function TasksPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState('Work');
  const [quickPriority, setQuickPriority] = useState('High');
  const [toast, setToast] = useState({ visible: false, message: '', xp: 20 });

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const loadTasks = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await api.getTasks({
        search: search || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
      });
      if (res.success) {
        setTasks(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, search, statusFilter, priorityFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleToggleTask = async (taskId, e) => {
    e.stopPropagation();
    const target = tasks.find((t) => t._id === taskId);
    const willComplete = target?.status !== 'completed';

    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId ? { ...t, status: willComplete ? 'completed' : 'pending' } : t
      )
    );

    if (willComplete) {
      playSuccessChime();
      setToast({
        visible: true,
        message: 'Task done!',
        xp: target?.priority === 'High' ? 30 : 20,
      });
      setTimeout(() => setToast((p) => ({ ...p, visible: false })), 2200);
    } else {
      playPopSound();
    }

    try {
      await api.toggleTask(taskId);
    } catch (err) {
      console.error(err);
      loadTasks();
    }
  };

  const handleQuickAdd = async (e) => {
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

  const activeTasks = tasks.filter((t) => t.status !== 'completed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const priorityBadge = (p) => {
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
      <Navbar onOpenQuickAdd={() => setQuickAddOpen(true)} onDataRefresh={loadTasks} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-7 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        <div className="card-duo p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold text-duo-amberDark dark:text-duo-amber px-2.5 py-0.5 rounded-full bg-duo-amberTint dark:bg-[#2f2412] mb-1.5">
              <CheckSquare className="w-3.5 h-3.5" />
              All Tasks & Goals
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight">
              Your Tasks
            </h1>
          </div>

          <button
            onClick={() => setQuickAddOpen(true)}
            className="btn-duo-green inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Task</span>
          </button>
        </div>

        {/* Inline Quick Capture */}
        <form onSubmit={handleQuickAdd} className="card-duo p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            placeholder="Add a task, goal, or reminder... (Enter)"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            className="flex-1 h-10 px-3.5 text-sm font-medium rounded-xl bg-surface-muted-light/70 dark:bg-surface-muted-dark border border-transparent focus:border-duo-green outline-none transition text-ink-primary-light dark:text-ink-primary-dark placeholder:text-ink-muted-light"
          />
          <div className="flex items-center gap-2">
            <CleanSelect
              value={quickCategory}
              onChange={setQuickCategory}
              ariaLabel="Category"
              buttonClassName="h-10 px-3 min-w-[96px] text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark cursor-pointer hover:border-border-strong-light"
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
              buttonClassName="h-10 px-3 min-w-[92px] text-xs font-display font-bold rounded-xl bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark cursor-pointer hover:border-border-strong-light"
              options={[
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className="btn-duo-green h-10 px-5 text-xs uppercase disabled:opacity-40"
            >
              Add
            </button>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted-light dark:text-ink-muted-dark pointer-events-none" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none text-xs font-medium placeholder:text-ink-muted-light text-ink-primary-light dark:text-ink-primary-dark"
            />
          </div>

          <div className="flex items-center gap-2">
            <CleanSelect
              value={priorityFilter}
              onChange={setPriorityFilter}
              ariaLabel="Filter by priority"
              buttonClassName="h-10 px-3 min-w-[118px] rounded-xl bg-surface-light dark:bg-surface-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark font-display font-bold cursor-pointer hover:border-border-strong-light"
              options={[
                { value: 'All', label: 'All Priorities' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />

            <CleanSelect
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filter by status"
              buttonClassName="h-10 px-3 min-w-[110px] rounded-xl bg-surface-light dark:bg-surface-dark border border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark font-display font-bold cursor-pointer hover:border-border-strong-light"
              options={[
                { value: 'All', label: 'All Status' },
                { value: 'pending', label: 'Pending' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
        </div>

        {/* Active Task List */}
        <div className="space-y-3">
          {activeTasks.length === 0 ? (
            <div className="card-duo p-8 text-center space-y-2">
              <ZenMascot mood="celebrate" size={56} className="mx-auto" />
              <p className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark">
                All tasks clear!
              </p>
              <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                No active tasks match this filter.
              </p>
            </div>
          ) : (
            activeTasks.map((task) => (
              <div
                key={task._id}
                onClick={() => {
                  setSelectedTask(task);
                  setTaskModalOpen(true);
                }}
                className="card-duo p-4 flex items-start gap-3.5 group cursor-pointer hover:border-[#a5e878] dark:hover:border-[#4b8532] transition"
              >
                <button
                  onClick={(e) => handleToggleTask(task._id, e)}
                  title="Mark complete"
                  className="mt-0.5 w-7 h-7 rounded-xl border-2 border-[#b5ceb0] dark:border-[#3e5c4a] border-b-4 bg-canvas-light dark:bg-canvas-dark hover:border-duo-green hover:bg-duo-greenTint flex items-center justify-center transition active:translate-y-[2px] active:border-b-2 shrink-0"
                >
                  <Check className="w-4 h-4 text-transparent group-hover:text-duo-green transition stroke-[3]" />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display font-extrabold text-[15px] text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green transition">
                      {task.title}
                    </p>
                    <span
                      className={`text-[11px] font-display font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${priorityBadge(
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

                  <div className="flex items-center gap-2 mt-2 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-lg bg-duo-blueTint dark:bg-[#172e3a] text-duo-blueDark dark:text-duo-blue font-display">
                      {task.courseCode || 'General'}
                    </span>
                    <span className="font-mono text-ink-muted-light dark:text-ink-muted-dark">
                      Due {task.dueDate}
                    </span>
                    <span className="ml-auto text-duo-amber font-display font-extrabold flex items-center gap-0.5">
                      <Zap className="w-3 h-3 fill-current" />+{task.priority === 'High' ? 30 : 20} XP
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Completed Section */}
        {completedTasks.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
              Completed ({completedTasks.length})
            </h2>

            <div className="space-y-2">
              {completedTasks.map((task) => (
                <div
                  key={task._id}
                  onClick={() => {
                    setSelectedTask(task);
                    setTaskModalOpen(true);
                  }}
                  className="px-4 py-3 rounded-2xl bg-surface-muted-light/70 dark:bg-surface-muted-dark/70 border border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between gap-3 cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                      onClick={(e) => handleToggleTask(task._id, e)}
                      className="w-6 h-6 rounded-lg bg-duo-green text-white flex items-center justify-center shrink-0"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <p className="text-xs font-semibold line-through text-ink-muted-light dark:text-ink-muted-dark truncate">
                      {task.title}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-ink-muted-light dark:text-ink-muted-dark shrink-0">
                    {task.dueDate}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <CelebrationToast visible={toast.visible} message={toast.message} xp={toast.xp} />

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialTab="task"
        onCreated={() => {
          playPopSound();
          loadTasks();
        }}
      />

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={selectedTask}
        onUpdated={() => loadTasks()}
        onDeleted={() => loadTasks()}
      />
    </div>
  );
}
