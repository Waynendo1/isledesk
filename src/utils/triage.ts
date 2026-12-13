import type { Intent, IntentCategory } from '../types';

/**
 * Keyword suggestions for Chinese, English and Russian.
 *
 * Keywords miss most unusual wording, emergencies included. The public page
 * therefore uses these rules on fixed examples only, and free text exists only
 * in the internal build. Do not extend the rules to make free text look safe.
 * Nothing here may be used to decide that a message is NOT urgent.
 *
 * Emergency and medical wording wins over every other topic, however many
 * other words match. A needless suggestion to see a doctor costs a minute.
 * "Spa treatment" is suggested to a professional on purpose.
 *
 * Text is lower-cased by the i flag and has ё folded to е before matching.
 * Cyrillic needs explicit letter lookarounds because \b only knows ASCII.
 */
const START = '(?<!\\p{L})';
const END = '(?!\\p{L})';
/** Whole English words. */
const en = (words: string) => `${START}(?:${words})${END}`;
/** Russian stems: any ending may follow. */
const ru = (stems: string) => `${START}(?:${stems})\\p{L}*`;
/** Russian words whose ending matters, such as поезд (train) and поездка (trip). */
const ruWord = (words: string) => `${START}(?:${words})${END}`;
const pattern = (...parts: string[]) => new RegExp(parts.join('|'), 'giu');

// Emergencies are described as a body function plus its loss, in either order.
// Combining the two lists covers far more wording than listing whole phrases.
const EN_LOST =
  "not|n[o']?t|isn'?t|wasn'?t|can'?t|cannot|couldn'?t|won'?t|doesn'?t|never|no longer|stop(?:s|ped)?|quit|unable to|struggl\\w+(?: to)?|fighting to|gasping to|hard to|difficult(?:y|ies)?|trouble|problems?|barely|hardly|short(?:ness)? of";
const EN_FILLER = '(?:(?:able to|really|even|properly|well|with|in|at all|to|be|her|his|my|their) ){0,2}';
const RU_LOST = 'не|нет|без|перестал\\p{L}*|прекратил\\p{L}*|трудно|тяжело|сложно|еле|едва|с трудом|затрудн\\p{L}*|остановил\\p{L}*|остановк\\p{L}*|пропал\\p{L}*|потер\\p{L}*|теря\\p{L}*';
const RU_FILLER = '(?:(?:может|могу|могут|мог|может быть|уже|больше|почти|совсем|сам|сама|нормально|есть) ){0,2}';
const ZH_LOST = '没有?了?|無|无|停止?了?|不了|不能|无法|不会|不再|困难|急促|微弱|不畅|不过来|不上来|失去|丧失|消失|不清|模糊';

