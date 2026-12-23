import { describe, expect, it } from 'vitest';
import { services } from '../src/data/services';
import { messages } from '../src/locales';
import { CATEGORIES, LANGS, type TripRequest } from '../src/types';
import { buildHandoff } from '../src/utils/handoff';
import { generateItinerary } from '../src/utils/itinerary';
import { classifyIntent } from '../src/utils/triage';

function leaves(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('locales', () => {
  const english = new Map(leaves(messages.en));

  it.each(['zh', 'ru'] as const)('%s has the same keys and placeholders as English', (lang) => {
    const entries = leaves(messages[lang]);
    expect(entries.map(([k]) => k).sort()).toEqual([...english.keys()].sort());
    for (const [key, text] of entries) {
      expect(text.trim(), key).not.toBe('');
      expect(placeholders(text), key).toEqual(placeholders(english.get(key)!));
    }
  });

  it('contains no untranslated text', () => {
    for (const [key, text] of leaves(messages.zh)) {
      expect(text, key).toMatch(/\p{Script=Han}|^\{/u);
    }
    for (const [key, text] of leaves(messages.ru)) {
      expect(text, key).toMatch(/\p{Script=Cyrillic}|^\{/u);
      expect(text, key).not.toMatch(/\p{Script=Han}/u);
    }
    for (const [key, text] of leaves(messages.en)) {
      expect(text, key).not.toMatch(/\p{Script=Han}|\p{Script=Cyrillic}/u);
    }
  });
});

describe('example questions', () => {
  it.each(LANGS)('%s examples cover every topic and one emergency', (lang) => {
    const results = messages[lang].ask.examples.map((q) => classifyIntent(q));
    expect(results.map((r) => (r.urgent ? 'urgent' : r.category))).toEqual([
      'transportation', 'accommodation', 'translation', 'itinerary', 'medical', 'human', 'urgent',
    ]);
  });

  it.each(LANGS)('%s notice names the three emergency numbers', (lang) => {
    for (const number of ['120', '110', '119']) expect(messages[lang].ask.emergency).toContain(number);
  });

  it('never claims that a translation was verified', () => {
    expect(messages.zh.check.verdicts.kept).toBe('未发现预设差异，仍需人工核对');
    expect(messages.en.check.verdicts.kept).toBe('No predefined differences detected. Review manually.');
    expect(messages.ru.check.verdicts.kept).toBe('Заданных расхождений не обнаружено. Нужна ручная проверка.');
  });
});

describe('service listings', () => {
  it('covers every category in three languages', () => {
    expect(new Set(services.map((s) => s.category))).toEqual(new Set(CATEGORIES));
    for (const s of services) {
      for (const lang of LANGS) {
        expect(s.name[lang]).toBeTruthy();
        expect(s.description[lang]).toBeTruthy();
      }
    }
  });

  it('never presents a sample as real', () => {
    for (const s of services) {
      expect(s).toMatchObject({
        isSynthetic: true,
        price: null,
        source: null,
        lastVerified: null,
        bookingStatus: 'unconfirmed',
        verificationStatus: 'demo',
      });
      expect(s.name.en).toMatch(/^Sample/);
      expect(s.name.zh).toMatch(/^示例/);
      expect(s.name.ru).toMatch(/^Пример/);
    }
  });
});

describe('buildHandoff', () => {
  const request: TripRequest = {
    days: 5,
    serviceLanguage: 'ru',
    region: 'qionghai',
    preferences: ['wellness', 'food'],
    pace: 'relaxed',
    interpretation: true,
    transfer: true,
    startDate: '2027-01-15',
    adults: 2,
    children: 1,
    swaps: { '3-afternoon': 'cooking' },
  };

  it.each(LANGS)('%s brief carries every choice and says nothing was sent', (lang) => {
    const t = messages[lang];
    const text = buildHandoff(request, generateItinerary(request), lang);
    for (const expected of [
      t.languages.ru,
      t.regions.qionghai,
      t.daysOptions[5],
      t.preferences.wellness,
      t.preferences.food,
      t.paces.relaxed,
      t.planner.transfer,
      t.planner.interpretation,
      t.pending.items.prices,
      t.handoff.notSent,
      { zh: '2027年1月15日至1月19日', en: 'January 15 – 19, 2027', ru: '15–19 января 2027' }[lang],
      { zh: '2 位成人，1 名儿童', en: '2 adults, 1 child', ru: '2 взрослых, 1 ребёнок' }[lang],
      t.activities.arrival,
      t.activities.cooking,
      t.activities.departure,
    ]) {
      // Intl uses thin and non-breaking spaces around the dash in some versions.
      expect(text.replace(/[\u2009\u00a0\u202f]/g, ' ')).toContain(expected);
    }
  });

  it('lists every day of the plan', () => {
    const text = buildHandoff(request, generateItinerary(request), 'en');
    for (let day = 1; day <= 5; day++) expect(text).toContain(`Day ${day} (`);
  });

  it('uses the required English demo notice', () => {
    expect(messages.en.handoff.notSent).toBe('Demo only. No request has been sent.');
  });
});