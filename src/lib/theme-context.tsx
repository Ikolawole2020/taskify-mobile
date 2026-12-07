import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getThemeMode, setThemeMode, type ThemeMode } from '../constants/theme';

type ThemeContextType = {
  mode: ThemeMode;
  ready: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
};

const STORAGE_KEY = 'app_theme_mode';

const ThemeContext = createContext<ThemeContextType>({
  mode: 'dark',
  ready: false,
  setMode: () => {},
  toggleMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getThemeMode());
  const [ready, setReady] = useState(false);

  // Load persisted preference once at startup
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') {
          setThemeMode(saved);
          setModeState(saved);
        }
      } catch {
        // fall back to default dark
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const apply = (next: ThemeMode) => {
    setThemeMode(next);
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        ready,
        setMode: apply,
        toggleMode: () => apply(mode === 'dark' ? 'light' : 'dark'),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
