import { useSyncExternalStore } from 'react';

// Until someone uses the switch, the app follows the phone's own light or dark setting.
// index.html sets the same thing before the first paint, so a dark phone never gets a white flash. Keep them alike.
const KEY = 'pathprohori_theme';
const BAR = { light: '#EDF2FC', dark: '#0A0E1A' };
const phoneIsDark = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();
let choice = null;

const read = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
};

const isDark = () => document.documentElement.dataset.theme === 'dark';

const apply = () => {
  const root = document.documentElement;
  const theme = choice || (phoneIsDark.matches ? 'dark' : 'light');
  if (root.dataset.theme !== theme) {
    // Without this every colour fades at its own speed and the change looks smeared.
    root.classList.add('theme-changing');
    root.dataset.theme = theme;
    root.getBoundingClientRect();
    requestAnimationFrame(() => root.classList.remove('theme-changing'));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
  listeners.forEach((listener) => listener());
};

export const setDark = (dark) => {
  choice = dark ? 'dark' : 'light';
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Private windows may refuse. The choice then lasts until the app is closed.
  }
  apply();
};

export const initTheme = () => {
  choice = read();
  apply();
  phoneIsDark.addEventListener('change', apply);
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useIsDark = () => useSyncExternalStore(subscribe, isDark);
