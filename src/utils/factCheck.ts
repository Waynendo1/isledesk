import type { FactCheck, FactResult, TranslationReview } from '../types';

/**
 * Checks a translation against handwritten patterns for each fact.
 *
 * - kept:    an accepted wording was found and nothing contradicts it
 * - changed: a contradicting wording was found, even if an accepted one is there too
 * - unclear: neither was found, so a person has to read it
 *
 * "unclear" matters: patterns cannot list every correct wording, so a missing
 * match is not proof of an error. A "kept" is not proof of a good translation
 * either. The checker does not judge fluency or style.
 */
export function checkFacts(candidate: string, checks: FactCheck[]): TranslationReview {
  const text = normalize(candidate);
  const found = (patterns: string[] = []) => patterns.some((p) => compile(p).test(text));

  const results = checks.map(({ fact, type, any, conflicts }): FactResult => {
    if (type === 'must_not') return { fact, status: found(any) ? 'changed' : 'kept' };
    if (found(conflicts)) return { fact, status: 'changed' };
    return { fact, status: found(any) ? 'kept' : 'unclear' };
  });

  const verdict = results.some((r) => r.status === 'changed')
    ? 'changed'
    : results.some((r) => r.status === 'unclear')
      ? 'unclear'
      : 'kept';
  return { passed: verdict === 'kept', verdict, results };
}

const normalize = (text: string) =>
  text.normalize('NFKC').replace(/[’‘]/g, "'").replace(/ё/gi, 'е').replace(/\s+/g, ' ');

/**
 * Numbers in patterns are written as macros, never as bare digits. A bare "3"
 * would also match inside 13, 3.5 or 3,000.
 *
 *   <3>        the number 3 as digits or a word in any of the three languages
 *   <!3>       a different whole number
 *   <9:30>     a clock time, 12- or 24-hour
 *   <!9:30>    a different clock time
 */
export function compile(source: string): RegExp {
  const expanded = source
    .replace(/<(\d{1,2}):(\d{2})>/g, (_, h, m) => clock(+h, m))
    .replace(/<!(\d{1,2}):(\d{2})>/g, (_, h, m) => `(?!${clock(+h, m)})${ANY_CLOCK}`)
    .replace(/<(\d+)>/g, (_, n) => number(+n))
    .replace(/<!(\d+)>/g, (_, n) => `(?!${number(+n)})${ANY_NUMBER}`);
  return new RegExp(expanded, 'iu');
}

// Word forms for the numbers the dataset uses, plus common wrong ones.
const WORDS: Record<number, string> = {
  1: 'one|один|одна|одно|одного|одной|одним|一',
  2: 'two|два|две|двух|двое|двоих|двум|двоим|二|两',
  3: 'three|три|трех|трое|троих|трем|三',
  4: 'four|четыре|четырех|четверо|четверых|四',
  5: 'five|пять|пяти|пятеро|五',
  6: 'six|шесть|шести|шестеро|六',
  7: 'seven|семь|семи|семеро|七',
  8: 'eight|восемь|восьми|восьмеро|八',
  9: 'nine|девять|девяти|九',
  10: 'ten|десять|десяти|十',
  11: 'eleven|одиннадцать|одиннадцати|十一',
  12: 'twelve|двенадцать|двенадцати|十二',
  13: 'thirteen|тринадцать|тринадцати|十三',
  15: 'fifteen|пятнадцать|пятнадцати|十五',
  18: 'eighteen|восемнадцать|восемнадцати|十八',
  20: 'twenty|двадцать|двадцати|二十',
  30: 'thirty|тридцать|тридцати|三十',
  120: 'one hundred and twenty|one hundred twenty|a hundred and twenty|сто двадцать|一百二十',
  300: 'three hundred|триста|трехсот|三百',
  480: 'four hundred and eighty|four hundred eighty|четыреста восемьдесят|四百八十',
};

const ZH_NUMERALS = '零〇一二两三四五六七八九十百千万';
// "twenty-three" and "двадцать три" are not 3, and "three hundred" is not 3.
const COMPOUND_BEFORE =
  '(?<!(?:(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|thousand|hundred and|thousand and|двадцать|двадцати|тридцать|тридцати|сорок|сорока|девяносто|\\p{L}{3,6}десят|\\p{L}{3,6}десяти|сто|ста|двести|триста|четыреста|\\p{L}{3,6}сот|тысяч\\p{L}?)[- ])';
