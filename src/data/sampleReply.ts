import type { Lang, TripRequest } from '../types';
import { addDays, today } from '../utils/dates';
import { generateItinerary } from '../utils/itinerary';
import type { TripLink } from '../utils/tripLink';

/** An invented reply that shows what comes back. The page labels it as a sample. */
export function sampleReply(lang: Lang): TripLink {
  const request: TripRequest = {
    days: 3,
    serviceLanguage: lang,
    region: 'qionghai',
    preferences: ['wellness', 'nature'],
    pace: 'relaxed',
    interpretation: true,
    transfer: true,
    startDate: addDays(today(), 30),
    adults: 2,
    children: 0,
    swaps: { '2-afternoon': 'cooking', '3-morning': 'placeNature' },
  };
  return {
    request,
    itinerary: generateItinerary(request),
    back: lang,
    answers: {
      items: { accommodation: 'available', transfer: 'available', interpreter: 'checking', bookings: 'unavailable', openingHours: 'available' },
      pickupTime: '14:30',
      quote: { amount: 5200, kind: 'estimate', includesTransfer: false },
      answeredOn: today(),
    },
    sample: true,
  };
}
