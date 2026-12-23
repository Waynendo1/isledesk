import { useEffect, useState } from 'react';
import { PUNCTUATION, type Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import { DAYS, LANGS, MAX_ADULTS, MAX_CHILDREN, PACES, PREFERENCES, REGIONS, type Itinerary, type Lang, type Preference, type TripRequest } from '../types';
import { dayRange, parseDay, today } from '../utils/dates';
import { format } from '../utils/format';
import { travelersText } from '../utils/handoff';
import { hasSwaps, slotKey } from '../utils/itinerary';
import { Choice } from './Choice';
import { Handoff } from './Handoff';
import { PlanDays } from './PlanDays';
import { Stepper } from './Stepper';

interface PlannerProps {
  t: Messages;
  lang: Lang;
  request: TripRequest;
  onChange: (change: Partial<TripRequest>) => void;
}

export function Planner({ t, lang, request, onChange }: PlannerProps) {
  // Request and plan are stored together so the heading, plan and brief always match.
  const [result, setResult] = useState<{ request: TripRequest; itinerary: Itinerary }>();

  useEffect(() => {
    let current = true;
    void localRuleProvider.generateItinerary(request).then((itinerary) => {
      if (current) setResult({ request, itinerary });
    });
    return () => {
      current = false;
    };
  }, [request]);

  // Filtering the full list keeps a fixed order, whatever order people click in.
  const toggle = (option: Preference) =>
    onChange({
      preferences: PREFERENCES.filter((p) => (p === option) !== request.preferences.includes(p)),
    });

  return (
    <section className="section" id="plan">
      <div className="wrap">
        <div className="section-head">
          <h2>{t.planner.title}</h2>
          <p>{t.planner.lead}</p>
        </div>
        <div className="planner">
          <form className="planner-form" aria-label={t.planner.formLabel} onSubmit={(e) => e.preventDefault()}>
            <Choice legend={t.planner.days} name="days" options={DAYS} value={request.days} label={(d) => t.daysOptions[d]} onChange={(days) => onChange({ days })} />
            <label className="field">
              <span>{t.planner.startDate}</span>
              {/* Not controlled by React: a half-typed year would be wiped on every key press. */}
              <input type="date" name="startDate" min={today()} defaultValue={request.startDate ?? ''} onChange={(e) => onChange({ startDate: parseDay(e.target.value) })} />
            </label>
            <fieldset className="choice">
              <legend>{t.planner.travelers}</legend>
              <div className="steppers">
                <Stepper t={t} label={t.planner.adults} value={request.adults} min={1} max={MAX_ADULTS} onChange={(adults) => onChange({ adults })} />
                <Stepper t={t} label={t.planner.children} value={request.children} min={0} max={MAX_CHILDREN} onChange={(children) => onChange({ children })} />
              </div>
            </fieldset>
            <Choice legend={t.planner.region} name="region" options={REGIONS} value={request.region} label={(r) => t.regions[r]} onChange={(region) => onChange({ region })} />
            <fieldset className="choice">
              <legend>{t.planner.preferences}</legend>
              <div className="choice-options">
                {PREFERENCES.map((option) => (
                  <label key={option} className="pill">
                    <input type="checkbox" checked={request.preferences.includes(option)} onChange={() => toggle(option)} />
                    <span>{t.preferences[option]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Choice legend={t.planner.pace} name="pace" options={PACES} value={request.pace} label={(p) => t.paces[p]} onChange={(pace) => onChange({ pace })} />
            <Choice legend={t.planner.serviceLanguage} name="serviceLanguage" options={LANGS} value={request.serviceLanguage} label={(l) => t.languages[l]} onChange={(serviceLanguage) => onChange({ serviceLanguage })} />
            <fieldset className="choice">
              <legend>{t.planner.help}</legend>
              <label className="tick">
                <input type="checkbox" checked={request.transfer} onChange={(e) => onChange({ transfer: e.target.checked })} />
                {t.planner.transfer}
              </label>
              <label className="tick">
                <input type="checkbox" checked={request.interpretation} onChange={(e) => onChange({ interpretation: e.target.checked })} />
                {t.planner.interpretation}
              </label>
            </fieldset>
          </form>

          {result && (
            <div className="plan">
              <div className="plan-head">
                <h3 aria-live="polite">
                  {format(t.planner.resultTitle, {
                    days: t.daysOptions[result.request.days],
                    region: t.regions[result.request.region],
                  })}
                </h3>
                <p>
                  {result.request.startDate && `${dayRange(result.request.startDate, result.request.days, lang)}${PUNCTUATION[lang].comma}`}
                  {travelersText(result.request, t, lang)}
                </p>
                <p className="small">{t.planner.ruleNote}</p>
              </div>
              <PlanDays
                t={t}
                lang={lang}
                request={result.request}
                itinerary={result.itinerary}
                onSwap={(day, part, activity) => onChange({ swaps: { ...request.swaps, [slotKey(day, part)]: activity } })}
              />
              <div className="actions plan-actions no-print">
                <button type="button" className="text-button" onClick={() => window.print()}>{t.handoff.print}</button>
                {hasSwaps(request) && <button type="button" className="text-button" onClick={() => onChange({ swaps: {} })}>{t.planner.reset}</button>}
              </div>
              <div className="pending">
                <h3>{t.pending.title}</h3>
                <ul>
                  {result.itinerary.pending.map((item) => (
                    <li key={item}>{t.pending.items[item]}</li>
                  ))}
                </ul>
              </div>
              <Handoff t={t} uiLang={lang} request={result.request} itinerary={result.itinerary} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
