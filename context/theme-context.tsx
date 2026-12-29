'use client';

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { createLocalStorageStore, useLocalStorageStore } from '@/lib/local-storage-store';

const STORAGE_KEY = 'theme';

/** `system` follows the device's light or dark setting. */
export type Theme = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  /** The user's choice. Use `isDark` for the theme on screen. */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  isDark: boolean;
  /** Switch to the opposite of the theme on screen. */
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const themeStore = createLocalStorageStore<Theme>(
  STORAGE_KEY,
  (raw) => (raw === 'light' || raw === 'dark' ? raw : 'system'),
  String,
);

const systemDarkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

const subscribeToSystemTheme = (onChange: () => void) => {
  const query = systemDarkQuery();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useLocalStorageStore(themeStore);
  // SSR and hydration render light.
  const isSystemDark = useSyncExternalStore(subscribeToSystemTheme, () => systemDarkQuery().matches, () => false);
  const isDark = theme === 'system' ? isSystemDark : theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: themeStore.set,
      isDark,
      toggleTheme: () => themeStore.set(isDark ? 'light' : 'dark'),
    }),
    [theme, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
