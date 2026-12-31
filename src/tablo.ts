// Tablo ekranı, üç aşama. 0: çizimin tamamı. 1: malzeme tablosu açık mavi çerçeveyle bulunur. 2: tablo çizimden çıkar ve okunur.
// Çizim sentetik (gerçek proje değil), anteti bilerek bulanık. İlk 26 satır ve kırmızı işaret programın bu çizimdeki kendi çıktısı,
// sonraki satırlar tabloyu uzatmak için eklendi (tools/cizim_hazirla.py). Çizimin içindeki tablo da aynı veriden çizilir.
import { clamp, ease, fit } from './arac';
import { t, turkce } from './dil';
import { BASLIK, BIRIM, CIZIMDE, ISARET, KUTU as T, NEDEN, ORAN, SATIR } from './tabloveri';

const MAVI = '#7fd4ff';
const KIRMIZI = '#ff5a36';
const EN = [0.143, 0.324, 0.2, 0.133, 0.2];
const SAGA = [false, false, true, true, true];
const R = SATIR.length;
const [IS, IK] = ISARET[0]; // işaretli hücre: satır, sütun
const HIZ = 24; // bir satırın okunma süresi, ms

// çizimin içindeki tablo: veriden bir kez çizilir, sonra resim gibi kullanılır
function tabloResmi() {
  const k = document.createElement('canvas');
  const sw = 560;
  const sh = 26;
  k.width = sw;
  k.height = sh * (R + 1);
  const c = k.getContext('2d')!;
  c.fillStyle = '#e9e9e9';
  c.fillRect(0, 0, k.width, k.height);
  c.strokeStyle = '#1a1a1a';
  c.fillStyle = '#1a1a1a';
  c.lineWidth = 1;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.beginPath();
  for (let r = 0; r <= R; r++) {
    c.font = `${r ? 400 : 700} 15px Arial, Helvetica, sans-serif`;
    let x = 0;
    (r ? CIZIMDE[r - 1] : BASLIK).forEach((h, j) => {
      c.fillText(h, x + (EN[j] * sw) / 2, r * sh + sh / 2 + 1);
      x += EN[j] * sw;
    });
    c.moveTo(0, r * sh + 0.5);
    c.lineTo(sw, r * sh + 0.5);
  }
  let x = 0;
  for (let j = 0; j < EN.length - 1; j++) {
    x += EN[j] * sw;
    c.moveTo(Math.round(x) + 0.5, 0);
    c.lineTo(Math.round(x) + 0.5, k.height);
  }
  c.stroke();
  c.lineWidth = 4;
  c.strokeRect(0, 0, sw, k.height);
  c.strokeRect(0, 0, sw, sh);
  return k;
}

