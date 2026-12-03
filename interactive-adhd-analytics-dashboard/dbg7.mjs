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
const pos = await page.evaluate(async () => {
  const btn = [...document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.includes('Focus on one thing')) 
    || [...document.querySelectorAll('button')].find(b => b.offsetParent && b.className.includes('bg-[var(--accent)]'));
  btn.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise(r => setTimeout(r, 500));
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: btn.textContent.trim().slice(0, 25) };
});
await page.mouse.move(pos.x, pos.y, { steps: 4 });
await sleep(400);
await page.mouse.down();
await sleep(300);
const res = await page.evaluate(() => {
  const el = document.elementFromPoint && [...document.querySelectorAll('button')].find(b => b.matches(':active'));
  const target = [...document.querySelectorAll('button')].find(b => b.offsetParent && (b.textContent.includes('Focus on one thing') || b.className.includes('bg-[var(--accent)]')));
  return JSON.stringify({ activeBtn: el ? el.textContent.trim().slice(0, 20) : null, transform: el ? getComputedStyle(el).transform : (target ? getComputedStyle(target).transform : 'n/a') });
});
console.log('btn:', pos.txt, '| press result:', res);
await browser.close();
console.log('DONE');
