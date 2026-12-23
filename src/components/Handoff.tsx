import { useState } from 'react';
import { HTML_LANG, type Messages } from '../locales';
import { LANGS, type Itinerary, type Lang, type TripRequest } from '../types';
import { buildHandoff } from '../utils/handoff';
import { tripUrl } from '../utils/tripLink';
import { Choice } from './Choice';
import { useCopy } from './useCopy';

// Makes older Windows editors read Chinese and Russian correctly.
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

interface HandoffProps {
  t: Messages;
  uiLang: Lang;
  request: TripRequest;
  itinerary: Itinerary;
}

export function Handoff({ t, uiLang, request, itinerary }: HandoffProps) {
  const [chosen, setChosen] = useState<Lang>();
  // A Hainan coordinator most likely reads Chinese. Someone already using the
  // page in Chinese more likely needs the traveler's service language.
  const lang = chosen ?? (uiLang === 'zh' ? request.serviceLanguage : 'zh');
  const text = buildHandoff(request, itinerary, lang);
  const link = tripUrl(window.location.href, lang, { request, itinerary, back: uiLang, answers: null, sample: false });

  const { copy, result } = useCopy();
  const linkCopied = result(link);
  const textCopied = result(text);

  const downloadBrief = () => {
    const url = URL.createObjectURL(new Blob([BYTE_ORDER_MARK, text], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `isledesk-brief-${lang}.txt`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="handoff">
      <h3>{t.handoff.title}</h3>
      <p>{t.handoff.lead}</p>
      <Choice legend={t.handoff.languageLabel} name="briefLanguage" options={LANGS} value={lang} label={(l) => t.languages[l]} onChange={setChosen} />
      <div className="actions">
        <button type="button" className="button button-green" onClick={() => copy(link)}>{t.handoff.copyLink}</button>
        <a className="button button-plain" href={link} target="_blank" rel="noopener">{t.handoff.openLink}</a>
      </div>
      <p className="notice" role="status">
        {linkCopied !== undefined && (linkCopied ? t.handoff.linkCopied : t.handoff.linkFailed)}
      </p>
      <p className="not-sent">{t.handoff.notSent}</p>
      <p className="small">{t.handoff.linkPrivacy}</p>
      <details>
        <summary>{t.handoff.textVersion}</summary>
        <pre lang={HTML_LANG[lang]} tabIndex={0} role="region" aria-label={t.handoff.textVersion}>{text}</pre>
        <div className="actions">
          <button type="button" className="button button-plain" onClick={() => copy(text)}>{t.handoff.copy}</button>
          <button type="button" className="button button-plain" onClick={downloadBrief}>{t.handoff.download}</button>
        </div>
        <p className="notice" role="status">
          {textCopied !== undefined && (textCopied ? t.handoff.copied : t.handoff.copyFailed)}
        </p>
      </details>
    </div>
  );
}
