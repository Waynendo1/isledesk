import { LANGS, type Lang } from '../types';

const KEY = 'isledesk.language';
const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/** Order: ?lang= in the address, the saved setting, the browser, English. */
export function initialLanguage(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (isLang(fromUrl)) return fromUrl;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    // Storage can be blocked. The setting is a convenience, so carry on.
  }
  const browser = navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find(isLang);
  return browser ?? 'en';
}

export function saveLanguage(lang: Lang): void {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // See above.
  }
}
