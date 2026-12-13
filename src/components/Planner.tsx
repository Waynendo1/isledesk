import { useEffect, useState } from 'react';
import { activityText, type Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import { DAY_PARTS, DAYS, LANGS, PACES, PREFERENCES, REGIONS, type Itinerary, type Lang, type Preference, type TripRequest } from '../types';
import { format } from '../utils/format';
import { Choice } from './Choice';
import { Handoff } from './Handoff';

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
                <p>{t.planner.ruleNote}</p>
              </div>
              <ol className="days">
                {result.itinerary.days.map(({ day, slots }) => (
                  <li key={day} className="day">
                    <h4>{format(t.planner.day, { n: day })}</h4>
                    <dl>
                      {DAY_PARTS.map((part) => (
                        <div key={part} className={['rest', 'free'].includes(slots[part].activity) ? 'slot slot-free' : 'slot'}>
                          <dt>{t.planner.parts[part]}</dt>
                          <dd>
                            {activityText(t, slots[part].activity)}
                            {slots[part].needs.map((need) => (
                              <span key={need} className="need">{t.planner.needs[need]}</span>
                            ))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ol>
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
