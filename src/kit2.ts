// Doruk'un satın aldığı Jetson Orin NX geliştirme kiti, kodla kurulmuş model. Ölçüler milimetre, kök grup 0,01 ile küçültülür.
// Düzen Doruk'un gönderdiği ürün fotoğraflarından okundu (fotoğrafların kendisi siteye girmez, yalnızca biçim için bakıldı):
// siyah taban plakası, siyah kart, fanı içine gömülü kapalı soğutucu bloğu, uzun modül yuvası, renkli 40 bacaklı sıra,
// iki kamera girişi, arka kenarda güç, DisplayPort, iki çift USB, ağ ve USB-C. Marka adı ya da logosu çizilmez.
// Kartın üst yüzü y = 0'dadır. Portlar -z kenarındadır.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type Pad, boardTextures } from './doku';

let seed = 19;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a: number, b: number) => a + rnd() * (b - a);

const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  plate: std('#0f1011', 0.86),
  under: std('#0a0b0c', 0.8),
  edge: std('#1b1a17', 0.85),
  hs: std('#141517', 0.5, 0.72), // siyah eloksallı alüminyum
  hsInner: new THREE.MeshStandardMaterial({ color: '#08090a', roughness: 0.7, side: THREE.BackSide }),
  fan: std('#101112', 0.56),
  blade: new THREE.MeshStandardMaterial({ color: '#111213', roughness: 0.5, side: THREE.DoubleSide }),
  plastic: std('#0c0c0d', 0.5),
  conn: std('#2c2e32', 0.62),
  fpc: std('#d9d5cc', 0.6),
  latch: std('#2a2622', 0.6),
  steel: std('#b2b6bb', 0.27, 1),
  tin: std('#b9bcc0', 0.34, 1),
  term: std('#8d9094', 0.5, 1),
  gold: std('#d8ad4e', 0.26, 1),
  blue: std('#1553c7', 0.42),
  chip: std('#121315', 0.72),
  screwB: std('#202124', 0.42, 1),
  screw: std('#a8acb2', 0.3, 1),
  slot: std('#0c0c0d', 0.6, 1),
  dark: new THREE.MeshBasicMaterial({ color: '#030304' }),
  dot: std('#3a3c40', 0.5),
};

const rb = (w: number, h: number, d: number, r = 0.3, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.max(0.02, Math.min(r, Math.min(w, h, d) / 2 - 0.01)));
function put(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
  return m;
}
type Inst = [number, number, number, number, number, number, number?]; // x y z, ölçek x y z, dönüş y
const unit = new THREE.BoxGeometry(1, 1, 1);
function inst(mat: THREE.Material, list: Inst[], parent: THREE.Object3D, colors?: THREE.Color[]) {
  if (!list.length) return null;
  const m = new THREE.InstancedMesh(unit, mat, list.length);
  const d = new THREE.Object3D();
  list.forEach((q, i) => {
    d.position.set(q[0], q[1], q[2]);
    d.scale.set(q[3], q[4], q[5]);
    d.rotation.set(0, q[6] || 0, 0);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
    if (colors) m.setColorAt(i, colors[i]);
  });
  parent.add(m);
  return m;
}
function rrPath<T extends THREE.Path>(p: T, w: number, h: number, r: number, cx = 0, cy = 0) {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x0 + r, y0);
  p.lineTo(x0 + w - r, y0);
  p.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x0 + w, y0 + h - r);
  p.absarc(x0 + w - r, y0 + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x0 + r, y0 + h);
  p.absarc(x0 + r, y0 + h - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, y0 + r);
  p.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
}
const rrShape = (w: number, h: number, r: number, cx = 0, cy = 0) => rrPath(new THREE.Shape(), w, h, r, cx, cy);
const circle = (x: number, y: number, r: number) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true);
// Port gövdesi: önü -z'ye bakar, şekildeki delikler gerçek boşluk olur
function shell(shape: THREE.Shape, depth: number, mat: THREE.Material, x: number, parent: THREE.Object3D, front = -41) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 0.4, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.16, bevelSegments: 2, curveSegments: 10 });
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, 0, front + 0.2);
  parent.add(m);
  return m;
}
// tava başlı yıldız vida
function screw(x: number, y: number, z: number, r: number, mat: THREE.Material, parent: THREE.Object3D) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  put(new THREE.CylinderGeometry(r * 0.9, r, r * 0.46, 28), mat, 0, r * 0.23, 0, g);
  put(new THREE.CylinderGeometry(r * 0.58, r * 0.9, r * 0.16, 28), mat, 0, r * 0.54, 0, g);
  put(new THREE.BoxGeometry(r * 0.86, r * 0.1, r * 0.15), M.slot, 0, r * 0.6, 0, g);
  put(new THREE.BoxGeometry(r * 0.15, r * 0.1, r * 0.86), M.slot, 0, r * 0.6, 0, g);
  g.rotation.y = rnd() * 3;
  parent.add(g);
}

