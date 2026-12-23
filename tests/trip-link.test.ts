import { describe, expect, it } from 'vitest';
import { sampleReply } from '../src/data/sampleReply';
import { messages } from '../src/locales';
import { DAY_PARTS, DAYS, LANGS, PACES, PREFERENCES, REGIONS, type SlotKey, type TripAnswers, type TripRequest } from '../src/types';
import { addDays, dayRange, longDay, parseDay } from '../src/utils/dates';
import { count, yuan } from '../src/utils/format';
import { ACTIVITIES, generateItinerary, isFixedSlot, OPEN_SLOTS, slotKey, swapOptions } from '../src/utils/itinerary';
import { CODES, encodeTrip, isAnswerable, readTrip, tripUrl, type TripLink } from '../src/utils/tripLink';

const base: TripRequest = {
  days: 5,
  serviceLanguage: 'ru',
  region: 'sanya',
  preferences: ['wellness', 'food'],
  pace: 'standard',
  interpretation: true,
  transfer: true,
  startDate: '2027-02-26',
  adults: 2,
  children: 1,
  swaps: { '2-afternoon': 'cooking', '3-evening': 'rest' },
};
const answers: TripAnswers = {
  items: { accommodation: 'available', transfer: 'available', interpreter: 'checking', bookings: 'unavailable' },
  pickupTime: '09:05',
  quote: { amount: 5200, kind: 'estimate', includesTransfer: false },
  answeredOn: '2026-12-23',
};
const make = (change: Partial<TripRequest> = {}, rest: Partial<TripLink> = {}): TripLink => {
  const request = { ...base, ...change };
  return { request, itinerary: generateItinerary(request), back: 'ru', answers: null, sample: false, ...rest };
};
const open = (hash: string) => {
  const result = readTrip(`#${hash}`);
  if (result.status !== 'ok') throw new Error(result.status);
  return result.link;
};

