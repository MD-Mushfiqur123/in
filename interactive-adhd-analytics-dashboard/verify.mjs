import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const args = chromium.args.filter(a => !/reduced-motion/i.test(a));
const browser = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
await sleep(2500);
const clickByText = async (t) => page.evaluate((txt) => { const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(txt)); if (el) { el.click(); return true; } return false; }, t);
await clickByText('Continue'); await sleep(600);
await clickByText('Continue'); await sleep(600);
await clickByText('Just looking'); await sleep(2500);
for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await sleep(250); }

const hero = await page.evaluate(() => {
  const pill = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Lv.') && b.textContent.includes('Aurora'));
  return pill ? pill.textContent.trim() : null;
});
console.log('HERO PILL:', hero);

await clickByText('Pip & Badges');
await sleep(1500);
console.log('EVOLUTION:', await page.evaluate(() => {
  const card = [...document.querySelectorAll('section')].find(s => s.textContent.includes("Pip's hangar"));
  if (!card) return 'MISSING';
  const imgs = [...card.querySelectorAll('img')].map(i => ({ src: i.src.split('/').pop().slice(0, 14), gray: i.className.includes('grayscale') }));
  const flying = card.querySelector('.text-\\[10px\\]')?.textContent;
  return JSON.stringify({ tiers: imgs.length, imgs, nowFlying: card.textContent.includes('Now flying:') ? card.textContent.match(/Now flying: ([A-Za-z .I]+)/)?.[1] : null, flyingBadge: flying });
}));
await page.screenshot({ path: '/tmp/shots5/evolution.png', fullPage: false });

await clickByText('Analytics');
await sleep(1500);
console.log('TIMELens:', await page.evaluate(() => {
  const card = [...document.querySelectorAll('section')].find(s => s.textContent.includes('The time lens'));
  if (!card) return 'MISSING';
  return JSON.stringify({ msg: card.textContent.match(/[^.]*(?:longer|calibrated|faster|focus timer)[^.]*\./)?.[0]?.trim().slice(0, 120), rows: card.querySelectorAll('li').length, hasPill: /your guess/.test(card.textContent) });
}));
console.log('FOOTER IMPORT:', await page.evaluate(() => {
  const labels = [...document.querySelectorAll('label')].filter(l => l.textContent.includes('Import backup'));
  return labels.length && labels[0].querySelector('input[type=file]') ? 'OK' : 'MISSING';
}));
await browser.close();
console.log('DONE');
