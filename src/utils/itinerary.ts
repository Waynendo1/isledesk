import type {
  DayPart,
  Itinerary,
  ItineraryDay,
  Need,
  PendingItem,
  Preference,
  Slot,
  TripRequest,
} from '../types';
import { PREFERENCES } from '../types';

interface Activity {
  id: string;
  preference: Preference;
  parts: DayPart[];
  /** Involves a host or guide, so an interpreter helps. */
  guided?: boolean;
  booking?: boolean;
  /** Resolved per destination, e.g. place.nature.sanya. */
  regional?: boolean;
}

const ACTIVITIES: Activity[] = [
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

/**
 * Builds a plan from fixed rules. The same request always gives the same plan.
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
      const needs: Need[] = [];
      if (activity.booking) needs.push('booking');
      if (activity.guided && request.interpretation) needs.push('interpreter');
      return fixed(activity.regional ? `${activity.id}.${request.region}` : activity.id, needs);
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

  return { days, pending: pendingItems(request, days), generatedBy: 'local-rules' };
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