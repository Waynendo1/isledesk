export const LANGS = ['zh', 'en', 'ru'] as const;
export type Lang = (typeof LANGS)[number];
export type Localized = Record<Lang, string>;

export const DAYS = [2, 3, 5, 7] as const;
export type Days = (typeof DAYS)[number];

export const REGIONS = ['qionghai', 'haikou', 'wanning', 'sanya'] as const;
export type Region = (typeof REGIONS)[number];

export const PREFERENCES = ['wellness', 'nature', 'culture', 'food'] as const;
export type Preference = (typeof PREFERENCES)[number];

export const PACES = ['relaxed', 'standard'] as const;
export type Pace = (typeof PACES)[number];

export interface TripRequest {
  days: Days;
  serviceLanguage: Lang;
  region: Region;
  preferences: Preference[];
  pace: Pace;
  interpretation: boolean;
  transfer: boolean;
}

export const DAY_PARTS = ['morning', 'afternoon', 'evening'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export type Need = 'transfer' | 'interpreter' | 'booking';

export interface Slot {
  /** Key into the locale files, so a plan can be re-rendered in any language. */
  activity: string;
  needs: Need[];
}

export interface ItineraryDay {
  day: number;
  slots: Record<DayPart, Slot>;
}

export type PendingItem =
  | 'accommodation'
  | 'prices'
  | 'transfer'
  | 'interpreter'
  | 'bookings'
  | 'openingHours'
  | 'suitability';

export interface Itinerary {
  days: ItineraryDay[];
  pending: PendingItem[];
  generatedBy: 'local-rules';
}

export const CATEGORIES = [
  'accommodation',
  'transportation',
  'wellness',
  'interpretation',
  'travel',
  'coordination',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ServiceResource {
  id: string;
  category: Category;
  region: Region;
  name: Localized;
  description: Localized;
  supportedLanguages: Lang[];
  price: number | null;
  bookingStatus: 'unconfirmed' | 'confirmed';
  verificationStatus: 'demo' | 'verified';
  source: string | null;
  lastVerified: string | null;
  isSynthetic: boolean;
}

export type IntentCategory =
  | 'general'
  | 'transportation'
  | 'accommodation'
  | 'translation'
  | 'itinerary'
  | 'medical'
  | 'human';

export interface Intent {
  category: IntentCategory;
  /** Possible emergency wording: show the local emergency number first. */
  urgent: boolean;
  /** The words that triggered the result, so a person can see why. */
  matched: string[];
}

export interface FactCheck {
  fact: string;
  type: 'must' | 'must_not';
  /** Patterns in the syntax of compile() in utils/factCheck.ts; any match counts. */
  any: string[];
  /** Wordings that contradict the fact. They outweigh any accepted wording. */
  conflicts?: string[];
}

export interface EvaluationCase {
  id: string;
  category: string;
  source_language: Lang;
  target_language: Lang;
  source: string;
  expected_facts: Record<string, string | number | boolean | null>;
  failure_conditions: string[];
  /** Handwritten rendering that keeps every fact. */
  reference: string;
  /** Handwritten rendering with a deliberate error. */
  drifted: string;
  checks: FactCheck[];
}

/**
 * kept:    an accepted wording was found and no predefined contradiction
 * changed: a predefined contradiction was found
 * unclear: neither was found
 * None of these replaces a person reading the text.
 */
export type FactStatus = 'kept' | 'changed' | 'unclear';

export interface FactResult {
  fact: string;
  status: FactStatus;
}

export interface TranslationReview {
  /** "kept" only means that no predefined difference was found. */
  verdict: FactStatus;
  results: FactResult[];
}