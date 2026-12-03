import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const args = chromium.args.filter(a => !/reduced-motion/i.test(a));
const browser = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
const client = await page.createCDPSession();
await client.send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] });
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await sleep(2500);
const clickByText = async (t) => page.evaluate((txt) => { const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(txt)); if (el) { el.click(); return true; } return false; }, t);
await clickByText('Continue'); await sleep(600);
await clickByText('Continue'); await sleep(600);
await clickByText('Just looking'); await sleep(2500);
for (let i = 0; i < 8; i++) { await page.keyboard.press('Escape'); await sleep(250); }
const kpi = await page.$('button.card-interactive');
const box = await kpi.boundingBox();
await page.evaluate((y) => window.scrollTo(0, y - 300), box.y);
await sleep(400);
const b2 = await kpi.boundingBox();
console.log('kpi box', JSON.stringify(b2));
await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2);
await sleep(500);
console.log(await page.evaluate(() => {
  const el = document.elementFromPoint(720, 450);
  const kpi = document.querySelector('button.card-interactive');
  return JSON.stringify({
    atPoint: el ? el.tagName + '.' + (el.className || '').toString().slice(0, 50) : null,
    kpiHover: kpi.matches(':hover'),
    anyHover: [...document.querySelectorAll(':hover')].map(e => e.tagName + '.' + (e.className || '').toString().slice(0, 30)).slice(0, 6),
    transform: getComputedStyle(kpi).transform,
  });
}));
await browser.close();
