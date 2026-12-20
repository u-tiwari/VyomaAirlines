'use client';

import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * Read the saved theme synchronously from localStorage before first paint
 * so there is ZERO flicker on load.
 */
function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = localStorage.getItem('vyoma-theme') as Theme | null;
    if (stored === 'light' || stored === 'dark') return stored;
    // Fall back to system preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'dark';
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Initialise directly from localStorage — no extra mount effect needed
  const [theme, setTheme] = useState<Theme>('dark');
  const isMounted = useRef(false);

  // Run synchronously before paint on client to avoid flash
  useLayoutEffect(() => {
    if (isMounted.current) return;
    isMounted.current = true;
    const initial = getInitialTheme();
    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
  }, []);

  // Keep localStorage + html attribute in sync whenever theme changes
  useEffect(() => {
    if (!isMounted.current) return;
    localStorage.setItem('vyoma-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
