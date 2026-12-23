import { useState } from 'react';
import { services } from '../data/services';
import { PUNCTUATION, type Messages } from '../locales';
import { CATEGORIES, type Category, type Lang } from '../types';
import { format } from '../utils/format';
import { Choice } from './Choice';

const FILTERS = ['all', ...CATEGORIES] as const;

export function Explore({ t, lang }: { t: Messages; lang: Lang }) {
  const [filter, setFilter] = useState<'all' | Category>('all');
  const shown = services.filter((s) => filter === 'all' || s.category === filter);

  return (
    <section className="section section-white" id="explore">
      <div className="wrap">
        <div className="section-head">
          <h2>{t.explore.title}</h2>
          <p>{t.explore.lead}</p>
        </div>
        <Choice legend={t.explore.filterLabel} hideLegend name="category" options={FILTERS} value={filter} label={(c) => (c === 'all' ? t.explore.all : t.categories[c])} onChange={setFilter} />
        <p className="small" role="status">{format(t.explore.count, { n: shown.length })}</p>
        <ul className="services">
          {shown.map((s) => (
            <li key={s.id} className="service">
              <div>
                <p className="small">{t.categories[s.category]}{PUNCTUATION[lang].comma}{t.regions[s.region]}</p>
                <h3>{s.name[lang]}</h3>
                <p>{s.description[lang]}</p>
              </div>
              <dl>
                <div><dt>{t.explore.languages}</dt><dd>{s.supportedLanguages.map((l) => t.languages[l]).join(PUNCTUATION[lang].list)}</dd></div>
                <div><dt>{t.explore.price}</dt><dd>{s.price === null ? t.explore.priceUnknown : `¥${s.price}`}</dd></div>
                <div><dt>{t.explore.booking}</dt><dd>{t.explore[s.bookingStatus]}</dd></div>
                <div><dt>{t.explore.source}</dt><dd>{s.source ?? t.explore.sourceNone}</dd></div>
                <div><dt>{t.explore.verification}</dt><dd>{t.explore[s.verificationStatus]}{s.lastVerified && `, ${s.lastVerified}`}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
