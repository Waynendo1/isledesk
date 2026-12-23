import { useEffect, useRef } from 'react';
import { PUNCTUATION, type Messages } from '../locales';
import type { Lang, PendingItem, TripAnswers, TripRequest } from '../types';
import { dayRange, longDay } from '../utils/dates';
import { format, yuan } from '../utils/format';
import { travelersText } from '../utils/handoff';
import { isAnswerable, type TripLink } from '../utils/tripLink';
import { PlanDays } from './PlanDays';
import { ReplyForm } from './ReplyForm';

interface TripPageProps {
  t: Messages;
  lang: Lang;
  link: TripLink;
  /** Opens the planner, with this trip loaded or with the visitor's own. */
  onPlan: (request?: TripRequest) => void;
}

/** What someone sees after opening a trip link: a request to answer, or the answers. */
export function TripPage({ t, lang, link, onPlan }: TripPageProps) {
  const { request, itinerary, answers, sample } = link;
  const { list } = PUNCTUATION[lang];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [link]);

  const help = [request.transfer && t.planner.transfer, request.interpretation && t.planner.interpretation].filter(Boolean);
  const facts = [
    [t.handoff.dates, request.startDate ? dayRange(request.startDate, request.days, lang) : t.handoff.noDates],
    [t.planner.travelers, travelersText(request, t, lang)],
    [t.planner.serviceLanguage, t.languages[request.serviceLanguage]],
    [t.planner.preferences, request.preferences.map((p) => t.preferences[p]).join(list) || t.handoff.anyInterest],
    [t.planner.pace, t.paces[request.pace]],
    [t.handoff.help, help.join(list) || t.handoff.noHelp],
  ];

  const plan = (
    <div className="trip-plan">
      <h2>{t.reply.planTitle}</h2>
      <PlanDays t={t} lang={lang} request={request} itinerary={itinerary} answers={answers ?? undefined} />
    </div>
  );

  return (
    <>
      <section className="trip-head">
        <div className="wrap">
          {sample && <p className="sample">{t.reply.sample}</p>}
          <h1 ref={heading} tabIndex={-1}>
            <span className="trip-kind">{answers ? t.reply.replyLabel : t.reply.requestLabel}</span>
            {format(t.planner.resultTitle, { days: t.daysOptions[request.days], region: t.regions[request.region] })}
          </h1>
          <p className="trip-lead">
            {answers
              ? format(t.reply.replyLead, { date: longDay(answers.answeredOn, lang) })
              : format(t.reply.requestLead, { language: t.languages[link.back] })}
          </p>
          <dl className="facts">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="section trip">
        <div className={answers ? 'wrap trip-answered' : 'wrap trip-asked'}>
          {answers ? (
            <>
              <Answers t={t} lang={lang} pending={itinerary.pending} answers={answers} transferAsked={request.transfer} />
              {plan}
              <div className="actions no-print">
                <button type="button" className="button button-green" onClick={() => onPlan(request)}>{t.reply.editPlan}</button>
                <button type="button" className="button button-plain" onClick={() => window.print()}>{t.handoff.print}</button>
              </div>
            </>
          ) : (
            <>
              {plan}
              <ReplyForm t={t} link={link} />
            </>
          )}
        </div>
        <p className="wrap trip-new no-print">
          <button type="button" className="text-button" onClick={() => onPlan()}>{t.reply.newPlan}</button>
        </p>
      </section>
    </>
  );
}

interface AnswersProps {
  t: Messages;
  lang: Lang;
  pending: PendingItem[];
  answers: TripAnswers;
  transferAsked: boolean;
}

function Answers({ t, lang, pending, answers, transferAsked }: AnswersProps) {
  const { items, pickupTime, quote } = answers;
  const { colon } = PUNCTUATION[lang];

  const row = (item: PendingItem) => {
    if (item === 'prices') {
      return (
        <li key={item} className="answer">
          <span>{t.reply.price}</span>
          {quote ? (
            <div>
              <strong className="amount">{yuan(quote.amount, lang)}</strong>
              <p className={quote.kind === 'estimate' ? 'answer-checking' : undefined}>{t.reply[quote.kind === 'estimate' ? 'estimateNote' : 'finalNote']}</p>
              <p>{t.reply.quoteScope}</p>
              {transferAsked && <p>{quote.includesTransfer ? t.reply.withTransfer : t.reply.withoutTransfer}</p>}
            </div>
          ) : (
            <strong className="answer-none">{t.reply.noQuote}</strong>
          )}
        </li>
      );
    }
    if (!isAnswerable(item)) {
      return <li key={item} className="answer"><span>{t.pending.items[item]}</span><strong className="answer-none">{t.reply.askProfessional}</strong></li>;
    }
    const status = items[item];
    const words = item === 'openingHours' ? t.reply.placeStatuses : t.reply.statuses;
    return (
      <li key={item} className="answer">
        <span>{t.reply.items[item]}</span>
        <div>
          <strong className={`answer-${status ?? 'none'}`}>{status ? words[status] : t.reply.noAnswer}</strong>
          {item === 'transfer' && pickupTime && <p>{t.reply.pickupTime}{colon}{pickupTime}</p>}
        </div>
      </li>
    );
  };

  return (
    <div>
      <h2>{t.reply.answersTitle}</h2>
      <ul className="answers">{pending.map(row)}</ul>
      <p className="not-sent">{t.reply.notBooking}</p>
    </div>
  );
}
