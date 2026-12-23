import { HTML_LANG, type Messages } from '../locales';
import { LANGS, type Lang } from '../types';

// Each language is named in itself, so people can find their own.
const OWN_NAMES: Record<Lang, string> = { zh: '中文', en: 'English', ru: 'Русский' };

interface HeaderProps {
  t: Messages;
  lang: Lang;
  onLanguage: (lang: Lang) => void;
  /** Off on trip pages, where these sections do not exist. */
  sections: boolean;
}

export function Header({ t, lang, onLanguage, sections }: HeaderProps) {
  return (
    <header className="header">
      <div className="wrap header-row">
        <a className="brand" href="#main">
          <img src="./logo.svg" alt="" width="30" height="30" />
          IsleDesk
        </a>
        {sections && (
          <nav aria-label={t.nav.label}>
            <a href="#plan">{t.nav.plan}</a>
            <a href="#explore">{t.nav.explore}</a>
            <a href="#faq">{t.nav.faq}</a>
          </nav>
        )}
        <div className="languages" role="group" aria-label={t.nav.language}>
          {LANGS.map((option) => (
            <button key={option} type="button" lang={HTML_LANG[option]} aria-pressed={option === lang} onClick={() => onLanguage(option)}>
              {OWN_NAMES[option]}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
