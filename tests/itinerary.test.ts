import { describe, expect, it } from 'vitest';
import { activityText, messages } from '../src/locales';
import { DAYS, LANGS, PACES, PREFERENCES, REGIONS, type Preference, type TripRequest } from '../src/types';
import { baseId, generateItinerary, hasSwaps, swapOptions } from '../src/utils/itinerary';

const base: TripRequest = {
  days: 3,
  serviceLanguage: 'ru',
  region: 'qionghai',
  preferences: ['wellness', 'nature'],
  pace: 'relaxed',
  interpretation: false,
  transfer: false,
  startDate: null,
  adults: 2,
  children: 0,
  swaps: {},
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

describe('swaps', () => {
  const activities = (request: TripRequest) =>
    generateItinerary(request).days.map((d) => Object.values(d.slots).map((s) => baseId(s.activity)));
  const withSwaps = (swaps: TripRequest['swaps'], change: Partial<TripRequest> = {}) => ({ ...base, ...change, swaps });

  it('changes only the chosen slot', () => {
    const before = activities(base);
    const after = activities(withSwaps({ '2-evening': 'opera' }));
    expect(after[1][2]).toBe('opera');
    after[1][2] = before[1][2];
    expect(after).toEqual(before);
  });

  it('updates what must be confirmed', () => {
    const plan = generateItinerary(withSwaps({ '2-afternoon': 'cooking' }, { interpretation: true }));
    expect(plan.days[1].slots.afternoon).toEqual({ activity: 'cooking', needs: ['booking', 'interpreter'] });
    expect(plan.pending).toContain('bookings');
  });

  it('follows the destination', () => {
    for (const region of REGIONS) {
      const plan = generateItinerary(withSwaps({ '2-morning': 'placeCulture' }, { region }));
      expect(plan.days[1].slots.morning.activity).toBe(`placeCulture.${region}`);
    }
  });

  it('ignores fixed slots, wrong parts of the day and days that no longer exist', () => {
    const swaps = { '1-morning': 'spa', '3-evening': 'opera', '2-evening': 'market', '6-morning': 'spa', '2-afternoon': 'nonsense' } as const;
    expect(activities(withSwaps(swaps))).toEqual(activities(base));
    expect(hasSwaps(withSwaps({ '6-morning': 'spa' }))).toBe(false);
    expect(hasSwaps(withSwaps({ '6-morning': 'spa' }, { days: 7 }))).toBe(true);
  });

  it('offers only activities that fit and are not used elsewhere', () => {
    const plan = generateItinerary({ ...base, days: 7, pace: 'standard', preferences: [] });
    for (const { day, slots } of plan.days) {
      for (const part of ['morning', 'afternoon', 'evening'] as const) {
        const options = swapOptions(plan, day, part);
        const elsewhere = plan.days.flatMap((d) => Object.entries(d.slots).filter(([p]) => d.day !== day || p !== part).map(([, s]) => baseId(s.activity)));
        for (const option of options) {
          expect(option.parts).toContain(part);
          expect(elsewhere).not.toContain(option.id);
        }
        if (!fixedSlots.has(slots[part].activity)) expect(options.map((o) => o.id)).toContain(baseId(slots[part].activity));
      }
    }
  });

  it('never repeats an activity when choices change after a swap', () => {
    for (const request of allRequests) {
      for (const swaps of [{ '2-morning': 'spa' }, { '2-morning': 'placeNature', '2-evening': 'hotspring' }, { '2-afternoon': 'taichi', '3-morning': 'swim' }] as const) {
        const list = activities({ ...request, swaps }).flat().filter((a) => !fixedSlots.has(a));
        expect(new Set(list).size).toBe(list.length);
      }
    }
  });
});
