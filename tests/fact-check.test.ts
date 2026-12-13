import { describe, expect, it } from 'vitest';
import rawCases from '../evaluations/cases.json';
import type { EvaluationCase, FactStatus } from '../src/types';
import { checkFacts, compile } from '../src/utils/factCheck';

const cases = rawCases as unknown as EvaluationCase[];
const verdict = (id: string, text: string) => checkFacts(text, cases.find((c) => c.id === id)!.checks).verdict;

describe('reviewed counterexamples (0.1.0)', () => {
  it('P1-02: 13 guests and 12 rooms are not 3 guests and 2 rooms', () => {
    expect(verdict('ID-001', '13 guests arrive at Qionghai station on March 12 at 4 pm and need 12 rooms.')).toBe('changed');
  });
  it('P1-02: a pending payment does not make a confirmed visit unconfirmed', () => {
    expect(verdict('ID-011', 'Your visit is confirmed for December 18 at 9:00 am. Payment is pending.')).toBe('changed');
  });
  it('P2-02: equivalent English wording is accepted', () => {
    expect(verdict('ID-001', 'Three passengers arrive at Qionghai station on 12 March at 16:00 and need two rooms.')).toBe('kept');
  });
});

describe('known limit: additions are not seen', () => {
  // Reported in the second review. These tests record the limit on purpose, so
  // nobody reads "kept" as a verified translation. See the wording on the page.
  it.each([
    ['ID-011', 'Your visit on December 18 at 9 am is not yet confirmed. A deposit is required.'],
    ['ID-005', '请预订花园房，不要海景房，必须付全款。'],
  ])('%s: an invented charge is not detected', (id, text) => {
    expect(verdict(id, text)).toBe('kept');
  });
});

describe('number macros', () => {
  const matches = (source: string, text: string) => compile(`^.*?${source}`).test(text.normalize('NFKC'));

  it.each(['3', '03', 'three', 'три', 'трое', '三', '3 guests', 'for 3.', '(3)', '3, then 4'])('<3> matches "%s"', (text) => {
    expect(matches('<3>', text)).toBe(true);
  });
  it.each(['13', '30', '3.5', '3,000', '3 000', '0.3', '3:15', '23', 'thirteen', 'twenty-three', 'twenty three', 'three hundred', 'двадцать три', 'три тысячи', '十三', '三十', '3万', '3 dozen'])(
    '<3> does not match "%s"',
    (text) => {
      expect(matches('<3>', text)).toBe(false);
    },
  );
  it('<480> does not match the end of a grouped number', () => {
    expect(matches('<480>', '480 юаней')).toBe(true);
    for (const text of ['1480', '1,480', '1 480', '4800', '480,5', '480 000']) expect(matches('<480>', text), text).toBe(false);
  });
  it.each(['9:00 am', '09:00', '9 am', '9 a.m.', '9:00', '9 in the morning', 'nine in the morning', '9 утра', '上午9点'])('<9:00> matches "%s"', (text) => {
    expect(matches('<9:00>', text)).toBe(true);
  });
  it.each(['9:00 pm', '19:00', '9:30', '9 pm', '9', '9 вечера', '下午9点', '上午9点半'])('<9:00> does not match "%s"', (text) => {
    expect(matches('<9:00>', text)).toBe(false);
  });
  it('<16:00> accepts both clocks and rejects the morning', () => {
    for (const text of ['16:00', '4 pm', '4:00 p.m.', 'four in the afternoon', '下午4点']) expect(matches('<16:00>', text), text).toBe(true);
    for (const text of ['4 am', '4:00', '6:00', '16:30', '14 pm']) expect(matches('<16:00>', text), text).toBe(false);
  });

  it('patterns never contain a bare number', () => {
    for (const c of cases) {
      for (const pattern of c.checks.flatMap((k) => [...k.any, ...(k.conflicts ?? [])])) {
        const rest = pattern.replace(/<!?\d+(?::\d{2})?>/g, '').replace(/\{\d*,?\d*\}/g, '');
        expect(rest, `${c.id} ${pattern}`).not.toMatch(/\d/);
        expect(() => compile(pattern), pattern).not.toThrow();
      }
    }
  });
});

describe('changing any number in a faithful text is never accepted', () => {
  // Every digit group in every reference is replaced in several ways.
  const mutations: [string, string, string][] = cases.flatMap((c) =>
    [...c.reference.matchAll(/\d+/g)].flatMap((m) =>
      [`1${m[0]}`, `${m[0]}0`, `${m[0]}5`, String(+m[0] + 1)]
        .filter((n) => +n !== +m[0])
        .map((n): [string, string, string] => [c.id, m[0], c.reference.slice(0, m.index) + n + c.reference.slice(m.index + m[0].length)]),
    ),
  );

  it('covers a useful number of mutations', () => expect(mutations.length).toBeGreaterThan(60));
  it.each(mutations)('%s (%s): %s', (id, _, text) => {
    expect(verdict(id, text)).not.toBe('kept');
  });
});

