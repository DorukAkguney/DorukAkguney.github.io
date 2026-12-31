// Kart yüzeyleri. Her kartın rengi ve ikinci bir "pürüz + metal" resmi tuvalde üretilir:
// yollar lehim maskesinin altında hafifçe belli olur, lehim yüzeyleri gerçekten metal gibi parlar.
import * as THREE from 'three';

export interface Pad { x: number; z: number; w: number; d: number; kind: 'pad' | 'silk' | 'ring' | 'bare' | 'finger' }
export interface BoardLook { base: string; trace: string; silk: string; seed: number; text?: boolean }

const PX = 16; // milimetre başına piksel

export function boardTextures(w: number, h: number, pads: Pad[], look: BoardLook, aniso: number) {
  const W = Math.round(w * PX);
  const H = Math.round(h * PX);
  const cv = document.createElement('canvas');
  const orm = document.createElement('canvas');
  cv.width = orm.width = W;
  cv.height = orm.height = H;
  const c = cv.getContext('2d')!;
  const o = orm.getContext('2d')!;
  let s = look.seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const X = (x: number) => (x + w / 2) * PX;
  const Z = (z: number) => (z + h / 2) * PX;

  // zemin: lehim maskesi. İkinci resimde yeşil kanal pürüz, mavi kanal metal.
  c.fillStyle = look.base;
  c.fillRect(0, 0, W, H);
  o.fillStyle = 'rgb(0,138,0)';
  o.fillRect(0, 0, W, H);
  // bakır dökümleri: büyük, hafif açık alanlar
  for (let i = 0; i < 9; i++) {
    c.fillStyle = 'rgba(255,255,255,.022)';
    const x = r() * W;
    const y = r() * H;
    c.fillRect(x, y, (0.1 + r() * 0.35) * W, (0.08 + r() * 0.3) * H);
  }
  // yollar: birlikte dönen demetler
  c.lineCap = c.lineJoin = 'round';
  o.lineCap = o.lineJoin = 'round';
  for (let b = 0; b < 46; b++) {
    const n = 2 + ((r() * 9) | 0);
    const gap = 5 + r() * 5;
    const lw = 1.6 + r() * 2.2;
    let x = r() * W;
    let y = r() * H;
    const pts: [number, number][] = [[x, y]];
    let hor = r() < 0.5;
    for (let k = 0; k < 2 + ((r() * 4) | 0); k++) {
      const len = (0.06 + r() * 0.3) * (hor ? W : H) * (r() < 0.5 ? 1 : -1);
      const cut = Math.min(Math.abs(len) * 0.3, 20 + r() * 40) * Math.sign(len);
      if (hor) {
        pts.push([x + len - cut, y]);
        x += len;
        y += cut * (r() < 0.5 ? 1 : -1);
      } else {
        pts.push([x, y + len - cut]);
        y += len;
        x += cut * (r() < 0.5 ? 1 : -1);
      }
      pts.push([x, y]);
      hor = !hor;
    }
    for (let i = 0; i < n; i++) {
      const off = (i - n / 2) * gap;
      for (const g of [c, o]) {
        g.strokeStyle = g === c ? look.trace : 'rgb(0,108,0)';
        g.lineWidth = lw;
        g.beginPath();
        pts.forEach((p, j) => (j ? g.lineTo(p[0] + off, p[1] + off) : g.moveTo(p[0] + off, p[1] + off)));
        g.stroke();
      }
    }
  }
  // geçiş delikleri
  for (let i = 0; i < 260; i++) {
    const x = r() * W;
    const y = r() * H;
    c.fillStyle = look.trace;
    c.beginPath();
    c.arc(x, y, 3.4, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath();
    c.arc(x, y, 1.3, 0, 7);
    c.fill();
  }
  // lehim yüzeyleri, serigrafi, delik halkaları
  const gold = c.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#d9b25c');
  gold.addColorStop(1, '#c79a43');
  for (const p of pads) {
    const x = X(p.x - p.w / 2);
    const y = Z(p.z - p.d / 2);
    const pw = p.w * PX;
    const pd = p.d * PX;
    if (p.kind === 'pad' || p.kind === 'finger') {
      c.fillStyle = gold;
      c.fillRect(x, y, pw, pd);
      o.fillStyle = 'rgb(0,58,255)';
      o.fillRect(x, y, pw, pd);
    } else if (p.kind === 'bare') {
      c.fillStyle = '#b9bbbd';
      c.fillRect(x, y, pw, pd);
      o.fillStyle = 'rgb(0,84,255)';
      o.fillRect(x, y, pw, pd);
    } else if (p.kind === 'ring') {
      for (const g of [c, o]) {
        g.fillStyle = g === c ? gold : 'rgb(0,58,255)';
        g.beginPath();
        g.arc(X(p.x), Z(p.z), (p.w / 2) * PX, 0, 7);
        g.fill();
      }
    } else {
      c.strokeStyle = look.silk;
      c.lineWidth = 1.6;
      c.strokeRect(x, y, pw, pd);
      o.strokeStyle = 'rgb(0,200,0)';
      o.lineWidth = 1.6;
      o.strokeRect(x, y, pw, pd);
      c.fillStyle = look.silk;
      c.beginPath();
      c.arc(x - 4, y - 4, 2.2, 0, 7);
      c.fill();
    }
  }
  // parça adları: marka değil, kartlardaki sıradan kısa kodlar
  if (look.text !== false) {
    c.fillStyle = look.silk;
    c.font = '700 11px ui-monospace, Consolas, monospace';
    const names = ['C', 'R', 'U', 'L', 'D', 'Q', 'TP', 'J'];
    for (let i = 0; i < Math.round((w * h) / 90); i++) {
      const t = names[(r() * names.length) | 0] + (1 + ((r() * 240) | 0));
      const x = r() * (W - 40) + 8;
      const y = r() * (H - 20) + 12;
      c.save();
      c.translate(x, y);
      if (r() < 0.3) c.rotate(-Math.PI / 2);
      c.globalAlpha = 0.82;
      c.fillText(t, 0, 0);
      c.restore();
    }
  }
  // maskenin ince dokusu
  const img = c.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 7;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  c.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mix = new THREE.CanvasTexture(orm);
  for (const t of [map, mix]) {
    t.anisotropy = aniso;
    t.repeat.set(1 / w, 1 / h);
    t.offset.set(0.5, 0.5);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return { map, mix };
}

// Yuvarlak, kenara doğru sönen leke: zemindeki ışık havuzu ve temas gölgesi için
export function blob(inner: string, outer: string, size = 256) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner.replace(/[\d.]+\)$/, (m) => String(parseFloat(m) * 0.45) + ')'));
  g.addColorStop(1, outer);
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