const URGENT = pattern(
  // Breathing, pulse, consciousness, response
  `(?:${ZH_LOST})(?:办法|法|在|再|自主|正常|任何|了|什么)?(?:呼吸|心跳|脉搏|意识|知觉|反应|气息)`,
  `(?:呼吸|心跳|脉搏|意识|知觉|反应|气息)(?:已经|好像|突然|都|很|也|有点|越来越){0,2}(?:${ZH_LOST})`,
  '喘不[过上]?来?气|喘不[过上]来|上不来气|透不过气|憋气|[叫喊唤]不醒|醒不过来|昏迷|昏[倒过]|晕[倒过]|不省人事|休克|没气了',
  en(`(?:${EN_LOST}) ${EN_FILLER}(?:breath(?:e|es|ing)?|pulse|heartbeat|respond(?:ing)?|responsive|wak(?:e|ing)(?: up)?|conscious)`),
  en("(?:breathing|heart|pulse)(?: has| have| is| just| had)? ?(?:stopped|stops|failed|gone)"),
  en('no (?:pulse|heartbeat|breathing|breath|response)|unconscious\\w*|unresponsive|(?:lost|losing|loses) consciousness|pass(?:ed|es|ing)? out|faint(?:ed|s|ing)?|collaps\\w+|blacked out|gasping'),
  `${START}(?:${RU_LOST}) ${RU_FILLER}(?:дыш|дыха|пульс|сознан|сердц|реагир|отвеча|просыпа|просн|приходит в себя)\\p{L}*`,
  `${START}(?:дыхани|пульс|сознани|сердц)\\p{L}* (?:\\p{L}+ )?(?:не|нет|остановил\\p{L}*|пропал\\p{L}*|потер\\p{L}*)${END}`,
  ru('задых|удуш|обморок|бессознательн|отключил'),

  // Chest pain, heart attack, stroke, seizure
  '胸[口部前]?[^，。,.!?！？]{0,4}[痛疼闷]|心梗|心肌梗|心脏病发|心脏骤停|中风|脑梗|脑出血|脑溢血|抽搐|癫痫|口吐白沫',
  en('chest (?:pains?|hurts?|is (?:tight|hurting)|tightness)|pains? in (?:my|his|her|the|their) chest|heart attack|cardiac arrest|stroke|seizures?|convuls\\w+|fitting'),
  ru('инсульт|инфаркт|судорог|сердечный приступ|эпилеп'),
  `${START}(?:бол|дав|жж)\\p{L}* (?:\\p{L}+ )?(?:в )?груд\\p{L}*|${START}(?:в )?груд\\p{L}* (?:\\p{L}+ )?(?:бол|дав|жж)\\p{L}*`,

  // Bleeding, choking, drowning, poisoning, severe injury
  '大出血|[流出]血不止|血流不止|止不住血|血止不住|吐血|咳血|窒息|噎[住到着]|[卡呛]住了?(?:喉|嗓|气)|溺水|落水|淹[死到没]|中毒|服毒|误食|过敏性休克|严重过敏|触电|车祸|羊水破|要生了',
  en("(?:heavy|severe|serious|uncontrolled) bleeding|bleeding (?:heavily|badly|a lot|out|to death)|(?:won'?t|can'?t|doesn'?t|not) stop(?:ping)? (?:the )?bleeding|bleeding (?:that )?(?:won'?t|doesn'?t|will not|is not|isn'?t) stop\\w*|chok(?:ing|ed|es)|suffocat\\w+|drown\\w*|poison(?:ed|ing)|overdos\\w+|anaphyla\\w+|electrocut\\w+|severe(?:ly)? (?:burn\\w*|allerg\\w+|injur\\w+)|car (?:accident|crash)|in labou?r|water broke"),
  ru('истека|захлеб|подавил|тон(?:ет|ут|ул)|утон|отрав|передоз|анафила|роды начал|воды отошли'),
  `${START}кров(?:ь|отечени)\\p{L}* (?:\\p{L}+ )?(?:не )?останавлива\\p{L}*|${START}(?:сильн|обильн)\\p{L}* кров\\p{L}*|${START}кровотечени\\p{L}*|${START}(?:ударил\\p{L}*|удар) током|${START}попал\\p{L}* в (?:аварию|дтп)`,

  // Signs people describe instead of naming: not moving, blue skin, sudden
  // weakness on one side, swallowed medicine, blood everywhere, under water
  '一动不动|动不了|不会动|不动了|没有?动静|瘫[倒软]|倒[地在下]|[脸嘴唇手][^，。,.]{0,3}发?[紫青]|口齿不清|说话(?:不清|含糊)|说不出话|半边|嘴歪|面瘫|吞[了下服][^，。,.]{0,6}[药片瓶]|吃错药|[都全]是血|血泊|流了?很多血|[沉掉][到进入下在][^，。,.]{0,3}(?:水|池|海|去)',
  en(`(?:${EN_LOST}) ${EN_FILLER}(?:mov(?:e|ing)|get(?:ting)? up|swim|speak|feel (?:my|his|her|their) \\w+)`),
  en('(?:turn(?:ed|ing|s)?|going|gone|went|look(?:s|ing)?|lips|face|skin)(?: (?:is|are|has|have|turned|went|gone|going|all))* (?:blue|purple|grey|gray|limp)|droop\\w*|slurr\\w+|(?:one side|half) of (?:his|her|my|their) (?:body|face)|having a fit|swallowed|blood (?:all over|everywhere)|(?:a lot|lots|so much|pool) (?:of )?blood|losing blood|under ?water|fell (?:from|off|down|into)'),
  ru('посинел|синеет|онемел|неме[ею]т|парализ|перекосил|проглотил|захлебн'),
  `${START}(?:${RU_LOST}) ${RU_FILLER}(?:двига|двин|шевел|вста|вдохн|плав|говорить)\\p{L}*`,
  `${START}(?:везде|много|повсюду|вс[ея]|лужа) (?:в )?кров\\p{L}*|${START}под вод(?:у|ой)${END}|${START}очень плохо${END}`,
  // Danger to life and self-harm
  '生命危险|快[要]?[不死]行?了|要死了|快死|自杀|轻生|不想活|救命',
  en('dying|life[- ]threatening|suicid\\w*|(?:kill|hurt|harm)(?:ing)? (?:myself|himself|herself|themselves)|end my life'),
  ru('умира|при смерти|суицид|самоубий|покончить с собой|не хочу жить'),

  // Asking for emergency help
  '救护车|急救|急诊|[打拨叫][^，。,.]{0,3}120(?!\\d)',
  en('ambulances?|paramedics?|emergency|(?:call|dial) (?:911|999|112|120)'),
  ru('неотложк|неотложн|скорую|экстренн'),
  // "скорая" is an ambulance; "до скорой встречи" is only a goodbye.
  `${START}скор(?:ая|ой)(?! встреч)${END}`,
);

