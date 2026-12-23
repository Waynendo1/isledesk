import {
  ANSWER_STATUSES,
  DAY_PARTS,
  DAYS,
  LANGS,
  MAX_ADULTS,
  MAX_CHILDREN,
  PACES,
  PREFERENCES,
  REGIONS,
  type AnswerableItem,
  type Itinerary,
  type Lang,
  type PendingItem,
  type Quote,
  type Swaps,
  type TripAnswers,
  type TripRequest,
} from '../types';
import { parseDay } from './dates';
import { baseId, fits, generateItinerary, isFixedSlot, slotKey } from './itinerary';

/**
 * A trip travels in the part of the address after "#". Browsers do not send that
 * part to the server, so the choices reach only the people who have the link.
 *
 * The link holds IDs and numbers, never sentences. Each reader's page words them
 * in the reader's language, so a date, an amount or "still checking" cannot be
 * mistranslated on the way.
 */
export interface TripLink {
  request: TripRequest;
  itinerary: Itinerary;
  /** Language the traveler reads, used for the link that goes back. */
  back: Lang;
  /** Null in a request, set in a coordinator's reply. */
  answers: TripAnswers | null;
  /** Marks the invented reply shown as an example. */
  sample: boolean;
}

export type LinkResult = { status: 'none' } | { status: 'damaged' } | { status: 'ok'; link: TripLink };

const VERSION = '1';
export const MAX_QUOTE = 9_999_999;

// The link lists the plan itself, so an old link keeps its plan even if the rules
// change later. Never reuse or rename a code.
export const CODES: Record<string, string> = {
  arrival: 'ar', checkIn: 'ci', packing: 'pk', departure: 'dp', rest: 're', free: 'fr',
  taichi: 'tc', swim: 'sw', spa: 'sp', hotspring: 'hs', breathing: 'br',
  placeNature: 'pn', cycling: 'cy', coconutGrove: 'cg', birdwatching: 'bw', sunsetWalk: 'ss',
  placeCulture: 'pc', teaHouse: 'te', craft: 'cr', opera: 'op',
  market: 'mk', cooking: 'ck', coconutTasting: 'ct', seafood: 'sf',
};
const IDS = Object.fromEntries(Object.entries(CODES).map(([id, code]) => [code, id]));

export const isAnswerable = (item: PendingItem): item is AnswerableItem => item !== 'prices' && item !== 'suitability';

export function encodeTrip({ request, itinerary, back, answers, sample }: TripLink): string {
  const plan = itinerary.days
    .flatMap(({ slots }) => DAY_PARTS.map((part) => CODES[baseId(slots[part].activity)]))
    .join('');
  const params = new URLSearchParams({
    trip: VERSION,
    to: request.region,
    days: String(request.days),
    pace: request.pace,
    lang: request.serviceLanguage,
    adults: String(request.adults),
    children: String(request.children),
    plan,
    back,
  });
  if (request.preferences.length) params.set('like', request.preferences.join('.'));
  const help = [request.transfer && 'transfer', request.interpretation && 'interpreter'].filter(Boolean);
  if (help.length) params.set('help', help.join('.'));
  if (request.startDate) params.set('from', request.startDate);
  if (answers) {
    params.set('re', Object.entries(answers.items).map(([item, status]) => `${item}-${status}`).join('.'));
    if (answers.pickupTime) params.set('pickup', answers.pickupTime.replace(':', ''));
    if (answers.quote) {
      const { amount, kind, includesTransfer } = answers.quote;
      params.set('quote', [amount, kind, includesTransfer ? 'with' : 'without'].join('-'));
    }
    params.set('on', answers.answeredOn);
  }
  if (sample) params.set('sample', '1');
  return params.toString();
}

export function tripUrl(base: string, lang: Lang, link: TripLink): string {
  const url = new URL(base);
  url.search = `?lang=${lang}`;
  url.hash = encodeTrip(link);
  return url.href;
}

/** Reads the address. Anything unexpected makes the whole link "damaged": half a trip is worse than none. */
export function readTrip(hash: string): LinkResult {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (!params.has('trip')) return { status: 'none' };
  try {
    return { status: 'ok', link: decode(params) };
  } catch {
    return { status: 'damaged' };
  }
}

