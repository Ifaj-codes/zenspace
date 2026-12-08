import './globals.css';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import AlarmMonitor from '../components/AlarmMonitor';

export const metadata = {
  title: 'ZenSpace — Smart Focus & Productivity Hub',
  description: 'Simple, fun, and powerful focus workspace with activity rings, alarms, calendar sync, tasks, and Zen AI.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-canvas-light dark:bg-canvas-dark text-ink-primary-light dark:text-ink-primary-dark min-h-screen antialiased transition-colors duration-150">
        <ThemeProvider>
          <AuthProvider>
            {children}
            <AlarmMonitor />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
