import type { Lang } from '../types';
import en from './en.json' with { type: 'json' };
import ru from './ru.json' with { type: 'json' };
import zh from './zh.json' with { type: 'json' };

// English defines the shape, so a key missing in zh or ru fails the type check.
export type Messages = typeof en;
export const messages: Record<Lang, Messages> = { zh, en, ru };
export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en', ru: 'ru' };

/** Chinese uses full-width punctuation without spaces. */
const LATIN = { colon: ': ', comma: ', ', list: ', ', open: ' (', close: ')' };
export const PUNCTUATION: Record<Lang, typeof LATIN> = {
  zh: { colon: '：', comma: '，', list: '、', open: '（', close: '）' },
  en: LATIN,
  ru: LATIN,
};

/** Reads keys such as "spa" or "placeNature.sanya". */
export function activityText(t: Messages, key: string): string {
  const [id, region] = key.split('.');
  if (region) {
    const places = id === 'placeNature' ? t.placeNature : t.placeCulture;
    return places[region as keyof typeof places];
  }
  return t.activities[id as keyof typeof t.activities];
}