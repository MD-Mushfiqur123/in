import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(['PAGEERROR', String(e).slice(0, 220)]));
page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push([m.type().toUpperCase(), m.text().slice(0, 220)]); });
await page.goto('http://localhost:5174', { waitUntil: 'networkidle0', timeout: 90000 });
await sleep(3000);
const clickText = (t, exact = false) => page.evaluate((txt, ex) => {
  const el = [...document.querySelectorAll('button')].find(b => ex ? b.textContent.trim() === txt : b.textContent.trim().includes(txt));
  if (el) { el.click(); return true; } return false;
}, t, exact);
await clickText('Skip'); await sleep(500);
await clickText('Continue'); await sleep(500);
await clickText('Continue'); await sleep(500);
await clickText('Just looking'); await sleep(3500);
for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await sleep(250); }
console.log('--- after onboarding ---'); console.log(JSON.stringify(errors)); errors.length = 0;

for (const v of ['Today', 'Focus', 'Schedule', 'Calendar', 'Health', 'Analytics', 'Pip & Badges', 'Guide']) {
  await clickText(v, true); await sleep(1200);
  console.log('VIEW ' + v + ': ' + JSON.stringify(errors)); errors.length = 0;
}

await clickText('Today', true); await sleep(900);
const addGoal = async (title) => {
  await page.evaluate((t) => {
    const input = document.getElementById('capture-input');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, t);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }, title);
  await sleep(700);
};
await addGoal('Write the launch post');
await addGoal('Email Sam tomorrow 10m #work');
await addGoal('Park a random thought');
console.log('--- after capture x3 ---'); console.log(JSON.stringify(errors)); errors.length = 0;

await clickText('Focus', true); await sleep(1100);
await clickText('Start focus session'); await sleep(1200);
console.log('--- focus modal open ---'); console.log(JSON.stringify(errors)); errors.length = 0;
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Start')?.click(); });
await sleep(1500);
console.log('--- focus running ---'); console.log(JSON.stringify(errors)); errors.length = 0;
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? '') === 'Zen mode')?.click(); });
await sleep(700);
await page.keyboard.press('Escape'); await sleep(500);
await page.keyboard.press('Escape'); await sleep(500);
console.log('--- zen in/out ---'); console.log(JSON.stringify(errors)); errors.length = 0;

await clickText('Health', true); await sleep(900);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => /water/i.test(x.getAttribute('aria-label') ?? '') || x.textContent.includes('+1'))?.click(); });
await sleep(700);
await clickText('Analytics', true); await sleep(1100);
await clickText('Weekly report'); await sleep(1400);
console.log('--- weekly report ---'); console.log(JSON.stringify(errors)); errors.length = 0;
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? '').includes('Close report'))?.click(); });
await sleep(400);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => /pip ai/i.test(x.getAttribute('aria-label') ?? ''))?.click(); });
await sleep(1200);
console.log('--- pip ai open ---'); console.log(JSON.stringify(errors)); errors.length = 0;
await page.keyboard.press('Escape'); await sleep(400);
await clickText('Pip & Badges', true); await sleep(1300);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.includes('Streak'))?.click(); });
await sleep(1500);
console.log('--- share card gen ---'); console.log(JSON.stringify(errors)); errors.length = 0;

await clickText('Today', true); await sleep(800);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => /settings/i.test(x.getAttribute('aria-label') ?? ''))?.click(); });
await sleep(900);
await clickText('Just looking'); await sleep(300);
await page.evaluate(() => { [...document.querySelectorAll('aside button')].find(x => x.textContent.trim() === 'বাংলা')?.click(); });
await sleep(800);
await page.evaluate(() => { [...document.querySelectorAll('aside button')].find(x => x.textContent.trim() === 'English')?.click(); });
await sleep(500);
await page.keyboard.press('Escape'); await sleep(400);
console.log('--- settings lang toggles ---'); console.log(JSON.stringify(errors)); errors.length = 0;

console.log('TOTAL UNIQUE ERRORS:', JSON.stringify(errors));
await browser.close();
console.log('DONE');
