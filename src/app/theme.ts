export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'fliply.theme';
const THEME_ATTRIBUTE = 'data-theme';

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

export function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch { /* Storage can be blocked; the light theme still works. */ }
  return 'light';
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch { /* Keep the in-memory choice when storage is unavailable. */ }
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
}

export function initializeTheme() {
  applyTheme(readTheme());
}