function decode(params: URLSearchParams): TripLink {
  const get = (key: string) => params.get(key) ?? '';
  if (get('trip') !== VERSION) throw new Error('version');

  const help = list(get('help'), ['transfer', 'interpreter'] as const);
  const base: TripRequest = {
    days: oneOf(Number(get('days')), DAYS),
    region: oneOf(get('to'), REGIONS),
    pace: oneOf(get('pace'), PACES),
    serviceLanguage: oneOf(get('lang'), LANGS),
    preferences: list(get('like'), PREFERENCES),
    transfer: help.includes('transfer'),
    interpretation: help.includes('interpreter'),
    startDate: optional(params.get('from'), day),
    adults: whole(get('adults'), 1, MAX_ADULTS),
    children: whole(get('children'), 0, MAX_CHILDREN),
    swaps: {},
  };
  const request = { ...base, swaps: readPlan(get('plan'), base) };
  const itinerary = generateItinerary(request);
  return {
    request,
    itinerary,
    back: oneOf(get('back'), LANGS),
    answers: params.has('re') ? readAnswers(params, itinerary) : null,
    sample: params.get('sample') === '1',
  };
}

/** Whatever differs from the rules' own plan becomes a swap, so the plan stays editable. */
function readPlan(codes: string, request: TripRequest): Swaps {
  if (codes.length !== request.days * DAY_PARTS.length * 2) throw new Error('plan length');
  const rules = generateItinerary(request);
  const swaps: Swaps = {};
  const seen = new Set<string>();
  rules.days.forEach(({ day, slots }, d) => {
    DAY_PARTS.forEach((part, p) => {
      const at = (d * DAY_PARTS.length + p) * 2;
      const id = IDS[codes.slice(at, at + 2)];
      const planned = baseId(slots[part].activity);
      if (!id) throw new Error('plan code');
      if (isFixedSlot(day, part, request.days)) {
        if (id !== planned) throw new Error('fixed slot');
        return;
      }
      const open = id === 'rest' || id === 'free';
      if (!fits(id, part) || (!open && seen.has(id))) throw new Error('plan slot');
      seen.add(id);
      if (id !== planned) swaps[slotKey(day, part)] = id;
    });
  });
  return swaps;
}

function readAnswers(params: URLSearchParams, itinerary: Itinerary): TripAnswers {
  const items: TripAnswers['items'] = {};
  const known = itinerary.pending.filter(isAnswerable);
  for (const entry of (params.get('re') ?? '').split('.').filter(Boolean)) {
    const [item, status, ...rest] = entry.split('-');
    const key = oneOf(item, known);
    if (rest.length || items[key]) throw new Error('answer');
    items[key] = oneOf(status, ANSWER_STATUSES);
  }
  // A reply must not contradict itself, for example a pickup time next to "not possible".
  if (params.has('pickup') && items.transfer !== 'available') throw new Error('pickup without transfer');
  const transferPossible = known.includes('transfer') && items.transfer !== 'unavailable';
  return {
    items,
    pickupTime: optional(params.get('pickup'), clock),
    quote: optional(params.get('quote'), (value) => quote(value, transferPossible)),
    answeredOn: day(params.get('on') ?? ''),
  };
}

const optional = <T>(value: string | null, read: (value: string) => T): T | null => (value === null ? null : read(value));

function oneOf<T extends string | number>(value: unknown, allowed: readonly T[]): T {
  const match = allowed.find((option) => option === value);
  if (match === undefined) throw new Error(`unexpected value ${String(value)}`);
  return match;
}

function list<T extends string>(value: string, allowed: readonly T[]): T[] {
  const found = value.split('.').filter(Boolean).map((v) => oneOf(v, allowed));
  return allowed.filter((option) => found.includes(option));
}

function whole(value: string, min: number, max: number): number {
  const n = Number(value);
  if (!/^\d+$/.test(value) || n < min || n > max) throw new Error('number');
  return n;
}

function day(value: string): string {
  const valid = parseDay(value);
  if (!valid) throw new Error('date');
  return valid;
}

function clock(value: string): string {
  const m = /^([01]\d|2[0-3])([0-5]\d)$/.exec(value);
  if (!m) throw new Error('time');
  return `${m[1]}:${m[2]}`;
}

function quote(value: string, transfer: boolean): Quote {
  const [amount, kind, included, ...rest] = value.split('-');
  if (rest.length || (included === 'with' && !transfer)) throw new Error('quote');
  return {
    amount: whole(amount, 1, MAX_QUOTE),
    kind: oneOf(kind, ['estimate', 'final'] as const),
    includesTransfer: oneOf(included, ['with', 'without'] as const) === 'with',
  };
}
