'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

export default function CelebrationToast({ message, xp = 20, visible }) {
  if (!visible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 animate-pop pointer-events-none">
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#58cc02] text-white border-2 border-[#46a302] border-b-4 shadow-lg">
        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-[#ffc800] fill-current" />
        </div>
        <div>
          <p className="font-display font-extrabold text-sm leading-tight">
            {message || 'Nice work!'}
          </p>
          <p className="font-mono text-[11px] text-[#e8ffd6] font-semibold">
            +{xp} XP earned
          </p>
        </div>
      </div>
    </div>
  );
}
