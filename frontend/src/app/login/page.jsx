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
  Zap,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, loginDemo } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        router.push('/');
      } else {
        setError(res.message || 'Invalid credentials');
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await loginDemo();
      if (res.success) {
        router.push('/');
      } else {
        setError(res.message || 'Demo login failed');
      }
    } catch (err) {
      setError(err.message || 'Demo login failed');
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
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <ZenMascot mood="happy" size={82} className="mx-auto animate-wiggle" />
            <h1 className="text-3xl font-display font-black tracking-tight text-ink-primary-light dark:text-ink-primary-dark">
              Welcome to ZenSpace!
            </h1>
            <p className="text-sm text-ink-secondary-light dark:text-ink-secondary-dark font-medium">
              Tasks, schedule, notes, focus timer & assistant — built for daily calm.
            </p>
          </div>

          <div className="card-duo p-6 sm:p-7 space-y-5">
            <div>
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={submitting}
                className="btn-duo-green w-full py-3.5 px-4 flex items-center justify-center gap-2 text-sm uppercase disabled:opacity-60"
              >
                <Zap className="w-4 h-4 fill-current text-duo-gold" />
                <span>{submitting ? 'Opening workspace...' : 'Open Demo Workspace'}</span>
              </button>
              <p className="text-[11px] font-semibold text-center text-ink-muted-light dark:text-ink-muted-dark mt-2">
                No sign-up needed • Personalize your name & goals anytime
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border-subtle-light dark:border-border-subtle-dark border-t border-border-subtle-light dark:border-border-subtle-dark" />
              <span className="font-display font-extrabold text-[11px] uppercase text-ink-muted-light dark:text-ink-muted-dark shrink-0">
                or sign in
              </span>
              <div className="h-px flex-1 bg-border-subtle-light dark:border-border-subtle-dark border-t border-border-subtle-light dark:border-border-subtle-dark" />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-duo-coralTint dark:bg-rose-950/40 border-2 border-[#ffc5c5] dark:border-rose-800/60 text-duo-coral text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-extrabold text-ink-secondary-light dark:text-ink-secondary-dark mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark focus:border-duo-green outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-duo-white w-full py-3 px-4 text-xs uppercase flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-1 text-center text-xs font-medium text-ink-secondary-light dark:text-ink-secondary-dark">
              New to ZenSpace?{' '}
              <Link href="/register" className="font-display font-extrabold text-duo-greenDark dark:text-duo-green hover:underline">
                Create free account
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
