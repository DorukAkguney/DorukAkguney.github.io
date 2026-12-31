// Sıkıştırma ekranı. Bir kare üç katmana ayrılır: üstte nesneler (tam ayrıntı), ortada bit haritası, altta kaba zemin.
// Fikrin çizimidir, kodlayıcı çıktısı değildir. Sayfada da böyle yazıyor. Kutular elle işaretlendi.
// Aşamayı kaydırma belirler: 0 tespit, 1 ayır, 2 gönder.
import { KUTULAR } from './kutular';
import { buyuk, t as cevir } from './dil';
import { clamp, ease, fit } from './arac';

const L = 520; // katmanın kenarı, fotoğraf pikseli
const KX = 130; // kesitin fotoğraftaki sol üst köşesi
const KY = 1070;
const B = 20; // kaba zeminin blok boyu
const IRI = L / 8; // bit haritasının iri hücresi
const BOSLUK = 205; // katmanlar arası açıklık
const PHI = 0.82; // bakış eğimi
const TH0 = -0.44; // duruş açısı
const VURGU = '#ff5a36';

type Kutu = [number, number, number, number];
const NESNE: Kutu[] = KUTULAR.map((b): Kutu => [b[0] - KX - 6, b[1] - KY - 6, b[2] - KX + 6, b[3] - KY + 6])
  .filter((b) => b[2] > 40 && b[0] < L - 40 && b[3] > 40 && b[1] < L - 40)
  .map((b): Kutu => [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(L, b[2]), Math.min(L, b[3])]);

// bit haritası: nesneye değen iri hücre 16 ince hücreye bölünür
const INCE: [number, number, boolean][] = [];
const BOS: [number, number][] = [];
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  const deg = (x0: number, y0: number, w: number) => NESNE.some((n) => n[0] < x0 + w && n[2] > x0 && n[1] < y0 + w && n[3] > y0);
  if (!deg(x * IRI, y * IRI, IRI)) {
    BOS.push([x * IRI, y * IRI]);
    continue;
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const u = x * IRI + (i * IRI) / 4;
    const v = y * IRI + (j * IRI) / 4;
    INCE.push([u, v, deg(u, v, IRI / 4)]);
  }
}

const tuval = (w: number, h: number) => {
  const k = document.createElement('canvas');
  k.width = w;
  k.height = h;
  return k;
};

