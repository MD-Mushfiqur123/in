import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(['PAGEERROR', String(e).slice(0, 200)]));
page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push([m.type().toUpperCase(), m.text().slice(0, 200)]); });
try {
  await page.goto('https://md-mushfiqur123.github.io/in/', { waitUntil: 'networkidle0', timeout: 60000 });
  await sleep(5000);
  const state = await page.evaluate(() => ({
    title: document.title,
    hasApp: !!document.querySelector('main') || document.body.innerText.length > 100,
    text: document.body.innerText.slice(0, 120).replace(/\n/g, ' | '),
    journalVisible: document.body.innerText.includes('MILESTONE JOURNAL'),
  }));
  console.log('LIVE SITE:', JSON.stringify(state));
  console.log('LIVE ERRORS:', JSON.stringify(errors));
} catch (e) {
  console.log('LIVE LOAD FAILED:', String(e).slice(0, 200));
}
await browser.close();
