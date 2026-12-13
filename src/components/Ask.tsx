import { useState, type FormEvent } from 'react';
import type { Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import type { Intent } from '../types';
import { format } from '../utils/format';

export function Ask({ t }: { t: Messages }) {
  const [text, setText] = useState('');
  const [intent, setIntent] = useState<Intent | 'empty'>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIntent(text.trim() ? await localRuleProvider.classifyIntent(text) : 'empty');
  };

  return (
    <section className="section section-white" id="ask">
      <div className="wrap ask">
        <div className="section-head">
          <h2>{t.ask.title}</h2>
          <p>{t.ask.lead}</p>
        </div>
        <form onSubmit={submit} autoComplete="off">
          <label htmlFor="question">{t.ask.label}</label>
          <textarea
            id="question"
            rows={3}
            maxLength={500}
            value={text}
            placeholder={t.ask.placeholder}
            aria-describedby="question-privacy"
            onChange={(e) => {
              setText(e.target.value);
              setIntent(undefined);
            }}
          />
          <p id="question-privacy" className="small">{t.ask.privacy}</p>
          <button type="submit" className="button button-green">{t.ask.submit}</button>
        </form>
        <div className="ask-result" role="status">
          {intent === 'empty' && <p>{t.ask.empty}</p>}
          {intent && intent !== 'empty' && (
            <div data-category={intent.category}>
              {intent.urgent && <p className="urgent">{t.ask.urgent}</p>}
              <p className="small">{t.ask.goesTo}</p>
              <h3>{t.intents[intent.category].label}</h3>
              <p>{t.intents[intent.category].next}</p>
              <p className="small">
                {intent.matched.length ? format(t.ask.because, { words: intent.matched.join(', ') }) : t.ask.noMatch}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
