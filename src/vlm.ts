// Dedektör ve VLM ekranı, iki aşama. 0: videonun üstünde kutular. 1: monitör gelir, dedektör emin olmadığı kutuyu VLM'e sorar.
// Video Doruk'un kendi çekimi, ilk kareye sabitlendi. Kutular bu sayfa için sonradan çizildi, sistemin çıktısı değil:
// duran araçlar elle, yoldaki araçlar ve yürüyüş yolundaki yayalar basit bir hareket izlemesiyle (tools/iz_cikar.py).
// Monitördeki sayılar sistemin gerçek bir çalıştırmasının kaydından (27 Aralık 2026 ekran görüntüsü).
import { clamp, ease, fit } from './arac';
import { dilDegisince, t, turkce } from './dil';

interface Izler { kare: number; fps: number; izler: { tur: string; ilk: number; kutu: number[][] }[] }
type Sabit = [number, number, number, number, string];
const EN = 846;
const BOY = 560;
const SABIT: Sabit[] = [
  [594, 281, 825, 391, 'bus'],
  [700, 437, 800, 494, 'car'],
  [0, 367, 74, 393, 'car'],
  [0, 389, 88, 438, 'car'],
  [24, 403, 122, 456, 'car'],
  [59, 449, 176, 505, 'car'],
  [99, 494, 220, 560, 'car'],
  [134, 528, 262, 560, 'car'],
];
const TUZAK: Sabit = [206, 361, 244, 385, 'car']; // yoldaki rögar kapağı: dedektörün yanılabileceği bir yer olarak çizilir
// kayıttaki dört soru. hedef: SABIT içindeki kutu, -1 ise tuzak kutu
const OLAY = [
  { no: 22, saat: '14:06:34', sonra: '14:06:35', guven: '0.30', evet: true, ms: 364, kare: 11, bosluk: 53, hedef: 2 },
  { no: 23, saat: '14:06:46', sonra: '14:06:47', guven: '0.89', evet: true, ms: 366, kare: 11, bosluk: 54, hedef: 1 },
  { no: 24, saat: '14:06:58', sonra: '14:06:59', guven: '0.31', evet: true, ms: 360, kare: 11, bosluk: 49, hedef: 7 },
  { no: 21, saat: '14:06:22', sonra: '14:06:23', guven: '0.47', evet: false, ms: 362, kare: 11, bosluk: 50, hedef: -1 },
];
const T_ALARM = 2.0; // videonun her turunda sorunun sorulduğu an, sn
const VURGU = '#ff5a36';
const MAVI = '#7fd4ff';
const BEYAZ = '#f1f0ec';
const SARI = '#ffd98a';

