import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const THEME_KEY = 'stockflow_theme';
const ThemeContext = createContext(null);

// Saved choice first, otherwise follow the operating system setting.
const getInitialTheme = () => {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
};

// Colours for Recharts (SVG attributes cannot read CSS variables reliably).
export const chartColors = (isDark) => ({
  grid: isDark ? '#1f2937' : '#e5e7eb',
  tick: isDark ? '#9ca3af' : '#6b7280',
  cursor: isDark ? '#1f2937' : '#f3f4f6',
  tooltip: {
    borderRadius: 8,
    border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
    background: isDark ? '#111827' : '#ffffff',
    color: isDark ? '#f3f4f6' : '#111827',
  },
  stockIn: isDark ? '#34d399' : '#059669',
  stockOut: isDark ? '#818cf8' : '#4f46e5',
});
