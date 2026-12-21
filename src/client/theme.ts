import { useSyncExternalStore } from 'react';

export type Theme = 'system' | 'light' | 'dark';
export type Preferences = { theme: Theme; date: 'locale' | 'iso'; currency: 'EGP' | 'USD' | 'SAR' };
const defaults: Preferences = { theme: 'system', date: 'locale', currency: 'EGP' };
const key = 'baytna.preferences';
let preferences = defaults;
try {
  const stored = JSON.parse(localStorage.getItem(key) || '{}');
  preferences = {
    theme: ['system', 'light', 'dark'].includes(stored.theme) ? stored.theme : defaults.theme,
    date: ['locale', 'iso'].includes(stored.date) ? stored.date : defaults.date,
    currency: ['EGP', 'USD', 'SAR'].includes(stored.currency) ? stored.currency : defaults.currency,
  };
} catch {}
const listeners = new Set<() => void>();
const media = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  document.documentElement.dataset.theme = preferences.theme === 'system'
    ? (media.matches ? 'dark' : 'light') : preferences.theme;
}
applyTheme();
media.addEventListener('change', applyTheme);

export function updatePreferences(next: Partial<Preferences>) {
  preferences = { ...preferences, ...next };
  try { localStorage.setItem(key, JSON.stringify(preferences)); } catch {}
  applyTheme();
  listeners.forEach((listener) => listener());
}

export function usePreferences() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, () => preferences);
}
