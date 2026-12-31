// Raster2CAD ekranı, iki aşama. 0: taranmış resim (yalnızca piksel, hafif eğik). 1: aynı çizim CAD ekranında, nesne nesne çizilir.
// Çizim uydurma. CAD kopyası bu sayfa için çizildi, programın çıktısı değil. Sayfada böyle yazıyor.
import { clamp, ease, fit } from './arac';

const VW = 560;
const VH = 400;
const EGIK = -0.036; // taramanın eğikliği, radyan
const BEYAZ = '#f1f0ec';
const MAVI = '#7fd4ff';
const SARI = '#ffd98a';
const TUTAMAK = '#4da3ff';
type Ctx = CanvasRenderingContext2D;
interface Varlik { tur: string; renk: string; tut: number[][]; ciz(c: Ctx, k: number): void }

const cizgi = (x0: number, y0: number, x1: number, y1: number): Varlik => ({
  tur: 'LINE', renk: BEYAZ, tut: [[x0, y0], [x1, y1], [(x0 + x1) / 2, (y0 + y1) / 2]],
  ciz(c, k) {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
    c.stroke();
  },
});
const yay = (cx: number, cy: number, r: number, a0: number, a1: number): Varlik => ({
  tur: Math.abs(a1 - a0) > 6.2 ? 'CIRCLE' : 'ARC', renk: BEYAZ,
  tut: Math.abs(a1 - a0) > 6.2 ? [[cx, cy], [cx + r, cy], [cx - r, cy], [cx, cy + r], [cx, cy - r]] : [[cx + r * Math.cos(a0), cy + r * Math.sin(a0)], [cx + r * Math.cos(a1), cy + r * Math.sin(a1)], [cx + r * Math.cos((a0 + a1) / 2), cy + r * Math.sin((a0 + a1) / 2)]],
  ciz(c, k) {
    c.beginPath();
    c.arc(cx, cy, r, a0, a0 + (a1 - a0) * k);
    c.stroke();
  },
});
const yazi = (s: string, x: number, y: number, boy: number): Varlik => ({
  tur: 'TEXT', renk: SARI, tut: [[x, y]],
  ciz(c, k) {
    const a = c.globalAlpha;
    c.globalAlpha = a * k;
    c.font = `${boy}px Arial, Helvetica, sans-serif`;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.fillText(s, x, y);
    c.globalAlpha = a;
  },
});
// ölçü: iki uzatma çizgisi, oklu ölçü çizgisi ve yazısı tek nesnedir
const olcu = (x0: number, y0: number, x1: number, y1: number, kay: number, s: string): Varlik => {
  const dik = y0 === y1; // yatay ölçü mü
  const ax = dik ? x0 : x0 + kay;
  const ay = dik ? y0 + kay : y0;
  const bx = dik ? x1 : x1 + kay;
  const by = dik ? y1 + kay : y1;
  return {
    tur: 'DIMENSION', renk: MAVI, tut: [[ax, ay], [bx, by], [(ax + bx) / 2, (ay + by) / 2]],
    ciz(c, k) {
      const a = c.globalAlpha;
      c.globalAlpha = a * k;
      const u = Math.sign(kay) * 7;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(dik ? x0 : ax + u, dik ? ay + u : y0);
      c.moveTo(x1, y1);
      c.lineTo(dik ? x1 : bx + u, dik ? by + u : y1);
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      // ok uçları
      for (const [px, py, yon] of [[ax, ay, 1], [bx, by, -1]]) {
        c.beginPath();
        c.moveTo(px, py);
        if (dik) {
          c.lineTo(px + yon * 11, py - 3.4);
          c.lineTo(px + yon * 11, py + 3.4);
        } else {
          c.lineTo(px - 3.4, py + yon * 11);
          c.lineTo(px + 3.4, py + yon * 11);
        }
        c.fill();
      }
      c.font = '15px Arial, Helvetica, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      if (dik) c.fillText(s, (ax + bx) / 2, ay - 6);
      else {
        c.save();
        c.translate(ax - 6, (ay + by) / 2);
        c.rotate(-Math.PI / 2);
        c.fillText(s, 0, 0);
        c.restore();
      }
      c.textAlign = 'left';
      c.globalAlpha = a;
    },
  };
};
// çap ölçüsü: delikten çıkan kırık çizgi ve yazı
const cap: Varlik = {
  tur: 'DIMENSION', renk: MAVI, tut: [[182, 134], [232, 104]],
  ciz(c, k) {
    const a = c.globalAlpha;
    c.globalAlpha = a * k;
    c.beginPath();
    c.moveTo(182, 134);
    c.lineTo(232, 104);
    c.lineTo(292, 104);
    c.stroke();
    c.font = '15px Arial, Helvetica, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillText('\u00d856', 238, 98);
    c.globalAlpha = a;
  },
};
const P = Math.PI;
const VARLIK: Varlik[] = [
  cizgi(80, 80, 430, 80), yay(430, 130, 50, -P / 2, 0), cizgi(480, 130, 480, 300), cizgi(480, 300, 80, 300), cizgi(80, 300, 80, 80),
  yay(160, 150, 28, 0, 2 * P), yay(160, 240, 17, 0, 2 * P),
  cizgi(290, 172, 400, 172), yay(400, 190, 18, -P / 2, P / 2), cizgi(400, 208, 290, 208), yay(290, 190, 18, P / 2, P * 1.5),
  olcu(80, 300, 480, 300, 42, '400'), olcu(80, 80, 80, 300, -42, '220'), cap,
  yazi('PLATE P07', 300, 258, 17), yazi('t = 10', 300, 280, 15),
];
const SAYIM = ['LINE', 'ARC', 'CIRCLE', 'TEXT', 'DIMENSION'].map((t) => `${t} ${VARLIK.filter((v) => v.tur === t).length}`);