/** Small seeded generator, so a failure can be repeated. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * n);
  };
}

describe('trip links', () => {
  it('bring back the same trip and answers', () => {
    for (const link of [make(), make({ startDate: null, preferences: [], children: 0, transfer: false, interpretation: false }), make({}, { answers })]) {
      const result = open(encodeTrip(link));
      expect({ ...result.request, swaps: {} }).toEqual({ ...link.request, swaps: {} });
      expect(result.itinerary).toEqual(link.itinerary);
      expect(result.answers).toEqual(link.answers);
      expect(result.back).toBe('ru');
    }
  });

  it('keep the plan through any edits, for 3000 random trips', () => {
    const pick = random(20261223);
    for (let i = 0; i < 3000; i++) {
      let request: TripRequest = {
        ...base,
        days: DAYS[pick(4)],
        region: REGIONS[pick(4)],
        pace: PACES[pick(2)],
        preferences: PREFERENCES.filter(() => pick(2)),
        interpretation: !!pick(2),
        transfer: !!pick(2),
        swaps: {},
      };
      for (let edits = pick(6); edits > 0; edits--) {
        const day = 1 + pick(request.days);
        const part = DAY_PARTS[pick(3)];
        if (isFixedSlot(day, part, request.days)) continue;
        const choices = [...OPEN_SLOTS, ...swapOptions(generateItinerary(request), day, part).map((a) => a.id)];
        const chosen = choices[pick(choices.length)];
        request = { ...request, swaps: { ...request.swaps, [slotKey(day, part)]: chosen } };
        expect(generateItinerary(request).days[day - 1].slots[part].activity.split('.')[0]).toBe(chosen);
      }
      const itinerary = generateItinerary(request);
      const code = encodeTrip(make(request));
      expect(open(code).itinerary).toEqual(itinerary);
      expect(encodeTrip(open(code))).toBe(code);
    }
  });

  it('have one code per activity', () => {
    const ids = [...ACTIVITIES.map((a) => a.id), ...OPEN_SLOTS, 'arrival', 'checkIn', 'packing', 'departure'];
    expect(Object.keys(CODES).sort()).toEqual(ids.sort());
    expect(new Set(Object.values(CODES)).size).toBe(ids.length);
    for (const code of Object.values(CODES)) expect(code).toMatch(/^[a-z]{2}$/);
  });

  it('stay readable after the first release', () => {
    // A real link from version 0.2.0. If this fails, links already sent have broken.
    const link = open('trip=1&to=qionghai&days=3&pace=relaxed&lang=zh&adults=2&children=0&plan=arciretcpnreswpkdp&back=zh&like=wellness.nature&help=transfer.interpreter');
    expect(link.itinerary.days[1].slots.morning.activity).toBe('taichi');
    expect(link.itinerary.days[1].slots.afternoon.activity).toBe('placeNature.qionghai');
  });

  it('put everything after the #, so none of it reaches the server', () => {
    const url = new URL(tripUrl('https://example.test/isledesk/?lang=ru&x=1#faq', 'zh', make({}, { answers })));
    expect(url.pathname + url.search).toBe('/isledesk/?lang=zh');
    expect(url.hash).toContain('trip=1');
  });

  it('contain no sentences in any language', () => {
    expect(encodeTrip(make({}, { answers }))).toMatch(/^[\x21-\x7e]+$/);
  });

  it('ignore ordinary addresses', () => {
    for (const hash of ['', '#', '#plan', '#faq', '#check']) expect(readTrip(hash).status).toBe('none');
  });

  const good = encodeTrip(make({}, { answers }));
  const change = (key: string, value: string | null) => {
    const params = new URLSearchParams(good);
    if (value === null) params.delete(key);
    else params.set(key, value);
    return params.toString();
  };
  it.each([
    ['another version', 'trip', '2'],
    ['a missing plan', 'plan', null],
    ['a cut-off plan', 'plan', 'arci'],
    ['an unknown activity', 'plan', new URLSearchParams(good).get('plan')!.replace('ar', 'zz')],
    ['a changed arrival', 'plan', new URLSearchParams(good).get('plan')!.replace('ar', 're')],
    ['the same activity twice', 'plan', 'arciretete' + new URLSearchParams(good).get('plan')!.slice(10)],
    ['an odd length of stay', 'days', '4'],
    ['an unknown place', 'to', '<img src=x>'],
    ['a prototype key', 'to', '__proto__'],
    ['no adults', 'adults', '0'],
    ['too many people', 'adults', '999'],
    ['a fraction', 'children', '1.5'],
    ['an impossible date', 'from', '2027-02-30'],
    ['an unknown answer', 're', 'accommodation-booked'],
    ['an answer about health', 're', 'suitability-available'],
    ['an answer given twice', 're', 'transfer-available.transfer-unavailable'],
    ['an impossible time', 'pickup', '2561'],
    ['a pickup for a transfer that is not possible', 're', 'transfer-unavailable'],
    ['a price without its kind', 'quote', '5200'],
    ['a negative price', 'quote', '-5-final-with'],
    ['a zero price', 'quote', '0-final-with'],
    ['a price in words', 'quote', 'cheap-final-with'],
    ['no answer date', 'on', null],
    ['an unknown reader language', 'back', 'fr'],
  ])('reject %s', (_, key, value) => {
    expect(readTrip(good).status).toBe('ok');
    expect(readTrip(change(key, value)).status).toBe('damaged');
  });

  it('reject a price that includes a transfer nobody asked for', () => {
    const link = make({ transfer: false }, { answers: { ...answers, items: {}, pickupTime: null, quote: { amount: 1, kind: 'final', includesTransfer: true } } });
    expect(readTrip(encodeTrip(link)).status).toBe('damaged');
  });
});

describe('answers', () => {
  it('leave health questions and prices out of the simple answers', () => {
    const asked = make().itinerary.pending.filter(isAnswerable);
    expect(asked).not.toContain('suitability');
    expect(asked).not.toContain('prices');
  });

  it('never claim that something is booked', () => {
    for (const lang of LANGS) {
      const { statuses, placeStatuses } = messages[lang].reply;
      expect(Object.values({ ...statuses, a: Object.values(placeStatuses).join() }).join()).not.toMatch(/book|confirmed|reserved|已预订|已确认|забронирован|подтвержд/i);
    }
  });

  it('the sample reply opens and is marked as a sample', () => {
    for (const lang of LANGS) {
      const link = open(encodeTrip(sampleReply(lang)));
      expect(link).toMatchObject({ sample: true, back: lang });
      expect(link.answers).toEqual(sampleReply(lang).answers);
      expect(Object.keys(link.answers!.items).sort()).toEqual(link.itinerary.pending.filter(isAnswerable).sort());
    }
  });
});

describe('dates and numbers', () => {
  it('accept only real calendar days', () => {
    expect(parseDay('2028-02-29')).toBe('2028-02-29');
    for (const bad of ['2027-02-29', '2027-13-01', '0002-01-01', '2027-1-1', 'tomorrow', '', null]) expect(parseDay(bad)).toBeNull();
  });

  it('cross months and years', () => {
    expect(addDays('2026-12-30', 4)).toBe('2027-01-03');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(dayRange('2026-12-30', 5, 'zh')).toBe('2026年12月30日至2027年1月3日');
  });

  it('write dates without a doubled full stop in Russian', () => {
    expect(longDay('2026-12-23', 'ru')).toBe('23 декабря 2026');
  });

  it('use the right word forms', () => {
    const { adultCount, childCount } = messages.ru.planner;
    expect([1, 2, 5].map((n) => count(childCount, n, 'ru'))).toEqual(['1 ребёнок', '2 ребёнка', '5 детей']);
    expect([1, 2, 5].map((n) => count(adultCount, n, 'ru'))).toEqual(['1 взрослый', '2 взрослых', '5 взрослых']);
    expect([1, 2].map((n) => count(messages.en.planner.childCount, n, 'en'))).toEqual(['1 child', '2 children']);
  });

  it('cannot be read as yen outside Chinese', () => {
    expect(yuan(5200, 'en')).toBe('CN¥5,200');
    expect(yuan(5200, 'ru')).toContain('CN¥');
  });
});

// Keeps the type used by swaps in step with the helper that builds its keys.
const key: SlotKey = slotKey(1, 'evening');
it('slot keys look like "1-evening"', () => expect(key).toBe('1-evening'));
