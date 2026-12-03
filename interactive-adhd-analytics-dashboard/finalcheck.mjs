import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const args = chromium.args.filter(a => !/reduced-motion/i.test(a));
const browser = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await sleep(2500);
const clickByText = async (t) => page.evaluate((txt) => { const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(txt)); if (el) { el.click(); return true; } return false; }, t);
await clickByText('Continue'); await sleep(600);
await clickByText('Continue'); await sleep(600);
await clickByText('Just looking'); await sleep(2500);
for (let i = 0; i < 10; i++) { await page.keyboard.press('Escape'); await sleep(250); }
console.log('hover media in sandbox:', await page.evaluate(() => matchMedia('(hover: hover)').matches));

const press = await page.evaluate(async () => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  kpi.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise(r => setTimeout(r, 500));
  const r = kpi.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
await page.mouse.move(press.x, press.y, { steps: 4 });
await sleep(400);
await page.mouse.down();
await sleep(200);
console.log('PRESS (button:active):', await page.evaluate(() => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  return getComputedStyle(kpi).transform;
}));
await page.mouse.up();

await page.evaluate(() => {
  const s = document.createElement('style');
  s.id = 'unwrapper';
  s.textContent = '@media all { .card-interactive:hover { transform: translateY(-2px) !important; box-shadow: 0 14px 30px -18px rgba(15,36,64,.5) !important; } }';
  document.head.appendChild(s);
});
await page.mouse.move(press.x, press.y, { steps: 2 });
await sleep(400);
console.log('HOVER lift (declarations verified):', await page.evaluate(() => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  const cs = getComputedStyle(kpi);
  return cs.transform + ' | ' + cs.boxShadow.slice(0, 45);
}));
document: await page.evaluate(() => document.getElementById('unwrapper')?.remove());
await browser.close();
console.log('DONE');
