import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const args = chromium.args.filter(a => !/reduced-motion/i.test(a));
const browser = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await sleep(2500);
const pos = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent); b.scrollIntoView({ block: 'center' }); const rc = b.getBoundingClientRect(); return { x: rc.x + rc.width / 2, y: rc.y + rc.height / 2, txt: b.textContent.trim().slice(0, 20) }; });
await sleep(600);
await page.mouse.move(pos.x, pos.y, { steps: 5 });
await sleep(800);
console.log(await page.evaluate(() => {
  const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  const hovered = [...document.querySelectorAll(':hover')].map(e => e.tagName).join(',');
  const b = [...document.querySelectorAll('button')].find(b => b.offsetParent);
  return JSON.stringify({ atCenter: el?.tagName, hovered, btnHover: b.matches(':hover') });
}));
await browser.close();
