// Giriş ekranının fotoğrafı. Önce iri bloklarla gelir ve netleşir, sonra kutular belirir, arada biri adını söyler.
// Kutular elle işaretlendi (kutular.ts), bir modelin çıktısı değil.
import { KUTULAR } from './kutular';
import { clamp, ease, fit } from './arac';

const AD = ['car', 'person', 'motorcycle', 'bicycle'];
const VURGU = '#ff5a36';

export function kapak(cv: HTMLCanvasElement, img: HTMLImageElement, still: boolean) {
  let t0 = -1;
  const kucuk = document.createElement('canvas');
  const kc = kucuk.getContext('2d')!;
  const sira = KUTULAR.map((_, i) => i).sort((a, b) => KUTULAR[a][1] - KUTULAR[b][1]);
  return {
    draw(now: number) {
      const { c, W, H } = fit(cv);
      if (!W || !H || !img.complete || !img.naturalWidth) return;
      if (t0 < 0) t0 = now;
      const el = still ? 1e6 : now - t0;
      // kesit: caddenin ortası, çok hafif yaklaşıp uzaklaşır
      const a = W / H;
      let sh = 960;
      let sw = sh * a;
      if (sw > 1200) {
        sw = 1200;
        sh = sw / a;
      }
      const zoom = still ? 1 : 1 + 0.035 * (0.5 - 0.5 * Math.cos(el / 7000));
      sw /= zoom;
      sh /= zoom;
      const sx = clamp(600 - sw / 2, 0, 1280 - sw);
      const sy = clamp(800 - sh / 2 + (still ? 0 : Math.sin(el / 9000) * 16), 0, 1707 - sh);
      const p = clamp(el / 1100);
      const blok = p >= 1 ? 1 : [30, 18, 10, 5, 2][Math.min(4, Math.floor(p * 5))];
      if (blok > 1) {
        const w = Math.max(1, Math.round(W / blok));
        const h = Math.max(1, Math.round(H / blok));
        if (kucuk.width !== w || kucuk.height !== h) {
          kucuk.width = w;
          kucuk.height = h;
        }
        kc.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        c.imageSmoothingEnabled = false;
        c.drawImage(kucuk, 0, 0, W, H);
        c.imageSmoothingEnabled = true;
      } else {
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      }
      const k = W / sw;
      const gorunen: number[] = [];
      sira.forEach((i, n) => {
        const b = KUTULAR[i];
        if (b[0] < sx + 4 || b[2] > sx + sw - 4 || b[1] < sy + 4 || b[3] > sy + sh - 4) return;
        gorunen.push(i);
        const yas = clamp((el - 1250 - n * 26) / 340);
        if (yas <= 0) return;
        const g = (1 - ease(yas)) * 8;
        c.globalAlpha = yas * 0.9;
        c.strokeStyle = VURGU;
        c.lineWidth = 1.25;
        c.strokeRect((b[0] - sx) * k - g, (b[1] - sy) * k - g, (b[2] - b[0]) * k + 2 * g, (b[3] - b[1]) * k + 2 * g);
      });
      c.globalAlpha = 1;
      // arada bir kutu öne çıkar ve adını gösterir
      const e2 = el - 3600;
      if (e2 > 0 && gorunen.length && !still) {
        const tur = Math.floor(e2 / 2600);
        const f = (e2 % 2600) / 2600;
        const b = KUTULAR[gorunen[(tur * 7 + 3) % gorunen.length]];
        const al = clamp(f / 0.08) * clamp((0.72 - f) / 0.1);
        if (al > 0) {
          const x = (b[0] - sx) * k;
          const y = (b[1] - sy) * k;
          const w = (b[2] - b[0]) * k;
          const h = (b[3] - b[1]) * k;
          c.globalAlpha = al;
          c.strokeStyle = '#fff';
          c.lineWidth = 2;
          c.strokeRect(x - 2, y - 2, w + 4, h + 4);
          const ad = AD[b[4]].toUpperCase();
          c.font = '500 10px Mono, monospace';
          const tw = c.measureText(ad).width + 12;
          const lx = clamp(x - 2, 4, W - tw - 4);
          const ly = y - 22 < 4 ? y + h + 4 : y - 22;
          c.fillStyle = VURGU;
          c.fillRect(lx, ly, tw, 18);
          c.fillStyle = '#131315';
          c.textBaseline = 'middle';
          c.fillText(ad, lx + 6, ly + 9.5);
          c.globalAlpha = 1;
        }
      }
    },
  };
}
