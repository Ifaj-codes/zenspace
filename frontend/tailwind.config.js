/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: {
          light: '#f7fbf5',
          dark: '#111a15',
        },
        surface: {
          light: '#ffffff',
          dark: '#18241d',
          muted: {
            light: '#eef5eb',
            dark: '#203027',
          },
        },
        border: {
          subtle: {
            light: '#dce8d7',
            dark: '#2a3d32',
          },
          strong: {
            light: '#c3d6bc',
            dark: '#385243',
          },
        },
        ink: {
          primary: {
            light: '#2b332c',
            dark: '#f2f7f2',
          },
          secondary: {
            light: '#5c6b5e',
            dark: '#a5b8aa',
          },
          muted: {
            light: '#8a998c',
            dark: '#6d8274',
          },
        },
        duo: {
          green: '#58cc02',
          greenDark: '#46a302',
          greenTint: '#eaf9de',
          greenTintDark: '#1c3315',
          blue: '#1cb0f6',
          blueDark: '#1899d6',
          blueTint: '#e6f6fe',
          amber: '#ff9600',
          amberDark: '#e08400',
          amberTint: '#fff5e0',
          gold: '#ffc800',
          coral: '#ff4b4b',
          coralDark: '#d93838',
          coralTint: '#ffecec',
          teal: '#2bb673',
        },
        brand: {
          DEFAULT: '#46a302',
          bright: '#58cc02',
          dark: '#58cc02',
          lip: '#3b8a02',
        },
      },
      fontFamily: {
        display: [
          'Nunito',
          'Plus Jakarta Sans',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
        sans: [
          'Plus Jakarta Sans',
          'Nunito',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(0.92)' },
          '50%': { transform: 'scale(1.08)' },
          '100%': { transform: 'scale(1)' },
        },
        floatUp: {
          '0%': { opacity: '1', transform: 'translateY(0) scale(0.9)' },
          '100%': { opacity: '0', transform: 'translateY(-28px) scale(1.1)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
      },
      animation: {
        pop: 'pop 0.25s ease-out',
        floatUp: 'floatUp 0.85s ease-out forwards',
        wiggle: 'wiggle 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