export function katman(cv: HTMLCanvasElement, img: HTMLImageElement, still: boolean) {
  let hazir = false;
  const tam = tuval(L, L);
  const kaba = tuval(L, L);
  const nes = tuval(L, L);
  const golge = tuval(160, 160);
  {
    const g = golge.getContext('2d')!;
    g.shadowColor = '#000';
    g.shadowBlur = 26;
    g.fillStyle = '#000';
    g.fillRect(44, 44, 72, 72);
  }
  function kur() {
    const t = tam.getContext('2d')!;
    t.drawImage(img, KX, KY, L, L, 0, 0, L, L);
    // kaba zemin: fotoğraf küçültülüp bloklar hâlinde geri büyütülür
    const n = L / B;
    const kucuk = tuval(n, n);
    const kc = kucuk.getContext('2d')!;
    kc.imageSmoothingQuality = 'high';
    kc.drawImage(tam, 0, 0, n, n);
    const k = kaba.getContext('2d')!;
    k.imageSmoothingEnabled = false;
    k.drawImage(kucuk, 0, 0, L, L);
    k.fillStyle = 'rgba(8,9,11,.1)';
    k.fillRect(0, 0, L, L);
    k.strokeStyle = 'rgba(0,0,0,.16)';
    k.lineWidth = 1;
    k.beginPath();
    for (let i = B; i < L; i += B) {
      k.moveTo(i + 0.5, 0);
      k.lineTo(i + 0.5, L);
      k.moveTo(0, i + 0.5);
      k.lineTo(L, i + 0.5);
    }
    k.stroke();
    const o = nes.getContext('2d')!;
    for (const [x0, y0, x1, y1] of NESNE) o.drawImage(tam, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    hazir = true;
  }

  // durum
  let asama = 0;
  let hT = 0; // açıklık hedefi
  let hK = 0; // kaba zemin hedefi
  let t = 0;
  let kb = 0;
  let kutuT0 = still ? -1e6 : 1e15; // ekrana gelinene kadar kutular çizilmez
  let gonT0 = -1;
  let last = 0;
  let th = TH0;
  let vth = 0;
  let elle = false;

  // yana sürüklemek çevirir, dikey kaydırma sayfaya kalır
  let px = 0;
  let down = false;
  cv.addEventListener('pointerdown', (e) => {
    down = true;
    elle = true;
    px = e.clientX;
    vth = 0;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - px;
    px = e.clientX;
    th = clamp(th + dx * 0.006, -1.25, 0.55);
    vth = dx * 0.006 * 60;
  });
  const up = () => (down = false);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', up);

  return {
    adim(i: number) {
      if (i === asama && (i !== 2 || gonT0 >= 0)) return;
      asama = i;
      hT = i === 1 ? 1 : 0;
      hK = i === 0 ? 0 : 1;
      gonT0 = i === 2 ? performance.now() : -1;
      if (still) {
        t = hT;
        kb = hK;
        if (i === 2) gonT0 = -1e6;
      }
    },
    gir() {
      // her gelişte kutular yeniden belirir
      if (!still && asama === 0) kutuT0 = performance.now();
      else if (kutuT0 > 1e14) kutuT0 = -1e6;
    },
    draw(now: number) {
      const { c, W, H, D } = fit(cv);
      if (!W || !H) return;
      if (!hazir) {
        if (img.complete && img.naturalWidth) kur();
        else return;
      }
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      t += (hT - t) * (1 - Math.exp(-dt * 5.2));
      kb += (hK - kb) * (1 - Math.exp(-dt * 7));
      if (!down) {
        th = clamp(th + vth * dt, -1.25, 0.55);
        vth *= Math.exp(-dt * 5);
      }
      const sal = elle || still ? 0 : Math.sin(now / 5200) * 0.05;
      const a = th + sal;
      c.clearRect(0, 0, W, H);

      // yerleşim: sağda etiketlere yer kalır
      const genis = W > 560;
      const buyut = genis ? Math.min(1.6, Math.max(1, W / 780)) : 1; // geniş ekranda etiketler de büyür
      const pay = genis ? 170 * buyut : 92;
      const ust = genis ? 70 : 60;
      const alt = genis ? 56 : 46;
      const sp = Math.sin(PHI);
      const cp = Math.cos(PHI);
      // kapalıyken kare büyür ve ortalanır, açılınca etiketlere yer açmak için küçülüp sola kayar
      const sAcik = Math.min((W - pay - 26) / (L * 1.38), (H - ust - alt) / (L * sp * 1.38 + 2 * BOSLUK * cp));
      const sKapali = Math.min((W - 36) / (L * 1.38), (H - ust - alt) / (L * sp * 1.38)) * 0.93;
      const s = sKapali + (sAcik - sKapali) * t;
      const cx = W / 2 + (8 - pay / 2) * t;
      const cy = ust + (H - ust - alt) / 2 + BOSLUK * cp * s * t;
      const co = Math.cos(a);
      const si = Math.sin(a);
      const A = s * co;
      const Bq = s * sp * si;
      const C = -s * si;
      const Dq = s * sp * co;
      const E = cx - (s * L * (co - si)) / 2;
      const F0 = cy - (s * sp * L * (si + co)) / 2;
      const yuz = (z: number, dy = 0) => c.setTransform(D * A, D * Bq, D * C, D * Dq, D * E, D * (F0 - s * z * cp + dy));
      const nokta = (u: number, v: number, z: number): [number, number] => [A * u + C * v + E, Bq * u + Dq * v + F0 - s * z * cp];
      const ciz = 1 / s; // bir ekran pikseli, katman biriminde
      const yuzme = (i: number) => (still ? 0 : Math.sin(now / 1500 + i * 1.9) * 5 * t);
      const z1 = BOSLUK * t + yuzme(1);
      const z2 = 2 * BOSLUK * t + yuzme(2);

      // zemindeki gölge
      yuz(-46);
      c.globalAlpha = 0.6;
      c.drawImage(golge, (-44 * L) / 72, (-44 * L) / 72, (160 * L) / 72, (160 * L) / 72);
      c.globalAlpha = 1;

      // 1. alt katman: zemin
      yuz(0, 5);
      c.fillStyle = '#040506';
      c.fillRect(0, 0, L, L);
      yuz(0);
      c.imageSmoothingQuality = 'high';
      c.drawImage(tam, 0, 0);
      if (kb > 0.004) {
        c.globalAlpha = clamp(kb);
        c.drawImage(kaba, 0, 0);
        c.globalAlpha = 1;
      }
      if (t > 0.01) {
        c.fillStyle = `rgba(4,5,6,${(0.62 * clamp(t * 1.4)).toFixed(3)})`;
        for (const [x0, y0, x1, y1] of NESNE) c.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      // gönderme: zeminin üstünden bir ışık bandı geçer
      const gon = gonT0 < 0 ? -1 : still ? 2 : (now - gonT0) / 1700;
      if (gon > 0.35 && gon < 1.15) {
        const u = ((gon - 0.35) / 0.8) * (L + 90) - 90;
        const x0 = clamp(u, 0, L);
        const x1 = clamp(u + 90, 0, L);
        const g = c.createLinearGradient(u, 0, u + 90, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,.3)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x0, 0, x1 - x0, L);
      }
      c.strokeStyle = 'rgba(255,255,255,.2)';
      c.lineWidth = ciz;
      c.strokeRect(0, 0, L, L);

      // 2. orta katman: bit haritası
      const ma = ease(t * 1.5);
      if (ma > 0.01) {
        yuz(z1, 3);
        c.globalAlpha = ma;
        c.fillStyle = 'rgba(255,255,255,.1)';
        c.fillRect(0, 0, L, L);
        yuz(z1);
        c.fillStyle = 'rgba(14,16,20,.5)';
        c.fillRect(0, 0, L, L);
        c.strokeStyle = 'rgba(255,255,255,.17)';
        c.lineWidth = ciz;
        c.beginPath();
        for (const [x, y] of BOS) c.rect(x, y, IRI, IRI);
        c.stroke();
        c.fillStyle = 'rgba(255,90,54,.42)';
        c.beginPath();
        for (const [x, y, dolu] of INCE) if (dolu) c.rect(x, y, IRI / 4, IRI / 4);
        c.fill();
        c.strokeStyle = 'rgba(255,90,54,.72)';
        c.beginPath();
        for (const [x, y] of INCE) c.rect(x, y, IRI / 4, IRI / 4);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.34)';
        c.lineWidth = ciz * 1.2;
        c.strokeRect(0, 0, L, L);
        c.globalAlpha = 1;
      }

      // 3. üst katman: nesneler
      yuz(z2);
      if (t > 0.01) {
        c.globalAlpha = clamp(t * 1.5);
        c.fillStyle = 'rgba(255,255,255,.035)';
        c.fillRect(0, 0, L, L);
        c.strokeStyle = 'rgba(255,255,255,.3)';
        c.lineWidth = ciz * 1.2;
        c.strokeRect(0, 0, L, L);
        c.globalAlpha = 1;
      }
      c.drawImage(nes, 0, 0);
      NESNE.forEach(([x0, y0, x1, y1], i) => {
        const yas = clamp((now - kutuT0 - 250 - i * 150) / 340);
        if (yas <= 0) return;
        const g = (1 - ease(yas)) * 16;
        // gönderme anında nesneler sırayla parlar
        const pa = gon < 0 ? 0 : Math.max(0, 1 - Math.abs((gon * 2.6 - i * 0.22 - 0.3) / 0.3));
        if (pa > 0) {
          c.fillStyle = `rgba(255,90,54,${(0.5 * pa).toFixed(3)})`;
          c.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
        c.globalAlpha = yas;
        c.strokeStyle = VURGU;
        c.lineWidth = ciz * (1.6 + pa);
        c.strokeRect(x0 - g, y0 - g, x1 - x0 + 2 * g, y1 - y0 + 2 * g);
        c.globalAlpha = 1;
      });

      // etiketler: her katmanın en sağdaki köşesinden çıkar
      const ea = ease((t - 0.5) / 0.5);
      c.setTransform(D, 0, 0, D, 0, 0);
      if (ea > 0.01) {
        const lx = cx + s * L * 0.69 + (genis ? 26 : 12);
        const satir: [number, string, string][] = [[z2, cevir('Objects'), cevir('full detail')], [z1, cevir('Bit map'), cevir('bits per block')], [0, cevir('Background'), cevir('coarse blocks')]];
        c.textBaseline = 'alphabetic';
        for (const [z, ad, alt2] of satir) {
          const ks = [nokta(0, 0, z), nokta(L, 0, z), nokta(L, L, z), nokta(0, L, z)].sort((p, q) => q[0] - p[0])[0];
          c.globalAlpha = ea;
          c.strokeStyle = 'rgba(255,255,255,.45)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(ks[0] + 3, ks[1]);
          c.lineTo(lx - 6, ks[1]);
          c.stroke();
          c.fillStyle = VURGU;
          c.fillRect(ks[0] - 2, ks[1] - 2, 4, 4);
          c.fillStyle = '#f1f0ec';
          c.font = `500 ${genis ? 11 * buyut : 10}px Mono, monospace`;
          c.letterSpacing = '0.06em';
          c.fillText(buyuk(ad), lx, ks[1] - 3);
          c.letterSpacing = '0px';
          c.fillStyle = 'rgba(241,240,236,.64)';
          c.font = `400 ${genis ? 13 * buyut : 11.5}px Atkinson, sans-serif`;
          c.fillText(alt2, lx, ks[1] + (genis ? 13 * buyut : 11));
        }
        c.globalAlpha = 1;
      }
    },
  };
}
