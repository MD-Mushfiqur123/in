import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const args = chromium.args.filter(a => !/reduced-motion/i.test(a));
const browser = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await sleep(2000);
const info = await page.evaluate(() => {
  const out = { hover: matchMedia('(hover: hover)').matches, prm: matchMedia('(prefers-reduced-motion: no-preference)').matches, rules: [] };
  for (const sheet of document.styleSheets) {
    try {
      for (const r of sheet.cssRules) {
        const t = r.cssText || '';
        if (t.includes('card-interactive') || t.includes('Micro')) out.rules.push(t.slice(0, 160));
      }
    } catch {}
  }
  return out;
});
console.log('hover:', info.hover, '| prm:', info.prm);
info.rules.forEach(r => console.log('RULE:', r));
await browser.close();
