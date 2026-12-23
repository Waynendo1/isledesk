// Captures README images from the real build. Run `npm run build` first.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const PORT = '4181';
const url = `http://127.0.0.1:${PORT}/isledesk/`;
const out = 'docs/screenshots';
// Keeps the sticky header out of section images.
const style = '.header { position: static; }';
await mkdir(out, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve-subpath.mjs'], { env: { ...process.env, PORT } });
await new Promise((ready) => server.stdout.once('data', ready));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });

try {
  for (const lang of ['en', 'zh', 'ru']) {
    const desktop = await browser.newPage({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce' });
    await desktop.goto(`${url}?lang=${lang}`);
    await desktop.locator('.days').waitFor();
    await desktop.evaluate(() => document.fonts.ready);
    await desktop.screenshot({ path: `${out}/home-${lang}.png` });
    await desktop.locator('#plan').screenshot({ path: `${out}/planner-${lang}.png`, style });
    await desktop.locator('#check').screenshot({ path: `${out}/fact-check-${lang}.png`, style });
    await desktop.locator('.examples button').last().click();
    await desktop.locator('.urgent').waitFor();
    await desktop.locator('#ask').screenshot({ path: `${out}/questions-${lang}.png`, style });
    if (process.argv.includes('--full')) await desktop.screenshot({ path: `test-results/full-${lang}.png`, fullPage: true });
    await desktop.locator('.hero .button-line').click();
    await desktop.locator('.answers').waitFor();
    await desktop.setViewportSize({ width: 1366, height: 1152 });
    await desktop.screenshot({ path: `${out}/reply-${lang}.png` });
    await desktop.close();

    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await phone.goto(`${url}?lang=${lang}`);
    await phone.locator('.days').waitFor();
    await phone.evaluate(() => document.fonts.ready);
    await phone.screenshot({ path: `${out}/mobile-${lang}.png` });
    if (process.argv.includes('--full')) await phone.screenshot({ path: `test-results/full-mobile-${lang}.png`, fullPage: true, scale: 'css' });
    await phone.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(`Saved to ${out}`);
