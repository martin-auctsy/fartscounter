import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './en.json';
import es from './es.json';
import de from './de.json';
import nl from './nl.json';
import fr from './fr.json';
import pl from './pl.json';

export const SUPPORTED_LANGUAGES = ['en', 'es', 'de', 'nl', 'fr', 'pl'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const LANGUAGE_STORAGE_KEY = '@fartcounter_language';

const i18n = new I18n({
  en,
  es,
  de,
  nl,
  fr,
  pl,
});

i18n.defaultLocale = 'en';
i18n.enableFallback = true;

export function getDeviceLanguage(): SupportedLanguage {
  const locales = Localization.getLocales();
  if (locales && locales.length > 0) {
    const deviceLang = locales[0].languageCode;
    if (deviceLang && SUPPORTED_LANGUAGES.includes(deviceLang as SupportedLanguage)) {
      return deviceLang as SupportedLanguage;
    }
  }
  return 'en';
}

export async function initializeLanguage(): Promise<SupportedLanguage> {
  try {
    const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (storedLanguage && SUPPORTED_LANGUAGES.includes(storedLanguage as SupportedLanguage)) {
      i18n.locale = storedLanguage;
      return storedLanguage as SupportedLanguage;
    }
  } catch (error) {
    console.warn('Failed to load stored language:', error);
  }

  const deviceLanguage = getDeviceLanguage();
  i18n.locale = deviceLanguage;
  return deviceLanguage;
}

export async function setLanguage(language: SupportedLanguage): Promise<void> {
  i18n.locale = language;
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch (error) {
    console.warn('Failed to save language preference:', error);
  }
}

export function getCurrentLanguage(): SupportedLanguage {
  return i18n.locale as SupportedLanguage;
}

export function t(key: string, options?: Record<string, unknown>): string {
  try {
    const translation = i18n.t(key, options);
    return typeof translation === 'string' ? translation : key;
  } catch (error) {
    console.warn(`Translation missing for key: ${key}`);
    return key;
  }
}

export { i18n };
export default i18n;
