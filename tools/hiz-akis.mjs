// Kaydırmalı sayfada ekran ekran kare hızı ölçer. Önce olduğu gibi, sonra işlemci 4 kat yavaşlatılmış.
//   node tools/hiz-akis.mjs y5 1 2   -> 1. ve 2. ekran
import { chromium } from 'playwright';

const [, , which = 'y5', ...idx] = process.argv;
const BASE = process.env.ADRES || 'http://127.0.0.1:4173';
const PAGES = { y5: '/' };
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.goto(BASE + PAGES[which]);
const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return g && x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'yok'; });
const fps = (ms) => page.evaluate((ms) => new Promise((res) => { const t = []; const t0 = performance.now(); const f = (now) => { t.push(now); if (now - t0 < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); res({ fps: Math.round((1000 * (t.length - 1)) / (t[t.length - 1] - t[0])), p95ms: +d[Math.floor(d.length * 0.95)].toFixed(1), maxms: +d[d.length - 1].toFixed(1) }); } }; requestAnimationFrame(f); }), ms);
const rows = {};
for (const hiz of [1, 4]) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: hiz });
  for (const i of idx.length ? idx.map(Number) : [0, 1, 2]) {
    await page.evaluate((i) => (window.__akis.durak || window.__akis.git)(i), i);
    await page.waitForTimeout(3500);
    rows[`ekran${i}_${hiz}x`] = await fps(3000);
  }
}
console.log(JSON.stringify({ gpu, rows }, null, 1));
await browser.close();
