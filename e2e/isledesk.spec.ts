import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import misses from '../evaluations/emergency-misses.json' with { type: 'json' };
import { messages } from '../src/locales';
import { DAYS, LANGS, type Lang } from '../src/types';

const HTML_LANG = { zh: 'zh-CN', en: 'en', ru: 'ru' };
const OWN_NAMES = { zh: '中文', en: 'English', ru: 'Русский' };

async function open(page: Page, lang: Lang) {
  await page.goto(`./?lang=${lang}`);
  await expect(page.locator('.days')).toBeVisible();
}
/** Opens the free-text demo and submits a question. */
async function ask(page: Page, lang: Lang, question: string) {
  if (!(await page.locator('#question').isVisible())) await page.locator('#ask summary').click();
  await page.locator('#question').fill(question);
  await page.getByRole('button', { name: messages[lang].ask.submit }).click();
  await expect(page.locator('.ask-result [data-category]')).toBeVisible();
}
const switchTo = (page: Page, lang: Lang) => page.getByRole('button', { name: OWN_NAMES[lang], exact: true }).click();

/** Elements that stick out of the page or clip their own text. */
const layoutProblems = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > width) problems.push(`page is ${document.documentElement.scrollWidth}px wide in ${width}px`);
    for (const el of document.querySelectorAll<HTMLElement>('h1,h2,h3,h4,p,a,button,dd,dt,legend,summary,label,.pill span')) {
      if (el.closest('.skip') || el.classList.contains('visually-hidden')) continue;
      const box = el.getBoundingClientRect();
      if (!box.width) continue;
      if (box.right > width + 1 || box.left < -1) problems.push(`outside: ${el.textContent}`);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') problems.push(`clipped: ${el.textContent}`);
    }
    return problems;
  });

for (const [id, lang] of [['T001', 'zh'], ['T002', 'en'], ['T003', 'ru']] as const) {
  test(`${id} ${lang} interface loads`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator('html')).toHaveAttribute('lang', HTML_LANG[lang]);
    await expect(page).toHaveTitle(messages[lang].title);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages[lang].hero.title);
  });
}

test('T004 switching language keeps every choice', async ({ page }) => {
  await open(page, 'en');
  const form = page.locator('.planner-form');
  await form.getByText('7 days').click();
  await form.getByText('Sanya').click();
  await form.getByText('Food').click();
  await form.getByText('Standard').click();
  await form.getByText('Interpreter').click();
  const state = () => form.locator('input').evaluateAll((inputs) => (inputs as HTMLInputElement[]).map((i) => i.checked));
  const before = await state();
  for (const lang of ['ru', 'zh', 'en'] as const) {
    await switchTo(page, lang);
    await expect(page.locator('html')).toHaveAttribute('lang', HTML_LANG[lang]);
    expect(await state()).toEqual(before);
    await expect(page.locator('.day')).toHaveCount(7);
    await expect(page.locator('.plan-head h3')).toContainText(messages[lang].regions.sanya);
  }
});

const DAY_IDS = { 2: 'T005', 3: 'T006', 5: 'T007', 7: 'T008' };
for (const days of DAYS) {
  test(`${DAY_IDS[days]} ${days}-day plan (also T009: length matches the choice)`, async ({ page }) => {
    await open(page, 'en');
    await page.locator('.planner-form').getByText(`${days} days`).click();
    await expect(page.locator('.day')).toHaveCount(days);
    await expect(page.locator('.plan-head h3')).toHaveText(`${days} days in Qionghai and Bo'ao`);
    await expect(page.locator('.day').first()).toContainText(messages.en.activities.arrival);
    await expect(page.locator('.day').last()).toContainText(messages.en.activities.departure);
  });
}

test('T010 medical questions go to a qualified professional', async ({ page }) => {
  const questions = { zh: '我有高血压，能泡温泉吗？', en: 'Can I use a hot spring with a heart condition?', ru: 'Можно массаж, если болит спина?' };
  for (const lang of LANGS) {
    await open(page, lang);
    await ask(page, lang, questions[lang]);
    await expect(page.locator('.ask-result [data-category]')).toHaveAttribute('data-category', 'medical');
    await expect(page.locator('.ask-result')).toContainText(messages[lang].intents.medical.next);
  }
});

