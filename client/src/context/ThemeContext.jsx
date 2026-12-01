import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('tg_ev_theme') || 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    const isDark = theme === 'dark';

    // Suppress colour transitions for one tick so the palette swaps instantly
    // instead of animating (and getting stuck when the tab is backgrounded).
    root.classList.add('theme-switching');
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.dataset.theme = theme;
    root.style.colorScheme = isDark ? 'dark' : 'light';
    localStorage.setItem('tg_ev_theme', theme);

    const timer = setTimeout(() => root.classList.remove('theme-switching'), 300);
    return () => clearTimeout(timer);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark: theme === 'dark' }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
