import type {
  DayPart,
  Itinerary,
  ItineraryDay,
  Need,
  PendingItem,
  Preference,
  Slot,
  SlotKey,
  TripRequest,
} from '../types';
import { DAY_PARTS, PREFERENCES } from '../types';

export interface Activity {
  id: string;
  preference: Preference;
  parts: DayPart[];
  /** Involves a host or guide, so an interpreter helps. */
  guided?: boolean;
  booking?: boolean;
  /** Resolved per destination, e.g. place.nature.sanya. */
  regional?: boolean;
}

export const ACTIVITIES: readonly Activity[] = [
  { id: 'taichi', preference: 'wellness', parts: ['morning'], guided: true },
  { id: 'swim', preference: 'wellness', parts: ['morning', 'afternoon'] },
  { id: 'spa', preference: 'wellness', parts: ['afternoon'], guided: true, booking: true },
  { id: 'hotspring', preference: 'wellness', parts: ['evening', 'afternoon'], booking: true },
  { id: 'breathing', preference: 'wellness', parts: ['evening', 'morning'] },

  { id: 'placeNature', preference: 'nature', parts: ['afternoon', 'morning'], regional: true },
  { id: 'cycling', preference: 'nature', parts: ['morning', 'afternoon'] },
  { id: 'coconutGrove', preference: 'nature', parts: ['afternoon'] },
  { id: 'birdwatching', preference: 'nature', parts: ['morning'] },
  { id: 'sunsetWalk', preference: 'nature', parts: ['evening'] },

  { id: 'placeCulture', preference: 'culture', parts: ['afternoon', 'morning'], guided: true, regional: true },
  { id: 'teaHouse', preference: 'culture', parts: ['afternoon', 'morning'] },
  { id: 'craft', preference: 'culture', parts: ['afternoon'], guided: true, booking: true },
  { id: 'opera', preference: 'culture', parts: ['evening'], guided: true, booking: true },

  { id: 'market', preference: 'food', parts: ['morning'], guided: true },
  { id: 'cooking', preference: 'food', parts: ['afternoon'], guided: true, booking: true },
  { id: 'coconutTasting', preference: 'food', parts: ['afternoon'] },
  { id: 'seafood', preference: 'food', parts: ['evening'], booking: true },
];

/** Empty slots a traveler can also choose. */
export const OPEN_SLOTS = ['rest', 'free'] as const;
const isOpen = (id: string) => (OPEN_SLOTS as readonly string[]).includes(id);

/** "placeNature.sanya" is stored in swaps as "placeNature", so it follows the destination. */
export const baseId = (activity: string) => activity.split('.')[0];
export const slotKey = (day: number, part: DayPart): SlotKey => `${day}-${part}`;

/** Arrival, check-in, packing and departure hold the trip together and stay put. */
export function isFixedSlot(day: number, part: DayPart, days: number): boolean {
  return (day === 1 && part !== 'evening') || (day === days && part !== 'morning');
}

/** Whether any of the traveler's own changes shows in a trip of this length. */
export const hasSwaps = ({ swaps, days }: TripRequest): boolean =>
  Object.keys(swaps).some((key) => {
    const [day, part] = key.split('-') as [string, DayPart];
    return Number(day) <= days && !isFixedSlot(Number(day), part, days);
  });

/** Whether an activity can go into a part of the day. */
export function fits(id: string, part: DayPart): boolean {
  return isOpen(id) || ACTIVITIES.some((a) => a.id === id && a.parts.includes(part));
}

/** Choices for one slot: whatever fits that part of the day and is not used elsewhere. */
export function swapOptions(itinerary: Itinerary, day: number, part: DayPart): Activity[] {
  const elsewhere = new Set(
    itinerary.days.flatMap((d) => DAY_PARTS.filter((p) => d.day !== day || p !== part).map((p) => baseId(d.slots[p].activity))),
  );
  return ACTIVITIES.filter((a) => a.parts.includes(part) && !elsewhere.has(a.id));
}

/**
 * Builds a plan from fixed rules, then puts in the traveler's own swaps. A swap
 * changes only its own slot. The same request always gives the same plan.
 *
 * - Day 1 starts with arrival and check-in; the last day ends with departure.
 * - Preferences take turns, and no activity is used twice.
 * - A relaxed pace keeps every evening and every second afternoon free.
 * - When the activity list runs out, the slot stays free instead of repeating.
 */
