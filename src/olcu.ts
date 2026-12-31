// ScaleDraft ekranı: uydurma bir teknik resim. Dokunuş en yakın çizgi ucuna, kesişime, çizgi ortasına ya da delik kenarına çekilir.
import { clamp, fit } from './arac';
import { dilDegisince, ikiNokta, sayi, t, turkce } from './dil';

const INK = '#131315';
const RED = '#ff5a36';

export function olcu(cv: HTMLCanvasElement, out: HTMLElement, tur: HTMLElement) {
  const VW = 720;
  const VH = 520;
  const MM = 0.5;
  type Seg = [number, number, number, number, number];
  const seg: Seg[] = [];
  const L = (...p: number[]) => {
    for (let i = 0; i < p.length - 2; i += 2) seg.push([p[i], p[i + 1], p[i + 2], p[i + 3], 0]);
  };
  const Cn = (...p: number[]) => seg.push([p[0], p[1], p[2], p[3], 1]);
  L(90, 370, 90, 150, 150, 110, 420, 110, 630, 240, 630, 370, 90, 370);
  L(90, 310, 630, 310);
  L(300, 310, 300, 370);
  L(420, 310, 420, 370);
  Cn(130, 200, 270, 200);
  Cn(200, 135, 200, 265);
  Cn(330, 200, 450, 200);
  Cn(390, 145, 390, 255);
  const delik: [number, number, number][] = [[200, 200, 42], [390, 200, 30]];
  type Key = [number, number, string];
  const keys: Key[] = [];
  for (const g of seg) if (!g[4]) keys.push([g[0], g[1], 'Line end'], [g[2], g[3], 'Line end']);
  for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) {
    const [a, b, c2, d] = seg[i];
    const [e, f, g, h] = seg[j];
    const q = (c2 - a) * (h - f) - (d - b) * (g - e);
    if (Math.abs(q) < 1e-6) continue;
    const t = ((e - a) * (h - f) - (f - b) * (g - e)) / q;
    const u = ((e - a) * (d - b) - (f - b) * (c2 - a)) / q;
    if ((t > 0.02 && t < 0.98 && u >= 0 && u <= 1) || (u > 0.02 && u < 0.98 && t >= 0 && t <= 1)) keys.push([a + t * (c2 - a), b + t * (d - b), 'Crossing']);
  }
  // eksen çizgisinin delik kenarını kestiği dört nokta: çap buradan tam ölçülür
  for (const [x, y, r] of delik) keys.push([x - r, y, 'Hole edge'], [x + r, y, 'Hole edge'], [x, y - r, 'Hole edge'], [x, y + r, 'Hole edge']);
  // aynı yere düşen noktalar teke iner (çizgi ucu ile kesişim çakışabilir)
  for (let i = keys.length - 1; i > 0; i--) if (keys.slice(0, i).some((k) => Math.hypot(k[0] - keys[i][0], k[1] - keys[i][1]) < 0.5)) keys.splice(i, 1);

  let p1: Key = [158, 200, 'Hole edge'];
  let p2: Key | null = [242, 200, 'Hole edge'];
  let hot: Key | null = null;
  let q = 1;
  let ox = 0;
  let oy = 0;
  // tutma payları ekran pikseliyle verilir (nokta ve çizgi için ayrı), çizim birimine burada çevrilir.
  // Böylece büyük ekranda pay büyümez, küçük ekranda parmağa yetecek kadar kalır.
  const snap = (x: number, y: number, nokta: number, cizgi: number): Key | null => {
    let best: Key | null = null;
    let bd = nokta / q;
    for (const k of keys) {
      const d = Math.hypot(k[0] - x, k[1] - y);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (best) return best;
    bd = cizgi / q;
    // delik kenarı: çemberin en yakın noktası
    for (const [cx, cy, r] of delik) {
      const d = Math.hypot(x - cx, y - cy);
      const e = Math.abs(d - r);
      if (e < bd && d > 1) {
        bd = e;
        best = [cx + ((x - cx) / d) * r, cy + ((y - cy) / d) * r, 'Hole edge'];
      }
    }
    for (const [a, b, c2, d] of seg) {
      const l2 = (c2 - a) ** 2 + (d - b) ** 2;
      const t = clamp(((x - a) * (c2 - a) + (y - b) * (d - b)) / l2);
      const qx = a + t * (c2 - a);
      const qy = b + t * (d - b);
      const e = Math.hypot(qx - x, qy - y);
      if (e < bd) {
        bd = e;
        best = [qx, qy, 'Line centre'];
      }
    }
    return best; // yakında tutulacak bir şey yoksa nokta alınmaz
  };
  const at = (e: PointerEvent | MouseEvent, touch: boolean) => {
    const r = cv.getBoundingClientRect();
    return snap((e.clientX - r.left - ox) / q, (e.clientY - r.top - oy) / q, touch ? 24 : 13, touch ? 20 : 10);
  };
  const tell = () => {
    if (p2) {
      out.textContent = sayi(Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) * MM, 1) + ' mm';
      tur.textContent = ikiNokta(p1[2], p2[2]);
    } else {
      out.textContent = '...';
      tur.textContent = turkce() ? `${t(p1[2])}. Şimdi ikinci noktaya dokun.` : `${p1[2]}. Now tap the second point.`;
    }
  };
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') hot = at(e, false);
  });
  cv.addEventListener('pointerleave', () => (hot = null));
  cv.addEventListener('click', (e) => {
    const k = at(e, (e as PointerEvent).pointerType === 'touch' || (e as PointerEvent).pointerType === 'pen');
    if (!k) return;
    if (p2) {
      p1 = k;
      p2 = null;
    } else p2 = k;
    tell();
  });
  tell();
  dilDegisince(tell);
  return {
    draw() {
      const { c, W, H } = fit(cv);
      if (!W) return;
      c.clearRect(0, 0, W, H);
      const pad = W > 600 ? 40 : 14;
      q = Math.min((W - 2 * pad) / VW, (H - 96) / VH);
      ox = (W - VW * q) / 2;
      oy = 50 + (H - 96 - VH * q) / 2;
      c.save();
      c.translate(ox, oy);
      c.scale(q, q);
      // pafta
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, VW, VH);
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.strokeRect(14, 14, VW - 28, VH - 28);
      c.strokeRect(VW - 234, VH - 84, 220, 70);
      c.beginPath();
      c.moveTo(VW - 234, VH - 50);
      c.lineTo(VW - 14, VH - 50);
      c.moveTo(VW - 120, VH - 84);
      c.lineTo(VW - 120, VH - 14);
      c.stroke();
      c.fillStyle = 'rgba(19,19,21,.5)';
      for (const [x, y, w] of [[VW - 224, VH - 70, 70], [VW - 110, VH - 70, 56], [VW - 224, VH - 36, 86], [VW - 110, VH - 36, 40]]) c.fillRect(x, y, w, 5);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (const [a, b, c2, d, m] of seg) {
        c.strokeStyle = m ? '#8b8b90' : INK;
        c.lineWidth = m ? 1.2 : 3.4;
        c.setLineDash(m ? [16, 5, 3, 5] : []);
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(c2, d);
        c.stroke();
      }
      c.setLineDash([]);
      const end = p2 || hot;
      const cizgiSonu = end;
      for (const [a, b, r] of delik) {
        // üstüne gelinen ya da seçilen delik kenarı kırmızıya döner
        const tut = [p1, end, hot].some((k) => k && k[2] === 'Hole edge' && Math.abs(Math.hypot(k[0] - a, k[1] - b) - r) < 0.5);
        c.strokeStyle = tut ? RED : INK;
        c.lineWidth = 3.4;
        c.beginPath();
        c.arc(a, b, r, 0, 7);
        c.stroke();
      }
      if (cizgiSonu) {
        c.strokeStyle = RED;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(p1[0], p1[1]);
        c.lineTo(end[0], end[1]);
        c.stroke();
        const s = sayi(Math.hypot(p1[0] - end[0], p1[1] - end[1]) * MM, 1) + ' mm';
        const fs = Math.max(20, 14 / q);
        c.font = `700 ${fs}px Atkinson, sans-serif`;
        const tw = c.measureText(s).width;
        const tx = clamp((p1[0] + end[0]) / 2, tw / 2 + 24, VW - tw / 2 - 24);
        // çap ölçülürken etiket deliğin üstüne çıkar, deliği örtmez
        const mx = (p1[0] + end[0]) / 2;
        const my = (p1[1] + end[1]) / 2;
        const ic = delik.find(([a, b, r]) => Math.hypot(mx - a, my - b) < r * 0.5);
        const ty = Math.max(fs + 20, ic ? ic[1] - ic[2] - fs * 1.05 : my - fs * 1.2);
        c.fillStyle = RED;
        c.fillRect(tx - tw / 2 - 9, ty - fs * 0.72, tw + 18, fs * 1.44);
        c.fillStyle = INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(s, tx, ty + 1);
      }
      const mark = (k: Key, col: string) => {
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.beginPath();
        const r = 12;
        if (k[2] === 'Line end') c.rect(k[0] - r, k[1] - r, 2 * r, 2 * r);
        else if (k[2] === 'Crossing') {
          c.moveTo(k[0] - r, k[1] - r);
          c.lineTo(k[0] + r, k[1] + r);
          c.moveTo(k[0] + r, k[1] - r);
          c.lineTo(k[0] - r, k[1] + r);
        } else if (k[2] === 'Hole edge') {
          // delik kenarı: küçük dolu nokta ve halka
          c.arc(k[0], k[1], 9, 0, 7);
          c.stroke();
          c.beginPath();
          c.fillStyle = col;
          c.arc(k[0], k[1], 3.5, 0, 7);
          c.fill();
          return;
        } else c.arc(k[0], k[1], r, 0, 7);
        c.stroke();
      };
      mark(p1, RED);
      if (p2) mark(p2, RED);
      // fare nereyi tutacaksa orası her zaman gösterilir
      if (hot && hot !== p1 && hot !== p2) mark(hot, INK);
      c.restore();
    },
  };
}