const CAP = [new THREE.Color('#bda483'), new THREE.Color('#8a6a48'), new THREE.Color('#141416')];
// Rastgele dizilmiş küçük dirençler ve kondansatörler. izin: yerleşilebilecek dikdörtgenler [x0, z0, x1, z1]
function passives(n: number, izin: number[][], pads: Pad[], parent: THREE.Object3D) {
  const bodies: Inst[] = [];
  const cols: THREE.Color[] = [];
  const ends: Inst[] = [];
  const used: [number, number][] = [];
  let tries = 0;
  while (bodies.length < n && tries++ < n * 40) {
    const a = izin[(rnd() * izin.length) | 0];
    const x = R(a[0] + 1, a[2] - 1);
    const z = R(a[1] + 1, a[3] - 1);
    if (used.some((u) => Math.abs(u[0] - x) < 2.4 && Math.abs(u[1] - z) < 1.9)) continue;
    used.push([x, z]);
    const k = rnd();
    const [len, wid, tall] = k < 0.55 ? [1.0, 0.5, 0.36] : k < 0.9 ? [1.6, 0.8, 0.5] : [2.0, 1.25, 0.62];
    const rot = rnd() < 0.5;
    bodies.push([x, tall / 2, z, len * 0.56, tall, wid, rot ? Math.PI / 2 : 0]);
    cols.push(CAP[rnd() < 0.45 ? 0 : rnd() < 0.4 ? 1 : 2]);
    for (const s of [-1, 1]) {
      const o = s * len * 0.39;
      ends.push([x + (rot ? 0 : o), tall / 2, z + (rot ? -o : 0), len * 0.24, tall * 1.04, wid * 1.04, rot ? Math.PI / 2 : 0]);
      pads.push({ x: x + (rot ? 0 : s * len * 0.42), z: z + (rot ? -s * len * 0.42 : 0), w: rot ? wid + 0.12 : len * 0.32, d: rot ? len * 0.32 : wid + 0.12, kind: 'pad' });
    }
  }
  inst(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62 }), bodies, parent, cols);
  inst(M.term, ends, parent);
}
function chip(x: number, z: number, w: number, d: number, parent: THREE.Object3D, pads: Pad[]) {
  put(rb(w, 0.9, d, 0.12), M.chip, x, 0.45, z, parent);
  pads.push({ x, z, w: w + 0.9, d: d + 0.9, kind: 'pad' }, { x, z, w: w + 1.7, d: d + 1.7, kind: 'silk' });
}

// Parçaların kartla birleştiği yerdeki yumuşak koyuluk. Gerçek fotoğrafta her parçanın dibi biraz karanlıktır.
let aoDoku: THREE.Texture | null = null;
function ao(x: number, z: number, w: number, d: number, parent: THREE.Object3D, y = 0.03, guc = 0.62) {
  if (!aoDoku) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    // kenarı yumuşak siyah dikdörtgen: gölge bulanıklığıyla çizilir, her tarayıcıda çalışır
    g.shadowColor = '#000';
    g.shadowBlur = 9;
    g.fillStyle = '#000';
    g.fillRect(12, 12, 40, 40);
    aoDoku = new THREE.CanvasTexture(c);
  }
  // koyuluk kartın dışına taşmaz: kenardan sarkan girişlerin lekesi havada kalmasın
  const x0 = Math.max(-50, x - ((w + 4) * 1.6) / 2);
  const x1 = Math.min(50, x + ((w + 4) * 1.6) / 2);
  const z0 = Math.max(-39.5, z - ((d + 4) * 1.6) / 2);
  const z1 = Math.min(39.5, z + ((d + 4) * 1.6) / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ map: aoDoku, transparent: true, depthWrite: false, opacity: guc }));
  m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.renderOrder = 1;
  parent.add(m);
}

