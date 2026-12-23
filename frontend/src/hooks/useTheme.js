import { useCallback, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');

  const toggle = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('hisaab-theme', next);
    } catch {
      // Storage can be blocked. The theme still applies until the page closes.
    }
    setTheme(next);
  }, []);

  return { theme, toggle };
}
