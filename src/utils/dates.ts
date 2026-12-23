import { HTML_LANG } from '../locales';
import type { Lang } from '../types';

// Calendar days are handled as YYYY-MM-DD strings in UTC, so a trip never
// shifts by a day because the reader is in another time zone.
const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Returns the day if it exists in the calendar, otherwise null. */
export function parseDay(value: string | null | undefined): string | null {
  if (!value || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return null;
  const date = toDate(value);
  return Number.isNaN(date.getTime()) || toDay(date) !== value ? null : value;
}

export function addDays(day: string, count: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

/** Today on the visitor's own calendar. */
export function today(now = new Date()): string {
  return toDay(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** "Thu, Dec 24" */
export const shortDay = (day: string, lang: Lang) =>
  new Intl.DateTimeFormat(HTML_LANG[lang], { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(toDate(day));

const long = (lang: Lang) =>
  new Intl.DateTimeFormat(HTML_LANG[lang], { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
/** Russian dates end in "г.", which reads as a double full stop at the end of a sentence. */
const withoutYearMark = (text: string) => text.replace(/\sг\.$/, '');

/** "December 24, 2026" */
export const longDay = (day: string, lang: Lang) => withoutYearMark(long(lang).format(toDate(day)));

/** "December 24 – 26, 2026" */
export function dayRange(start: string, days: number, lang: Lang): string {
  const end = addDays(start, days - 1);
  if (lang !== 'zh') return withoutYearMark(long(lang).formatRange(toDate(start), toDate(end)));
  // The built-in Chinese range falls back to 2026/12/24 – 2026/12/26.
  const until = longDay(end, lang);
  return `${longDay(start, lang)}至${start.slice(0, 4) === end.slice(0, 4) ? until.slice(5) : until}`;
}
