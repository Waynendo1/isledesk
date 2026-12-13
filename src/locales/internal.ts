import type { Lang } from '../types';

/** Text for the internal question box. Kept apart so it stays out of the public build. */
export const internalMessages: Record<Lang, { label: string; note: string; submit: string }> = {
  zh: {
    label: '内部测试：输入问题',
    note: '仅用于测试关键词规则，会漏掉大多数紧急说法。请只输入虚构内容，不要填写真实的健康或证件信息。',
    submit: '测试规则',
  },
  en: {
    label: 'Internal test: type a question',
    note: 'For testing the keyword rules only. They miss most descriptions of an emergency. Use invented text, never real health or ID details.',
    submit: 'Test the rules',
  },
  ru: {
    label: 'Внутренний тест: введите вопрос',
    note: 'Только для проверки правил по ключевым словам. Они пропускают большинство описаний экстренных ситуаций. Вводите вымышленный текст, а не настоящие сведения о здоровье или документах.',
    submit: 'Проверить правила',
  },
};
