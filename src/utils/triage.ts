import type { Intent, IntentCategory } from '../types';

/**
 * Keyword routing for Chinese, English and Russian.
 *
 * Medical wording always wins, even when other topics score higher: sending a
 * harmless question to a person costs a minute, and answering a medical one
 * automatically could hurt someone. "Spa treatment" is therefore routed to a
 * person on purpose.
 *
 * Cyrillic needs explicit letter lookarounds because \b only knows ASCII.
 */
const START = '(?<!\\p{L})';
const END = '(?!\\p{L})';
const en = (words: string) => `${START}(?:${words})${END}`;
const ru = (stems: string) => `${START}(?:${stems})\\p{L}*`;
const pattern = (...parts: string[]) => new RegExp(parts.join('|'), 'giu');

const URGENT = pattern(
  '胸痛|胸口痛|呼吸困难|喘不过气|昏迷|晕倒|大出血|中风|急救|救命',
  en("chest pain|can(?:no|')t breathe|trouble breathing|unconscious|fainted|stroke|heart attack|heavy bleeding|emergency|ambulance"),
  ru('скорая помощь|скорую|инсульт|инфаркт|потерял сознание|потеряла сознание|кровотечени|не могу дышать|боль в груди|болит грудь'),
);

const RULES: [IntentCategory, RegExp][] = [
  [
    'medical',
    pattern(
      '医生|医院|医疗|疾病|生病|看病|病情|病史|慢性病|糖尿病|高血压|血压|症状|治疗|疗效|诊断|手术|用药|药物|吃药|药|疼|痛|发烧|过敏|怀孕|孕妇|头晕|心脏|体检|干细胞|康复',
      en(
        'doctors?|hospitals?|clinics?|medical|medicines?|medications?|prescriptions?|diagnos\\w*|treatments?|symptoms?|surgery|pains?|painful|fever|disease|illness|sick|cancer|diabet\\w*|blood pressure|allerg\\w*|pregnan\\w*|dizzy|heart|therapy|cures?|stem cells?|rehabilitation',
      ),
      ru(
        'врач|доктор|больниц|клиник|медицин|лекарств|таблет|рецепт|диагно|лечени|лечит|симптом|операци|боль(?!ш)|болит|болят|температур|болезн|заболева|диабет|давлени|аллерги|беременн|голов(?:окру|на)|сердц|реабилитац|стволов',
      ),
    ),
  ],
  [
    'human',
    pattern(
      '人工|客服|工作人员|真人|联系你们|联系人',
      en('human|real person|agent|staff|representative|speak to|talk to|contact'),
      ru('оператор|человек|сотрудник|менеджер|связаться|поговорить'),
    ),
  ],
  [
    'transportation',
    pattern(
      '接送|接机|送机|机场|高铁|火车|动车|航班|打车|班车|司机|怎么去|怎么到|如何前往',
      en('airport|transfers?|pick(?:ed)?[- ]?up|taxi|trains?|flights?|drivers?|shuttle|get to|get there'),
      ru('аэропорт|трансфер|такси|поезд|рейс|водител|встрет|добраться|доехать'),
    ),
  ],
  [
    'accommodation',
    pattern(
      '酒店|住宿|房间|入住|退房|民宿|宾馆',
      en('hotels?|rooms?|accommodation|check[- ]?in|check[- ]?out|resorts?|apartments?|place to stay'),
      ru('отел|гостиниц|номер|проживани|заселени|жиль|апартамент'),
    ),
  ],
  [
    'translation',
    pattern(
      '翻译|口译|俄语|英语|语言|听不懂',
      en('translat\\w*|interpret\\w*|languages?|russian|english|chinese'),
      ru('перевод|перевест|язык|по-русски|русск|английск|китайск'),
    ),
  ],
  [
    'itinerary',
    pattern(
      '行程|日程|路线|计划|规划|改期|改时间|几天',
      en('itinerar(?:y|ies)|plans?|schedule|reschedule|days?|routes?|dates?'),
      ru('маршрут|план|расписани|дней|дня|перенес|перенест|измени|дат[уы]'),
    ),
  ],
];

const find = (text: string, regex: RegExp) =>
  [...new Set((text.match(regex) ?? []).map((m) => m.toLowerCase()))];

export function classifyIntent(input: string): Intent {
  const text = input.normalize('NFKC').replace(/[’‘]/g, "'");
  const urgentMatches = find(text, URGENT);
  const scored = RULES.map(([category, regex]) => ({ category, matched: find(text, regex) }));
  const medical = scored[0].matched;

  if (urgentMatches.length || medical.length) {
    return {
      category: 'medical',
      urgent: urgentMatches.length > 0,
      matched: [...new Set([...urgentMatches, ...medical])],
    };
  }

  // Sort is stable, so ties keep the order of RULES.
  const best = scored.sort((a, b) => b.matched.length - a.matched.length)[0];
  return best.matched.length
    ? { category: best.category, urgent: false, matched: best.matched }
    : { category: 'general', urgent: false, matched: [] };
}