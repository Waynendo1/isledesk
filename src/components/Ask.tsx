import { useEffect, useRef, useState } from 'react';
import type { Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import type { Intent, Lang } from '../types';
import { format } from '../utils/format';
import { OwnQuestion } from './OwnQuestion';

/**
 * The public page offers fixed examples only. Keyword rules missed every
 * message in a blind test of emergencies, so visitors cannot type their own.
 *
 * `vite build --mode internal` adds a text box for testing the rules. Vite
 * replaces this check at build time, and the box is left out of the public files.
 */
const INTERNAL = import.meta.env.MODE === 'internal';

export function Ask({ t, lang }: { t: Messages; lang: Lang }) {
  // A number is an example, kept as an index so it follows the page language.
  const [asked, setAsked] = useState<number | string>();
  const [result, setResult] = useState<{ question: string; intent: Intent }>();
  const resultRef = useRef<HTMLDivElement>(null);
  const justAsked = useRef(false);

  const question = typeof asked === 'number' ? t.ask.examples[asked] : asked;

  useEffect(() => {
    if (!question) return;
    let current = true;
    void localRuleProvider.classifyIntent(question).then((intent) => {
      if (current) setResult({ question, intent });
    });
    return () => {
      current = false;
    };
  }, [question]);

  // On phones the answer can land below the screen. Scroll only after a person
  // asks something, not when a language switch renews the answer.
  useEffect(() => {
    if (!result || !justAsked.current) return;
    justAsked.current = false;
    resultRef.current?.scrollIntoView({ block: 'nearest' });
  }, [result]);

  const ask = (next: number | string) => {
    justAsked.current = true;
    setAsked(next);
  };

  const intent = question && result?.question === question ? result.intent : undefined;

  return (
    <section className="section section-white" id="ask">
      <div className="wrap ask">
        <div className="section-head">
          <h2>{t.ask.title}</h2>
          <p>{t.ask.lead}</p>
        </div>
        <p className="emergency">{t.ask.emergency}</p>
        <div className="examples" role="group" aria-label={t.ask.examplesLabel}>
          {t.ask.examples.map((example, i) => (
            <button key={i} type="button" aria-pressed={asked === i} onClick={() => ask(i)}>
              {example}
            </button>
          ))}
        </div>
        {INTERNAL && <OwnQuestion lang={lang} onAsk={ask} onEdit={() => setAsked(undefined)} />}
        <div className="ask-result" role="status" ref={resultRef}>
          {intent && <Suggestion t={t} intent={intent} />}
        </div>
      </div>
    </section>
  );
}

function Suggestion({ t, intent }: { t: Messages; intent: Intent }) {
  const words = intent.matched.length > 0 && (
    <p className="small">{format(t.ask.because, { words: intent.matched.join(', ') })}</p>
  );

  if (intent.urgent) {
    return (
      <div className="urgent" data-category="urgent">
        <h3>{t.ask.urgentTitle}</h3>
        <p>{t.ask.urgentNext}</p>
        {words}
      </div>
    );
  }

  return (
    <div data-category={intent.category}>
      <p className="caution">{t.ask.caution}</p>
      {intent.matched.length > 0 ? (
        <>
          <p className="small">{t.ask.goesTo}</p>
          <h3>{t.intents[intent.category].label}</h3>
          <p>{t.intents[intent.category].next}</p>
          {words}
        </>
      ) : (
        <p>{t.ask.noMatch}</p>
      )}
    </div>
  );
}
