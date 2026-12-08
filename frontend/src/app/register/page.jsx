'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import ZenMascot from '../../components/ZenMascot';
import {
  ArrowRight,
  Sun,
  Moon,
  AlertCircle,
} from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Student',
    workspace: 'Personal & Study',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register(form);
      if (res.success) {
        router.push('/');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark transition-colors">
      <header className="px-6 py-4 flex items-center justify-between border-b-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light/80 dark:bg-surface-dark/80">
        <Link href="/" className="flex items-center gap-2.5">
          <ZenMascot size={36} />
          <span className="font-display font-black text-xl text-duo-greenDark dark:text-duo-green">
            zenspace
          </span>
        </Link>
        <button
          onClick={toggleTheme}
          className="btn-duo-white p-2 rounded-xl"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-duo-gold" /> : <Moon className="w-4 h-4 text-duo-greenDark" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <div className="text-center space-y-2">
            <ZenMascot mood="happy" size={74} className="mx-auto" />
            <h1 className="text-3xl font-display font-black tracking-tight text-ink-primary-light dark:text-ink-primary-dark">
              Create your account
            </h1>
            <p className="text-sm text-ink-secondary-light dark:text-ink-secondary-dark font-medium">
              Set up your personal focus & productivity space in seconds
            </p>
          </div>

          <div className="card-duo p-6 sm:p-7 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-duo-coralTint dark:bg-rose-950/40 border-2 border-[#ffc5c5] dark:border-rose-800/60 text-duo-coral text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Rivera"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                    I am a...
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none font-display font-bold"
                  >
                    <option value="Student">Student</option>
                    <option value="Builder">Builder / Dev</option>
                    <option value="Creator">Creator</option>
                    <option value="Professional">Professional</option>
                    <option value="Explorer">Lifelong Learner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                    Focus Space
                  </label>
                  <select
                    value={form.workspace}
                    onChange={(e) => setForm({ ...form, workspace: e.target.value })}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark outline-none font-display font-bold"
                  >
                    <option value="Personal & Study">Personal & Study</option>
                    <option value="Work & Projects">Work & Projects</option>
                    <option value="All-in-One">All-in-One</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Password (6+ chars) *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-duo-green w-full py-3.5 px-4 text-sm uppercase flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{submitting ? 'Creating workspace...' : 'Start Using ZenSpace'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-1 text-center text-xs font-medium text-ink-secondary-light dark:text-ink-secondary-dark">
              Already have an account?{' '}
              <Link href="/login" className="font-display font-extrabold text-duo-greenDark dark:text-duo-green hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-ink-muted-light dark:text-ink-muted-dark font-medium">
        ZenSpace — Friendly Productivity & Focus Platform
      </footer>
    </div>
  );
}
