import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import type { Intent } from '../types';
import { format } from '../utils/format';

/**
 * Keyword matching cannot be trusted to notice an emergency. So the emergency
 * numbers are always visible, every suggestion repeats the caution, and a
 * question without a recognised topic gets no everyday advice.
 */
export function Ask({ t }: { t: Messages }) {
  // A number is an example, kept as an index so it follows the page language.
  const [asked, setAsked] = useState<number | string>();
  const [text, setText] = useState('');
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

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(text.trim());
  };

  const intent = question && result?.question === question ? result.intent : undefined;

  return (
    <section className="section section-white" id="ask">
      <div className="wrap ask">
        <div className="section-head">
          <h2>{t.ask.title}</h2>
          <p>{t.ask.lead}</p>
        </div>
        <p className="emergency" id="emergency">{t.ask.emergency}</p>
        <div className="examples" role="group" aria-label={t.ask.examplesLabel}>
          {t.ask.examples.map((example, i) => (
            <button key={i} type="button" aria-pressed={asked === i} onClick={() => ask(i)}>
              {example}
            </button>
          ))}
        </div>
        <details>
          <summary>{t.ask.own}</summary>
          <form onSubmit={submit} autoComplete="off">
            <label htmlFor="question">{t.ask.label}</label>
            <textarea
              id="question"
              rows={3}
              maxLength={500}
              value={text}
              placeholder={t.ask.placeholder}
              aria-describedby="emergency question-privacy"
              onChange={(e) => {
                setText(e.target.value);
                setAsked(undefined);
              }}
            />
            <p id="question-privacy" className="small">{t.ask.privacy}</p>
            <button type="submit" className="button button-green">{t.ask.submit}</button>
          </form>
        </details>
        <div className="ask-result" role="status" ref={resultRef}>
          {asked === '' && <p>{t.ask.empty}</p>}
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
