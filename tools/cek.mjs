// Üretim derlemesini açar, dokunur, ekran görüntüsü alır. Bilgisayardaki Chrome'u kullanır.
//   node tools/cek.mjs y5 telefon            -> .shots/y5-telefon/*.png
//   node tools/cek.mjs y5 masaustu raster,kule  (yalnızca adı geçen ekranlar)
//   SORGU='?dil=tr' node tools/cek.mjs y5 telefon   (Türkçe; SORGU adresin sonuna eklenir)
// Çıktı klasörü her zaman .shots altındadır.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [, , which = 'y5', device = 'telefon', only = ''] = process.argv;
const BASE = process.env.ADRES || 'http://127.0.0.1:4173';
const PAGES = { y5: '/' };
const SIZES = {
  telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  masaustu: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  genis: { viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 },
  // 2560 ekranda yüzde 150 ölçekle açılan tarayıcı penceresi
  olcekli: { viewport: { width: 1707, height: 830 }, deviceScaleFactor: 1 },
  sakin: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' },
};
const out = path.resolve('.shots', `${which}-${device}`);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (f.endsWith('.png')) fs.unlinkSync(path.join(out, f));

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext(SIZES[device]);
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('requestfailed', (r) => errors.push('istek: ' + r.url()));
const cdp = await ctx.newCDPSession(page);
const touch = SIZES[device].hasTouch;
const { width: W, height: H } = SIZES[device].viewport;

let n = 0;
const shot = async (name) => { n++; if (only && which !== 'y5' && !name.includes(only)) return; await page.screenshot({ path: path.join(out, `${String(n).padStart(2, '0')}-${name}.png`) }); };
const wait = (ms) => page.waitForTimeout(ms);
// parmak ya da fare: bas, bekle, bırak
const down = async (x, y) => touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }) : (await page.mouse.move(x, y), page.mouse.down());
const move = async (x, y) => touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }) : page.mouse.move(x, y);
const up = async () => touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.mouse.up();
const tap = async (x, y) => { await down(x, y); await wait(60); await up(); };
const hold = async (x, y, ms) => { await down(x, y); await wait(ms); await up(); };
const drag = async (x0, y0, x1, y1, ms = 300) => { await down(x0, y0); for (let i = 1; i <= 10; i++) { await move(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10); await wait(ms / 10); } await up(); };
const pinch = async (x, y, from, to) => {
  if (!touch) return;
  const pts = (d) => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(from) });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(from + ((to - from) * i) / 12) }); await wait(25); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
// kare hızı: sayfanın kendi çizim döngüsünü say
const fps = async (ms = 3000) => page.evaluate((ms) => new Promise((res) => { const t = []; let t0 = performance.now(); const f = (now) => { t.push(now); if (now - t0 < ms) requestAnimationFrame(f); else { const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); res({ fps: Math.round((1000 * (t.length - 1)) / (t[t.length - 1] - t[0])), p95ms: +d[Math.floor(d.length * 0.95)].toFixed(1), maxms: +d[d.length - 1].toFixed(1) }); } }; requestAnimationFrame(f); }), ms);

const scenarios = {
  async y5() {
    // duraklar: 0 giriş, 1-3 sıkıştırma, 4 hız, 5 tespit, 6-7 dedektör ve VLM, 8-10 tablo, 11-12 raster, 13 ölçü, 14-15 kule, 16 araba, 17 yayınlar, 18 iletişim
    const durak = (k) => page.evaluate((k) => window.__akis.durak(k), k);
    const sec = only ? only.split(',') : [];
    const iste = (...adlar) => !sec.length || adlar.some((a) => sec.some((s) => a.includes(s)));
    await wait(600); await shot('giris-geliyor');
    await wait(3600); await shot('giris');
    if (iste('sikistirma')) { await durak(1); await wait(1500); await shot('sikistirma-1-tespit'); await durak(2); await wait(2300); await shot('sikistirma-2-ayir'); await durak(3); await wait(1500); await shot('sikistirma-3-gonder'); }
    if (iste('hiz')) { await durak(4); await wait(4200); await shot('hiz'); }
    if (iste('tespit')) { await durak(5); await wait(2600); await shot('tespit'); }
    if (iste('vlm')) { await durak(6); await wait(3200); await shot('vlm-1-kutular'); await durak(7); await wait(1250); await shot('vlm-2-soruldu'); await wait(1400); await shot('vlm-2-cevap'); }
    if (iste('tablo')) { await durak(8); await wait(1700); await shot('tablo-1-cizim'); await durak(9); await wait(1500); await shot('tablo-2-bul'); await durak(10); await wait(1100); await shot('tablo-3-okunuyor'); await wait(3600); await shot('tablo-3-oku'); }
    if (iste('raster')) { await durak(11); await wait(1900); await shot('raster-1-tarama'); await durak(12); await wait(1500); await shot('raster-2-ciziliyor'); await wait(3400); await shot('raster-2-cad'); }
    if (iste('olcu')) {
      await durak(13); await wait(1200); await shot('olcu');
      if (!touch) {
        // ölçü: bir çizgi ucunun ve bir delik kenarının yakınına tıkla, tutma doğru mu bak
        const k = await page.locator('#cCizim').boundingBox();
        const u = Math.min((k.width - (k.width > 600 ? 80 : 28)) / 720, (k.height - 96) / 520);
        const nokta = (x, y) => [k.x + (k.width - 720 * u) / 2 + x * u, k.y + 50 + (k.height - 96 - 520 * u) / 2 + y * u];
        await page.mouse.click(...nokta(95, 145)); await wait(150);
        await page.mouse.click(...nokta(413, 178)); await wait(300); await shot('olcu-uc-delik');
      }
    }
    if (iste('kule')) { await durak(14); await wait(3200); await shot('kule-1-model'); await durak(15); await wait(6500); await shot('kule-2-pafta'); if (!touch) { await page.click('.ts-nav button:nth-child(2)'); await wait(1800); await shot('kule-2-gorunus'); } }
    if (iste('araba')) { await durak(16); await wait(2600); await shot('araba'); }
    if (iste('yayinlar')) { await durak(17); await wait(900); await shot('yayinlar'); }
    if (iste('iletisim')) { await durak(18); await wait(900); await shot('iletisim'); }
    if (iste('dizin')) { await page.click('#dizinAc'); await wait(500); await shot('dizin'); await page.click('#dizinKapat'); }
    if (iste('acik')) { await page.click('#temaDug'); await durak(12); await wait(2800); await shot('acik-raster'); await durak(15); await wait(6000); await shot('acik-kule'); }
  },
};

await page.goto(BASE + PAGES[which] + (process.env.SORGU || ''));
const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return g && x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'yok'; });
if (process.env.HIZ) {
  // hız ölçümü: orta telefon için işlemci 4 kat yavaşlatılır, ekran kartı aynı kalır
  await wait(3000);
  const rows = {};
  rows.bosta = await fps(2500);
  await down(W / 2, H * 0.3); rows.duserken = await fps(4000); await up();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await wait(1500);
  rows.bosta_4x = await fps(2500);
  await down(W / 2, H * 0.3); rows.duserken_4x = await fps(4000); await up();
  console.log(JSON.stringify({ gpu, rows }, null, 1));
} else {
  await scenarios[which]();
  console.log(JSON.stringify({ out, gpu, errors }, null, 1));
}
await browser.close();
