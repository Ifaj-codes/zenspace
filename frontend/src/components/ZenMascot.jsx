'use client';

import React from 'react';

export default function ZenMascot({ mood = 'happy', size = 56, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      aria-label="Zeni study buddy"
    >
      {/* Top Sprout Leaf */}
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

      {/* Belly Patch */}
      <path
        d="M25 46C25 38.5 31.7 33 40 33C48.3 33 55 38.5 55 46V53C55 59.5 48.3 64 40 64C31.7 64 25 59.5 25 53V46Z"
        fill="#D7FFB8"
      />

      {/* Eyes */}
      {mood === 'celebrate' ? (
        <>
          <path
            d="M26 37C27.5 34 31.5 34 33 37"
            stroke="#1F2B21"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M47 37C48.5 34 52.5 34 54 37"
            stroke="#1F2B21"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="29.5" cy="37" r="4.8" fill="#FFFFFF" />
          <circle cx="50.5" cy="37" r="4.8" fill="#FFFFFF" />
          <circle cx="30.2" cy="36.8" r="2.7" fill="#1F2B21" />
          <circle cx="51.2" cy="36.8" r="2.7" fill="#1F2B21" />
          <circle cx="31.2" cy="35.6" r="1" fill="#FFFFFF" />
          <circle cx="52.2" cy="35.6" r="1" fill="#FFFFFF" />
        </>
      )}

      {/* Rosy Cheeks */}
      <ellipse cx="22.5" cy="43" rx="3.2" ry="1.8" fill="#FF9600" fillOpacity="0.45" />
      <ellipse cx="57.5" cy="43" rx="3.2" ry="1.8" fill="#FF9600" fillOpacity="0.45" />

      {/* Cute Smile / Beak */}
      {mood === 'celebrate' ? (
        <path
          d="M34 43C34 48 46 48 46 43H34Z"
          fill="#FF9600"
          stroke="#B55D00"
          strokeWidth="2"
          strokeLinejoin="round"
        />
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
  );
}
