import { describe, expect, it } from 'vitest';
import { activityText, messages } from '../src/locales';
import { DAYS, LANGS, PACES, PREFERENCES, REGIONS, type Preference, type TripRequest } from '../src/types';
import { generateItinerary } from '../src/utils/itinerary';

const base: TripRequest = {
  days: 3,
  serviceLanguage: 'ru',
  region: 'qionghai',
  preferences: ['wellness', 'nature'],
  pace: 'relaxed',
  interpretation: false,
  transfer: false,
};

const preferenceSets: Preference[][] = Array.from({ length: 16 }, (_, mask) =>
  PREFERENCES.filter((_, i) => mask & (1 << i)),
);
const allRequests: TripRequest[] = DAYS.flatMap((days) =>
  REGIONS.flatMap((region) =>
    PACES.flatMap((pace) =>
      preferenceSets.flatMap((preferences) =>
        [true, false].flatMap((interpretation) =>
          [true, false].map((transfer) => ({ ...base, days, region, pace, preferences, interpretation, transfer })),
        ),
      ),
    ),
  ),
);

const fixedSlots = new Set(['arrival', 'checkIn', 'packing', 'departure', 'rest', 'free']);

describe('generateItinerary', () => {
  it.each(DAYS)('gives exactly %i days, from arrival to departure', (days) => {
    const plan = generateItinerary({ ...base, days });
    expect(plan.days.map((d) => d.day)).toEqual(Array.from({ length: days }, (_, i) => i + 1));
    expect(plan.days[0].slots.morning.activity).toBe('arrival');
    expect(plan.days.at(-1)!.slots.evening.activity).toBe('departure');
  });

  it('is deterministic and labelled as rule-based', () => {
    expect(generateItinerary(base)).toEqual(generateItinerary(base));
    expect(generateItinerary(base).generatedBy).toBe('local-rules');
  });

  it('holds its rules for every possible request', () => {
    expect(allRequests).toHaveLength(2048);
    for (const request of allRequests) {
      const plan = generateItinerary(request);
      const slots = plan.days.flatMap((d) => Object.values(d.slots));
      expect(plan.days).toHaveLength(request.days);

      const activities = slots.map((s) => s.activity).filter((a) => !fixedSlots.has(a));
      expect(new Set(activities).size).toBe(activities.length);

      const needs = slots.flatMap((s) => s.needs);
      expect(needs.includes('transfer')).toBe(request.transfer);
      if (!request.interpretation) expect(needs).not.toContain('interpreter');
      expect(plan.pending.includes('interpreter')).toBe(request.interpretation);
      expect(plan.pending.includes('bookings')).toBe(needs.includes('booking'));
      expect(plan.pending).toContain('prices');

      for (const lang of LANGS) {
        for (const slot of slots) expect(activityText(messages[lang], slot.activity)).toBeTruthy();
      }
    }
  });

  it('keeps relaxed evenings free and fills more at the standard pace', () => {
    const busy = (pace: TripRequest['pace']) =>
      generateItinerary({ ...base, days: 7, preferences: [], pace })
        .days.flatMap((d) => Object.values(d.slots))
        .filter((s) => !fixedSlots.has(s.activity)).length;
    const relaxed = generateItinerary({ ...base, days: 5 });
    expect(relaxed.days.slice(0, -1).every((d) => d.slots.evening.activity === 'rest')).toBe(true);
    expect(busy('standard')).toBeGreaterThan(busy('relaxed'));
  });

  it('uses only the chosen destination', () => {
    const plan = generateItinerary({ ...base, days: 7, region: 'sanya', preferences: ['nature', 'culture'] });
    const places = plan.days.flatMap((d) => Object.values(d.slots)).map((s) => s.activity).filter((a) => a.startsWith('place'));
    expect(places.length).toBeGreaterThan(0);
    expect(places.every((a) => a.endsWith('.sanya'))).toBe(true);
  });
});