export interface Kit2 { root: THREE.Group; rotor: THREE.Object3D; floorY: number }

export function buildKit2(aniso: number): Kit2 {
  const root = new THREE.Group();
  root.scale.setScalar(0.01);
  const BW = 100;
  const BD = 79;
  const pads: Pad[] = [];
  const holes: [number, number][] = [[-46, -35.5], [46, -35.5], [-46, 35.5], [46, 35.5]];

  /* ---------------------------------------------------------------- taban plakası ve kart */
  put(rb(108, 3.2, 100, 1.3, 3), M.plate, 0, -6.2, 9.5, root);
  for (const [x, z] of holes) put(new THREE.CylinderGeometry(3, 3, 3, 20), M.plate, x, -3.1, z, root);
  const kartYuz = rrShape(BW, BD, 2.2);
  for (const [x, z] of holes) {
    kartYuz.holes.push(circle(x, -z, 1.7));
    pads.push({ x, z, w: 6.2, d: 6.2, kind: 'ring' });
  }
  {
    const body = new THREE.ExtrudeGeometry(kartYuz, { depth: 1.6, bevelEnabled: false, curveSegments: 10 });
    body.rotateX(-Math.PI / 2);
    body.translate(0, -1.6, 0);
    root.add(new THREE.Mesh(body, [M.under, M.edge]));
    // üst yüz en sonda, bütün ayak izleri toplandıktan sonra eklenir (aşağıda)
  }

  /* ---------------------------------------------------------------- arka kenardaki girişler */
  const usb = (x: number) => {
    const s = rrShape(13.2, 15.7, 0.7, 0, 7.85);
    s.holes.push(rrPath(new THREE.Path(), 11.6, 4.7, 0.3, 0, 4.25), rrPath(new THREE.Path(), 11.6, 4.7, 0.3, 0, 11.55));
    shell(s, 17.5, M.steel, x, root);
    put(new THREE.BoxGeometry(12.4, 14.8, 0.6), M.dark, x, 7.85, -29.5, root);
    for (const y of [3.5, 10.8]) put(rb(10.4, 1.5, 9, 0.2), M.blue, x, y, -35.6, root);
    // üstteki iki yaylı dil ve dikiş
    for (const dx of [-3, 3]) put(rb(2.6, 0.12, 5.6, 0.05), M.term, x + dx, 15.74, -34.5, root);
    put(new THREE.BoxGeometry(13.3, 0.1, 0.24), M.dark, x, 15.7, -30.2, root);
    pads.push({ x, z: -32.2, w: 14.6, d: 18.4, kind: 'silk' });
  };
  usb(9.2);
  usb(-8.2);
  {
    // ağ girişi
    const s = rrShape(16, 13.5, 0.7, 0, 6.75);
    s.holes.push(rrPath(new THREE.Path(), 11.8, 8.6, 0.3, 0, 5.6));
    shell(s, 21, M.steel, -25.8, root);
    put(new THREE.BoxGeometry(15, 12.4, 0.6), M.dark, -25.8, 6.75, -27.5, root);
    put(rb(6.4, 0.12, 7, 0.05), M.term, -25.8, 13.54, -34, root);
    put(new THREE.BoxGeometry(16.1, 0.1, 0.24), M.dark, -25.8, 13.5, -28.5, root);
    const pins: Inst[] = [];
    for (let i = 0; i < 8; i++) pins.push([-25.8 - 3.6 + i * 1.02, 9.1, -35, 0.42, 0.3, 9]);
    inst(M.gold, pins, root);
    pads.push({ x: -25.8, z: -30.5, w: 17.4, d: 22, kind: 'silk' });
  }
  {
    // USB-C
    const s = rrShape(8.9, 3.2, 1.6, 0, 1.75);
    s.holes.push(rrPath(new THREE.Path(), 8.2, 2.5, 1.25, 0, 1.75));
    shell(s, 7.6, M.steel, -41.4, root);
    put(new THREE.BoxGeometry(8, 2.4, 0.5), M.dark, -41.4, 1.75, -35.2, root);
    put(rb(6.6, 0.7, 5, 0.2), M.plastic, -41.4, 1.75, -38, root);
    pads.push({ x: -41.4, z: -37, w: 10.4, d: 8.6, kind: 'silk' });
  }
  {
    // DisplayPort: bir köşesi pahlı geniş ağız
    const dis = new THREE.Shape();
    dis.moveTo(-8.3, 0.25);
    dis.lineTo(8.3, 0.25);
    dis.lineTo(8.3, 5.25);
    dis.lineTo(-6.3, 5.25);
    dis.lineTo(-8.3, 3.5);
    dis.closePath();
    const ic = new THREE.Path();
    ic.moveTo(-7.55, 0.95);
    ic.lineTo(7.55, 0.95);
    ic.lineTo(7.55, 4.55);
    ic.lineTo(-6.0, 4.55);
    ic.lineTo(-7.55, 3.2);
    ic.closePath();
    dis.holes.push(ic);
    shell(dis, 15.5, M.steel, 28.4, root);
    put(new THREE.BoxGeometry(15.6, 4.2, 0.5), M.dark, 28.4, 2.75, -30, root);
    put(rb(12.8, 0.9, 8, 0.2), M.plastic, 28.4, 2.75, -36.6, root);
    for (const dx of [-3.4, 3.4]) put(new THREE.BoxGeometry(2.6, 0.1, 4.4), M.dark, 28.4 + dx, 5.27, -36, root);
    pads.push({ x: 28.4, z: -33, w: 18.2, d: 16.6, kind: 'silk' });
  }
  {
    // güç girişi: karttan dışarı taşan siyah gövde
    const s = rrShape(9, 11, 0.9, 0, 5.5);
    s.holes.push(circle(0, 5.9, 3.2));
    shell(s, 14.5, M.plastic, 43, root, -43.5);
    put(new THREE.BoxGeometry(8, 10, 0.5), M.dark, 43, 5.5, -31.5, root);
    const pin = put(new THREE.CylinderGeometry(1, 1, 9, 16), M.steel, 43, 5.9, -37.5, root);
    pin.rotation.x = Math.PI / 2;
    pads.push({ x: 43, z: -35.4, w: 10.4, d: 15.6, kind: 'silk' });
  }

  /* ---------------------------------------------------------------- modül yuvası, modül */
  {
    put(rb(73.6, 5.2, 7.6, 0.35), M.conn, 0, 2.6, -14.2, root);
    put(new THREE.BoxGeometry(70.2, 1.3, 0.5), M.dark, 0, 4.0, -10.42, root);
    // yuvanın üstünde görünen temas sırası
    const temas: Inst[] = [];
    for (let i = 0; i < 132; i++) temas.push([-32.75 + i * 0.5, 5.22, -12.4, 0.27, 0.1, 2.3]);
    inst(M.gold, temas, root);
    put(new THREE.BoxGeometry(3.2, 0.12, 2.6), M.dark, 3.2, 5.22, -12.4, root); // anahtar boşluğu
    // iki uçtaki metal tutucular
    for (const s of [-1, 1]) {
      put(rb(1.3, 4.4, 15, 0.3), M.steel, s * 37.6, 2.4, -8.6, root);
      put(rb(2.6, 1.4, 2.6, 0.3), M.steel, s * 36.6, 4.2, -1.8, root);
    }
    pads.push({ x: 0, z: -14.2, w: 76, d: 9.4, kind: 'silk' });
    // modül kartı: yuvaya girer, üstü soğutucuyla kaplıdır
    put(rb(69.6, 1.2, 45, 0.25), M.under, 0, 4.0, 11.9, root);
    for (const s of [-1, 1]) {
      screw(s * 32.2, 4.6, 31.6, 1.8, M.screw, root);
      put(new THREE.CylinderGeometry(2.2, 2.2, 3.4, 18), M.tin, s * 32.2, 1.7, 31.6, root);
      for (const z of [0, 9, 18]) put(rb(3.2, 0.8, 4.4, 0.12), M.chip, s * 32.6, 5.0, z, root);
    }
  }

  /* ---------------------------------------------------------------- soğutucu ve fan */
  const rotor = new THREE.Group();
  {
    const HX = 0;
    const HZ = 14.75;
    const HW = 60;
    const HD = 44.5;
    const FX = 6; // fanın soğutucu üstündeki yeri
    put(new THREE.BoxGeometry(HW, 2, HD), M.hs, HX, 6.2, HZ, root);
    // kanatlar: yanlardan uçları görünür, öndeki ve arkadaki ikisi duvar gibi kalındır
    const kanat: Inst[] = [];
    for (let i = 0; i < 9; i++) kanat.push([HX, 11.45, HZ - HD / 2 + 1 + (i * (HD - 2)) / 8, HW, 8.5, i === 0 || i === 8 ? 2 : 1.4]);
    inst(M.hs, kanat, root);
    // üst blok: içinde fanın oturduğu yuvarlak boşluk
    const s = rrShape(HW, HD, 1.4);
    s.holes.push(circle(FX, 0, 19.3));
    const ust = new THREE.ExtrudeGeometry(s, { depth: 8.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 3, curveSegments: 40 });
    ust.rotateX(-Math.PI / 2);
    put(ust, M.hs, HX, 16.05, HZ, root);
    put(new THREE.CylinderGeometry(19.3, 19.3, 9.3, 56, 1, true), M.hsInner, HX + FX, 20.35, HZ, root);
    const taban = put(new THREE.CircleGeometry(19.3, 48), M.dark, HX + FX, 15.9, HZ, root);
    taban.rotation.x = -Math.PI / 2;
    // fan: göbek ve dokuz kıvrık kanat
    rotor.position.set(HX + FX, 16.3, HZ);
    put(new THREE.CylinderGeometry(8.9, 8.9, 7.4, 40), M.fan, 0, 3.7, 0, rotor);
    put(new THREE.CylinderGeometry(8.3, 8.9, 0.5, 40), M.fan, 0, 7.65, 0, rotor);
    put(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 16), M.dot, 0, 7.96, 0, rotor);
    const U = 6;
    const V = 4;
    for (let b = 0; b < 9; b++) {
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
        const u = i / U;
        const v = j / V;
        const r = 8.7 + u * 9.9;
        const a = (b / 9) * Math.PI * 2 - u * 0.62 + (v - 0.5) * (0.74 - u * 0.26);
        pos.push(r * Math.cos(a), 1.0 + v * 6.0, r * Math.sin(a));
      }
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
        const p = i * (V + 1) + j;
        idx.push(p, p + 1, p + V + 1, p + 1, p + V + 2, p + V + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      rotor.add(new THREE.Mesh(g, M.blade));
    }
    root.add(rotor);
    // fan kablosu ve karttaki dört bacaklı girişi
    put(rb(8.4, 5.6, 3.2, 0.3), M.plastic, -40.2, 2.8, 31.2, root);
    const yol = new THREE.CatmullRomCurve3([new THREE.Vector3(-29.6, 9, 32.5), new THREE.Vector3(-33.5, 10.4, 35), new THREE.Vector3(-38.6, 8.2, 34.2), new THREE.Vector3(-40.2, 5.4, 31.6)]);
    put(new THREE.TubeGeometry(yol, 24, 0.6, 8), M.plastic, 0, 0, 0, root);
    pads.push({ x: -40.2, z: 31.2, w: 10, d: 5, kind: 'silk' });
  }

  /* ---------------------------------------------------------------- 40 bacaklı sıra: renkli kılıflı bacaklar */
  {
    const HXp = -45.3;
    const z0 = -19.2;
    put(rb(5.3, 2.5, 51.4, 0.25), M.plastic, HXp, 1.25, z0 + 24.13, root);
    const Y = '#2f9e4f';
    const K = '#17181a';
    const KR = '#c23a2c';
    const MV = '#2162c4';
    const tek = [KR, Y, Y, Y, K, Y, Y, Y, KR, Y, Y, Y, K, MV, Y, Y, Y, Y, Y, K];
    const cift = [KR, KR, K, Y, Y, K, Y, Y, Y, K, Y, Y, K, MV, K, Y, K, Y, Y, Y];
    const kilif: Inst[] = [];
    const renk: THREE.Color[] = [];
    const uc: Inst[] = [];
    for (let i = 0; i < 20; i++) for (const s of [0, 1]) {
      const x = HXp + (s ? -1.27 : 1.27);
      const z = z0 + i * 2.54;
      kilif.push([x, 5.4, z, 2.05, 5.9, 2.05]);
      renk.push(new THREE.Color((s ? cift : tek)[i]));
      uc.push([x, 8.5, z, 0.64, 0.5, 0.64]);
    }
    inst(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }), kilif, root, renk);
    inst(M.gold, uc, root);
    pads.push({ x: HXp, z: z0 + 24.13, w: 6.6, d: 53, kind: 'silk' });
  }

  /* ---------------------------------------------------------------- kamera girişleri, düğme, küçük sıra */
  for (const z of [-12.5, 10.5]) {
    put(rb(4.4, 2.7, 16.6, 0.3), M.fpc, 44.4, 1.35, z, root);
    put(rb(1.3, 1.1, 15.6, 0.2), M.latch, 45.6, 2.75, z, root);
    pads.push({ x: 44.4, z, w: 6.4, d: 18.4, kind: 'silk' });
  }
  put(rb(4.2, 1.6, 3.4, 0.2), M.steel, 40.5, 0.8, 30.5, root);
  put(new THREE.CylinderGeometry(1, 1, 0.8, 16), M.plastic, 40.5, 2.0, 30.5, root);
  pads.push({ x: 40.5, z: 30.5, w: 6, d: 5, kind: 'silk' });
  {
    put(rb(31, 2.4, 2.5, 0.2), M.plastic, -8, 1.2, 37.2, root);
    const p: Inst[] = [];
    for (let i = 0; i < 12; i++) p.push([-8 - 13.97 + i * 2.54, 3.9, 37.2, 0.64, 3.4, 0.64]);
    inst(M.gold, p, root);
    pads.push({ x: -8, z: 37.2, w: 32.6, d: 3.6, kind: 'silk' });
  }

  /* ---------------------------------------------------------------- yongalar ve küçük parçalar */
  chip(18.5, -23.4, 5, 5, root, pads);
  chip(-14, -23.6, 4, 4, root, pads);
  chip(38.5, 20.5, 3.2, 4.4, root, pads);
  chip(-37.5, -27, 3.4, 3.4, root, pads);
  chip(31, -22.5, 3, 5.4, root, pads);
  passives(120, [[-37, -27.5, 36, -19.2], [36.5, -4, 42, 3], [35, 13, 48, 28], [-41.5, -31, -37.5, 28], [8.5, 35.8, 36, 38.4], [-36, -31, 36, -27.6], [38.6, 19, 42, 27]], pads, root);

  /* ---------------------------------------------------------------- kartın üst yüzü ve köşe vidaları */
  {
    const tex = boardTextures(BW, BD, pads, { base: '#0a0b0c', trace: 'rgba(255,255,255,.035)', silk: '#dfe0da', seed: 7 }, aniso);
    const face = new THREE.ShapeGeometry(kartYuz, 10);
    face.rotateX(-Math.PI / 2);
    const f = new THREE.Mesh(face, new THREE.MeshPhysicalMaterial({ map: tex.map, roughnessMap: tex.mix, metalnessMap: tex.mix, roughness: 1, metalness: 1, clearcoat: 0.22, clearcoatRoughness: 0.42, envMapIntensity: 0.5 }));
    f.position.y = 0.015;
    root.add(f);
  }
  for (const [x, z] of holes) screw(x, 0, z, 2.3, M.screwB, root);
  // koyuluklar: girişlerin, yuvanın, soğutucunun ve sıraların dibi; kartın taban plakasına oturduğu yer
  for (const [x, z, w, d] of [[9.2, -32.2, 13.2, 17.5], [-8.2, -32.2, 13.2, 17.5], [-25.8, -30.5, 16, 21], [-41.4, -37, 8.9, 7.6], [28.4, -33, 16.6, 15.5], [43, -35.4, 9, 14.5],
    [0, -14.2, 73.6, 7.6], [0, 13, 64, 50], [-45.3, 4.9, 5.3, 51.4], [44.4, -12.5, 4.4, 16.6], [44.4, 10.5, 4.4, 16.6], [-8, 37.2, 31, 2.5], [-40.2, 31.2, 8.4, 3.2]]) ao(x, z, w, d, root);

  return { root, rotor, floorY: -0.078 };
}
