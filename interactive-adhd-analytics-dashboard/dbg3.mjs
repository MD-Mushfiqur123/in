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
for (let i = 0; i < 10; i++) { await page.keyboard.press('Escape'); await sleep(250); }
const state = await page.evaluate(async () => {
  const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
  if (!kpi) return { err: 'no kpi' };
  kpi.scrollIntoView({ block: 'center', behavior: 'instant' });
  await new Promise(r => setTimeout(r, 600));
  const r = kpi.getBoundingClientRect();
  return { rect: { x: r.x, y: r.y, w: r.width, h: r.height }, scrollY: window.scrollY };
});
console.log('state', JSON.stringify(state));
if (!state.err) {
  await page.mouse.move(state.rect.x + state.rect.w / 2, state.rect.y + state.rect.h / 2);
  await sleep(500);
  console.log(await page.evaluate(() => {
    const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
    const cs = getComputedStyle(kpi);
    return JSON.stringify({ hover: kpi.matches(':hover'), transform: cs.transform, shadow: cs.boxShadow.slice(0, 55) });
  }));
  await page.mouse.down();
  await sleep(200);
  console.log('active:', await page.evaluate(() => {
    const kpi = [...document.querySelectorAll('button.card-interactive')].find(b => b.offsetParent);
    return getComputedStyle(kpi).transform;
  }));
  await page.mouse.up();
}
await browser.close();