export function raster(cv: HTMLCanvasElement, still: boolean) {
  // taranmış resim: çizim küçük bir tuvale eğik ve koyu gri çizilir, üstüne kâğıt lekesi ve gürültü biner
  const RW = 280;
  const RH = 200;
  const tarama = document.createElement('canvas');
  tarama.width = RW;
  tarama.height = RH;
  {
    const c = tarama.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, RW, RH);
    g.addColorStop(0, '#e3e0d8');
    g.addColorStop(1, '#cbc7bd');
    c.fillStyle = g;
    c.fillRect(0, 0, RW, RH);
    c.translate(RW / 2, RH / 2);
    c.rotate(EGIK);
    c.scale(RW / VW, RW / VW);
    c.translate(-VW / 2, -VH / 2);
    c.strokeStyle = c.fillStyle = '#2b2b2e';
    c.lineWidth = 2.5;
    for (const v of VARLIK) v.ciz(c, 1);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const d = c.getImageData(0, 0, RW, RH);
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (rnd() - 0.5) * 26 + (rnd() < 0.0012 ? -90 : 0);
      d.data[i] += n;
      d.data[i + 1] += n;
      d.data[i + 2] += n;
    }
    c.putImageData(d, 0, 0);
  }

  let asama = 0;
  let p = 0;
  let last = 0;
  let cadT0 = -1;
  return {
    adim(i: number) {
      if (i === asama) return;
      asama = i;
      cadT0 = i === 1 ? performance.now() : -1;
      if (still) {
        p = i;
        if (i === 1) cadT0 = -1e7;
      }
    },
    draw(now: number) {
      const { c, W, H } = fit(cv);
      if (!W || !H) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      p += (asama - p) * (1 - Math.exp(-dt * 5));
      const e = ease(p);
      c.clearRect(0, 0, W, H);
      const genis = W > 560;
      const ust = genis ? 76 : 62;
      const alt = genis ? 64 : 56;
      const yan = genis ? 36 : 12;
      const pw = Math.min(W - 2 * yan, ((H - ust - alt) * VW) / VH);
      const ph = (pw * VH) / VW;
      const px = (W - pw) / 2;
      const py = ust + (H - ust - alt - ph) / 2;
      const k = pw / VW;

      // zemin: kâğıt, CAD aşamasında koyu ekrana döner
      c.shadowColor = 'rgba(0,0,0,.55)';
      c.shadowBlur = 28;
      c.shadowOffsetY = 12;
      c.fillStyle = '#0e1217';
      c.fillRect(px, py, pw, ph);
      c.shadowColor = 'transparent';
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.save();
      c.beginPath();
      c.rect(px, py, pw, ph);
      c.clip();
      // tarama: iri pikselli. CAD'e geçerken doğrulur (eğiklik düzelir) ve silikleşir
      if (e < 0.995) {
        c.save();
        c.globalAlpha = 1 - e;
        c.translate(px + pw / 2, py + ph / 2);
        c.rotate(-EGIK * e);
        c.imageSmoothingEnabled = false;
        c.drawImage(tarama, -pw / 2 - 2, -ph / 2 - 2, pw + 4, ph + 4);
        c.imageSmoothingEnabled = true;
        c.restore();
        // tarama çizgisi
        if (!still && e < 0.5) {
          const f = (now / 2600) % 1.25;
          if (f < 1) {
            const y = py + f * ph;
            const g = c.createLinearGradient(0, y - 46, 0, y);
            g.addColorStop(0, 'rgba(127,212,255,0)');
            g.addColorStop(1, `rgba(127,212,255,${(0.32 * (1 - e * 2)).toFixed(3)})`);
            c.fillStyle = g;
            c.fillRect(px, y - 46, pw, 46);
            c.fillStyle = `rgba(127,212,255,${(0.9 * (1 - e * 2)).toFixed(3)})`;
            c.fillRect(px, y, pw, 1.5);
          }
        }
      }
      // CAD ekranı: nokta ızgara, sonra nesneler sırayla çizilir
      if (e > 0.02) {
        c.fillStyle = `rgba(241,240,236,${(0.16 * e).toFixed(3)})`;
        const ara = 20 * k;
        for (let y = py + ara; y < py + ph; y += ara) for (let x = px + ara; x < px + pw; x += ara) c.fillRect(x, y, 1, 1);
        const gecen = cadT0 < 0 ? -1 : now - cadT0 - 380;
        const secili = still || gecen < VARLIK.length * 95 + 900 ? -1 : Math.floor((gecen - VARLIK.length * 95 - 900) / 1700) % VARLIK.length;
        c.save();
        c.translate(px, py);
        c.scale(k, k);
        c.lineCap = 'round';
        VARLIK.forEach((v, i) => {
          const ilerle = still ? 1 : clamp((gecen - i * 95) / 430);
          if (ilerle <= 0) return;
          c.globalAlpha = e;
          c.strokeStyle = c.fillStyle = i === secili ? '#ffffff' : v.renk;
          c.lineWidth = (i === secili ? 2.6 : 1.7) / k;
          if (i === secili) c.setLineDash([7 / k, 5 / k]);
          v.ciz(c, ease(ilerle));
          c.setLineDash([]);
          // tutamaklar: nesne tamamlanınca kısa bir an, seçiliyken sürekli görünür
          const ta = i === secili ? 1 : ilerle >= 1 ? clamp(1 - (gecen - i * 95 - 430) / 520) : 0;
          if (ta > 0) {
            c.globalAlpha = e * ta;
            c.fillStyle = TUTAMAK;
            const b = 7 / k;
            for (const [x, y] of v.tut) c.fillRect(x - b / 2, y - b / 2, b, b);
          }
        });
        c.restore();
        c.globalAlpha = 1;
        // alt şerit: kaç nesne çıktı
        const sa = still ? 1 : clamp((gecen - VARLIK.length * 95 - 300) / 500);
        if (sa > 0) {
          c.globalAlpha = sa * e;
          c.font = `500 ${genis ? 11.5 : 9}px Mono, monospace`;
          c.textBaseline = 'middle';
          c.fillStyle = 'rgba(241,240,236,.82)';
          c.fillText(SAYIM.join('   '), px + (genis ? 16 : 9), py + ph - (genis ? 18 : 12));
          c.globalAlpha = 1;
        }
      }
      c.restore();
      c.strokeStyle = `rgba(255,255,255,${(0.14 * e).toFixed(3)})`;
      c.lineWidth = 1;
      c.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    },
  };
}
