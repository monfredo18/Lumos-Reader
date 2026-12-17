import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ThemeName } from '@/types';

const KEY = 'lumos.theme';
const META: Record<ThemeName, string> = { claro: '#B06A42', escuro: '#1F1F1F', kindle: '#EAE8E1' };

interface ThemeCtx { theme: ThemeName; setTheme: (t: ThemeName) => void }
const Ctx = createContext<ThemeCtx | null>(null);

function initial(): ThemeName {
  const s = localStorage.getItem(KEY);
  return s === 'claro' || s === 'escuro' || s === 'kindle' ? s : 'claro';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(initial);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme]);
  }, [theme]);

  const setTheme = useCallback((t: ThemeName) => {
    localStorage.setItem(KEY, t);
    setThemeState(t);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTheme fora do ThemeProvider');
  return c;
}
