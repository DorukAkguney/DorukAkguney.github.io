// Tespit ekranı. Ekrana gelince kutular alttan üste doğru, hızlıca ve tek tek çizilir. Her gelişte yeniden oynar.
// Kutular elle işaretlendi (kutular.ts), bir modelin çıktısı değil. Sayfada da böyle yazıyor.
import { KUTULAR } from './kutular';
import { clamp, ease } from './arac';
import { t } from './dil';

const AD = ['car', 'person', 'motorcycle', 'bicycle'];
const VURGU = '#ff5a36';
const ARA = 17; // iki kutu arası, ms

export function tespit(cv: HTMLCanvasElement, img: HTMLImageElement, still: boolean) {
  const c = cv.getContext('2d')!;
  let W = 0;
  let H = 0;
  let D = 1;
  let sx = 0;
  let sy = 0;
  let sw = 1;
  let sh = 1;
  let t0 = -1;
  let sel = -1;
  let sira: number[] = [];

  function size() {
    D = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    H = cv.clientHeight;
    if (!W || !H) return;
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
    const a = W / H;
    sh = 1000;
    sw = sh * a;
    if (sw > 1180) {
      sw = 1180;
      sh = sw / a;
    }
    sx = clamp(570 - sw / 2, 0, 1280 - sw);
    sy = clamp(440 - sh / 2, 0, 1707 - sh);
    // görünen kutular, alttan üste
    sira = KUTULAR.map((_, i) => i)
      .filter((i) => {
        const b = KUTULAR[i];
        return b[2] > sx + 2 && b[0] < sx + sw - 2 && b[3] > sy + 2 && b[1] < sy + sh - 2;
      })
      .sort((p, q) => KUTULAR[q][3] - KUTULAR[p][3]);
  }
  new ResizeObserver(size).observe(cv);
  size();

  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    const x = sx + ((e.clientX - r.left) / W) * sw;
    const y = sy + ((e.clientY - r.top) / H) * sh;
    let best = -1;
    let ba = 1e9;
    KUTULAR.forEach((b, i) => {
      const pad = 14;
      if (x < b[0] - pad || x > b[2] + pad || y < b[1] - pad || y > b[3] + pad) return;
      const area = (b[2] - b[0]) * (b[3] - b[1]);
      if (area < ba) {
        ba = area;
        best = i;
      }
    });
    sel = best;
  });

  return {
    gir() {
      t0 = performance.now();
    },
    draw(now: number) {
      if (!W || !img.complete || !img.naturalWidth) return;
      c.setTransform(D, 0, 0, D, 0, 0);
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      const k = W / sw;
      const el = still ? 1e6 : t0 < 0 ? -1 : now - t0 - 260;
      let say = 0;
      sira.forEach((i, n) => {
        const yas = clamp((el - n * ARA) / 240);
        if (yas <= 0) return;
        say++;
        const b = KUTULAR[i];
        const g = (1 - ease(yas)) * 11;
        const x = (b[0] - sx) * k - g;
        const y = (b[1] - sy) * k - g;
        const w = (b[2] - b[0]) * k + 2 * g;
        const h = (b[3] - b[1]) * k + 2 * g;
        // belirirken kısa bir beyaz parlama
        if (yas < 1) {
          c.globalAlpha = (1 - yas) * 0.9;
          c.strokeStyle = '#fff';
          c.lineWidth = 2.5;
          c.strokeRect(x, y, w, h);
        }
        c.globalAlpha = yas;
        c.strokeStyle = VURGU;
        c.lineWidth = i === sel ? 2.6 : 1.5;
        c.strokeRect(x, y, w, h);
      });
      c.globalAlpha = 1;
      // sayaç: kaç nesne kutulandı
      if (say > 0) {
        const yazi = `${say} ${t('OBJECTS')}`;
        c.font = '500 10.5px Mono, monospace';
        const tw = c.measureText(yazi).width + 18;
        c.fillStyle = 'rgba(8,9,11,.72)';
        c.beginPath();
        c.roundRect(12, 12, tw, 26, 13);
        c.fill();
        c.fillStyle = '#f1f0ec';
        c.textBaseline = 'middle';
        c.fillText(yazi, 21, 25.5);
      }
      if (sel >= 0) {
        const b = KUTULAR[sel];
        const label = AD[b[4]].toUpperCase();
        c.font = '500 10.5px Mono, monospace';
        const tw = c.measureText(label).width + 12;
        const x = clamp((b[0] - sx) * k - 1, 2, W - tw - 2);
        const y = Math.max(4, (b[1] - sy) * k - 20);
        c.fillStyle = VURGU;
        c.fillRect(x, y, tw, 19);
        c.fillStyle = '#131315';
        c.textBaseline = 'middle';
        c.fillText(label, x + 6, y + 10);
      }
    },
  };
}