const RULES: [IntentCategory, RegExp][] = [
  [
    'medical',
    pattern(
      '医生|大夫|医院|医疗|疾病|生病|看病|病情|病史|慢性病|病人|患者|糖尿病|血压|血糖|症状|治疗|疗效|诊断|手术|药|疼|痛|发烧|发热|过敏|怀孕|孕妇|头晕|恶心|呕吐|腹泻|拉肚子|中暑|心脏|体检|干细胞|康复|受伤|骨折|扭伤|摔伤|烧伤|烫伤|流血|出血|不舒服',
      en(
        'doctors?|nurses?|hospitals?|clinics?|medical|medicines?|medications?|pills?|prescriptions?|diagnos\\w*|treatments?|symptoms?|surgery|pains?|painful|hurts?|hurting|aches?|headaches?|fever|diseases?|illness|ill|sick|unwell|nause\\w*|vomit\\w*|diarrh\\w*|cancer|diabet\\w*|blood|bleed\\w*|allerg\\w*|pregnan\\w*|dizz\\w*|heart|therapy|cures?|stem cells?|rehabilitation|injur\\w*|wound\\w*|fractur\\w*|broken (?:arm|leg|bone|wrist|ankle|hip)|burn(?:s|ed|t)|sunstroke|heatstroke|asthma\\w*',
      ),
      ru(
        'врач|доктор|медсестр|больниц|клиник|медицин|лекарств|таблет|рецепт|диагно|лечени|лечит|симптом|операци|боль(?!ш)|болит|болят|болею|болеет|заболе|температур|болезн|диабет|давлени|аллерги|беременн|головокруж|кружится голов|тошн|рвот|сердц|сердечн|реабилитац|стволов|травм|ранен|перелом|сломал|кров(?!ат)|ожог|обжег|астм|солнечный удар|тепловой удар|плохо себя|плохо с',
      ),
      ruWord('(?:мне|ему|ей|стало|очень) плохо'),
    ),
  ],
  [
    'human',
    pattern(
      '人工|客服|工作人员|真人|联系你们|联系人',
      en('human|real person|agent|staff|representative|speak to|talk to|contact'),
      // "человек" alone usually counts guests: "номер на 2 человека".
      ru('оператор|жив(?:ой|ого|ым) человек|реальн\\p{L}* человек|с человеком|сотрудник|менеджер|связаться|поговорить'),
    ),
  ],
  [
    'transportation',
    pattern(
      '接送|接机|送机|机场|高铁|火车|动车|航班|打车|班车|司机|怎么去|怎么到|如何前往',
      en('airport|transfers?|pick(?:ed)?[- ]?up|taxi|trains?|flights?|drivers?|shuttle|get to|get there'),
      ru('аэропорт|трансфер|такси|электричк|вокзал|билет|рейс|водител|встрет|встреча(?:ть|ет|ют)|добраться|доехать'),
      ruWord('поезд(?:а|у|ом|е|ов|ам|ами|ах)?'),
    ),
  ],
  [
    'accommodation',
    pattern(
      '酒店|住宿|房间|入住|退房|民宿|宾馆',
      en('hotels?|rooms?|accommodation|check[- ]?in|check[- ]?out|resorts?|apartments?|place to stay'),
      ru('отел|гостиниц|номер(?!\\p{L}* (?:телефон|рейс|паспорт|поезд))|проживани|заселени|жиль|апартамент'),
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
      ru('маршрут|план(?!ет|ш)|расписани|поездк|поездок|перенес|перенест|измени'),
      ruWord('дней|дня|даты|дату'),
    ),
  ],
];

const find = (text: string, regex: RegExp) =>
  [...new Set((text.match(regex) ?? []).map((m) => m.trim().toLowerCase()))];

export function classifyIntent(input: string): Intent {
  const text = input.normalize('NFKC').replace(/[’‘]/g, "'").replace(/ё/gi, 'е').replace(/\s+/g, ' ');
  const urgentMatches = find(text, URGENT);
  const scored = RULES.map(([category, regex]) => ({ category, matched: find(text, regex) }));
  const medical = scored[0].matched;

  if (urgentMatches.length || medical.length) {
    return {
      category: 'medical',
      urgent: urgentMatches.length > 0,
      matched: urgentMatches.length ? urgentMatches : medical,
    };
  }

  // Sort is stable, so ties keep the order of RULES.
  const best = scored.sort((a, b) => b.matched.length - a.matched.length)[0];
  return best.matched.length
    ? { category: best.category, urgent: false, matched: best.matched }
    : { category: 'general', urgent: false, matched: [] };
}
