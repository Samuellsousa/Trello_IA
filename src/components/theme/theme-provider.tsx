'use client';

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { ConfigProvider, App as AntdApp, theme as antdTheme } from 'antd';
import ptBR from 'antd/locale/pt_BR';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('kanban-oss-theme') as Theme | null
      || localStorage.getItem('trello-ai-theme') as Theme | null;
    const initialTheme =
      savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    setThemeState(initialTheme);
    applyTheme(initialTheme);
  }, []);

  const applyTheme = (t: Theme) => {
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('kanban-oss-theme', t);
    localStorage.setItem('trello-ai-theme', t);
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    applyTheme(t);
  };

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  const isDark = theme === 'dark';

  const antdThemeConfig = useMemo(
    () => ({
      algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: isDark ? '#10b981' : '#059669',
        colorInfo: isDark ? '#10b981' : '#059669',
        colorSuccess: '#10b981',
        colorWarning: '#d97706',
        colorError: '#e11d48',
        colorBgLayout: isDark ? '#071712' : '#f4f8f5',
        colorBgContainer: isDark ? '#0c231b' : '#ffffff',
        colorBgElevated: isDark ? '#0f2b21' : '#ffffff',
        colorBorder: isDark ? '#1a4435' : '#cfe2d7',
        colorBorderSecondary: isDark ? '#14372b' : '#dce9e1',
        colorText: isDark ? '#ecfdf5' : '#0f2920',
        colorTextSecondary: isDark ? '#a7c9bb' : '#4b6b5e',
        borderRadius: 10,
        borderRadiusLG: 14,
        borderRadiusSM: 7,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      },
      components: {
        Card: {
          headerBg: isDark ? '#091f17' : '#f7fbf8',
          paddingLG: 20,
        },
        Button: {
          controlHeight: 34,
          fontWeight: 600,
        },
        Modal: {
          contentBg: isDark ? '#0c231b' : '#ffffff',
          headerBg: isDark ? '#091f17' : '#f4f9f6',
        },
        Segmented: {
          trackBg: isDark ? '#081a13' : '#e8f2ec',
          itemSelectedBg: isDark ? '#059669' : '#059669',
          itemSelectedColor: '#ffffff',
        },
        Select: {
          selectorBg: isDark ? '#081a13' : '#ffffff',
        },
      },
    }),
    [isDark]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      <ConfigProvider locale={ptBR} theme={antdThemeConfig}>
        <AntdApp className="flex h-screen w-screen overflow-hidden">
          {children}
        </AntdApp>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
