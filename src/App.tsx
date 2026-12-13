import { useEffect, useState } from 'react';
import { Ask } from './components/Ask';
import { Explore } from './components/Explore';
import { FactCheck } from './components/FactCheck';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Planner } from './components/Planner';
import { HTML_LANG, messages } from './locales';
import type { Lang, TripRequest } from './types';
import { initialLanguage, saveLanguage } from './utils/language';

export function App() {
  const [lang, setLang] = useState<Lang>(initialLanguage);
  const [request, setRequest] = useState<TripRequest>(() => ({
    days: 3,
    serviceLanguage: lang,
    region: 'qionghai',
    preferences: ['wellness', 'nature'],
    pace: 'relaxed',
    interpretation: true,
    transfer: true,
  }));
  const t = messages[lang];

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = t.title;
  }, [lang, t]);

  const changeLanguage = (next: Lang) => {
    setLang(next);
    saveLanguage(next);
  };
  const update = (change: Partial<TripRequest>) => setRequest((current) => ({ ...current, ...change }));

  return (
    <>
      <a className="skip" href="#main">{t.nav.skip}</a>
      <Header t={t} lang={lang} onLanguage={changeLanguage} />
      <main id="main" tabIndex={-1}>
        <Hero t={t} region={request.region} onRegion={(region) => update({ region })} />
        <Planner t={t} lang={lang} request={request} onChange={update} />
        <FactCheck t={t} lang={lang} />
        <Explore t={t} lang={lang} />
        <Ask t={t} lang={lang} />
        <Faq t={t} />
      </main>
      <Footer t={t} />
    </>
  );
}
