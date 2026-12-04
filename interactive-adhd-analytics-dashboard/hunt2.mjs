import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(['PAGEERROR', String(e).slice(0, 300)]));
page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push([m.type().toUpperCase(), m.text().slice(0, 300)]); });
await page.goto('http://localhost:5174', { waitUntil: 'networkidle0', timeout: 90000 });
await sleep(3000);
const clickText = (t, exact = false) => page.evaluate((txt, ex) => {
  const el = [...document.querySelectorAll('button')].find(b => ex ? b.textContent.trim() === txt : b.textContent.trim().includes(txt));
  if (el) { el.click(); return true; } return false;
}, t, exact);
const report = (tag) => { if (errors.length) { console.log(tag + ': ' + JSON.stringify(errors)); errors.length = 0; } };
await clickText('Skip'); await sleep(500);
await clickText('Continue'); await sleep(500);
await clickText('Continue'); await sleep(500);
await clickText('Just looking'); await sleep(3500);
for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await sleep(250); }
report('ONBOARD');

/* Boosters one by one */
const boosters = [
  ['Body double', 'BODYDOUBLE'],
  ['Dump sprint', 'DUMP'],
  ['Spin', 'SHUFFLE'],
  ['Dopamine', 'DOPAMINE'],
  ['Transition', 'TRANSITION'],
  ['Freeze', 'FREEZE'],
];
for (const [name] of boosters) {
  await clickText('Today', true); await sleep(700);
  const ok = await clickText(name);
  await sleep(900);
  report('BOOSTER ' + name + (ok ? '' : ' [NOT FOUND]'));
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await sleep(250); }
  report('BOOSTER-CLOSE ' + name);
}

/* Triage modal */
await clickText('Triage'); await sleep(900);
report('TRIAGE OPEN');
await page.keyboard.press('Escape'); await sleep(300);

/* Coach modal: click a stuck item's coach */
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? '').toLowerCase().includes('coach') || x.textContent.includes('Stuck'));
  if (b) b.click();
});
await sleep(900);
report('COACH OPEN');
await page.keyboard.press('Escape'); await sleep(300);

/* Breathe */
await clickText('Breathe'); await sleep(1000);
report('BREATHE OPEN');
await page.keyboard.press('Escape'); await sleep(300);

/* Wind down */
await clickText('Wind down'); await sleep(1000);
report('WIND DOWN');
await page.keyboard.press('Escape'); await sleep(300);

/* Weekly review */
await clickText('Review'); await sleep(1000);
report('REVIEW OPEN');
await page.keyboard.press('Escape'); await sleep(300);

/* Command palette */
await page.keyboard.press('k'); await sleep(300); await page.keyboard.press('Meta'); await sleep(100);
await page.keyboard.down('Control'); await page.keyboard.press('k'); await page.keyboard.up('Control'); await sleep(900);
report('PALETTE');
await page.keyboard.press('Escape'); await sleep(300);

/* Habit tracker toggle + freeze */
await clickText('Today', true); await sleep(700);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? '').toLowerCase().includes('anchor') || (x.getAttribute('aria-label') ?? '').toLowerCase().includes('habit'));
  if (b) b.click();
});
await sleep(700);
report('HABIT TOGGLE');

/* Task list interactions: complete a goal */
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? '').toLowerCase().includes('complete') || (x.getAttribute('aria-label') ?? '').toLowerCase().includes('done'));
  if (b) b.click();
});
await sleep(900);
report('COMPLETE ITEM');

/* Add anchor via form */
await clickText('Health', true); await sleep(800);
report('HEALTH VIEW');
await clickText('Today', true); await sleep(500);

/* Calendar add for day */
await clickText('Calendar', true); await sleep(800);
await page.evaluate(() => {
  const cell = [...document.querySelectorAll('button')].find(x => /^\d+$/.test(x.textContent.trim()));
  if (cell) cell.click();
});
await sleep(700);
report('CALENDAR SELECT');

/* Dark mode toggle */
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => /dark mode|light mode/i.test(x.getAttribute('aria-label') ?? ''));
  if (b) b.click();
});
await sleep(800);
report('DARK TOGGLE');
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => /dark mode|light mode/i.test(x.getAttribute('aria-label') ?? ''));
  if (b) b.click();
});
await sleep(500);

/* Shop buy + equip */
await clickText('Pip & Badges', true); await sleep(1100);
await page.evaluate(() => {
  const buy = [...document.querySelectorAll('button')].find(x => /buy|unlock/i.test(x.textContent));
  if (buy) buy.click();
});
await sleep(800);
report('SHOP BUY');
await page.evaluate(() => {
  const eq = [...document.querySelectorAll('button')].find(x => /equip/i.test(x.textContent));
  if (eq) eq.click();
});
await sleep(600);
report('SHOP EQUIP');

/* Mobile viewport pass */
await page.setViewport({ width: 390, height: 844 });
for (const v of ['Today', 'Focus', 'Schedule', 'Calendar', 'Health', 'Analytics', 'Pip & Badges']) {
  await clickText(v, true); await sleep(1000);
  report('MOBILE ' + v);
}
await page.screenshot({ path: '/workspace/.vibe/screenshots/hunt-mobile.png' });

/* Dark + mobile focus modal */
await clickText('Today', true); await sleep(600);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => /dark mode|light mode/i.test(x.getAttribute('aria-label') ?? ''));
  if (b) b.click();
});
await sleep(500);
await clickText('Focus', true); await sleep(800);
await clickText('Start focus session'); await sleep(1200);
await page.screenshot({ path: '/workspace/.vibe/screenshots/hunt-dark-focus.png' });
report('DARK FOCUS MODAL');

console.log('FINAL ERRORS:', JSON.stringify(errors));
await browser.close();
console.log('DONE');
