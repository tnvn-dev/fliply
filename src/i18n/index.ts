import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import vi from '../locales/vi.json';
import en from '../locales/en.json';

const resources = { vi: { translation: vi }, en: { translation: en } };
export const locales = Object.keys(resources);
const DEFAULT_LOCALE = 'vi';
const LANGUAGE_KEY = 'fliply.language';

function readLocale() {
  try {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    if (stored && locales.includes(stored)) return stored;
  } catch { /* The current tab can still use the default. */ }
  return DEFAULT_LOCALE;
}

export async function initializeLanguage() {
  await i18n.use(initReactI18next).init({
    resources, lng: readLocale(), supportedLngs: locales, fallbackLng: DEFAULT_LOCALE,
    interpolation: { escapeValue: false }, returnEmptyString: false,
  });
  document.documentElement.lang = i18n.language;
}

export async function changeLocale(uiLocale: string): Promise<boolean> {
  if (!locales.includes(uiLocale)) return false;
  await i18n.changeLanguage(uiLocale);
  document.documentElement.lang = uiLocale;
  try {
    localStorage.setItem(LANGUAGE_KEY, uiLocale);
    return true;
  } catch { return false; }
}
