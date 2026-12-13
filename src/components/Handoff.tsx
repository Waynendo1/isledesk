import { useState } from 'react';
import { HTML_LANG, type Messages } from '../locales';
import { LANGS, type Itinerary, type Lang, type TripRequest } from '../types';
import { buildHandoff } from '../utils/handoff';
import { Choice } from './Choice';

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
  // page in Chinese more likely needs the traveller's service language.
  const lang = chosen ?? (uiLang === 'zh' ? request.serviceLanguage : 'zh');
  const text = buildHandoff(request, itinerary, lang);

  // Remember what was copied, so the message clears once the brief changes.
  const [copy, setCopy] = useState<{ text: string; ok: boolean }>();
  const notice = copy?.text === text ? (copy.ok ? t.handoff.copied : t.handoff.copyFailed) : '';

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ text, ok: true });
    } catch {
      setCopy({ text, ok: false });
    }
  };

  const downloadBrief = () => {
    const url = URL.createObjectURL(new Blob([BYTE_ORDER_MARK, text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `isledesk-brief-${lang}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="handoff">
      <h3>{t.handoff.title}</h3>
      <p>{t.handoff.lead}</p>
      <Choice legend={t.handoff.languageLabel} name="briefLanguage" options={LANGS} value={lang} label={(l) => t.languages[l]} onChange={setChosen} />
      <pre lang={HTML_LANG[lang]} tabIndex={0} role="region" aria-label={t.handoff.title}>{text}</pre>
      <p className="not-sent">{t.handoff.notSent}</p>
      <div className="actions">
        <button type="button" className="button button-green" onClick={copyBrief}>{t.handoff.copy}</button>
        <button type="button" className="button button-plain" onClick={downloadBrief}>{t.handoff.download}</button>
      </div>
      <p className="notice" role="status">{notice}</p>
    </div>
  );
}