const MAGNITUDE_AFTER = '(?![- ]?(?:hundred|thousand|million|dozen|сот|тысяч|миллион|десятк))';
const ONES_AFTER = '(?![- ](?:one|two|three|four|five|six|seven|eight|nine|один|одна|два|две|двух|три|трех|четыре|пять|шесть|семь|восемь|девять)(?!\\p{L}))';

/** Digits that are not part of a longer number, decimal, time or "1 480". */
const digits = (body: string, groups: boolean) =>
  `(?<!\\d)(?<!\\d[.,:])${groups ? '(?<!(?<!\\d)\\d{1,3} )' : ''}${body}(?![.,:]?\\d)(?! \\d{3}(?!\\d))(?! ?[${ZH_NUMERALS}])${MAGNITUDE_AFTER}`;
const word = (body: string) =>
  `(?<![\\p{L}\\d])${COMPOUND_BEFORE}(?:${body})(?!\\p{L})${MAGNITUDE_AFTER}${ONES_AFTER}`;
const zhWord = (body: string) => `(?<![${ZH_NUMERALS}\\d])(?:${body})(?![${ZH_NUMERALS}])`;

function wordForms(all: string): string {
  const forms = all.split('|');
  const isChinese = (f: string) => /\p{Script=Han}/u.test(f);
  const letters = forms.filter((f) => !isChinese(f));
  const chinese = forms.filter(isChinese);
  return [letters.length && word(letters.join('|')), chinese.length && zhWord(chinese.join('|'))].filter(Boolean).join('|');
}

function number(n: number): string {
  const asDigits = digits(`0?${n}`, n >= 100 && n <= 999);
  return `(?:${asDigits}${WORDS[n] ? `|${wordForms(WORDS[n])}` : ''})`;
}

// "twenty-three", "двадцать три"
const COMPOUND =
  '(?<!\\p{L})(?:(?:twen|thir|for|fif|six|seven|eigh|nine)ty[- ](?:one|two|three|four|five|six|seven|eight|nine)|(?:двадцать|тридцать|сорок|\\p{L}{3,6}десят) (?:один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять))(?!\\p{L})';
// 1900 to 2099 are most likely years, so they are left out.
const ANY_NUMBER = `(?:${digits('(?!(?:19|20)\\d{2}(?!\\d))\\d{1,4}', false)}|${COMPOUND}|(?<![\\d.,])\\d{1,3}(?:[, ]\\d{3})+(?!\\d)|${wordForms(Object.values(WORDS).join('|'))})`;

const PM = "(?: ?p\\.? ?m\\.?(?!\\p{L})| in the (?:afternoon|evening)| ?(?:дня|вечера))";
const AM = "(?: ?a\\.? ?m\\.?(?!\\p{L})| in the morning| ?(?:утра|ночи))";
const ZH_PM = '(?:下午|晚上|傍晚) ?';
const ZH_AM = '(?:上午|早上|早晨|清晨) ?';
const ANY_CLOCK = `(?:(?<!\\d)(?<!\\d[.,:])\\d{1,2}(?:[:.]\\d{2}(?!\\d)|(?=${AM}|${PM}|点)))`;

function clock(hour: number, minute: string): string {
  const afternoon = hour >= 12;
  const h12 = hour % 12 || 12;
  const minutes = `[:.]${minute}`;
  const h12Minutes = minute === '00' ? `(?:${minutes})?` : minutes;
  const zhMinutes = minute === '00' ? '(?:点(?!\\d|半)整?|[:.]00)' : minute === '30' ? '(?:点半|点30分?|[:.]30)' : `(?:点${minute}分?|${minutes})`;
  const bound = '(?<!\\d)(?<!\\d[.,:])';
  return `(?:${[
    // 24-hour form. "9:00" must not be followed by pm, nor "16:00" read as am.
    `${bound}0?${hour}${minutes}(?!\\d)(?!${afternoon ? AM : PM})`,
    `${bound}0?${h12}${h12Minutes}${afternoon ? PM : AM}`,
    ...(WORDS[h12] && minute === '00' ? [`(?:${word(WORDS[h12].split('|').filter((f) => !/\p{Script=Han}/u.test(f)).join('|'))})${afternoon ? PM : AM}`] : []),
    `${afternoon ? ZH_PM : ZH_AM}${bound}0?${h12}${zhMinutes}`,
  ].join('|')})`;
}