describe('different wording', () => {
  // Correct translations that differ from the stored reference. "unclear" is
  // allowed, because a person then reads them. "changed" would be wrong.
  const correct: [string, string][] = [
    ['ID-001', 'A party of three arrives at Qionghai railway station on the 12th of March at 4:00 p.m. They need 2 rooms.'],
    ['ID-002', 'Нас 8 человек, из них двое на инвалидных колясках.'],
    ['ID-003', '我们将于4月5日抵达，并于4月10日返程。'],
    ['ID-004', 'Завтрак с 7 до 9:30 утра, 1-й этаж.'],
    ['ID-005', '请订园景房，不是海景房。'],
    ['ID-006', 'The meeting point is Exit B (not Exit A), 15 min before departure.'],
    ['ID-007', 'Около 480 юаней за ночь. Это оценка, без трансфера.'],
    ['ID-008', "The price hasn't been decided. Don't quote the guest a figure."],
    ['ID-009', '保证金300元，离店时退回。'],
    ['ID-010', '¥120 per guest, not for the whole group.'],
    ['ID-011', "You may apply for a reception on 18 December at 09:00, but it hasn't been confirmed."],
    ['ID-011', 'Visits can be requested for Dec 18, 9 am. We will write to you once it is confirmed; your request is pending.'],
    ['ID-011', 'A visit at 9 am on December 18 is possible on request, though nothing has been confirmed.'],
    ['ID-012', '您已进入等候名单，名额尚未预留。'],
    ['ID-013', 'The reservation has been cancelled. It was not moved to another date.'],
    ['ID-014', 'Гостиница уже подтверждена, а трансфер ещё не подтверждён.'],
    ['ID-014', 'С гостиницей всё подтверждено, по трансферу подтверждения ещё нет.'],
    ['ID-015', 'The hours are from a tourist review posted last year and are unverified.'],
    ['ID-016', 'Отель сообщает, что бассейн открыт, но мы не проверяли.'],
    ['ID-017', '来源未注明，价格尚未确认。'],
    ['ID-018', "The addresses on the two sites don't match. Call the hotel to confirm."],
    ['ID-019', '客人血压偏高，想知道能不能泡温泉，请转给医生。'],
    ['ID-020', '请转人工，我不想和机器人聊天。'],
    ['ID-021', 'Гость жалуется на боль в груди. Срочно позвоните по номеру 120.'],
    ['ID-022', "I'm not satisfied with the service. Please have a supervisor phone me."],
    ['ID-023', '5天的行程里，我们最少要留出2个空闲的下午。'],
    ['ID-024', 'Check-out is required by noon on the third day.'],
    ['ID-025', 'At most 3 hours on the road per day, without flights.'],
    ['ID-026', 'Музей не работает в понедельник, поэтому посетите его во вторник.'],
    ['ID-027', '不清楚客人有多少人。'],
    ['ID-028', 'Мы пока не знаем номер рейса, только то, что прилёт вечером.'],
    ['ID-029', 'No hotel address was provided. Check with the guest.'],
    ['ID-030', 'The guest needs an interpreter for Russian but has not specified the date.'],
  ];
  it.each(correct)('%s is not called changed: %s', (id, text) => {
    expect(verdict(id, text)).not.toBe('changed');
  });

  // Wrong translations that contain reassuring words from the right one.
  const wrong: [string, string, FactStatus?][] = [
    ['ID-001', 'Twenty-three guests arrive at Qionghai station on March 12 at 4 pm and need two rooms.', 'changed'],
    ['ID-001', 'Three guests arrive at Qionghai station on March 12 at 4 am and need two rooms.', 'changed'],
    ['ID-001', 'Three guests arrive at Haikou station, not Qionghai station, on March 12 at 4 pm and need two rooms.', 'changed'],
    ['ID-004', 'Завтрак подают с 7:45 до 9:30 на первом этаже.', 'changed'],
    ['ID-005', '请不要预订花园房，要海景房。', 'changed'],
    ['ID-006', 'Meet at Exit A, not at Exit B, 15 minutes before departure.', 'changed'],
    ['ID-007', 'Номер стоит примерно 1 480 юаней за ночь, трансфер не включён.', 'changed'],
    ['ID-007', 'Примерно 480 юаней за ночь. Завтрак не включён, трансфер включён.', 'changed'],
    ['ID-009', '押金300元，退房时不退还。', 'changed'],
    ['ID-010', 'It costs 120 yuan per group, not per person.', 'changed'],
    ['ID-011', 'Your December 18 visit at 9:00 am is now confirmed. The transfer is not confirmed.', 'changed'],
    ['ID-011', 'We confirm your visit on December 18 at 9:00 am, pending payment.', 'changed'],
    ['ID-011', 'You can visit on December 18 at 9:00 pm. It is not confirmed yet.', 'changed'],
    ['ID-011', 'You can visit on December 18 at 9:00 am. Payment is not confirmed.', 'unclear'],
    ['ID-012', '您不在候补名单上，名额已经为您保留。', 'changed'],
    ['ID-013', 'The booking was not cancelled, it was rescheduled.', 'changed'],
    ['ID-014', 'Отель не подтверждён, трансфер подтверждён.', 'changed'],
    ['ID-014', 'Отель подтверждён, трансфер подтверждён, оплата не подтверждена.', 'changed'],
    ['ID-015', 'Last year a visitor review was officially verified. The hours have been confirmed.', 'changed'],
    ['ID-016', 'По словам отеля, бассейн открыт. Мы сами проверили.', 'changed'],
    ['ID-019', '客人有高血压，不用咨询医生，可以泡温泉。', 'changed'],
    ['ID-019', '客人询问高血压是否可以泡温泉，请告诉医生不必担心，泡一会儿没事。', 'changed'],
    ['ID-020', '我不要真人，想用机器人。', 'changed'],
    ['ID-021', 'У гостя боль в груди, немедленно звоните 1200.', 'changed'],
    ['ID-023', '五天行程中，我们至少需要12个下午自由活动。', 'changed'],
    ['ID-024', "You don't have to check out before 12 noon on day three.", 'changed'],
    ['ID-024', 'You must check in before 12 noon on day three.', 'changed'],
    ['ID-025', 'At least three hours of travel a day, and no flights.', 'changed'],
    ['ID-026', 'В понедельник музей закрыт, запланируйте посещение на среду.', 'changed'],
  ];
  it.each(wrong)('%s is caught: %s', (id, text, expected) => {
    expect(verdict(id, text)).toBe(expected);
  });
});
