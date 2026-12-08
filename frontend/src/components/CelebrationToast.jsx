'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function CelebrationToast({ message, xp = 20, visible }) {
  if (!visible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 animate-pop pointer-events-none">
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#58cc02] text-white border border-[#46a302] border-b-[3px] shadow-lg">
        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="font-display font-extrabold text-sm leading-tight">
            {message || 'Nice work!'}
          </p>
          <p className="font-mono text-[11px] text-[#e8ffd6] font-semibold">
            +{xp} pts
          </p>
        </div>
      </div>
    </div>
  );
}
