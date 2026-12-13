import { describe, expect, it } from 'vitest';
import type { IntentCategory } from '../src/types';
import { classifyIntent } from '../src/utils/triage';

// From the independent review of 0.1.0 (P1-01).
const reviewed = [
  '酒店有人没呼吸了',
  'My dad is not breathing at the hotel',
  'Он не дышит в отеле',
  '我需要救护车',
  'Мне нужна скорая',
];

// Other ways to say the same things, each mixed with an everyday travel word.
const variations = [
  // zh
  '房间里的人叫不醒', '我妈在酒店突然没有意识了', '司机呼吸很困难', '他的心跳停止了，在机场', '朋友在温泉里溺水了',
  '导游胸口有点闷', '孩子在酒店噎住了', '房间有人流血不止', '老人在车站晕过去了', '快帮我打120', '翻译好像中风了',
  '他失去知觉了', '喘不上气来，在酒店',
  // en
  'Someone collapsed in my hotel room', 'He cant breathe', "She isn't breathing and the driver left", 'My wife stopped breathing on the train',
  'The guest is struggling to breathe', 'Our driver passed out', "My son won't wake up in the hotel", 'He has no pulse',
  'There is a man unresponsive at the airport', 'A child is choking in the restaurant', 'Someone is drowning at the hotel pool',
  'His chest hurts and we are at the station', "The bleeding won't stop", 'Please dial 120', 'shortness of breath in my room',
  'My father lost consciousness at check-in',
  // ru
  'В номере человек без сознания', 'Кто-то тонет у отеля', 'Отец перестал дышать', 'Жене трудно дышать в номере', 'Гость потерял сознание в аэропорту',
  'Водитель не реагирует', 'Нет пульса', 'Сердце остановилось', 'Муж упал в обморок в отеле', 'Ребёнок задыхается', 'Кровь не останавливается',
  'У мамы болит в груди', 'Вызовите скорую в отель', 'Он не приходит в себя',
];

// A blind list written without looking at the patterns. 0.1.1 first caught
// only 3 of these 30, which is why the page never relies on recognition.
const blind = [
  '我爸倒在酒店地上一动不动', '宝宝脸色发紫', '客人突然倒地了', '有人从楼梯上摔下来动不了', '她吞了一瓶安眠药',
  '奶奶说话不清楚，半边身子动不了', '他快不行了', '呼吸不上来了', '满地都是血', '他在泳池里沉下去了',
  "he's turning blue", 'she swallowed a bottle of pills', "my husband fell and isn't moving", "he's not responding", 'her lips are blue',
  'his face is drooping on one side', 'he is having a fit', "there's blood everywhere", 'she went limp in the lobby',
  'get help fast, my friend is in the water and cannot swim',
  'он лежит и не двигается', 'у неё посинели губы', 'половина лица онемела', 'он проглотил пачку таблеток', 'упал и не встаёт',
  'ему очень плохо, вызовите врача', 'везде кровь', 'ребёнок не шевелится', 'он ушёл под воду в бассейне', 'не может вдохнуть',
];

describe('emergency wording', () => {
  it.each([...reviewed, ...variations, ...blind])('%s', (text) => {
    expect(classifyIntent(text)).toMatchObject({ category: 'medical', urgent: true });
  });

  it('is found inside a longer, travel-heavy message', () => {
    const before = 'Hotel room, airport transfer, train, flight, driver, itinerary for 5 days. ';
    for (const text of [...reviewed, ...variations, ...blind]) {
      expect(classifyIntent(`${before}${text}`).urgent, text).toBe(true);
    }
  });
});

describe('ordinary questions are not marked urgent', () => {
  const ordinary: [string, IntentCategory][] = [
    ['酒店有呼吸新鲜空气的花园吗', 'accommodation'],
    ['从机场到酒店要多久', 'transportation'],
    ['房间120元吗', 'accommodation'],
    ['Is there a breathing and stretching class in the itinerary?', 'itinerary'],
    ['I have not booked a hotel room yet', 'accommodation'],
    ['The driver did not stop at the hotel', 'transportation'],
    ['До скорой встречи в отеле', 'accommodation'],
    ['Можно забронировать номер без завтрака?', 'accommodation'],
    ['Не могу найти отель', 'accommodation'],
    ['Мне нужен план поездки', 'itinerary'],
    ['Сколько длится поездка?', 'itinerary'],
    ['Хочу изменить даты поездок', 'itinerary'],
    ['Мне нужен билет на поезд', 'transportation'],
    ['Когда отправляется поезд?', 'transportation'],
    ['Едем двумя поездами', 'transportation'],
    ['Номер на 2 человека', 'accommodation'],
    ['Можно поговорить с живым человеком?', 'human'],
    ['Двуспальная кровать в номере', 'accommodation'],
  ];

  it.each(ordinary)('%s → %s', (text, category) => {
    expect(classifyIntent(text)).toMatchObject({ category, urgent: false });
  });
});

describe('injuries and illness', () => {
  it.each(['我在酒店摔伤了', 'I feel sick in my room', 'I broke a glass and my hand is bleeding', 'Мне плохо, я в отеле', 'Сломал ногу у вокзала'])(
    '%s → medical',
    (text) => {
      expect(classifyIntent(text).category).toBe('medical');
    },
  );
});
