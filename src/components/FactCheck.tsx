import { useEffect, useState } from 'react';
import { SHOWCASE_IDS, showcase, type ShowcaseId } from '../data/showcase';
import { HTML_LANG, PUNCTUATION, type Messages } from '../locales';
import { localRuleProvider } from '../services/localRuleProvider';
import type { Lang, TranslationReview } from '../types';
import { Choice } from './Choice';

const VERSIONS = ['drifted', 'faithful'] as const;

export function FactCheck({ t, lang }: { t: Messages; lang: Lang }) {
  const [id, setId] = useState<ShowcaseId>('ID-011');
  const [version, setVersion] = useState<(typeof VERSIONS)[number]>('drifted');
  const [review, setReview] = useState<TranslationReview>();
  const { colon, open, close } = PUNCTUATION[lang];
  const example = showcase[id];
  const candidate = version === 'faithful' ? example.reference : example.drifted;

  useEffect(() => {
    let current = true;
    void localRuleProvider.checkTranslation({ candidate, checks: example.checks }).then((result) => {
      if (current) setReview(result);
    });
    return () => {
      current = false;
    };
  }, [candidate, example]);

  const factLabel = (fact: string) => t.check.facts[fact as keyof typeof t.check.facts];

  return (
    <section className="section section-white" id="check">
      <div className="wrap">
        <div className="section-head">
          <h2>{t.check.title}</h2>
          <p>{t.check.lead}</p>
        </div>
        <div className="check-controls">
          <Choice legend={t.check.caseLabel} name="case" options={SHOWCASE_IDS} value={id} label={(c) => t.check.cases[c]} onChange={setId} />
          <Choice legend={t.check.versionLabel} name="version" options={VERSIONS} value={version} label={(v) => t.check[v]} onChange={setVersion} />
        </div>
        <div className="check-texts">
          <div>
            <h3>{t.check.original}{open}{t.languages[example.source_language]}{close}</h3>
            <blockquote lang={HTML_LANG[example.source_language]}>{example.source}</blockquote>
          </div>
          <div>
            <h3>{t.check.translation}{open}{t.languages[example.target_language]}{close}</h3>
            <blockquote lang={HTML_LANG[example.target_language]}>{candidate}</blockquote>
          </div>
        </div>
        {review && (
          <div className="check-result" aria-live="polite">
            <p className={review.passed ? 'verdict verdict-pass' : 'verdict verdict-fail'}>{review.passed ? t.check.pass : t.check.fail}</p>
            <ul>
              {review.results.map(({ fact, passed }) => (
                <li key={fact} className={passed ? 'fact-kept' : 'fact-broken'}>
                  <span aria-hidden="true">{passed ? '✓' : '✕'}</span>
                  {factLabel(fact)}{colon}{passed ? t.check.kept : t.check.broken}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="small">{t.check.note}</p>
      </div>
    </section>
  );
}
