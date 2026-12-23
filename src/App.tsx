import { useEffect, useMemo, useState } from 'react';
import { Ask } from './components/Ask';
import { Explore } from './components/Explore';
import { FactCheck } from './components/FactCheck';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Planner } from './components/Planner';
import { TripPage } from './components/TripPage';
import { sampleReply } from './data/sampleReply';
import { HTML_LANG, messages } from './locales';
import type { Lang, TripRequest } from './types';
import { initialLanguage, saveLanguage } from './utils/language';
import { encodeTrip, readTrip } from './utils/tripLink';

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
    startDate: null,
    adults: 2,
    children: 0,
    swaps: {},
  }));
  const t = messages[lang];

  // A trip link keeps the whole trip after the "#". Section links such as #faq
  // are not trips, so they show the ordinary page.
  const [hash, setHash] = useState(window.location.hash);
  const opened = useMemo(() => readTrip(hash), [hash]);
  const link = opened.status === 'ok' ? opened.link : undefined;
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    window.addEventListener('hashchange', read);
    window.addEventListener('popstate', read);
    return () => {
      window.removeEventListener('hashchange', read);
      window.removeEventListener('popstate', read);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = link ? `${link.answers ? t.reply.replyLabel : t.reply.requestLabel} | IsleDesk` : t.title;
  }, [lang, t, link]);

  const changeLanguage = (next: Lang) => {
    setLang(next);
    saveLanguage(next);
  };
  const update = (change: Partial<TripRequest>) => setRequest((current) => ({ ...current, ...change }));

  const openPlanner = (trip?: TripRequest) => {
    if (trip) setRequest(trip);
    window.location.hash = 'plan';
    // The planner is not on the page yet, so the browser cannot scroll to it.
    requestAnimationFrame(() => document.getElementById('plan')?.scrollIntoView());
  };

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          // Following the link would replace the trip in the address.
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        {t.nav.skip}
      </a>
      <Header t={t} lang={lang} onLanguage={changeLanguage} sections={!link} />
      <main id="main" tabIndex={-1}>
        {link ? (
          <TripPage key={hash} t={t} lang={lang} link={link} onPlan={openPlanner} />
        ) : (
          <>
            {opened.status === 'damaged' && (
              <div className="damaged" role="alert">
                <div className="wrap">
                  <h2>{t.reply.damagedTitle}</h2>
                  <p>{t.reply.damagedText}</p>
                </div>
              </div>
            )}
            <Hero t={t} region={request.region} onRegion={(region) => update({ region })} sampleHref={`#${encodeTrip(sampleReply(lang))}`} />
            <Planner t={t} lang={lang} request={request} onChange={update} />
            <Explore t={t} lang={lang} />
            <Ask t={t} lang={lang} />
            <Faq t={t} />
            <FactCheck t={t} lang={lang} />
          </>
        )}
      </main>
      <Footer t={t} />
    </>
  );
}
