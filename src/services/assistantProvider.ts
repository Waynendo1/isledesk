import type { FactCheck, Intent, Itinerary, TranslationReview, TripRequest } from '../types';

export interface TranslationTask {
  candidate: string;
  checks: FactCheck[];
}

/**
 * Everything the interface needs from an assistant. The methods are async so a
 * server-side model provider can replace the local rules without UI changes.
 */
export interface AssistantProvider {
  classifyIntent(input: string): Promise<Intent>;
  generateItinerary(input: TripRequest): Promise<Itinerary>;
  checkTranslation(input: TranslationTask): Promise<TranslationReview>;
}