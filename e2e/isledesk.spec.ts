import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { messages } from '../src/locales';
import { internalMessages } from '../src/locales/internal';
import { DAYS, LANGS, type Lang, type TripRequest } from '../src/types';
import { generateItinerary } from '../src/utils/itinerary';
import { encodeTrip } from '../src/utils/tripLink';

const HTML_LANG = { zh: 'zh-CN', en: 'en', ru: 'ru' };
const OWN_NAMES = { zh: '中文', en: 'English', ru: 'Русский' };

async function open(page: Page, lang: Lang) {
  await page.goto(`./?lang=${lang}`);
  await expect(page.locator('.days')).toBeVisible();
}

const TRIP: TripRequest = {
  days: 7, serviceLanguage: 'ru', region: 'wanning', preferences: [], pace: 'standard', interpretation: true, transfer: true,
  startDate: '2027-01-15', adults: 2, children: 1, swaps: {},
};
/** The longest request and reply: a week, every service, every answer and a price. */
const requestHash = encodeTrip({ request: TRIP, itinerary: generateItinerary(TRIP), back: 'ru', answers: null, sample: false });
const replyHash = encodeTrip({
  request: TRIP, itinerary: generateItinerary(TRIP), back: 'ru', sample: false,
  answers: {
    items: { accommodation: 'available', transfer: 'available', interpreter: 'checking', bookings: 'unavailable', openingHours: 'unavailable' },
    pickupTime: '14:30', quote: { amount: 9_999_999, kind: 'estimate', includesTransfer: false }, answeredOn: '2026-12-23',
  },
});
async function openTrip(page: Page, lang: Lang, hash: string) {
  // A blank page first, so that a new "#" loads the page like a link from a messenger does.
  await page.goto('about:blank');
  await page.goto(`./?lang=${lang}#${hash}`);
  await expect(page.locator('.trip-head h1')).toBeVisible();
}
const pick = (page: Page, name: string, index: number) => page.locator(`.pill:has(input[name="${name}"])`).nth(index).click();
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
  await form.locator('input[type=date]').fill('2027-01-15');
  await form.getByRole('button', { name: 'More: Children' }).click();
  await page.locator('.day').nth(2).locator('select').nth(2).selectOption('opera');
  const state = () => form.locator('input, output').evaluateAll((els) => els.map((e) => (e instanceof HTMLInputElement ? [e.checked, e.type === 'date' && e.value] : e.textContent)));
  const before = await state();
  for (const lang of ['ru', 'zh', 'en'] as const) {
    await switchTo(page, lang);
    await expect(page.locator('html')).toHaveAttribute('lang', HTML_LANG[lang]);
    expect(await state()).toEqual(before);
    await expect(page.locator('.day')).toHaveCount(7);
    await expect(page.locator('.plan-head h3')).toContainText(messages[lang].regions.sanya);
    await expect(page.locator('.day').nth(2)).toContainText(messages[lang].activities.opera);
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

test('T010 the seven examples work in every language and follow a language switch', async ({ page }) => {
  const expected = ['transportation', 'accommodation', 'translation', 'itinerary', 'medical', 'human', 'urgent'] as const;
  for (const lang of LANGS) {
    await open(page, lang);
    await expect(page.locator('.emergency')).toHaveText(messages[lang].ask.emergency);
    const buttons = page.locator('.examples button');
    await expect(buttons).toHaveCount(7);
    for (const [i, category] of expected.entries()) {
      await buttons.nth(i).click();
      const result = page.locator('.ask-result');
      await expect(result.locator('[data-category]')).toHaveAttribute('data-category', category);
      await expect(result).toContainText('120');
      await expect(result).toContainText(category === 'urgent' ? messages[lang].ask.urgentNext : messages[lang].intents[category].next);
    }
  }
  await switchTo(page, 'en');
  await expect(page.locator('.ask-result h3')).toHaveText(messages.en.ask.urgentTitle);
  await switchTo(page, 'ru');
  await expect(page.locator('.ask-result h3')).toHaveText(messages.ru.ask.urgentTitle);
});

test('the public build accepts choices, a date, a time and a number, but no free text', async ({ page, request }) => {
  const freeText = page.locator('textarea, input:not([type=radio]):not([type=checkbox]):not([type=date]):not([type=time]):not([type=number]), [contenteditable]');
  for (const lang of LANGS) {
    await open(page, lang);
    await expect(freeText).toHaveCount(0);
    for (const hash of [requestHash, replyHash]) {
      await openTrip(page, lang, hash);
      await expect(freeText).toHaveCount(0);
    }
  }
  await open(page, 'en');
  // Check the shipped code as well, so nothing is merely hidden.
  const script = await page.locator('script[src]').getAttribute('src');
  const code = await (await request.get(new URL(script!, page.url()).href)).text();
  expect(code).toContain(messages.en.ask.examplesLabel);
  expect(code).not.toContain('question-note');
  for (const { label } of Object.values(internalMessages)) expect(code).not.toContain(label);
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
  await page.locator('.handoff summary').click();
  const brief = await page.locator('.handoff pre').textContent();
  await page.getByRole('button', { name: 'Copy brief' }).click();
  await expect(page.locator('.handoff details .notice')).toHaveText('Brief copied');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(brief);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download as text' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('isledesk-brief-zh.txt');
  expect((await readFile(await download.path(), 'utf8')).replace(/^﻿/, '')).toBe(brief);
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

test('T016 layout also holds before the web font has loaded', async ({ page }) => {
  // Found in production on a slow network: in the wider fallback font, long
  // Russian words pushed the 320px hero off the screen. Never load the font here.
  await page.route('**/*.woff2', (route) => route.abort());
  for (const width of [320, 360, 375, 414, 768, 1024]) {
    await page.setViewportSize({ width, height: 812 });
    for (const lang of LANGS) {
      await open(page, lang);
      expect(await layoutProblems(page), `${lang} at ${width}px without the web font`).toEqual([]);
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
  await page.locator('.examples button').nth(4).click();
  await expect(page.locator('.ask-result h3')).toBeVisible();
  await switchTo(page, 'ru');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({ 'isledesk.language': 'ru' });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect(await context.cookies()).toEqual([]);
});

test('T021 core features work with the network off', async ({ page, context }) => {
  await open(page, 'en');
  await context.setOffline(true);
  await page.locator('.planner-form').getByText('5 days').click();
  await expect(page.locator('.day')).toHaveCount(5);
  await switchTo(page, 'zh');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.zh.hero.title);
  await page.locator('.examples button').first().click();
  await expect(page.locator('.ask-result [data-category]')).toHaveAttribute('data-category', 'transportation');
});

test('fact check reports both versions correctly', async ({ page }) => {
  await open(page, 'en');
  for (const name of Object.values(messages.en.check.cases)) {
    await page.locator('.check-controls').getByText(name).click();
    await page.locator('.check-controls').getByText('Changes a fact').click();
    await expect(page.locator('.verdict')).toHaveText('A fact changed');
    await page.locator('.check-controls').getByText('Keeps the facts').click();
    await expect(page.locator('.verdict')).toHaveText('No predefined differences detected. Review manually.');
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
    // Include an ordinary suggestion and the emergency message.
    await page.locator('.examples button').first().click();
    await expect(page.locator('.ask-result .caution')).toBeVisible();
    const ordinary = await new AxeBuilder({ page }).include('#ask').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(ordinary.violations.map((v) => v.id)).toEqual([]);
    await page.locator('.examples button').last().click();
    await expect(page.locator('.urgent')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('a trip goes out in Russian, is answered in Chinese and comes back in Russian', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  const { ru, zh } = messages;

  await open(page, 'ru');
  await page.locator('input[type=date]').fill('2027-01-15');
  await page.locator('.day').nth(1).locator('select').nth(1).selectOption('cooking');
  await page.getByRole('button', { name: ru.handoff.copyLink }).click();
  await expect(page.locator('.handoff > .notice')).toHaveText(ru.handoff.linkCopied);
  const request = await clipboard();
  expect(new URL(request).search).toBe('?lang=zh');

  await page.goto(request);
  await expect(page.locator('.trip-kind')).toHaveText(zh.reply.requestLabel);
  await expect(page.locator('.facts')).toContainText('2027年1月15日至1月17日');
  await expect(page.locator('.day').nth(1)).toContainText(zh.activities.cooking);
  // Nothing is chosen for the coordinator, and an empty reply cannot be sent.
  await expect(page.locator('.reply-form input:checked')).toHaveCount(0);
  await page.getByRole('button', { name: zh.reply.copyReply }).click();
  await expect(page.locator('.reply-form .notice')).toHaveText(zh.reply.replyEmpty);

  await pick(page, 'reply-accommodation', 0);
  await pick(page, 'reply-transfer', 0);
  await page.locator('input[type=time]').fill('14:30');
  await pick(page, 'reply-interpreter', 2);
  await pick(page, 'reply-bookings', 1);
  await page.locator('input[name=amount]').fill('5200');
  await page.getByRole('button', { name: zh.reply.copyReply }).click();
  await expect(page.locator('.reply-form .notice')).toHaveText(zh.reply.quoteIncomplete);
  await pick(page, 'quoteKind', 0);
  await pick(page, 'quoteTransfer', 1);
  await page.getByRole('button', { name: zh.reply.copyReply }).click();
  await expect(page.locator('.reply-form .notice')).toHaveText(zh.reply.replyCopied);
  const reply = await clipboard();
  expect(new URL(reply).search).toBe('?lang=ru');

  await page.goto(reply);
  await expect(page.locator('.trip-kind')).toHaveText(ru.reply.replyLabel);
  const answer = (label: string) => page.locator('.answer').filter({ hasText: label });
  await expect(answer(ru.reply.items.accommodation)).toContainText(ru.reply.statuses.available);
  await expect(answer(ru.reply.items.transfer)).toContainText('14:30');
  await expect(answer(ru.reply.items.interpreter)).toContainText(ru.reply.statuses.checking);
  await expect(answer(ru.reply.items.bookings)).toContainText(ru.reply.statuses.unavailable);
  const price = page.locator('.answer').filter({ has: page.locator('.amount') });
  await expect(price).toContainText(/5\s200/);
  await expect(price).toContainText(ru.reply.estimateNote);
  await expect(price).toContainText(ru.reply.withoutTransfer);
  await expect(page.locator('.answer').last()).toContainText(ru.reply.askProfessional);
  await expect(page.locator('.trip .not-sent')).toHaveText(ru.reply.notBooking);
  await expect(page.locator('.day').nth(1)).toContainText(`${ru.planner.needNames.booking}: ${ru.reply.statuses.unavailable}`);
  // The page itself has no Chinese left except the language switch.
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Script=Han}/u);
});

test('a transfer that is not possible leaves no pickup time or transfer price behind', async ({ page }) => {
  await openTrip(page, 'en', requestHash);
  await pick(page, 'reply-transfer', 0);
  await page.locator('input[type=time]').fill('14:30');
  await page.locator('input[name=amount]').fill('800');
  await pick(page, 'quoteKind', 1);
  await pick(page, 'quoteTransfer', 0);
  await pick(page, 'reply-transfer', 1);
  await expect(page.locator('input[type=time], input[name=quoteTransfer]')).toHaveCount(0);
  const reply = await page.getByRole('link', { name: messages.en.reply.openReply }).getAttribute('href');
  expect(reply).not.toContain('pickup');
  expect(reply).toContain('quote=800-final-without');
  await page.goto(reply!);
  await expect(page.locator('.answers')).toBeVisible();
});

test('a price must be a whole number in range', async ({ page }) => {
  await openTrip(page, 'en', requestHash);
  await pick(page, 'reply-accommodation', 0);
  for (const bad of ['0', '-5', '12.5', '10000000']) {
    await page.locator('input[name=amount]').fill(bad);
    await page.getByRole('button', { name: messages.en.reply.copyReply }).click();
    await expect(page.locator('.reply-form .notice')).toHaveText(messages.en.reply.quoteInvalid);
    await expect(page.locator('input[name=amount]')).toBeFocused();
  }
});

test('trip details never reach the server', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(`${r.url()} ${r.headers().referer ?? ''} ${r.postData() ?? ''}`));
  await openTrip(page, 'en', replyHash);
  await page.evaluate(() => document.fonts.ready);
  expect(requests.length).toBeGreaterThan(2);
  for (const r of requests) expect(r).not.toMatch(/trip=|wanning|2027/);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test('a trip page keeps its trip when the language changes or the skip link is used', async ({ page }) => {
  await openTrip(page, 'ru', replyHash);
  await page.keyboard.press('Tab');
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await switchTo(page, 'en');
  await expect(page.locator('.trip-kind')).toHaveText(messages.en.reply.replyLabel);
  await expect(page.locator('.day')).toHaveCount(7);
});

test('a reply can be turned back into an editable plan, and Back returns to it', async ({ page }) => {
  await openTrip(page, 'en', replyHash);
  await page.getByRole('button', { name: messages.en.reply.editPlan }).click();
  await expect(page.locator('.plan-head h3')).toHaveText('7 days in Wanning');
  await expect(page.locator('input[type=date]')).toHaveValue('2027-01-15');
  await expect(page.locator('#plan')).toBeInViewport();
  expect(new URL(page.url()).hash).toBe('#plan');
  await page.goBack();
  await expect(page.locator('.answers')).toBeVisible();
});

test('damaged links say so and still offer the planner', async ({ page }) => {
  for (const lang of LANGS) {
    await page.goto('about:blank');
    await page.goto(`./?lang=${lang}#${requestHash.slice(0, 60)}`);
    await expect(page.getByRole('alert')).toContainText(messages[lang].reply.damagedTitle);
    await expect(page.locator('.days')).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
  }
});

test('the sample reply is marked as invented', async ({ page }) => {
  for (const lang of LANGS) {
    await open(page, lang);
    await page.getByRole('link', { name: messages[lang].hero.example }).click();
    await expect(page.locator('.sample')).toHaveText(messages[lang].reply.sample);
    await expect(page.locator('.answer strong').filter({ hasText: messages[lang].reply.noAnswer })).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }
});

test('single activities can be swapped, without repeats, and restored', async ({ page }) => {
  await open(page, 'en');
  const slot = page.locator('.day').nth(1).locator('select').first();
  await expect(slot).toHaveAccessibleName('Change activity: Day 2, Morning');
  await expect(slot).toHaveValue('taichi');
  await slot.selectOption('birdwatching');
  await expect(page.locator('.day').nth(1)).toContainText(messages.en.activities.birdwatching);
  await expect(page.locator('.day').nth(2).locator('select').first().locator('option[value=birdwatching]')).toHaveCount(0);
  // Arrival, check-in, packing and departure stay fixed.
  await expect(page.locator('.day').first().locator('select')).toHaveCount(1);
  await page.getByRole('button', { name: messages.en.planner.reset }).click();
  await expect(slot).toHaveValue('taichi');
  await expect(page.getByRole('button', { name: messages.en.planner.reset })).toHaveCount(0);
});

test('typing a date by keyboard is not interrupted', async ({ page }) => {
  await open(page, 'en');
  const date = page.locator('input[type=date]');
  await date.focus();
  // The order of the parts follows the browser's own language: month first, or year first.
  await date.pressSequentially('01152027');
  if ((await date.inputValue()) !== '2027-01-15') {
    await date.fill('');
    await date.blur();
    await date.focus();
    await date.pressSequentially('2027');
    await page.keyboard.press('ArrowRight');
    await date.pressSequentially('0115');
  }
  await expect(date).toHaveValue('2027-01-15');
  await expect(page.locator('.plan-head p').first()).toContainText('2027');
  await date.fill('');
  await expect(page.locator('.day-date')).toHaveCount(0);
});

test('the number of travelers stays within its limits', async ({ page }) => {
  await open(page, 'en');
  const fewer = page.getByRole('button', { name: 'Fewer: Adults' });
  // "force" because Playwright would wait for a button marked as disabled.
  for (let i = 0; i < 4; i++) await fewer.click({ force: true });
  await expect(page.locator('.stepper output').first()).toHaveText('1');
  await expect(fewer).toHaveAttribute('aria-disabled', 'true');
  await expect(fewer).toBeFocused();
  const more = page.getByRole('button', { name: 'More: Children' });
  for (let i = 0; i < 8; i++) await more.click({ force: true });
  await expect(page.locator('.plan-head p').first()).toHaveText('1 adult, 6 children');
});

for (const [name, hash] of [['request', requestHash], ['reply', replyHash]] as const) {
  for (const blocked of [false, true]) {
    test(`${name} pages fit every width ${blocked ? 'before' : 'after'} the web font has loaded`, async ({ page }) => {
      if (blocked) await page.route('**/*.woff2', (route) => route.abort());
      for (const width of [320, 375, 768, 1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: 812 });
        for (const lang of LANGS) {
          await openTrip(page, lang, hash);
          if (name === 'request') {
            await pick(page, 'reply-transfer', 0);
            await page.locator('input[name=amount]').fill('5200');
          }
          expect(await layoutProblems(page), `${lang} at ${width}px${blocked ? ' without the web font' : ''}`).toEqual([]);
        }
      }
    });
  }
}

test('trip pages work with the network off', async ({ page, context }) => {
  await open(page, 'en');
  await context.setOffline(true);
  await page.evaluate((hash) => { window.location.hash = hash; }, replyHash);
  await expect(page.locator('.answers')).toBeVisible();
  await expect(page.locator('.amount')).toHaveText('CN¥9,999,999');
});

test('printing leaves only the plan and the answers', async ({ page }) => {
  await open(page, 'en');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.days')).toBeVisible();
  await expect(page.locator('.pending')).toBeVisible();
  for (const hidden of ['.header', '.hero', '.planner-form', '.handoff', '#explore', '#ask', '#faq', '#check', '.footer', '.plan-actions']) {
    await expect(page.locator(hidden)).toBeHidden();
  }
  await openTrip(page, 'en', replyHash);
  await expect(page.locator('.answers')).toBeVisible();
  await expect(page.locator('.trip .not-sent')).toBeVisible();
  await expect(page.getByRole('button', { name: messages.en.reply.editPlan })).toBeHidden();
});

for (const lang of LANGS) {
  test(`accessibility: trip pages have no WCAG A or AA violations found by axe (${lang})`, async ({ page }) => {
    for (const hash of [requestHash, replyHash, encodeTrip({ request: TRIP, itinerary: generateItinerary(TRIP), back: lang, answers: { items: {}, pickupTime: null, quote: null, answeredOn: '2026-12-23' }, sample: true })]) {
      await openTrip(page, lang, hash);
      if (hash === requestHash) {
        await pick(page, 'reply-transfer', 0);
        await page.locator('input[name=amount]').fill('5200');
      }
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    }
  });
}

test('the link preview image exists', async ({ page, request }) => {
  await open(page, 'en');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://waynendo1.github.io/isledesk/og.png');
  const local = await request.get('./og.png');
  expect(local.status()).toBe(200);
  expect(local.headers()['content-type']).toBe('image/png');
});
