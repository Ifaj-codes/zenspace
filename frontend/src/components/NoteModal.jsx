'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Pin,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';

export default function NoteModal({ isOpen, onClose, note, onUpdated, onDeleted }) {
  const [form, setForm] = useState({
    title: '',
    content: '',
    tags: '',
    isPinned: false,
    color: 'default',
  });
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (note) {
      setForm({
        title: note.title || '',
        content: note.content || '',
        tags: Array.isArray(note.tags) ? note.tags.join(', ') : '',
        isPinned: Boolean(note.isPinned),
        color: note.color || 'default',
      });
      setError('');
      setIsPreview(false);
    }
  }, [note]);

  if (!isOpen || !note) return null;

  const insertMarkdown = (before, after = '') => {
    const textarea = document.getElementById('note-modal-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const prev = textarea.value;
    const selected = prev.substring(start, end);
    const replacement = `${before}${selected || 'text'}${after}`;
    const nextContent = prev.substring(0, start) + replacement + prev.substring(end);
    setForm({ ...form, content: nextContent });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Note title is required.');
      return;
    }
    setLoading(true);
    try {
      const tagsArray = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.updateNote(note._id, {
        title: form.title,
        content: form.content,
        tags: tagsArray,
        isPinned: form.isPinned,
        color: form.color,
      });

      if (onUpdated) onUpdated(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this note?')) return;
    setLoading(true);
    try {
      await api.deleteNote(note._id);
      if (onDeleted) onDeleted(note._id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderMarkdown = (text) => {
    if (!text) return '<p class="text-ink-muted-light dark:text-ink-muted-dark italic">Empty note.</p>';
    return text
      .replace(/^### (.*$)/gim, '<h3 class="text-xs font-extrabold my-2 text-ink-primary-light dark:text-ink-primary-dark uppercase">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-sm font-bold my-2 text-ink-primary-light dark:text-ink-primary-dark">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-base font-extrabold my-3 text-ink-primary-light dark:text-ink-primary-dark">$1</h1>')
      .replace(/^\> (.*$)/gim, '<blockquote class="border-l-4 border-duo-green pl-3 py-1 my-2 italic text-ink-secondary-light dark:text-ink-secondary-dark">$1</blockquote>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      .replace(/\`(.*?)\`/gim, '<code class="px-1.5 py-0.5 rounded bg-surface-muted-light dark:bg-surface-muted-dark font-mono text-[11px]">$1</code>')
      .replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc text-xs my-0.5">$1</li>')
      .replace(/\n$/gim, '<br />')
      .replace(/\n/gim, '<br />');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="card-duo w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-pop">
        <div className="px-5 py-3.5 border-b-2 border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, isPinned: !form.isPinned })}
              title={form.isPinned ? 'Unpin note' : 'Pin note'}
              className={`p-1.5 rounded-xl transition ${
                form.isPinned ? 'text-duo-amber bg-duo-amberTint dark:bg-[#2f2412]' : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
              }`}
            >
              <Pin className="w-4 h-4 fill-current" />
            </button>
            <span className="font-display font-black text-base text-ink-primary-light dark:text-ink-primary-dark">
              Study Note
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-surface-muted-light dark:bg-surface-muted-dark rounded-xl p-1 text-xs font-display font-extrabold">
              <button
                type="button"
                onClick={() => setIsPreview(false)}
                className={`px-3 py-1 rounded-lg transition ${
                  !isPreview ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs' : 'text-ink-muted-light'
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setIsPreview(true)}
                className={`px-3 py-1 rounded-lg transition ${
                  isPreview ? 'bg-white dark:bg-surface-dark text-duo-greenDark dark:text-duo-green shadow-xs' : 'text-ink-muted-light'
                }`}
              >
                Preview
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-ink-muted-light dark:text-ink-muted-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-duo-coralTint dark:bg-rose-950/40 border-2 border-[#ffc5c5] text-duo-coral text-xs font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none focus:border-duo-green transition"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none"
            />
          </div>

          {!isPreview ? (
            <div>
              <div className="flex items-center gap-1 mb-1.5 p-1 bg-surface-muted-light dark:bg-surface-muted-dark rounded-xl border border-border-subtle-light dark:border-border-subtle-dark text-xs">
                <button
                  type="button"
                  onClick={() => insertMarkdown('**', '**')}
                  className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-surface-dark font-mono text-[11px] font-bold"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('*', '*')}
                  className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-surface-dark font-mono text-[11px] italic"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('### ')}
                  className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-surface-dark font-mono text-[11px] font-bold"
                >
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('- ')}
                  className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-surface-dark font-mono text-[11px] font-bold"
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown('`', '`')}
                  className="px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-surface-dark font-mono text-[11px] font-bold"
                >
                  Code
                </button>
              </div>

              <textarea
                id="note-modal-textarea"
                rows={9}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs font-mono leading-relaxed rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none resize-none"
              />
            </div>
          ) : (
            <div
              className="p-4 min-h-[200px] rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-muted-light/50 dark:bg-surface-muted-dark/50 text-xs leading-relaxed"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(form.content) }}
            />
          )}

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
              <button
                type="button"
                onClick={onClose}
                className="btn-duo-white px-4 py-2 text-xs"
              >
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
          </div>
        </form>
      </div>
    </div>
  );
}
