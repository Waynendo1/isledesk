import { expect, test, type Page } from '@playwright/test';
import misses from '../evaluations/emergency-misses.json' with { type: 'json' };
import { messages } from '../src/locales';
import { internalMessages } from '../src/locales/internal';
import { LANGS, type Lang } from '../src/types';

async function ask(page: Page, lang: Lang, question: string) {
  await page.locator('#question').fill(question);
  await page.getByRole('button', { name: internalMessages[lang].submit }).click();
  await expect(page.locator('.ask-result [data-category]')).toBeVisible();
}

test('medical questions suggest a doctor', async ({ page }) => {
  const questions = { zh: '我有高血压，能泡温泉吗？', en: 'Can I use a hot spring with a heart condition?', ru: 'Можно массаж, если болит спина?' };
  for (const lang of LANGS) {
    await page.goto(`./?lang=${lang}`);
    await ask(page, lang, questions[lang]);
    await expect(page.locator('.ask-result [data-category]')).toHaveAttribute('data-category', 'medical');
    await expect(page.locator('.ask-result')).toContainText(messages[lang].intents.medical.next);
  }
});

test('emergencies reported in the first review show only the emergency message', async ({ page }) => {
  const reported = {
    zh: ['酒店有人没呼吸了', '我需要救护车'],
    en: ['My dad is not breathing at the hotel'],
    ru: ['Он не дышит в отеле', 'Мне нужна скорая'],
  };
  for (const lang of LANGS) {
    await page.goto(`./?lang=${lang}`);
    for (const question of reported[lang]) {
      await ask(page, lang, question);
      const result = page.locator('.ask-result');
      await expect(result.locator('[data-category]'), question).toHaveAttribute('data-category', 'urgent');
      for (const { next } of Object.values(messages[lang].intents)) await expect(result).not.toContainText(next);
    }
  }
});

test('known misses still show the emergency number with the result', async ({ page }) => {
  for (const lang of LANGS) {
    await page.goto(`./?lang=${lang}`);
    for (const question of misses.messages[lang].slice(0, 4)) {
      await ask(page, lang, question);
      await expect(page.locator('.ask-result'), question).toContainText('120');
    }
  }
});

test('a question without a recognised topic gets no everyday advice', async ({ page }) => {
  await page.goto('./?lang=en');
  await ask(page, 'en', 'Hello there');
  await expect(page.locator('.ask-result')).toContainText(messages.en.ask.noMatch);
  await expect(page.locator('.ask-result h3')).toHaveCount(0);
});

test('typed text is not stored and does not reach the brief', async ({ page, context }) => {
  await page.goto('./?lang=en');
  await ask(page, 'en', 'My private note: diabetes');
  await expect(page.locator('.handoff pre')).not.toContainText('diabetes');
  expect(JSON.stringify(await page.evaluate(() => ({ ...localStorage, ...sessionStorage })))).not.toContain('diabetes');
  expect(await context.cookies()).toEqual([]);
  expect(page.url()).not.toContain('diabetes');
});
