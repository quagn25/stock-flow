import React, { createContext, useContext, useEffect, useState } from 'react';
import { App, ConfigProvider, theme as antdTheme } from 'antd';
import viVN from 'antd/locale/vi_VN';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('stockflow-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const isDark = themeMode === 'dark';

  const toggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    localStorage.setItem('stockflow-theme', themeMode);
  }, [themeMode, isDark]);

  return (
    <ThemeContext.Provider value={{ theme: themeMode, isDark, toggleTheme, setTheme }}>
      <ConfigProvider
        locale={viVN}
        theme={{
          algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: isDark ? '#22c55e' : '#15803d',
            colorPrimaryHover: isDark ? '#4ade80' : '#16a34a',
            colorPrimaryActive: '#166534',
            colorSuccess: '#16a34a',
            colorWarning: '#d97706',
            colorError: '#e11d48',
            borderRadius: 10,
            borderRadiusLG: 14,
            borderRadiusSM: 6,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            colorBgContainer: isDark ? '#111827' : '#ffffff',
            colorBgElevated: isDark ? '#161f30' : '#ffffff',
            colorBgLayout: isDark ? '#090d16' : '#f4f6f5',
            colorBorder: isDark ? '#1f2937' : '#e2e8e4',
            colorBorderSecondary: isDark ? '#1a2333' : '#f1f5f1',
            colorText: isDark ? '#f8fafc' : '#0f172a',
            colorTextSecondary: isDark ? '#94a3b8' : '#64748b',
            motionDurationFast: '0.12s',
            motionDurationMid: '0.22s',
            motionDurationSlow: '0.32s',
            motionEaseOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
            motionEaseInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
            controlHeight: 38,
            boxShadowSecondary: isDark
              ? '0 12px 32px -8px rgba(0, 0, 0, 0.5)'
              : '0 12px 32px -8px rgba(15, 23, 42, 0.1)',
          },
          components: {
            Button: {
              fontWeight: 600,
              borderRadius: 10,
              controlHeight: 38,
              primaryShadow: '0 1px 2px rgba(21, 128, 61, 0.24)',
              defaultShadow: 'none',
            },
            Card: {
              colorBgContainer: isDark ? '#111827' : '#ffffff',
              colorBorderSecondary: isDark ? '#1f2937' : '#e2e8e4',
              borderRadiusLG: 14,
              paddingLG: 20,
            },
            Table: {
              colorBgContainer: isDark ? '#111827' : '#ffffff',
              headerBg: isDark ? '#161f30' : '#f4f6f5',
              headerColor: isDark ? '#94a3b8' : '#475569',
              borderColor: isDark ? '#1f2937' : '#eef2ef',
              rowHoverBg: isDark ? 'rgba(34, 197, 94, 0.07)' : 'rgba(22, 163, 74, 0.045)',
              headerBorderRadius: 10,
            },
            Input: {
              borderRadius: 10,
              activeShadow: isDark
                ? '0 0 0 3px rgba(34, 197, 94, 0.2)'
                : '0 0 0 3px rgba(22, 163, 74, 0.16)',
            },
            Select: {
              borderRadius: 10,
            },
            Segmented: {
              borderRadius: 10,
              itemSelectedBg: isDark ? '#111827' : '#ffffff',
              trackBg: isDark ? '#161f30' : '#eef2ef',
              trackPadding: 3,
            },
            Menu: {
              itemBorderRadius: 10,
              itemMarginInline: 6,
              itemHeight: 40,
              itemSelectedBg: isDark ? 'rgba(34, 197, 94, 0.14)' : 'rgba(22, 163, 74, 0.1)',
              itemSelectedColor: isDark ? '#4ade80' : '#15803d',
            },
            Modal: {
              borderRadiusLG: 16,
            },
            Drawer: {
              colorBgElevated: isDark ? '#111827' : '#ffffff',
            },
            Tag: {
              borderRadiusSM: 6,
            },
          },
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
