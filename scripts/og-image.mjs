// Draws public/og.png, the picture shown when someone shares the page.
// Run `npm run build` first. The words come from the interface itself.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const PORT = '4182';
const words = await Promise.all(['zh', 'en', 'ru'].map(async (lang) => {
  const { planner, reply } = JSON.parse(await readFile(`src/locales/${lang}.json`, 'utf8'));
  return { lang, label: planner.needNames.transfer, answer: reply.statuses.available };
}));

const server = spawn(process.execPath, ['scripts/serve-subpath.mjs'], { env: { ...process.env, PORT } });
await new Promise((ready) => server.stdout.once('data', ready));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://127.0.0.1:${PORT}/isledesk/?lang=en`);
  await page.locator('.land').waitFor();
  await page.evaluate((rows) => {
    const map = document.querySelector('.map svg').outerHTML;
    document.body.innerHTML = `
      <style>
        body { width: 1200px; height: 630px; overflow: hidden; background: var(--primary); color: #fff; }
        .art { position: absolute; left: 640px; top: -20px; width: 760px; }
        .art svg { overflow: visible; }
        .copy { position: absolute; left: 72px; top: 64px; width: 660px; }
        .name { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 650; }
        .copy h1 { margin: 44px 0 40px; font-size: 62px; line-height: 1.1; letter-spacing: -0.025em; }
        .rows { width: 560px; border-radius: 14px; background: #fff; color: var(--text); padding: 8px 28px; }
        .rows p { display: flex; justify-content: space-between; padding: 13px 0; font-size: 26px; }
        .rows p + p { border-top: 1px solid var(--line); }
        .rows strong { color: var(--secondary); font-weight: 650; }
      </style>
      <div class="art">${map}</div>
      <div class="copy">
        <div class="name"><img src="./logo.svg" width="52" height="52" alt="">IsleDesk</div>
        <h1>One trip link,<br>read in three languages</h1>
        <div class="rows">${rows.map((r) => `<p lang="${r.lang}"><span>${r.label}</span><strong>${r.answer}</strong></p>`).join('')}</div>
      </div>`;
  }, words);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'public/og.png' });
} finally {
  await browser.close();
  server.kill();
}
console.log('Saved to public/og.png');
