import { messages, PUNCTUATION } from '../locales';
import type { Itinerary, Lang, TripRequest } from '../types';

/**
 * Plain-text brief for a human coordinator, in any supported language.
 * It is built only from the form choices. Free text typed into the question
 * box is never included, because people may write health details there.
 */
export function buildHandoff(request: TripRequest, itinerary: Itinerary, lang: Lang): string {
  const t = messages[lang];
  const { colon, list } = PUNCTUATION[lang];
  const line = (label: string, value: string) => `${label}${colon}${value}`;

  const interests = request.preferences.length
    ? request.preferences.map((p) => t.preferences[p]).join(list)
    : t.handoff.anyInterest;
  const help = [
    request.transfer && t.planner.transfer,
    request.interpretation && t.planner.interpretation,
  ].filter(Boolean);

  return [
    t.handoff.documentTitle,
    '',
    line(t.planner.serviceLanguage, t.languages[request.serviceLanguage]),
    line(t.planner.region, t.regions[request.region]),
    line(t.planner.days, t.daysOptions[request.days]),
    line(t.planner.preferences, interests),
    line(t.planner.pace, t.paces[request.pace]),
    line(t.handoff.help, help.length ? help.join(list) : t.handoff.noHelp),
    '',
    `${t.pending.title}${colon.trimEnd()}`,
    ...itinerary.pending.map((item) => `- ${t.pending.items[item]}`),
    '',
    line(t.handoff.status, t.handoff.notSent),
    t.handoff.basis,
  ].join('\n');
}