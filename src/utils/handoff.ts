import { activityText, messages, PUNCTUATION, type Messages } from '../locales';
import { DAY_PARTS, type Itinerary, type Lang, type TripRequest } from '../types';
import { addDays, dayRange, shortDay } from './dates';
import { count, format } from './format';

/** "2 adults, 1 child" */
export function travelersText(request: Pick<TripRequest, 'adults' | 'children'>, t: Messages, lang: Lang): string {
  const parts = [count(t.planner.adultCount, request.adults, lang)];
  if (request.children) parts.push(count(t.planner.childCount, request.children, lang));
  return parts.join(PUNCTUATION[lang].comma);
}

/** "Day 2 (Fri, Dec 25)", or "Day 2" while there is no date. */
export function dayTitle(day: number, request: Pick<TripRequest, 'startDate'>, t: Messages, lang: Lang): string {
  const title = format(t.planner.day, { n: day });
  if (!request.startDate) return title;
  const { open, close } = PUNCTUATION[lang];
  return `${title}${open}${shortDay(addDays(request.startDate, day - 1), lang)}${close}`;
}

/**
 * Plain-text brief for a human coordinator, in any supported language: the choices,
 * the plan day by day and what still needs confirming. It never contains free text.
 */
export function buildHandoff(request: TripRequest, itinerary: Itinerary, lang: Lang): string {
  const t = messages[lang];
  const { colon, list, open, close } = PUNCTUATION[lang];
  const line = (label: string, value: string) => `${label}${colon}${value}`;

  const interests = request.preferences.length
    ? request.preferences.map((p) => t.preferences[p]).join(list)
    : t.handoff.anyInterest;
  const help = [
    request.transfer && t.planner.transfer,
    request.interpretation && t.planner.interpretation,
  ].filter(Boolean);

  const plan = itinerary.days.flatMap(({ day, slots }) => [
    '',
    dayTitle(day, request, t, lang),
    ...DAY_PARTS.map((part) => {
      const { activity, needs } = slots[part];
      const note = needs.length ? `${open}${needs.map((n) => t.planner.needs[n]).join(list)}${close}` : '';
      return `- ${line(t.planner.parts[part], activityText(t, activity))}${note}`;
    }),
  ]);

  return [
    t.handoff.documentTitle,
    '',
    line(t.planner.region, t.regions[request.region]),
    line(t.handoff.dates, request.startDate ? dayRange(request.startDate, request.days, lang) : t.handoff.noDates),
    line(t.planner.days, t.daysOptions[request.days]),
    line(t.planner.travelers, travelersText(request, t, lang)),
    line(t.planner.serviceLanguage, t.languages[request.serviceLanguage]),
    line(t.planner.preferences, interests),
    line(t.planner.pace, t.paces[request.pace]),
    line(t.handoff.help, help.length ? help.join(list) : t.handoff.noHelp),
    ...plan,
    '',
    `${t.pending.title}${colon.trimEnd()}`,
    ...itinerary.pending.map((item) => `- ${t.pending.items[item]}`),
    '',
    line(t.handoff.status, t.handoff.notSent),
    t.handoff.basis,
  ].join('\n');
}
