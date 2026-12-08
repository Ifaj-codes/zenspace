'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function TaskModal({ isOpen, onClose, task, onUpdated, onDeleted }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    dueDate: '',
    status: 'pending',
    courseCode: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'Medium',
        dueDate: task.dueDate || '',
        status: task.status || 'pending',
        courseCode: task.courseCode || 'General',
      });
      setError('');
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.updateTask(task._id, form);
      if (onUpdated) onUpdated(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task?')) return;
    setLoading(true);
    try {
      await api.deleteTask(task._id);
      if (onDeleted) onDeleted(task._id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    setLoading(true);
    try {
      const res = await api.toggleTask(task._id);
      if (onUpdated) onUpdated(res.data);
      setForm((prev) => ({ ...prev, status: res.data.status }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="card-duo w-full max-w-md overflow-hidden shadow-2xl animate-pop">
        <div className="px-5 py-3.5 border-b-2 border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between">
          <span className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark">
            Edit Task · <span className="font-display text-xs text-duo-greenDark dark:text-duo-green">{task.courseCode || 'General'}</span>
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-ink-muted-light dark:text-ink-muted-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-duo-coralTint dark:bg-rose-950/40 border-2 border-[#ffc5c5] text-duo-coral text-xs font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Due Date *
              </label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 text-xs font-display font-bold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              >
                <option value="High">🔥 High</option>
                <option value="Medium">⚡ Medium</option>
                <option value="Low">🌿 Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Category / Tag
              </label>
              <input
                type="text"
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Status
              </label>
              <button
                type="button"
                onClick={handleToggle}
                className={`w-full py-2 px-3 text-xs font-display font-extrabold rounded-xl border-2 flex items-center justify-center gap-1.5 transition ${
                  form.status === 'completed'
                    ? 'border-duo-green text-duo-greenDark bg-duo-greenTint dark:bg-duo-greenTintDark dark:text-duo-green'
                    : 'border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark bg-surface-muted-light dark:bg-surface-muted-dark'
                }`}
              >
                {form.status === 'completed' ? '✓ Completed' : 'Pending'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-between border-t-2 border-border-subtle-light dark:border-border-subtle-dark">
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-3 py-2 text-xs font-display font-bold text-duo-coral hover:bg-duo-coralTint dark:hover:bg-rose-950/30 rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-duo-white px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-duo-green px-5 py-2 text-xs uppercase disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