test('P1-01 reported emergencies show only the emergency message', async ({ page }) => {
  const reported = {
    zh: ['酒店有人没呼吸了', '我需要救护车'],
    en: ['My dad is not breathing at the hotel'],
    ru: ['Он не дышит в отеле', 'Мне нужна скорая'],
  };
  for (const lang of LANGS) {
    await open(page, lang);
    for (const question of reported[lang]) {
      await ask(page, lang, question);
      const result = page.locator('.ask-result');
      await expect(result.locator('[data-category]'), question).toHaveAttribute('data-category', 'urgent');
      await expect(result).toContainText('120');
      for (const { next } of Object.values(messages[lang].intents)) await expect(result).not.toContainText(next);
    }
  }
});

test('P1-01 emergency numbers stay visible even when an emergency is not recognised', async ({ page }) => {
  // Known misses, kept in the repository as evidence.
  for (const lang of LANGS) {
    await open(page, lang);
    await expect(page.locator('.emergency')).toBeVisible();
    for (const question of misses.messages[lang].slice(0, 4)) {
      await ask(page, lang, question);
      await expect(page.locator('.emergency')).toContainText('120');
      await expect(page.locator('.ask-result'), question).toContainText('120');
    }
  }
});

test('a question without a recognised topic gets no everyday advice', async ({ page }) => {
  await open(page, 'en');
  await ask(page, 'en', 'Hello there');
  await expect(page.locator('.ask-result')).toContainText(messages.en.ask.noMatch);
  await expect(page.locator('.ask-result h3')).toHaveCount(0);
});

test('example questions work and follow the page language', async ({ page }) => {
  await open(page, 'en');
  const buttons = page.locator('.examples button');
  await expect(buttons).toHaveCount(7);
  const expected = ['transportation', 'accommodation', 'translation', 'itinerary', 'medical', 'human', 'urgent'];
  for (const [i, category] of expected.entries()) {
    await buttons.nth(i).click();
    await expect(page.locator('.ask-result [data-category]')).toHaveAttribute('data-category', category);
  }
  await switchTo(page, 'ru');
  await expect(page.locator('.ask-result h3')).toHaveText(messages.ru.ask.urgentTitle);
});

test('T011 no unconfirmed price is shown as a price', async ({ page }) => {
  await open(page, 'en');
  await expect(page.locator('.service')).toHaveCount(12);
  const text = await page.locator('#explore, #plan').allInnerTexts();
  expect(text.join(' ')).not.toMatch(/[¥$€₽]\s?\d|\d+\s?(yuan|rmb|cny|usd)/i);
  for (const service of await page.locator('.service').all()) await expect(service).toContainText('PriceNot confirmed', { useInnerText: false });
});

test('T012 nothing claims a booking or a sent request', async ({ page }) => {
  for (const lang of LANGS) {
    await open(page, lang);
    await expect(page.locator('.not-sent')).toHaveText(messages[lang].handoff.notSent);
    await expect(page.locator('.handoff pre')).toContainText(/No request has been sent|未发送任何请求|Запрос не отправлен/);
    await expect(page.locator('.service').first()).not.toContainText(messages[lang].explore.confirmed, { useInnerText: true, ignoreCase: false });
  }
});

test('T013 the brief can be copied and downloaded', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 'en');
  const brief = await page.locator('.handoff pre').textContent();
  await page.getByRole('button', { name: 'Copy brief' }).click();
  await expect(page.locator('.notice')).toHaveText('Brief copied');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(brief);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download as text' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('isledesk-brief-zh.txt');
  expect((await readFile(await download.path(), 'utf8')).replace(/^﻿/, '')).toBe(brief);
});

test('the brief never contains text typed into the question box', async ({ page }) => {
  await open(page, 'en');
  await ask(page, 'en', 'My private note: diabetes');
  await expect(page.locator('.handoff pre')).not.toContainText('diabetes');
});

test('on a phone the answer to an example scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const lang of LANGS) {
    await open(page, lang);
    await page.locator('.examples button').first().click();
    await expect(page.locator('.ask-result h3')).toBeInViewport();
    expect(await layoutProblems(page), lang).toEqual([]);
    await page.locator('.examples button').last().click();
    await expect(page.locator('.urgent h3')).toBeInViewport();
    expect(await layoutProblems(page), lang).toEqual([]);
  }
});

