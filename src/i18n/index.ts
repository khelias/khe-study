/**
 * Internationalization (i18n) system
 *
 * This module provides a simple, type-safe i18n system for the application.
 * It supports multiple languages and is designed to be easily extensible.
 *
 * Usage:
 * ```tsx
 * import { useTranslation } from '../i18n';
 *
 * function MyComponent() {
 *   const t = useTranslation();
 *   return <div>{t.menu.title}</div>;
 * }
 * ```
 */

import { LOCALE_KEY } from '../games/appKey';
import { MOVED } from '../site';
import { et } from './locales/et';
import { en } from './locales/en';

export type SupportedLocale = 'et' | 'en';

export type Translations = typeof et;

const translations: Record<SupportedLocale, Translations> = {
  et,
  en: en as unknown as Translations,
};

// Estonian first, in a tab and installed alike (khe-sites ADR-001 point 8).
export const DEFAULT_LOCALE: SupportedLocale = 'et';

function normalizeLocale(value: string | null | undefined): SupportedLocale | null {
  return value === 'et' || value === 'en' ? value : null;
}

function getUrlLocale(): SupportedLocale | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return normalizeLocale(params.get('lang')) ?? normalizeLocale(params.get('locale'));
}

function syncDocumentLocale(locale: SupportedLocale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  setDocumentTitle(undefined, locale);
}

/** The tab title: the page's own name, when it has one, before the app's. */
export function setDocumentTitle(
  pageTitle?: string,
  locale: SupportedLocale = currentLocale,
): void {
  if (typeof document === 'undefined') return;
  const appTitle = translations[locale].menu.title;
  const alone = MOVED ? translations[locale].menu.siteTitle : `${appTitle} | KHE Games`;
  document.title = pageTitle ? `${pageTitle} | ${appTitle}` : alone;
}

function syncUrlLocale(locale: SupportedLocale): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('lang', locale);
  url.searchParams.delete('locale');
  // The state is the router's and, over an open window, that window's (useCloseRequest).
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

function resolveInitialLocale(): SupportedLocale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;

  // Not stored: every room link and the launcher's links carry a ?lang, chosen or not.
  const fromUrl = getUrlLocale();
  if (fromUrl) return fromUrl;

  const stored = normalizeLocale(window.localStorage.getItem(LOCALE_KEY));
  if (stored) {
    return stored;
  }

  return DEFAULT_LOCALE;
}

// Current locale state, resolved by initI18n below
let currentLocale: SupportedLocale = DEFAULT_LOCALE;
// Whether the address names the language: a linked ?lang is not stored, so it has to survive
// the router's navigations for a reload to show the same language.
let localeInUrl = false;

/** The search with the current ?lang added, when the address should name it and no longer does. */
export function searchWithLocale(search: string): string | null {
  if (!localeInUrl) return null;
  const params = new URLSearchParams(search);
  if (normalizeLocale(params.get('lang'))) return null;
  params.delete('locale');
  params.set('lang', currentLocale);
  return `?${params.toString()}`;
}

/** Names the current language in an address that names one, where the browser went back to another. */
export function syncAddress(): void {
  if (localeInUrl) syncUrlLocale(currentLocale);
}

// Locale change listeners
const localeChangeListeners = new Set<() => void>();

/**
 * Get current locale
 */
export function getLocale(): SupportedLocale {
  return currentLocale;
}

/**
 * Set locale
 */
export function setLocale(locale: SupportedLocale): void {
  if (locale !== 'et' && locale !== 'en') {
    console.warn(`Unsupported locale: ${String(locale)}, falling back to default`);
    locale = DEFAULT_LOCALE;
  }

  currentLocale = locale;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_KEY, locale);
    syncUrlLocale(locale);
    localeInUrl = true;
  }
  syncDocumentLocale(locale);

  // Notify listeners
  localeChangeListeners.forEach((listener) => listener());
}

/**
 * Get translations for current locale
 */
export function getTranslations(): Translations {
  return translations[currentLocale] ?? translations[DEFAULT_LOCALE];
}

/**
 * React hook for translations
 *
 * @example
 * ```tsx
 * const t = useTranslation();
 * <div>{t.menu.title}</div>
 * ```
 */
export function useTranslation(): Translations {
  // This is a simple implementation - in a real app you might want to use
  // React context or a state management library for reactivity
  // For now, components will need to re-render when locale changes
  // through other means (e.g., state update in parent)
  return getTranslations();
}

/**
 * Subscribe to locale changes
 * Returns unsubscribe function
 */
export function subscribeToLocaleChanges(callback: () => void): () => void {
  localeChangeListeners.add(callback);
  return () => {
    localeChangeListeners.delete(callback);
  };
}

/**
 * Initialize i18n system
 */
export function initI18n(): void {
  currentLocale = resolveInitialLocale();
  localeInUrl = Boolean(getUrlLocale());
  syncDocumentLocale(currentLocale);
}

// Initialize on module load
if (typeof window !== 'undefined') {
  initI18n();
}
