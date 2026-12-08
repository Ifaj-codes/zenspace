'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';

export default function QuickAddModal({ isOpen, onClose, onCreated, initialTab = 'task' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  const todayStr = new Date().toISOString().split('T')[0];

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'High',
    dueDate: todayStr,
    courseCode: 'Work',
  });

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: todayStr,
    startTime: '10:00',
    endTime: '11:30',
    category: 'Focus',
    location: '',
  });

  const [noteForm, setNoteForm] = useState({
    title: '',
    content: '',
    tags: 'Focus, Ideas',
    isPinned: false,
    color: 'default',
  });

  if (!isOpen) return null;

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!taskForm.title.trim()) {
      setError('Task title is required.');
      return;
    }
    setLoading(true);
    try {
      await api.createTask(taskForm);
      onCreated('task');
      onClose();
      setTaskForm({
        title: '',
        description: '',
        priority: 'High',
        dueDate: todayStr,
        courseCode: 'Work',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEventSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!eventForm.title.trim()) {
      setError('Event title is required.');
      return;
    }
    setLoading(true);
    try {
      await api.createEvent(eventForm);
      onCreated('event');
      onClose();
      setEventForm({
        title: '',
        description: '',
        date: todayStr,
        startTime: '10:00',
        endTime: '11:30',
        category: 'Focus',
        location: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!noteForm.title.trim()) {
      setError('Note title is required.');
      return;
    }
    setLoading(true);
    try {
      const tagsArray = noteForm.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await api.createNote({
        ...noteForm,
        tags: tagsArray,
      });
      onCreated('note');
      onClose();
      setNoteForm({
        title: '',
        content: '',
        tags: 'Focus, Ideas',
        isPinned: false,
        color: 'default',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="card-duo w-full max-w-lg overflow-hidden shadow-2xl animate-pop">
        <div className="px-5 pt-4 pb-3 border-b-2 border-border-subtle-light dark:border-border-subtle-dark">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-black text-lg text-ink-primary-light dark:text-ink-primary-dark">
              Quick Add
            </h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-ink-muted-light dark:text-ink-muted-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-surface-muted-light dark:bg-surface-muted-dark p-1 rounded-xl text-xs font-display font-extrabold">
            <button
              type="button"
              onClick={() => { setActiveTab('task'); setError(''); }}
              className={`py-2 rounded-lg transition ${
                activeTab === 'task'
                  ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs'
                  : 'text-ink-secondary-light dark:text-ink-secondary-dark'
              }`}
            >
              Task
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('event'); setError(''); }}
              className={`py-2 rounded-lg transition ${
                activeTab === 'event'
                  ? 'bg-white dark:bg-surface-dark text-duo-blueDark dark:text-duo-blue shadow-xs'
                  : 'text-ink-secondary-light dark:text-ink-secondary-dark'
              }`}
            >
              Schedule / Event
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('note'); setError(''); }}
              className={`py-2 rounded-lg transition ${
                activeTab === 'note'
                  ? 'bg-white dark:bg-surface-dark text-duo-teal shadow-xs'
                  : 'text-ink-secondary-light dark:text-ink-secondary-dark'
              }`}
            >
              Note
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-duo-coralTint dark:bg-rose-950/40 border-2 border-[#ffc5c5] text-duo-coral text-xs font-bold">
            {error}
          </div>
        )}

        {/* Task Form */}
        {activeTab === 'task' && (
          <form onSubmit={handleTaskSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Task Title *
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. Finish design draft or study chapter 4"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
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
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Priority *
                </label>
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-display font-bold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                >
                  <option value="High">🔥 High Priority</option>
                  <option value="Medium">⚡ Medium Priority</option>
                  <option value="Low">🌿 Low Priority</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Category / Tag
              </label>
              <input
                type="text"
                placeholder="Work, Study, Project, Health, or custom tag"
                value={taskForm.courseCode}
                onChange={(e) => setTaskForm({ ...taskForm, courseCode: e.target.value })}
                className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Notes (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Any extra context..."
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full px-3.5 py-2 text-xs rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-duo-white px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-duo-green px-5 py-2 text-xs uppercase disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Add Task'}
              </button>
            </div>
          </form>
        )}

        {/* Event Form */}
        {activeTab === 'event' && (
          <form onSubmit={handleEventSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Event Title *
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. Deep Focus Block or Team Sync"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-blue outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={eventForm.date}
                  onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Category *
                </label>
                <select
                  value={eventForm.category}
                  onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-display font-bold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                >
                  <option value="Focus">Focus Block</option>
                  <option value="Study">Study Session</option>
                  <option value="Meeting">Meeting / Sync</option>
                  <option value="Exam">Milestone / Exam</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={eventForm.startTime}
                  onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={eventForm.endTime}
                  onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Location / Link
              </label>
              <input
                type="text"
                placeholder="Desk, Room 204, or Video Link"
                value={eventForm.location}
                onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                className="w-full px-3.5 py-2 text-xs rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-duo-white px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-duo-blue px-5 py-2 text-xs uppercase disabled:opacity-50"
              >
                {loading ? 'Adding...' : 'Add Event'}
              </button>
            </div>
          </form>
        )}

        {/* Note Form */}
        {activeTab === 'note' && (
          <form onSubmit={handleNoteSubmit} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Note Title *
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. Key Takeaways & Ideas"
                value={noteForm.title}
                onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                placeholder="Focus, Work, Reading"
                value={noteForm.tags}
                onChange={(e) => setNoteForm({ ...noteForm, tags: e.target.value })}
                className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                Content (Markdown supported)
              </label>
              <textarea
                rows={4}
                placeholder="Write notes, key points, or checklists..."
                value={noteForm.content}
                onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-duo-white px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-duo-green px-5 py-2 text-xs uppercase disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
