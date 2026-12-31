// Hız: iki sıra kare. Üstteki saniyede 6,8, alttaki 34,7 kare dolar. Sayılar ölçüm, dolma hızı onların tekrarı.
import { fit } from './arac';

export function serit(cv: HTMLCanvasElement, still: boolean, murekkep: () => string) {
  let t0 = -1;
  return {
    gir() {
      if (t0 < 0) t0 = performance.now();
    },
    draw(now: number) {
      const { c, W, H } = fit(cv);
      if (!W) return;
      c.clearRect(0, 0, W, H);
      const t = still || t0 < 0 ? 1 : Math.min(1, ((now - t0) / 1000) % 2.6);
      const cols = 35;
      const cw = W / cols;
      const rh = (H - 6) / 2;
      [6.8, 34.7].forEach((fps, r) => {
        const n = Math.floor(fps * t + 1e-6);
        for (let i = 0; i < cols; i++) {
          const dolu = i < n;
          c.globalAlpha = dolu ? 1 : 0.13;
          c.fillStyle = dolu && r ? '#ff5a36' : murekkep();
          c.beginPath();
          c.roundRect(i * cw, r * (rh + 6), cw - 2, rh, 1.5);
          c.fill();
        }
      });
      c.globalAlpha = 1;
    },
  };
}
