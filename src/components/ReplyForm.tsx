import { useRef, useState } from 'react';
import { type Messages } from '../locales';
import { ANSWER_STATUSES, type AnswerableItem, type AnswerStatus, type TripAnswers } from '../types';
import { today } from '../utils/dates';
import { isAnswerable, MAX_QUOTE, tripUrl, type TripLink } from '../utils/tripLink';
import { Choice } from './Choice';
import { useCopy } from './useCopy';

const YES_NO = ['yes', 'no'] as const;
type YesNo = (typeof YES_NO)[number];

/** The coordinator's side. It offers fixed answers, a time and a number, but no free text to mistranslate. */
export function ReplyForm({ t, link }: { t: Messages; link: TripLink }) {
  const [items, setItems] = useState<Partial<Record<AnswerableItem, AnswerStatus>>>({});
  const [pickup, setPickup] = useState('');
  const [amount, setAmount] = useState('');
  const [badAmount, setBadAmount] = useState(false);
  const [kind, setKind] = useState<'estimate' | 'final'>();
  const [transferIn, setTransferIn] = useState<YesNo>();
  const [problem, setProblem] = useState('');
  const { copy, result } = useCopy();
  const form = useRef<HTMLFormElement>(null);

  const asked = link.itinerary.pending.filter(isAnswerable);
  const transferPossible = link.request.transfer && items.transfer !== 'unavailable';
  const price = Number(amount);
  const hasPrice = badAmount || amount !== '';

  const missing = (): string => {
    if (hasPrice) {
      if (badAmount || !Number.isInteger(price) || price < 1 || price > MAX_QUOTE) return t.reply.quoteInvalid;
      if (!kind || (transferPossible && !transferIn)) return transferPossible ? t.reply.quoteIncomplete : t.reply.quoteKindMissing;
    }
    return Object.keys(items).length || hasPrice ? '' : t.reply.replyEmpty;
  };
  const blocked = missing();

  const answers: TripAnswers = {
    items,
    pickupTime: items.transfer === 'available' && pickup ? pickup : null,
    quote: hasPrice && kind ? { amount: price, kind, includesTransfer: transferPossible && transferIn === 'yes' } : null,
    answeredOn: today(),
  };
  const reply = blocked ? '' : tripUrl(window.location.href, link.back, { ...link, answers });
  const copied = reply ? result(reply) : undefined;

  const send = () => {
    setProblem(blocked);
    if (blocked) form.current?.querySelector<HTMLElement>(hasPrice ? '[name=amount]' : 'input')?.focus();
    else void copy(reply);
  };

  // noValidate: the browser's own messages come in its language, not the page's.
  return (
    <form ref={form} className="reply-form no-print" autoComplete="off" noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
      <h2>{t.reply.formTitle}</h2>
      {asked.map((item) => (
        <div key={item} className="reply-item">
          <Choice
            legend={t.reply.items[item]}
            name={`reply-${item}`}
            options={ANSWER_STATUSES}
            value={items[item]}
            label={(s) => (item === 'openingHours' ? t.reply.placeStatuses : t.reply.statuses)[s]}
            onChange={(status) => setItems((current) => ({ ...current, [item]: status }))}
          />
          {item === 'transfer' && items.transfer === 'available' && (
            <label className="field">
              <span>{t.reply.pickupTime} <small>{t.reply.optional}</small></span>
              <input type="time" value={pickup} onChange={(e) => setPickup(e.target.value.slice(0, 5))} />
            </label>
          )}
        </div>
      ))}
      <div className="reply-item">
        <label className="field">
          <span>{t.reply.quoteAmount} <small>{t.reply.optional}</small></span>
          <input
            type="number"
            name="amount"
            inputMode="numeric"
            min={1}
            max={MAX_QUOTE}
            step={1}
            onChange={(e) => {
              // The browser hides what it cannot read as a number, so ask it.
              setBadAmount(e.target.validity.badInput);
              setAmount(e.target.value);
            }}
          />
        </label>
        {hasPrice && (
          <>
            <Choice legend={t.reply.quoteKind} name="quoteKind" options={['estimate', 'final'] as const} value={kind} label={(k) => t.reply[k]} onChange={setKind} />
            {transferPossible && (
              <Choice legend={t.reply.transferIncluded} name="quoteTransfer" options={YES_NO} value={transferIn} label={(v) => (v === 'yes' ? t.reply.included : t.reply.notIncluded)} onChange={setTransferIn} />
            )}
          </>
        )}
      </div>
      <p className="not-sent">{t.reply.notBooking}</p>
      <div className="actions">
        <button type="submit" className="button button-green">{t.reply.copyReply}</button>
        {reply && <a className="button button-plain" href={reply} target="_blank" rel="noopener">{t.reply.openReply}</a>}
      </div>
      <p className="notice" role="status">
        {copied !== undefined ? (copied ? t.reply.replyCopied : t.handoff.linkFailed) : problem && blocked}
      </p>
    </form>
  );
}
