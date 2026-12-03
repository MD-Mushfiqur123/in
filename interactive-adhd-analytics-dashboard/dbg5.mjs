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
const info = await page.evaluate(async () => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  kpi.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise(r => setTimeout(r, 600));
  const r = kpi.getBoundingClientRect();
  const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  const at = document.elementFromPoint(cx, cy);
  return { cx, cy, at: at ? at.tagName + '|' + (at.className || '').toString().slice(0, 60) : null, same: at === kpi || kpi.contains(at), txt: kpi.textContent.trim().slice(0, 25) };
});
console.log(JSON.stringify(info));
await page.mouse.move(info.cx, info.cy, { steps: 4 });
await sleep(500);
await page.mouse.down();
await sleep(250);
console.log(await page.evaluate(() => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  return JSON.stringify({ active: kpi.matches(':active'), hover: kpi.matches(':hover'), transform: getComputedStyle(kpi).transform });
}));
await browser.close();
