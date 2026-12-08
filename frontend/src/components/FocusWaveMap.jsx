'use client';

import React, { useState } from 'react';
import { BarChart2, Layers } from 'lucide-react';

export default function FocusWaveMap({ tasks = [], weeklyMinutes = [30, 45, 25, 60, 50, 40, 25], focusMinutesToday = 25 }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayIdx = (new Date().getDay() + 6) % 7;

  const series = weeklyMinutes.map((val, idx) => (idx === todayIdx ? focusMinutesToday : val));
  const [hoverIdx, setHoverIdx] = useState(todayIdx);

  const maxVal = Math.max(75, ...series);
  const width = 320;
  const height = 88;
  const padX = 14;
  const padY = 12;

  const points = series.map((val, idx) => {
    const x = padX + (idx / (series.length - 1)) * (width - padX * 2);
    const y = height - padY - (val / maxVal) * (height - padY * 2);
    return { x, y, val, day: days[idx] };
  });

  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const categoryColors = {
    Work: '#58cc02',
    Study: '#1cb0f6',
    Project: '#2bb673',
    Health: '#ff9600',
    Personal: '#89e219',
    General: '#6d8274',
  };

  const categoryCounts = tasks.reduce((acc, t) => {
    const key = t.courseCode || 'General';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const totalMapped = Math.max(1, tasks.length);
  const categoryEntries = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);

  const activePoint = points[hoverIdx] || points[todayIdx];
  const avgMins = Math.round(series.reduce((a, b) => a + b, 0) / series.length);

  return (
    <div className="card-duo p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
      {/* Crisp 1-line aligned header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart2 className="w-[18px] h-[18px] text-duo-greenDark dark:text-duo-green shrink-0" />
          <h3 className="font-display font-extrabold text-base text-ink-primary-light dark:text-ink-primary-dark truncate">
            Weekly Rhythm
          </h3>
        </div>

        <span className="text-xs font-mono font-semibold text-ink-muted-light dark:text-ink-muted-dark whitespace-nowrap">
          Avg {avgMins}m / day
        </span>
      </div>

      <div>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-display font-black text-xl text-ink-primary-light dark:text-ink-primary-dark tabular-nums">
            {activePoint.val} min
          </span>
          <span className="text-xs font-semibold text-duo-greenDark dark:text-duo-green">
            {activePoint.day}{hoverIdx === todayIdx ? ' (Today)' : ''}
          </span>
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[88px] overflow-visible">
          <defs>
            <linearGradient id="zenWaveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#58cc02" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#58cc02" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line
            x1={padX}
            y1={height - padY}
            x2={width - padX}
            y2={height - padY}
            stroke="currentColor"
            className="text-border-subtle-light dark:text-border-subtle-dark"
            strokeDasharray="4 4"
          />

          <path d={areaPath} fill="url(#zenWaveFill)" />
          <path d={linePath} fill="none" stroke="#58cc02" strokeWidth="3" strokeLinecap="round" />

          {points.map((pt, idx) => {
            const isSelected = idx === hoverIdx;
            const isToday = idx === todayIdx;
            return (
              <g
                key={pt.day}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              >
                <circle cx={pt.x} cy={pt.y} r="13" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5.5 : isToday ? 4 : 3}
                  fill={isSelected ? '#ffffff' : '#58cc02'}
                  stroke="#46a302"
                  strokeWidth={isSelected ? 2.5 : 1.75}
                  className="transition-all duration-150"
                />
              </g>
            );
          })}
        </svg>

        <div className="grid grid-cols-7 gap-1 mt-1 text-center">
          {points.map((pt, idx) => (
            <button
              key={pt.day}
              type="button"
              onClick={() => setHoverIdx(idx)}
              className={`py-1 rounded-lg text-[11px] font-display font-bold transition ${
                hoverIdx === idx
                  ? 'bg-duo-greenTint dark:bg-duo-greenTintDark text-duo-greenDark dark:text-duo-green'
                  : 'text-ink-muted-light dark:text-ink-muted-dark hover:text-ink-primary-light'
              }`}
            >
              {pt.day}
            </button>
          ))}
        </div>
      </div>

      {/* Category Distribution */}
      <div className="pt-3 border-t border-border-subtle-light dark:border-border-subtle-dark space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-ink-secondary-light dark:text-ink-secondary-dark">
            <Layers className="w-3.5 h-3.5 text-duo-blueDark dark:text-duo-blue" />
            <span>Task Balance</span>
          </span>
          <span className="font-mono text-[11px] text-ink-muted-light dark:text-ink-muted-dark">
            {tasks.length} items
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-surface-muted-light dark:bg-surface-muted-dark overflow-hidden flex gap-0.5 p-0.5">
          {categoryEntries.length === 0 ? (
            <div className="w-full h-full bg-border-subtle-light dark:bg-border-subtle-dark rounded-full" />
          ) : (
            categoryEntries.map(([cat, count]) => (
              <div
                key={cat}
                title={`${cat}: ${count}`}
                style={{
                  width: `${(count / totalMapped) * 100}%`,
                  backgroundColor: categoryColors[cat] || '#2bb673',
                }}
                className="h-full rounded-full transition-all duration-500"
              />
            ))
          )}
        </div>

        {categoryEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {categoryEntries.map(([cat, count]) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-surface-muted-light dark:bg-surface-muted-dark text-[11px] font-medium text-ink-secondary-light dark:text-ink-secondary-dark"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: categoryColors[cat] || '#2bb673' }}
                />
                <span>{cat}</span>
                <span className="font-mono text-ink-muted-light">{count}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
