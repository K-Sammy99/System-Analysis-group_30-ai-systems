import React, { createContext, useContext, useEffect, useState } from 'react';

// Theme and motion preferences. Stored per browser; storage can be unavailable, so every access is guarded.
type Theme = 'dark' | 'light';
interface Prefs {
  theme: Theme;
  reducedMotion: boolean;
  toggleTheme: () => void;
  toggleMotion: () => void;
}

const read = (key: string): string | null => {
  try { return window.localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string) => {
  try { window.localStorage.setItem(key, value); } catch { /* storage unavailable: keep in memory only */ }
};

const systemReduced = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PrefsContext = createContext<Prefs | null>(null);

export const PrefsProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>(() => (read('g30-theme') as Theme) || 'dark');
  const [reducedMotion, setReduced] = useState<boolean>(() => {
    const saved = read('g30-reduced-motion');
    return saved === null ? systemReduced() : saved === '1';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    write('g30-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full';
    write('g30-reduced-motion', reducedMotion ? '1' : '0');
  }, [reducedMotion]);

  return (
    <PrefsContext.Provider
      value={{
        theme,
        reducedMotion,
        toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
        toggleMotion: () => setReduced((m) => !m),
      }}
    >
      {children}
    </PrefsContext.Provider>
  );
};

export const usePrefs = () => {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider');
  return ctx;
};