export function generateItinerary(request: TripRequest): Itinerary {
  const preferences = request.preferences.length
    ? PREFERENCES.filter((p) => request.preferences.includes(p))
    : [...PREFERENCES];
  const used = new Set<string>();
  let turn = 0;

  const fixed = (activity: string, needs: Need[] = []): Slot => ({ activity, needs });
  const slotFor = (id: string): Slot => {
    const activity = ACTIVITIES.find((a) => a.id === id);
    if (!activity) return fixed(id);
    const needs: Need[] = [];
    if (activity.booking) needs.push('booking');
    if (activity.guided && request.interpretation) needs.push('interpreter');
    return fixed(activity.regional ? `${id}.${request.region}` : id, needs);
  };

  const pick = (part: DayPart): Slot => {
    for (let i = 0; i < preferences.length; i++) {
      const preference = preferences[(turn + i) % preferences.length];
      const candidates = ACTIVITIES.filter(
        (a) => a.preference === preference && a.parts.includes(part) && !used.has(a.id),
      );
      // Prefer activities whose first listed part is this one.
      const activity = candidates.find((a) => a.parts[0] === part) ?? candidates[0];
      if (!activity) continue;
      used.add(activity.id);
      turn += i + 1;
      return slotFor(activity.id);
    }
    return fixed('free');
  };

  const travelNeeds: Need[] = request.transfer ? ['transfer'] : [];
  const relaxed = request.pace === 'relaxed';

  const days: ItineraryDay[] = Array.from({ length: request.days }, (_, index) => {
    const first = index === 0;
    const last = index === request.days - 1;

    const morning = first ? fixed('arrival', travelNeeds) : pick('morning');
    let afternoon: Slot;
    if (first) afternoon = fixed('checkIn');
    else if (last) afternoon = fixed('packing');
    else afternoon = relaxed && index % 2 === 0 ? fixed('rest') : pick('afternoon');
    let evening: Slot;
    if (last) evening = fixed('departure', travelNeeds);
    else evening = relaxed ? fixed('rest') : pick('evening');

    return { day: index + 1, slots: { morning, afternoon, evening } };
  });

  applySwaps(days, request, slotFor);
  return { days, pending: pendingItems(request, days), generatedBy: 'local-rules' };
}

/**
 * Swaps that no longer make sense (the trip got shorter, or the slot is fixed) are
 * skipped. If a changed request makes the rules pick the same activity elsewhere,
 * the two slots trade places, or the other one becomes rest.
 */
function applySwaps(days: ItineraryDay[], request: TripRequest, slotFor: (id: string) => Slot) {
  const placed = new Set<string>();
  const swapped = new Set<SlotKey>();
  for (const { day, slots } of days) {
    for (const part of DAY_PARTS) {
      const key = slotKey(day, part);
      const id = request.swaps[key];
      if (!id || isFixedSlot(day, part, days.length) || !fits(id, part) || placed.has(id)) continue;
      const before = baseId(slots[part].activity);
      slots[part] = slotFor(id);
      swapped.add(key);
      if (isOpen(id)) continue;
      placed.add(id);
      for (const other of days) {
        for (const p of DAY_PARTS) {
          const otherKey = slotKey(other.day, p);
          if (otherKey === key || baseId(other.slots[p].activity) !== id) continue;
          const trade = !placed.has(before) && !swapped.has(otherKey) && fits(before, p);
          other.slots[p] = slotFor(trade ? before : 'rest');
        }
      }
    }
  }
}

function pendingItems(request: TripRequest, days: ItineraryDay[]): PendingItem[] {
  const slots = days.flatMap((d) => Object.values(d.slots));
  const pending: PendingItem[] = ['accommodation', 'prices'];
  if (request.transfer) pending.push('transfer');
  if (request.interpretation) pending.push('interpreter');
  if (slots.some((s) => s.needs.includes('booking'))) pending.push('bookings');
  if (slots.some((s) => s.activity.startsWith('place'))) pending.push('openingHours');
  if (slots.some((s) => ['spa', 'hotspring', 'swim'].includes(s.activity))) pending.push('suitability');
  return pending;
}