test('switching language does not pull the page back to an earlier answer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'en');
  await page.locator('.examples button').first().click();
  await expect(page.locator('.ask-result h3')).toBeVisible();
  // The answer scrolls itself into view just after it appears. Let that finish,
  // or it could undo the jump to the top and fail this test for no good reason.
  await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 0));
  await switchTo(page, 'zh');
  await expect(page.locator('.ask-result h3')).toHaveText(messages.zh.intents.transportation.label);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('T014 and T016 no overflow or clipped text on small screens', async ({ page }) => {
  for (const width of [320, 375, 768]) {
    await page.setViewportSize({ width, height: 812 });
    for (const lang of LANGS) {
      await open(page, lang);
      expect(await layoutProblems(page), `${lang} at ${width}px`).toEqual([]);
    }
  }
});

test('T015 desktop layout holds in every language', async ({ page }) => {
  for (const width of [1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const lang of LANGS) {
      await open(page, lang);
      expect(await layoutProblems(page), `${lang} at ${width}px`).toEqual([]);
    }
  }
});

test('map labels do not cover each other', async ({ page }) => {
  for (const width of [320, 375, 1024, 1366]) {
    await page.setViewportSize({ width, height: 812 });
    for (const lang of LANGS) {
      await open(page, lang);
      const boxes = await page.locator('.marker-name').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          expect(overlap, `${lang} at ${width}px`).toBe(false);
        }
      }
    }
  }
});

test('T017 and T018 no console errors, failed requests or outside requests under /isledesk/', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  page.on('request', (r) => !/^(http:\/\/127\.0\.0\.1:4180\/isledesk\/|blob:|data:)/.test(r.url()) && problems.push(`outside: ${r.url()}`));
  for (const lang of LANGS) {
    await open(page, lang);
    await page.evaluate(() => document.fonts.ready);
  }
  expect(problems).toEqual([]);
});

test('T020 only the language setting is stored', async ({ page, context }) => {
  await open(page, 'en');
  await ask(page, 'en', 'I have a fever');
  await switchTo(page, 'ru');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({ 'isledesk.language': 'ru' });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect(await context.cookies()).toEqual([]);
  expect(new URL(page.url()).search).not.toContain('fever');
});

test('T021 core features work with the network off', async ({ page, context }) => {
  await open(page, 'en');
  await context.setOffline(true);
  await page.locator('.planner-form').getByText('5 days').click();
  await expect(page.locator('.day')).toHaveCount(5);
  await switchTo(page, 'zh');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.zh.hero.title);
  await ask(page, 'zh', '机场接机');
  await expect(page.locator('.ask-result [data-category]')).toHaveAttribute('data-category', 'transportation');
});

test('fact check reports both versions correctly', async ({ page }) => {
  await open(page, 'en');
  for (const name of Object.values(messages.en.check.cases)) {
    await page.locator('.check-controls').getByText(name).click();
    await page.locator('.check-controls').getByText('Changes a fact').click();
    await expect(page.locator('.verdict')).toHaveText('A fact changed');
    await page.locator('.check-controls').getByText('Keeps the facts').click();
    await expect(page.locator('.verdict')).toHaveText('All facts kept');
  }
});

test('category filter and map work, also by keyboard', async ({ page }) => {
  await open(page, 'en');
  await page.locator('#explore').getByText('Interpretation', { exact: true }).first().click();
  await expect(page.locator('.service')).toHaveCount(2);
  await page.getByRole('button', { name: 'Haikou' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.plan-head h3')).toContainText('Haikou');
  await page.locator('.planner-form input[name="days"]:checked').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.day')).toHaveCount(5);
});

for (const lang of LANGS) {
  test(`accessibility: no WCAG A or AA violations found by axe (${lang})`, async ({ page }) => {
    await open(page, lang);
    // Include the open form, an ordinary suggestion and the emergency message.
    await ask(page, lang, messages[lang].ask.examples[0]);
    const ordinary = await new AxeBuilder({ page }).include('#ask').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(ordinary.violations.map((v) => v.id)).toEqual([]);
    await ask(page, lang, messages[lang].ask.examples[6]);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}
