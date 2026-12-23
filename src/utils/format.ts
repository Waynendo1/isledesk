import type { Lang } from '../types';

export const format = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

type PluralForms = Record<'one' | 'few' | 'many' | 'other', string>;

/** "1 child", "3 children". Russian needs three forms, Chinese one. */
export const count = (forms: PluralForms, n: number, lang: Lang) =>
  format(forms[new Intl.PluralRules(lang).select(n) as keyof PluralForms], { n });

/** Always shows the currency as CN¥ outside Chinese, where a bare ¥ could mean yen. */
export const yuan = (amount: number, lang: Lang) =>
  new Intl.NumberFormat(lang, { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(amount);
