import { checkFacts } from '../utils/factCheck';
import { generateItinerary } from '../utils/itinerary';
import { classifyIntent } from '../utils/triage';
import type { AssistantProvider } from './assistantProvider';

/** Runs in the browser with fixed rules. It calls no model and no network. */
export const localRuleProvider: AssistantProvider = {
  classifyIntent: async (input) => classifyIntent(input),
  generateItinerary: async (input) => generateItinerary(input),
  checkTranslation: async ({ candidate, checks }) => checkFacts(candidate, checks),
};