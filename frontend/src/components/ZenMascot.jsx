'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { playPopSound } from '../lib/sound';

const PLAYFUL_QUIPS = ['Hehe!', 'Boop!', 'Ki khobor?', 'Cholo!', 'Oho!', 'Focus!'];

export default function ZenMascot({ mood = 'happy', size = 56, className = '' }) {
  const svgRef = useRef(null);
  const [blink, setBlink] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [trick, setTrick] = useState(null); // 'wink' | 'blep' | 'peek' | 'spin'
  const [boopCount, setBoopCount] = useState(0);
  const [quip, setQuip] = useState('');
  const [pupil, setPupil] = useState({ x: 0, y: 0 });

  // Natural idle blinking + occasional double blink
  useEffect(() => {
    let timer;
    let closeTimer;
    const scheduleBlink = () => {
      const wait = 2600 + Math.random() * 2400;
      timer = setTimeout(() => {
        setBlink(true);
        closeTimer = setTimeout(() => {
          setBlink(false);
          if (Math.random() < 0.28) {
            setTimeout(() => {
              setBlink(true);
              setTimeout(() => setBlink(false), 110);
            }, 140);
          }
          scheduleBlink();
        }, 125);
      }, wait);
    };
    scheduleBlink();
    return () => {
      clearTimeout(timer);
      clearTimeout(closeTimer);
    };
  }, []);

  // Occasional spontaneous "dostami" expression even when untouched
  useEffect(() => {
    const id = setInterval(() => {
      if (Math.random() < 0.55) {
        const autoTricks = ['wink', 'peek', 'blep'];
        const chosen = autoTricks[Math.floor(Math.random() * autoTricks.length)];
        setTrick(chosen);
        setTimeout(() => setTrick(null), 1300);
      }
    }, 6500);
    return () => clearInterval(id);
  }, []);

  // Smooth mouse-tracking pupils
  useEffect(() => {
    const handleMove = (e) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const clamp = Math.min(1.85, dist / 65);
      setPupil({
        x: (dx / dist) * clamp,
        y: (dy / dist) * clamp,
      });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  const triggerBoop = useCallback(
    (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      playPopSound();
      const tricks = ['wink', 'blep', 'spin', 'peek'];
      const chosen = tricks[Math.floor(Math.random() * tricks.length)];
      setTrick(chosen);
      setBoopCount((c) => c + 1);
      if (size >= 44) {
        setQuip(PLAYFUL_QUIPS[Math.floor(Math.random() * PLAYFUL_QUIPS.length)]);
      }
      setTimeout(() => {
        setTrick(null);
        setQuip('');
      }, 1450);
    },
    [size]
  );

  const effectiveMood = trick === 'spin' ? 'celebrate' : mood;
  const px = trick === 'peek' ? 2.1 : pupil.x;
  const py = trick === 'peek' ? -0.8 : pupil.y;

  return (
    <div
      className={`relative inline-flex items-center justify-center cursor-pointer select-none ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={triggerBoop}
      title="Boop me!"
    >
      {quip && (
        <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-duo-greenDark text-white font-display font-extrabold text-[10px] whitespace-nowrap shadow-sm animate-pop z-20 pointer-events-none">
          {quip}
        </span>
      )}

      <svg
        ref={svgRef}
        key={boopCount}
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`select-none transition-transform duration-150 ${
          boopCount > 0 && trick
            ? 'zen-boop'
            : hovered
              ? 'scale-110 -rotate-6'
              : 'zen-idle'
        }`}
        aria-label="Zeni playful buddy"
      >
        {/* Animated Top Sprout Leaves */}
        <g className="zen-leaf">
          <path
            d="M40 16C40 16 39 5 49 4C57 3 56 14 45 17"
            fill="#58CC02"
            stroke="#3B8A02"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M40 17C40 17 36 8 27 9C20 10 23 19 35 19"
            fill="#89E219"
            stroke="#3B8A02"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Body Shadow Base */}
        <ellipse cx="40" cy="71" rx="22" ry="4.5" fill="#000000" fillOpacity="0.1" />

        {/* Plump Friendly Rounded Body */}
        <rect
          x="15"
          y="19"
          width="50"
          height="49"
          rx="24"
          fill="#58CC02"
          stroke="#3B8A02"
          strokeWidth="3"
        />

        {/* Subtle Top Gloss Shine */}
        <ellipse cx="28" cy="27" rx="5.5" ry="2.2" transform="rotate(-24 28 27)" fill="#FFFFFF" fillOpacity="0.32" />

        {/* Belly Patch */}
        <path
          d="M25 46C25 38.5 31.7 33 40 33C48.3 33 55 38.5 55 46V53C55 59.5 48.3 64 40 64C31.7 64 25 59.5 25 53V46Z"
          fill="#D7FFB8"
        />

        {/* Left & Right Eyes */}
        {effectiveMood === 'celebrate' ? (
          <>
            <path d="M26 37C27.5 34 31.5 34 33 37" stroke="#1F2B21" strokeWidth="3" strokeLinecap="round" />
            <path d="M47 37C48.5 34 52.5 34 54 37" stroke="#1F2B21" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : blink ? (
          <>
            <path d="M25.5 37H33.5" stroke="#1F2B21" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M46.5 37H54.5" stroke="#1F2B21" strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Left Eye */}
            <circle cx="29.5" cy="37" r="4.8" fill="#FFFFFF" />
            <circle cx={30 + px} cy={36.8 + py} r="2.7" fill="#1F2B21" />
            <circle cx={31 + px * 0.6} cy={35.6 + py * 0.6} r="1" fill="#FFFFFF" />

            {/* Right Eye (winks cleanly during wink/blep!) */}
            {trick === 'wink' || trick === 'blep' ? (
              <path d="M47 37C48.5 34.2 52.5 34.2 54 37" stroke="#1F2B21" strokeWidth="3" strokeLinecap="round" />
            ) : (
              <>
                <circle cx="50.5" cy="37" r="4.8" fill="#FFFFFF" />
                <circle cx={51 + px} cy={36.8 + py} r="2.7" fill="#1F2B21" />
                <circle cx={52 + px * 0.6} cy={35.6 + py * 0.6} r="1" fill="#FFFFFF" />
              </>
            )}
          </>
        )}

        {/* Rosy Cheeks */}
        <ellipse
          cx="22.5"
          cy="43"
          rx={hovered || trick ? '3.8' : '3.2'}
          ry="2"
          fill="#FF9600"
          fillOpacity={hovered || trick ? '0.65' : '0.45'}
        />
        <ellipse
          cx="57.5"
          cy="43"
          rx={hovered || trick ? '3.8' : '3.2'}
          ry="2"
          fill="#FF9600"
          fillOpacity={hovered || trick ? '0.65' : '0.45'}
        />

        {/* Cute Mouth / Cheeky Blep */}
        {effectiveMood === 'celebrate' ? (
          <path
            d="M34 43C34 48 46 48 46 43H34Z"
            fill="#FF9600"
            stroke="#B55D00"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ) : trick === 'blep' ? (
          <>
            <path d="M35.5 43.2C37.5 45.8 42.5 45.8 44.5 43.2" stroke="#1F2B21" strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M38.5 44.8C38.5 49 42.8 49 42.8 44.8Z"
              fill="#FF6B8B"
              stroke="#C93A5C"
              strokeWidth="1.2"
            />
          </>
        ) : (
          <path
            d="M35.5 43.5C37.5 46.2 42.5 46.2 44.5 43.5"
            stroke="#1F2B21"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}

        {/* Cute Little Feet */}
        <rect x="27" y="65" width="9" height="5" rx="2.5" fill="#FF9600" stroke="#B55D00" strokeWidth="1.5" />
        <rect x="44" y="65" width="9" height="5" rx="2.5" fill="#FF9600" stroke="#B55D00" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