export function vlm(video: HTMLVideoElement, cv: HTMLCanvasElement, videoUrl: string, izlerUrl: string, still: boolean) {
  const $ = (id: string) => document.getElementById(id)!;
  const rozet = $('mRozet');
  const satir = $('mSatir');
  const bar = $('mBar');
  const olayListe = $('mOlay');
  const sArac = $('sArac');
  const sYaya = $('sYaya');
  let izler: Izler | null = null;
  let istendi = false;
  let asama = 0;
  let t0 = -1;
  let dongu = 0;
  let sonVt = 0;
  let anahtar = '';
  let sonSay = '';
  // olay kaydı: metin değil olayın kendisi tutulur, böylece dil değişince satırlar yeniden yazılabilir
  type Kayit = { tur: 'soru' | 'alarm' | 'cevap'; o: (typeof OLAY)[number] };
  const kayit: Kayit[] = [];
  let sonFaz = 'bekle';
  let sonO = OLAY[0];
  const satirYaz = ({ tur, o }: Kayit) => {
    if (tur === 'soru') return turkce() ? `${o.saat} VLM'e soruldu, soru ${o.no}: araba mı?` : `${o.saat} VLM asked, question ${o.no}: car?`;
    if (tur === 'alarm') return `${o.saat} Alarm ${o.no}: car ${o.guven}`;
    return turkce() ? `${o.sonra} VLM cevabı ${o.no}: ${o.evet ? 'evet' : 'hayır'}, ${o.ms} ms` : `${o.sonra} VLM answer ${o.no}: ${o.evet ? 'yes' : 'no'}, ${o.ms} ms`;
  };

  function yukle() {
    if (istendi) return;
    istendi = true;
    video.src = videoUrl;
    if (still) video.preload = 'auto';
    fetch(izlerUrl)
      .then((r) => r.json())
      .then((j: Izler) => (izler = j))
      .catch(() => {});
  }
  function olayYaz() {
    olayListe.replaceChildren(
      ...kayit.slice(0, 6).map((k) => {
        const li = document.createElement('li');
        li.textContent = satirYaz(k);
        return li;
      }),
    );
  }
  // monitörün yazıları: durum değişince ve dil değişince yazılır
  function yaziYaz() {
    const o = sonO;
    if (sonFaz === 'bekle') {
      rozet.textContent = t('Waiting');
      satir.textContent = t('No open question. The detector runs on every frame.');
    } else if (sonFaz === 'soruldu') {
      rozet.textContent = t('Asked');
      satir.textContent = turkce() ? `Soru ${o.no}: bu bir araba mı? 256 px'lik kesit VLM'e gidiyor.` : `Question ${o.no}: is this a car? A 256 px crop goes to the VLM.`;
    } else {
      rozet.textContent = t(o.evet ? 'Yes' : 'No');
      satir.textContent = turkce()
        ? `Cevap ${o.ms} ms'de geldi. Dedektör bu sürede ${o.kare} kare işledi. En uzun boşluk ${o.bosluk} ms.`
        : `Answer in ${o.ms} ms. The detector processed ${o.kare} frames in that time. Longest gap ${o.bosluk} ms.`;
    }
    olayYaz();
  }
  dilDegisince(yaziYaz);
  // monitör yalnızca durum değişince yazılır
  function monitor(faz: string, o: (typeof OLAY)[number]) {
    const k = `${dongu}:${faz}:${asama}`;
    if (k === anahtar) return;
    anahtar = k;
    sonFaz = faz;
    sonO = o;
    rozet.dataset.d = faz === 'cevap' ? (o.evet ? 'evet' : 'hayir') : faz;
    if (faz === 'bekle') {
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(0)';
    } else if (faz === 'soruldu') {
      bar.style.transition = still ? 'none' : `transform ${o.ms}ms linear`;
      bar.style.transform = 'scaleX(1)';
      kayit.unshift({ tur: 'soru', o }, { tur: 'alarm', o });
    } else {
      bar.style.transform = 'scaleX(1)';
      kayit.unshift({ tur: 'cevap', o });
    }
    yaziYaz();
  }

  return {
    yukle,
    adim(i: number) {
      if (i === asama) return;
      asama = i;
      anahtar = '';
      // monitör gelince soru bir saniye içinde sorulsun
      if (i === 1 && !still && video.readyState > 0) video.currentTime = T_ALARM - 1.1;
    },
    gir() {
      t0 = performance.now();
    },
    gor(acik: boolean) {
      if (acik) yukle();
      if (acik && !still) video.play().catch(() => {});
      else video.pause();
    },
    draw(now: number) {
      const { c, W, H } = fit(cv);
      if (!W || !H) return;
      c.clearRect(0, 0, W, H);
      const vt = video.currentTime || 0;
      if (vt < sonVt - 1) dongu++; // video başa sardı
      sonVt = vt;
      const sure = video.duration || 7.9;
      // görüntü alanı kısalırsa video üstten ve alttan kırpılır (object-fit: cover). Kutular da aynı ölçek ve kaymayla çizilir.
      const olc = Math.max(W / EN, H / BOY);
      const ox = (W - EN * olc) / 2;
      const oy = (H - BOY * olc) / 2;
      const X = (x: number) => ox + x * olc;
      const Y = (y: number) => oy + y * olc;
      const genis = W > 560;
      const fs = genis ? 11 * clamp(W / 780, 1, 1.5) : 9.5; // geniş ekranda kutu yazıları da büyür
      const giris = still ? 1e6 : t0 < 0 ? -1 : now - t0;
      const o = OLAY[dongu % OLAY.length];
      const faz = still ? 'cevap' : asama < 1 || vt < T_ALARM ? 'bekle' : vt < T_ALARM + o.ms / 1000 ? 'soruldu' : 'cevap';
      if (asama === 1 || still) monitor(faz, o);

      c.font = `500 ${fs}px Mono, monospace`;
      c.textBaseline = 'middle';
      const etiket = (s: string, x: number, y: number, zemin: string, yazi: string, al = 1) => {
        const tw = c.measureText(s).width + 10;
        const hh = fs + 7;
        const lx = clamp(x, 2, W - tw - 2);
        const ly = y - hh < 2 ? y + 2 : y - hh;
        c.globalAlpha = al;
        c.fillStyle = zemin;
        c.fillRect(lx, ly, tw, hh);
        c.fillStyle = yazi;
        c.fillText(s, lx + 5, ly + hh / 2 + 0.5);
        c.globalAlpha = 1;
      };
      const kutu = (b: number[], renk: string, kalin: number, al: number, pay = 0) => {
        c.globalAlpha = al;
        c.strokeStyle = renk;
        c.lineWidth = kalin;
        c.strokeRect(X(b[0]) - pay, Y(b[1]) - pay, (b[2] - b[0]) * olc + 2 * pay, (b[3] - b[1]) * olc + 2 * pay);
        c.globalAlpha = 1;
      };

      // duran araçlar: gelişte sırayla belirir
      let say = 0;
      let yayaSay = 0;
      SABIT.forEach((b, i) => {
        const yas = clamp((giris - 220 - i * 75) / 260);
        if (yas <= 0) return;
        if (b[4] === 'car') say++;
        const hedef = asama === 1 && faz !== 'bekle' && o.hedef === i;
        if (hedef) return; // aşağıda vurguyla çizilir
        const renk = b[4] === 'bus' ? MAVI : BEYAZ;
        kutu(b as number[], renk, 1.4, yas * 0.92, (1 - ease(yas)) * 9);
        if (genis || b[4] === 'bus') etiket(b[4], X(b[0]), Y(b[1]), 'rgba(8,9,11,.74)', renk, yas);
      });
      // yoldaki araçlar: kare kare izlenen kutular. Videonun başında ve sonunda yumuşakça belirip kaybolur.
      if (izler && giris > 300) {
        const f = Math.floor(vt * izler.fps);
        const kenar = clamp(vt / 0.3) * clamp((sure - vt) / 0.3);
        for (const z of izler.izler) {
          const j = f - z.ilk;
          if (j < 0 || j >= z.kutu.length) continue;
          const [x, y, w, h] = z.kutu[j];
          const al = still ? 1 : clamp((j + 1) / 5) * clamp((z.kutu.length - j) / 5) * kenar;
          const yaya = z.tur === 'person';
          if (yaya) yayaSay++;
          else say++;
          const renk = yaya ? SARI : BEYAZ;
          kutu([x * EN, y * BOY, (x + w) * EN, (y + h) * BOY], renk, 1.4, 0.92 * al);
          if (genis) etiket(yaya ? 'person' : 'car', X(x * EN), Y(y * BOY), 'rgba(8,9,11,.74)', renk, al);
        }
      }
      if (`${say}:${yayaSay}` !== sonSay) {
        sonSay = `${say}:${yayaSay}`;
        sArac.textContent = String(say);
        sYaya.textContent = String(yayaSay);
      }

      // sorulan kutu
      if ((asama === 1 || still) && faz !== 'bekle') {
        const b = o.hedef < 0 ? TUZAK : SABIT[o.hedef];
        const gecen = vt - T_ALARM - o.ms / 1000;
        if (faz === 'soruldu') {
          const nabiz = still ? 0 : 3 + 3 * Math.sin(now / 55);
          kutu(b as number[], VURGU, 2.6, 1, nabiz);
          etiket(`car ${o.guven}  VLM?`, X(b[0]), Y(b[1]), VURGU, '#131315');
        } else if (o.evet) {
          kutu(b as number[], VURGU, 2.4, 1);
          etiket(`car  VLM ${t('yes')}`, X(b[0]), Y(b[1]), VURGU, '#131315');
        } else {
          // hayır cevabı: kutu kesikli griye döner ve silinir
          const al = still ? 1 : clamp(1 - (gecen - 0.9) / 0.7);
          if (al > 0) {
            c.setLineDash([5, 4]);
            kutu(b as number[], 'rgba(241,240,236,.8)', 1.8, al);
            c.setLineDash([]);
            etiket(`VLM ${t('no')}`, X(b[0]), Y(b[1]), 'rgba(241,240,236,.9)', '#131315', al);
          }
        }
      }
    },
  };
}
