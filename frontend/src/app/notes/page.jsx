'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playPopSound } from '../../lib/sound';
import Navbar from '../../components/Navbar';
import ZenMascot from '../../components/ZenMascot';
import QuickAddModal from '../../components/QuickAddModal';
import NoteModal from '../../components/NoteModal';
import {
  Plus,
  Search,
  Pin,
  BookOpen,
} from 'lucide-react';

export default function NotesPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [notes, setNotes] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const loadNotes = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await api.getNotes({
        search: search || undefined,
        tag: selectedTag !== 'All' ? selectedTag : undefined,
      });
      if (res.success) {
        setNotes(res.data);
        if (res.availableTags) {
          setAvailableTags(res.availableTags);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, search, selectedTag]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark transition-colors">
      <Navbar onOpenQuickAdd={() => setQuickAddOpen(true)} onDataRefresh={loadNotes} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-7 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        <div className="card-duo p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold text-duo-teal px-2.5 py-0.5 rounded-full bg-duo-greenTint dark:bg-duo-greenTintDark mb-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Study Notebook
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight">
              Your Notes
            </h1>
          </div>

          <button
            onClick={() => setQuickAddOpen(true)}
            className="btn-duo-green inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>New Note</span>
          </button>
        </div>

        {/* Search & Tag Chips */}
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-ink-muted-light dark:text-ink-muted-dark" />
            <input
              type="text"
              placeholder="Search formulas, lecture notes, or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-surface-light dark:bg-surface-dark border-2 border-border-subtle-light dark:border-border-subtle-dark focus:border-duo-green outline-none text-xs font-medium placeholder:text-ink-muted-light text-ink-primary-light dark:text-ink-primary-dark"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
            <button
              onClick={() => setSelectedTag('All')}
              className={`px-3.5 py-1.5 rounded-xl font-display font-extrabold transition shrink-0 border-2 ${
                selectedTag === 'All'
                  ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878] dark:border-[#3c6e26]'
                  : 'bg-surface-light dark:bg-surface-dark border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark'
              }`}
            >
              All ({notes.length})
            </button>
            {availableTags.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTag(t)}
                className={`px-3.5 py-1.5 rounded-xl font-mono font-bold transition shrink-0 border-2 ${
                  selectedTag === t
                    ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-[#a5e878] dark:border-[#3c6e26]'
                    : 'bg-surface-light dark:bg-surface-dark border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        </div>

        {/* Notes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.length === 0 ? (
            <div className="col-span-full card-duo p-10 text-center space-y-2">
              <ZenMascot size={56} className="mx-auto" />
              <p className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark">
                No notes yet
              </p>
              <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Tap "New Note" to jot down exam formulas or class summaries.
              </p>
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note._id}
                onClick={() => {
                  setSelectedNote(note);
                  setNoteModalOpen(true);
                }}
                className="card-duo p-5 cursor-pointer hover:border-[#a5e878] dark:hover:border-[#4b8532] transition group flex flex-col justify-between min-h-[175px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark group-hover:text-duo-greenDark dark:group-hover:text-duo-green transition line-clamp-1">
                      {note.title}
                    </h3>
                    {note.isPinned && <Pin className="w-4 h-4 text-duo-amber fill-current shrink-0" />}
                  </div>
                  <p className="text-xs text-ink-secondary-light dark:text-ink-secondary-dark line-clamp-4 leading-relaxed">
                    {note.content.replace(/^[#>*\s-]+/gm, '').replace(/[*`]/g, '').trim()}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border-subtle-light dark:border-border-subtle-dark flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {note.tags?.slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-lg bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green font-mono font-bold"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono text-ink-muted-light dark:text-ink-muted-dark">
                    {new Date(note.updatedAt || note.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialTab="note"
        onCreated={() => {
          playPopSound();
          loadNotes();
        }}
      />

      <NoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        note={selectedNote}
        onUpdated={() => loadNotes()}
        onDeleted={() => loadNotes()}
      />
    </div>
  );
}
