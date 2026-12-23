import { activityText, PUNCTUATION, type Messages } from '../locales';
import { DAY_PARTS, PREFERENCES, type AnswerableItem, type DayPart, type Itinerary, type Lang, type Need, type TripAnswers, type TripRequest } from '../types';
import { addDays, shortDay } from '../utils/dates';
import { format } from '../utils/format';
import { dayTitle } from '../utils/handoff';
import { baseId, isFixedSlot, OPEN_SLOTS, swapOptions } from '../utils/itinerary';

const ANSWERED_BY: Record<Need, AnswerableItem> = { transfer: 'transfer', interpreter: 'interpreter', booking: 'bookings' };

interface PlanDaysProps {
  t: Messages;
  lang: Lang;
  request: TripRequest;
  itinerary: Itinerary;
  /** Shown next to the activities they concern. */
  answers?: TripAnswers;
  /** Makes the open slots editable. */
  onSwap?: (day: number, part: DayPart, activity: string) => void;
}

export function PlanDays({ t, lang, request, itinerary, answers, onSwap }: PlanDaysProps) {
  const needText = (need: Need) => {
    const status = answers?.items[ANSWERED_BY[need]];
    return status ? `${t.planner.needNames[need]}${PUNCTUATION[lang].colon}${t.reply.statuses[status]}` : t.planner.needs[need];
  };

  return (
    <ol className="days">
      {itinerary.days.map(({ day, slots }) => (
        <li key={day} className="day">
          <h4>
            {format(t.planner.day, { n: day })}
            {request.startDate && <span className="day-date">{shortDay(addDays(request.startDate, day - 1), lang)}</span>}
          </h4>
          <dl>
            {DAY_PARTS.map((part) => {
              const { activity, needs } = slots[part];
              const open = (OPEN_SLOTS as readonly string[]).includes(activity);
              return (
                <div key={part} className={open ? 'slot slot-free' : 'slot'}>
                  <dt>{t.planner.parts[part]}</dt>
                  <dd>
                    {onSwap && !isFixedSlot(day, part, request.days) ? (
                      <ActivityPicker
                        t={t}
                        label={format(t.planner.changeLabel, { slot: `${dayTitle(day, request, t, lang)}${PUNCTUATION[lang].comma}${t.planner.parts[part]}` })}
                        request={request}
                        itinerary={itinerary}
                        day={day}
                        part={part}
                        onPick={(id) => onSwap(day, part, id)}
                      />
                    ) : (
                      activityText(t, activity)
                    )}
                    {needs.map((need) => (
                      <span key={need} className="need">{needText(need)}</span>
                    ))}
                  </dd>
                </div>
              );
            })}
          </dl>
        </li>
      ))}
    </ol>
  );
}

interface ActivityPickerProps {
  t: Messages;
  label: string;
  request: TripRequest;
  itinerary: Itinerary;
  day: number;
  part: DayPart;
  onPick: (id: string) => void;
}

/** The activity's name with the browser's own list laid over it, so it works with touch, keyboard and screen readers. */
function ActivityPicker({ t, label, request, itinerary, day, part, onPick }: ActivityPickerProps) {
  const { activity } = itinerary.days[day - 1].slots[part];
  const options = swapOptions(itinerary, day, part);
  return (
    <span className="picker">
      <span aria-hidden="true">{activityText(t, activity)}</span>
      <select aria-label={label} value={baseId(activity)} onChange={(e) => onPick(e.target.value)}>
        {OPEN_SLOTS.map((id) => <option key={id} value={id}>{t.activities[id]}</option>)}
        {PREFERENCES.map((preference) => {
          const group = options.filter((a) => a.preference === preference);
          return group.length > 0 && (
            <optgroup key={preference} label={t.preferences[preference]}>
              {group.map((a) => (
                <option key={a.id} value={a.id}>{activityText(t, a.regional ? `${a.id}.${request.region}` : a.id)}</option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </span>
  );
}
