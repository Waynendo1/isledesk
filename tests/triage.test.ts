import { describe, expect, it } from 'vitest';
import type { IntentCategory } from '../src/types';
import { classifyIntent } from '../src/utils/triage';

const examples: [string, IntentCategory][] = [
  ['可以安排机场接机吗？', 'transportation'],
  ['Can someone meet me at the airport?', 'transportation'],
  ['Можно ли встретить меня в аэропорту?', 'transportation'],
  ['酒店有空房间吗', 'accommodation'],
  ['Is there a hotel room for Friday?', 'accommodation'],
  ['Есть ли свободный номер в отеле?', 'accommodation'],
  ['需要俄语翻译', 'translation'],
  ['I need an interpreter', 'translation'],
  ['Мне нужен переводчик', 'translation'],
  ['我想改期', 'itinerary'],
  ['Can I change my itinerary?', 'itinerary'],
  ['Можно изменить маршрут?', 'itinerary'],
  ['我有高血压，能泡温泉吗', 'medical'],
  ['Is this safe with my heart condition?', 'medical'],
  ['У меня болит спина, можно массаж?', 'medical'],
  ['我要找人工客服', 'human'],
  ['I want to talk to a real person', 'human'],
  ['Хочу поговорить с оператором', 'human'],
  ['你好', 'general'],
  ['Hello there', 'general'],
  ['Здравствуйте', 'general'],
];

describe('classifyIntent', () => {
  it.each(examples)('%s → %s', (text, category) => {
    expect(classifyIntent(text).category).toBe(category);
  });

  it('sends mixed questions with any medical wording to a professional', () => {
    const mixed = classifyIntent('Can the airport transfer driver take me to the hotel if I have a fever?');
    expect(mixed.category).toBe('medical');
    expect(mixed.urgent).toBe(false);
  });

  it.each(['我胸口痛，喘不过气', "I can’t breathe", 'У него боль в груди'])('marks "%s" as urgent', (text) => {
    expect(classifyIntent(text)).toMatchObject({ category: 'medical', urgent: true });
  });

  it('matches whole English words only', () => {
    expect(classifyIntent('I would like a painting class').category).not.toBe('medical');
    expect(classifyIntent('Большой отель у моря').category).toBe('accommodation');
  });
});