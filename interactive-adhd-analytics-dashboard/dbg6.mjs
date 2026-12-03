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
for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await sleep(250); }
const overlayBtns = await page.evaluate(() => [...document.querySelectorAll('div.fixed button')].map(b => b.textContent.trim().slice(0, 30)));
console.log('overlay buttons:', JSON.stringify(overlayBtns));
for (const t of ['Level up', 'Keep flying', 'Nice', 'Close', 'Done', 'Later', 'Skip']) { if (await clickByText(t)) { console.log('clicked', t); await sleep(700); } }
for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await sleep(250); }
console.log('overlay still open:', await page.evaluate(() => !!document.querySelector('div.fixed.inset-0')));
const info = await page.evaluate(async () => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  kpi.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise(r => setTimeout(r, 600));
  const r = kpi.getBoundingClientRect();
  return { cx: r.x + r.width / 2, cy: r.y + r.height / 2 };
});
await page.mouse.move(info.cx, info.cy, { steps: 4 });
await sleep(500);
await page.mouse.down();
await sleep(250);
console.log('PRESS:', await page.evaluate(() => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  return getComputedStyle(kpi).transform;
}));
await page.mouse.up();
await sleep(400);
const style = await page.evaluate(() => {
  const s = document.createElement('style');
  s.textContent = '.card-interactive:hover{transform:translateY(-2px)!important;box-shadow:0 14px 30px -18px rgba(15,36,64,.5)!important}';
  document.head.appendChild(s);
});
await page.mouse.move(info.cx + 2, info.cy + 2, { steps: 2 });
await sleep(450);
console.log('HOVER:', await page.evaluate(() => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  const cs = getComputedStyle(kpi);
  return cs.transform + ' | ' + cs.boxShadow.slice(0, 45);
}));
await page.screenshot({ path: '/tmp/shots5/final-hover.png' });
await browser.close();
console.log('DONE');