export function tablo(cv: HTMLCanvasElement, img: HTMLImageElement, still: boolean) {
  let tResim: HTMLCanvasElement | null = null;
  let asama = 0;
  let p1 = 0;
  let p2 = 0;
  let last = 0;
  let okuT0 = -1;
  let kay = 0; // tablonun kaç satır yukarı kaydığı
  return {
    adim(i: number) {
      if (i === asama) return;
      asama = i;
      okuT0 = i === 2 ? performance.now() : -1;
      if (i !== 2) kay = 0;
      if (still) {
        p1 = i >= 1 ? 1 : 0;
        p2 = i >= 2 ? 1 : 0;
        if (i === 2) okuT0 = -1e6;
      }
    },
    draw(now: number) {
      const { c, W, H } = fit(cv);
      if (!W || !H) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      p1 += ((asama >= 1 ? 1 : 0) - p1) * (1 - Math.exp(-dt * 6));
      p2 += ((asama >= 2 ? 1 : 0) - p2) * (1 - Math.exp(-dt * 5.5));
      const e1 = ease(p1);
      const e2 = ease(p2);
      c.clearRect(0, 0, W, H);
      const genis = W > 560;
      const buyut = genis ? clamp(W / 780, 1, 1.6) : 1;
      const ust = genis ? 76 : 62;
      const alt = genis ? 64 : 56;
      const yan = genis ? 36 : 12;

      // çizim: okuma aşamasında biraz küçülüp geri çekilir
      const kuc = 1 - 0.1 * e2;
      const pw = Math.min(W - 2 * yan, (H - ust - alt) * ORAN) * kuc;
      const ph = pw / ORAN;
      const px = (W - pw) / 2;
      const py = ust + (H - ust - alt - ph) / 2;
      c.shadowColor = 'rgba(0,0,0,.55)';
      c.shadowBlur = 28;
      c.shadowOffsetY = 12;
      c.fillStyle = '#ebebeb';
      c.fillRect(px, py, pw, ph);
      c.shadowColor = 'transparent';
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      if (img.complete && img.naturalWidth) {
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, px, py, pw, ph);
        // tablo çizimdeki yerine oturur
        if (!tResim) tResim = tabloResmi();
        c.drawImage(tResim, px + T[0] * pw, py + T[1] * ph, (T[2] - T[0]) * pw, (T[3] - T[1]) * ph);
      }
      // ilk aşamada çizimin üstünden ince bir tarama ışığı geçer
      if (!still && e1 < 0.6) {
        const f = (now / 3200) % 1.5;
        if (f < 1) {
          const bx = px + f * (pw + 70) - 70;
          const g = c.createLinearGradient(bx, 0, bx + 70, 0);
          g.addColorStop(0, 'rgba(127,212,255,0)');
          g.addColorStop(0.5, `rgba(127,212,255,${(0.34 * (1 - e1 / 0.6)).toFixed(3)})`);
          g.addColorStop(1, 'rgba(127,212,255,0)');
          c.save();
          c.beginPath();
          c.rect(px, py, pw, ph);
          c.clip();
          c.fillStyle = g;
          c.fillRect(bx, py, 70, ph);
          c.restore();
        }
      }
      // tablonun dışı kararır, tablo çıkınca eski yeri de kararır
      const tx = px + T[0] * pw;
      const ty = py + T[1] * ph;
      const tw = (T[2] - T[0]) * pw;
      const th = (T[3] - T[1]) * ph;
      if (e1 > 0.01) {
        c.fillStyle = `rgba(9,10,13,${(0.6 * e1 + 0.22 * e2).toFixed(3)})`;
        c.fillRect(px, py, tx - px, ph);
        c.fillRect(tx + tw, py, px + pw - tx - tw, ph);
        c.fillRect(tx, py, tw, ty - py);
        c.fillRect(tx, ty + th, tw, py + ph - ty - th);
        if (e2 > 0.01) {
          c.fillStyle = `rgba(9,10,13,${(0.8 * e2).toFixed(3)})`;
          c.fillRect(tx, ty, tw, th);
        }
      }

      // tablo kartı: çizimdeki yerinden çıkıp büyür. Bütün satırlar sığmaz, pencere kayar.
      const N = Math.min(R, genis ? 13 : 9);
      const notH = genis ? 50 * buyut : 42;
      const kw = Math.min(W - 2 * (genis ? 60 : 14), genis ? 620 * buyut : 1e4);
      const rh = clamp((H - ust - alt - 8 - notH) / (N + 1), 18, genis ? 40 * buyut : 30);
      const kh = rh * (N + 1) + notH;
      const kx = (W - kw) / 2;
      const ky = ust + (H - ust - alt - kh) / 2;
      const rx = tx + (kx - tx) * e2;
      const ry = ty + (ky - ty) * e2;
      const rw = tw + (kw - tw) * e2;
      const rhh = th + (kh - th) * e2;

      if (e2 > 0.01) {
        c.globalAlpha = clamp(e2 * 1.6);
        c.shadowColor = 'rgba(0,0,0,.6)';
        c.shadowBlur = 30;
        c.shadowOffsetY = 14;
        c.fillStyle = '#ffffff';
        c.fillRect(rx, ry, rw, rhh);
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        c.globalAlpha = 1;
        const ya = clamp((e2 - 0.72) / 0.28);
        if (ya > 0) {
          const nh = notH * e2;
          const sr = (rhh - nh) / (N + 1);
          const okunan = okuT0 < 0 ? -1 : still ? 999 : (now - okuT0 - 520) / HIZ;
          // okurken son okunan satır görünür kalır, bitince işaretli satır ortaya gelir
          const bitti = okunan > R + 7;
          const hedef = bitti ? clamp(IS - Math.floor(N / 2), 0, R - N) : clamp(okunan - (N - 2), 0, R - N);
          kay = still ? hedef : kay + (hedef - kay) * (1 - Math.exp(-dt * (bitti ? 5 : 14)));
          c.globalAlpha = ya;
          c.fillStyle = '#e9edf1';
          c.fillRect(rx, ry, rw, sr);
          const fs = clamp(sr * 0.43, 9.5, 15 * buyut);
          const ic = Math.max(6, rw * 0.022);
          c.textBaseline = 'middle';
          const yaz = (s: string, k: number, y: number, x0: number) => {
            if (SAGA[k]) {
              c.textAlign = 'right';
              c.fillText(s, x0 + EN[k] * rw - ic, y);
            } else {
              c.textAlign = 'left';
              c.fillText(s, x0 + ic, y);
            }
          };
          // gövde: yalnızca pencereye düşen satırlar çizilir
          c.save();
          c.beginPath();
          c.rect(rx, ry + sr, rw, sr * N);
          c.clip();
          const sat = Math.floor(okunan);
          for (let r = Math.max(0, Math.floor(kay)); r < Math.min(R, Math.ceil(kay) + N + 1); r++) {
            const y0 = ry + sr * (1 + r - kay);
            if (r === sat && !bitti) {
              c.fillStyle = 'rgba(127,212,255,.42)';
              c.fillRect(rx, y0, rw, sr);
            }
            if (r === IS && okunan > IS) {
              let ix = rx;
              for (let k = 0; k < IK; k++) ix += EN[k] * rw;
              c.fillStyle = KIRMIZI;
              c.fillRect(ix, y0, EN[IK] * rw, sr);
            }
            c.strokeStyle = '#cfd5db';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(rx, Math.round(y0 + sr) + 0.5);
            c.lineTo(rx + rw, Math.round(y0 + sr) + 0.5);
            c.stroke();
            if (r > okunan) continue;
            c.font = `500 ${fs.toFixed(1)}px Mono, monospace`;
            c.fillStyle = '#131315';
            let x = rx;
            SATIR[r].forEach((h, k) => {
              yaz(h, k, y0 + sr / 2 + 0.5, x);
              x += EN[k] * rw;
            });
          }
          c.restore();
          // sütun çizgileri ve başlık
          c.strokeStyle = '#cfd5db';
          c.lineWidth = 1;
          c.beginPath();
          let x = rx;
          for (let k = 0; k < EN.length - 1; k++) {
            x += EN[k] * rw;
            c.moveTo(Math.round(x) + 0.5, ry);
            c.lineTo(Math.round(x) + 0.5, ry + sr * (N + 1));
          }
          c.moveTo(rx, Math.round(ry + sr) + 0.5);
          c.lineTo(rx + rw, Math.round(ry + sr) + 0.5);
          c.stroke();
          c.fillStyle = '#4b5057';
          c.font = `500 ${(fs * 0.82).toFixed(1)}px Mono, monospace`;
          x = rx;
          BASLIK.forEach((b, k) => {
            yaz(genis && BIRIM[k] ? `${b} ${BIRIM[k]}` : b, k, ry + sr / 2 + 0.5, x);
            x += EN[k] * rw;
          });
          // alt not: programın neyi neden işaretlediği
          c.textAlign = 'left';
          const ny = ry + sr * (N + 1);
          c.fillStyle = '#f4f5f7';
          c.fillRect(rx, ny, rw, nh);
          const na = still ? 1 : clamp((okunan - R - 7) / 6);
          if (na > 0) {
            c.globalAlpha = ya * na;
            const kare = Math.min(11 * buyut, nh * 0.26);
            c.fillStyle = KIRMIZI;
            c.fillRect(rx + ic, ny + nh / 2 - kare / 2, kare, kare);
            c.fillStyle = '#131315';
            c.font = `500 ${(fs * 0.86).toFixed(1)}px Mono, monospace`;
            c.fillText(turkce() ? `${SATIR[IS][0]} ${BASLIK[IK]}: ${SATIR[IS][IK]} olarak okundu` : `${SATIR[IS][0]} ${BASLIK[IK]}: read as ${SATIR[IS][IK]}`, rx + ic + kare + 8, ny + nh * 0.32);
            c.fillStyle = '#4b5057';
            c.fillText(turkce() ? `İşaretlendi. ${t(NEDEN)}.` : `Flagged. ${NEDEN}.`, rx + ic + kare + 8, ny + nh * 0.7);
          }
          c.globalAlpha = 1;
        }
      }

      // açık mavi çerçeve: tablonun çevresinde çizilir, sonra kartla birlikte büyür
      if (e1 > 0.01) {
        const cev = 2 * (rw + rhh);
        c.strokeStyle = MAVI;
        c.lineWidth = genis ? 2.5 : 2;
        c.setLineDash([cev * e1, cev]);
        c.strokeRect(rx, ry, rw, rhh);
        c.setLineDash([]);
        const ka = clamp((e1 - 0.55) / 0.45) * (1 - clamp(e2 * 2.2));
        if (ka > 0.01) {
          const yazi = t('TABLE');
          c.globalAlpha = ka;
          c.font = `500 ${genis ? 12 : 10.5}px Mono, monospace`;
          const w = c.measureText(yazi).width + 14;
          const hh = genis ? 24 : 20;
          c.fillStyle = MAVI;
          c.fillRect(rx - 1, ry - hh, w, hh);
          c.fillStyle = '#0b0c0f';
          c.textBaseline = 'middle';
          c.fillText(yazi, rx + 6, ry - hh / 2 + 0.5);
          c.globalAlpha = 1;
        }
      }
    },
  };
}
