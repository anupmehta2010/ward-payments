'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { currentTheme, initialTheme, setTheme, subscribeTheme } from './theme';

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, initialTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${next} mode`;
  return <button className="theme-switch" onClick={() => setTheme(next)} aria-label={label} title={label}>
    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
  </button>;
}
