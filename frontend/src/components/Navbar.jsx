'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isSoundEnabled, toggleSoundSetting } from '../lib/sound';
import ZenMascot from './ZenMascot';
import {
  Home,
  CalendarDays,
  CheckSquare,
  BookOpen,
  Plus,
  Sun,
  Moon,
  LogOut,
  RotateCcw,
  Volume2,
  VolumeX,
  Flame,
  UserCheck,
} from 'lucide-react';
import { api } from '../lib/api';

export default function Navbar({ onOpenQuickAdd, onDataRefresh, streakCount = 5 }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, updateProfile, isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [reseeding, setReseeding] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  const navItems = [
    { label: 'Today', href: '/', icon: Home, color: 'text-[#58cc02]' },
    { label: 'Calendar', href: '/calendar', icon: CalendarDays, color: 'text-[#1cb0f6]' },
    { label: 'Tasks', href: '/tasks', icon: CheckSquare, color: 'text-[#ff9600]' },
    { label: 'Notes', href: '/notes', icon: BookOpen, color: 'text-[#2bb673]' },
  ];

  const handleToggleSound = () => {
    const next = toggleSoundSetting();
    setSoundOn(next);
  };

  const handleReseed = async () => {
    try {
      setReseeding(true);
      await api.reseedDemo();
      if (onDataRefresh) onDataRefresh();
    } catch (e) {
      alert('Failed: ' + e.message);
    } finally {
      setReseeding(false);
      setProfileOpen(false);
    }
  };

  const handleSaveName = (e) => {
    e.preventDefault();
    if (nameInput.trim()) {
      updateProfile({ name: nameInput.trim() });
    }
    setEditingName(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (!isAuthenticated) return null;

  return (
    <>
      {/* DESKTOP LEFT SIDEBAR */}
      <aside className="hidden md:flex flex-col justify-between w-64 shrink-0 border-r-2 border-border-subtle-light dark:border-border-subtle-dark bg-surface-light dark:bg-surface-dark sticky top-0 h-screen px-4 py-5 z-30">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5 px-2 group">
            <ZenMascot size={38} className="group-hover:scale-105 transition-transform" />
            <div>
              <span className="font-display font-black text-xl tracking-tight text-duo-greenDark dark:text-duo-green block leading-none">
                zenspace
              </span>
              <span className="text-[11px] font-bold text-ink-muted-light dark:text-ink-muted-dark">
                Focus & Flow
              </span>
            </div>
          </Link>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl font-display font-extrabold text-sm uppercase tracking-wide transition-all ${
                    isActive
                      ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green border-2 border-[#a5e878] dark:border-[#3c6e26]'
                      : 'text-ink-secondary-light dark:text-ink-secondary-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark border-2 border-transparent'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-duo-green' : item.color}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            onClick={onOpenQuickAdd}
            className="w-full btn-duo-green py-3 px-4 flex items-center justify-center gap-2 text-sm uppercase"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Quick Add</span>
          </button>
        </div>

        {/* Bottom Profile & Controls */}
        <div className="space-y-3 pt-4 border-t-2 border-border-subtle-light dark:border-border-subtle-dark">
          <div className="flex items-center justify-between gap-2 px-1">
            <div
              title="Weekly Momentum"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amber font-display font-extrabold text-xs"
            >
              <Flame className="w-4 h-4 fill-current" />
              <span>{streakCount}d active</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleToggleSound}
                title={soundOn ? 'Mute chimes' : 'Enable chimes'}
                className="p-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
              >
                {soundOn ? <Volume2 className="w-4 h-4 text-duo-green" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                onClick={toggleTheme}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
              >
                {isDark ? <Sun className="w-4 h-4 text-duo-gold" /> : <Moon className="w-4 h-4 text-duo-greenDark" />}
              </button>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setEditingName(false);
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-2xl border-2 border-border-subtle-light dark:border-border-subtle-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition text-left"
            >
              <div className="w-9 h-9 rounded-full bg-duo-green text-white flex items-center justify-center font-display font-black text-sm shrink-0 border-b-2 border-duo-greenDark">
                {user?.name ? user.name.slice(0, 1).toUpperCase() : 'Z'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display font-bold text-xs text-ink-primary-light dark:text-ink-primary-dark truncate">
                  {user?.name || 'Alex Rivera'}
                </p>
                <p className="text-[10px] font-semibold text-ink-muted-light dark:text-ink-muted-dark truncate">
                  {user?.workspace || 'Personal & Study'}
                </p>
              </div>
            </button>

            {profileOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-full rounded-2xl bg-surface-light dark:bg-surface-dark border-2 border-border-subtle-light dark:border-border-subtle-dark shadow-xl py-2 px-2 z-50 text-xs space-y-1">
                {editingName ? (
                  <form onSubmit={handleSaveName} className="p-1 space-y-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Your name..."
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border-2 border-duo-green bg-canvas-light dark:bg-canvas-dark text-xs outline-none"
                    />
                    <button type="submit" className="btn-duo-green w-full py-1.5 text-[11px]">
                      Save Name
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={() => {
                      setNameInput(user?.name || '');
                      setEditingName(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-duo-green" />
                    <span>Customize your name</span>
                  </button>
                )}

                <button
                  onClick={handleReseed}
                  disabled={reseeding}
                  className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark transition"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${reseeding ? 'animate-spin text-duo-green' : ''}`} />
                  <span>Reset sample data</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2 font-semibold text-duo-coral hover:bg-duo-coralTint dark:hover:bg-rose-950/30 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden sticky top-0 z-40 w-full bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-md border-b-2 border-border-subtle-light dark:border-border-subtle-dark px-4 py-2.5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <ZenMascot size={30} />
          <span className="font-display font-black text-lg text-duo-greenDark dark:text-duo-green">
            zenspace
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-duo-amberTint dark:bg-[#2f2412] text-duo-amber font-display font-extrabold text-xs">
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>{streakCount}</span>
          </div>

          <button
            onClick={handleToggleSound}
            className="p-1.5 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-duo-green" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark text-ink-secondary-light dark:text-ink-secondary-dark"
          >
            {isDark ? <Sun className="w-4 h-4 text-duo-gold" /> : <Moon className="w-4 h-4 text-duo-greenDark" />}
          </button>

          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark text-duo-coral"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-md border-t-2 border-border-subtle-light dark:border-border-subtle-dark px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-display font-bold ${
                isActive ? 'text-duo-greenDark dark:text-duo-green' : 'text-ink-muted-light dark:text-ink-muted-dark'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          onClick={onOpenQuickAdd}
          className="btn-duo-green w-12 h-11 flex items-center justify-center -mt-3 shadow-md"
          aria-label="Quick Add"
        >
          <Plus className="w-5 h-5 stroke-[3]" />
        </button>

        {navItems.slice(2, 4).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-display font-bold ${
                isActive ? 'text-duo-greenDark dark:text-duo-green' : 'text-ink-muted-light dark:text-ink-muted-dark'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
