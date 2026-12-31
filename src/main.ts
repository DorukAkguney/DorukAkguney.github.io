// Yön 5, vitrin. Aşağı kaydırdıkça bölümler gelir. Bazı bölümler üç aşamalı: ekran yerinde durur, her kaydırma bir aşama ilerletir.
// Kaydırma telefonun kendi kaydırmasıdır: sayfa duraklara oturur (scroll snap), hiçbir şey ele geçirilmez.
import fotoUrl from './cadde.jpg';
import cizimUrl from './medya/cizim.webp';
import izlerUrl from './medya/izler.json?url';
import kuleUrl from './medya/kule.json?url';
import roverUrl from './medya/rover.mp4';
import sahneUrl from './medya/sahne.mp4';
import { clamp } from './arac';
import { dilDegisince, dilKur, t } from './dil';
import { kapak } from './kapak';
import { katman } from './katman';
import { kule } from './kule';
import { kumanda } from './kumanda';
import { olcu } from './olcu';
import { raster } from './raster';
import { serit } from './serit';
import { tablo } from './tablo';
import { tespit } from './tespit';
import { vlm } from './vlm';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kok = document.documentElement;
const akis = $('akis');
// dil ilk iş: sahneler metinlerini doğru dilde yazsın
dilKur($('dilDug'));

/* ---------------------------------------------------------------- açık ve koyu görünüm */
let murekkep = '#f1f0ec';
const temaDug = $('temaDug');
function temaYaz() {
  const acik = kok.dataset.tema === 'acik';
  temaDug.textContent = t(acik ? 'Dark' : 'Light');
  temaDug.setAttribute('aria-label', t(acik ? 'Switch to the dark look' : 'Switch to the light look'));
  murekkep = acik ? '#131315' : '#f1f0ec';
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', acik ? '#f3f2ee' : '#0a0b0d');
}
temaDug.addEventListener('click', () => {
  kok.dataset.tema = kok.dataset.tema === 'acik' ? 'koyu' : 'acik';
  try {
    localStorage.setItem('tema', kok.dataset.tema);
  } catch {
    /* gizli sekmede saklanamayabilir, sorun değil */
  }
  temaYaz();
});
temaYaz();
dilDegisince(temaYaz);

/* ---------------------------------------------------------------- bölümler ve duraklar */
interface Sahne { draw(now: number): void; gir?(): void; adim?(i: number): void; gor?(acik: boolean): void; yukle?(): void }
interface Bolum { el: HTMLElement; n: number; adim: number; gorunur: boolean; son: number; dugmeler: HTMLButtonElement[] }
const bolumler: Bolum[] = [...document.querySelectorAll<HTMLElement>('.ekran')].map((el) => {
  const n = el.classList.contains('cok') ? Number(el.dataset.adim || 3) : 1;
  if (n > 1) {
    el.style.setProperty('--adim', String(n));
    // her aşama için görünmez bir durak: kaydırma buralara oturur
    for (let k = 0; k < n; k++) {
      const d = document.createElement('i');
      d.className = 'durak';
      d.style.top = `calc(${k} * 100svh)`;
      el.append(d);
    }
  }
  return { el, n, adim: -1, gorunur: false, son: 9, dugmeler: [...el.querySelectorAll<HTMLButtonElement>('.adim button')] };
});
const yumusak = (): ScrollBehavior => (still ? 'auto' : 'smooth');
const sahneler = new Map<string, Sahne[]>();
const ekle = (id: string, s: Sahne) => sahneler.set(id, [...(sahneler.get(id) || []), s]);
const sahne = (b: Bolum) => sahneler.get(b.el.id) || [];

const foto = new Image();
foto.decoding = 'async';
foto.src = fotoUrl;
const pafta = new Image();
pafta.decoding = 'async';
ekle('p-giris', kapak($<HTMLCanvasElement>('cKapak'), foto, still));
ekle('p-makale', katman($<HTMLCanvasElement>('cKatman'), foto, still));
ekle('p-hiz', serit($<HTMLCanvasElement>('cSerit'), still, () => murekkep));
ekle('p-tespit', tespit($<HTMLCanvasElement>('cTespit'), foto, still));
ekle('p-liste', tablo($<HTMLCanvasElement>('cTablo'), pafta, still));
ekle('p-raster', raster($<HTMLCanvasElement>('cRaster'), still));
ekle('p-kule', kule($('kulePafta'), kuleUrl, still));
ekle('p-olcu', olcu($<HTMLCanvasElement>('cCizim'), $('olcSonuc'), $('olcTur')));
// videolu iki ekran: kaynakları bölüme yaklaşınca yüklenir (yukle), ekrandayken oynar (gor)
ekle('p-vlm', vlm($<HTMLVideoElement>('vSahne'), $<HTMLCanvasElement>('cKutu'), sahneUrl, izlerUrl, still));
ekle('p-araba', kumanda($<HTMLVideoElement>('vRover'), $('kumanda'), roverUrl, still));

/* ---------------------------------------------------------------- gezinme */
const H = () => akis.clientHeight || 1;
const git = (i: number) => akis.scrollTo({ top: bolumler[clamp(i, 0, bolumler.length - 1)].el.offsetTop, behavior: yumusak() });
const duraklar = () => bolumler.flatMap((b) => Array.from({ length: b.n }, (_, k) => b.el.offsetTop + k * H()));
function adimAt(yon: number) {
  const top = akis.scrollTop;
  const d = duraklar();
  const hedef = yon > 0 ? d.find((y) => y > top + 4) : [...d].reverse().find((y) => y < top - 4);
  if (hedef !== undefined) akis.scrollTo({ top: hedef, behavior: yumusak() });
}
// aşama düğmeleri: o aşamanın durağına kaydırır
for (const b of bolumler) b.dugmeler.forEach((d, j) => d.addEventListener('click', () => akis.scrollTo({ top: b.el.offsetTop + j * H(), behavior: yumusak() })));

const iz = $('iz');
const dizin = $<HTMLDialogElement>('dizin');
const liste = $('dizinListe');
const izDugme: HTMLButtonElement[] = [];
// adlar dile göre yazılır: her satır kendi yazma işini buraya bırakır, dil değişince hepsi yeniden çalışır
const adYaz: (() => void)[] = [];
let oncekiGrup = '';
bolumler.forEach((b, i) => {
  const s = b.el;
  const ad = s.dataset.ad || '';
  const grup = s.dataset.grup || '';
  // grup başlığı: "Projects" bir kez yazılır, projeler altında sıralanır
  if (grup && grup !== oncekiGrup) {
    const g = document.createElement('span');
    g.className = 'grup';
    iz.append(g);
    const gl = document.createElement('li');
    gl.className = 'grup';
    liste.append(gl);
    adYaz.push(() => {
      g.textContent = t(grup);
      gl.textContent = t(grup);
    });
  }
  oncekiGrup = grup;
  const d0 = document.createElement('button');
  d0.type = 'button';
  if (grup) d0.className = 'alt';
  const sp = document.createElement('span');
  d0.append(sp, document.createElement('i'));
  d0.addEventListener('click', () => git(i));
  iz.append(d0);
  izDugme.push(d0);
  // dizin: projelerde sıra numarası, bölümün adı ve başlığı
  const li = document.createElement('li');
  if (grup) li.className = 'alt';
  const d = document.createElement('button');
  d.type = 'button';
  const no = document.createElement('em');
  no.textContent = s.querySelector('.kucuk b')?.textContent || '';
  const k = document.createElement('span');
  const tb = document.createElement('b');
  d.append(no, k, tb);
  d.addEventListener('click', () => {
    dizin.close();
    git(i);
  });
  li.append(d);
  liste.append(li);
  adYaz.push(() => {
    const a = t(ad);
    d0.setAttribute('aria-label', a);
    sp.textContent = a;
    const bas = ((s.querySelector('h1, h2') as HTMLElement).textContent || a).trim();
    tb.textContent = bas;
    // ad ile başlık aynıysa (Contact) küçük etiket yazılmaz
    k.textContent = bas === a ? '' : a;
  });
});
const adlar = () => adYaz.forEach((f) => f());
adlar();
dilDegisince(adlar);
$('dizinAc').addEventListener('click', () => dizin.showModal());
$('dizinKapat').addEventListener('click', () => dizin.close());
document.querySelectorAll<HTMLElement>('[data-git]').forEach((b) => b.addEventListener('click', () => git(bolumler.findIndex((s) => s.el.id === b.dataset.git))));
document.querySelector('.ad')!.addEventListener('click', (e) => {
  e.preventDefault();
  git(0);
});
addEventListener('keydown', (e) => {
  const hedef = e.target as HTMLElement;
  if (hedef.closest('dialog')) return;
  // düğmenin üstünde boşluk tuşu düğmeye basar, sayfayı kaydırmaz
  const dugmede = !!hedef.closest('button, a');
  if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !dugmede)) {
    e.preventDefault();
    adimAt(1);
  }
  if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault();
    adimAt(-1);
  }
  if (e.key === 'Home') git(0);
  if (e.key === 'End') git(bolumler.length - 1);
});

/* ---------------------------------------------------------------- döngü */
let cur = -1;
let kitIstendi = false;
const listeSira = bolumler.findIndex((b) => b.el.id === 'p-liste');
function tick(now: number) {
  requestAnimationFrame(tick);
  const top = akis.scrollTop;
  const h = H();
  let yeni = cur < 0 ? 0 : cur;
  bolumler.forEach((b, i) => {
    const ust = b.el.offsetTop;
    const boy = b.el.offsetHeight;
    const g = (ust - top) / h; // girerken 1'den 0'a iner
    const c = (top - (ust + boy - h)) / h; // çıkarken 0'dan 1'e çıkar
    const gorunur = g < 0.998 && c < 0.998;
    if (gorunur !== b.gorunur) {
      b.gorunur = gorunur;
      for (const sc of sahne(b)) sc.gor?.(gorunur);
    }
    if (g >= 1.02 || c >= 1.02) return;
    const p = clamp(g, 0, 1) - clamp(c, 0, 1);
    if (Math.abs(p - b.son) > 0.0005) {
      b.son = p;
      b.el.style.setProperty('--g', clamp(g, 0, 1).toFixed(4));
      b.el.style.setProperty('--c', clamp(c, 0, 1).toFixed(4));
    }
    if (top + h / 2 >= ust && top + h / 2 < ust + boy) yeni = i;
    // ekranda hiç görünmeyen komşu bölümler çizilmez
    if (!gorunur) return;
    if (b.n > 1) {
      const a = clamp(Math.round((top - ust) / h), 0, b.n - 1);
      if (a !== b.adim) {
        b.adim = a;
        b.el.dataset.asama = String(a);
        b.dugmeler.forEach((d, j) => d.setAttribute('aria-pressed', j === a ? 'true' : 'false'));
        for (const sc of sahne(b)) sc.adim?.(a);
      }
    }
    for (const sc of sahne(b)) sc.draw(now);
  });
  if (yeni !== cur) {
    cur = yeni;
    izDugme.forEach((d, j) => (j === cur ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    bolumler[cur].el.classList.add('gor');
    for (const sc of sahne(bolumler[cur])) sc.gir?.();
    // ağır parçalar ilk açılışta değil, bölümlerine yaklaşınca yüklenir
    if (!kitIstendi && cur >= 1) {
      kitIstendi = true;
      import('./kitsahne')
        .then((m) => ekle('p-hiz', m.kitSahne($<HTMLCanvasElement>('cKit'), still)))
        .catch(() => $('p-hiz').classList.add('yok3d'));
    }
    if (!pafta.src && cur >= listeSira - 1) pafta.src = cizimUrl;
    bolumler.forEach((b, i) => {
      if (Math.abs(i - cur) <= 1) for (const sc of sahne(b)) sc.yukle?.();
    });
  }
}
requestAnimationFrame(tick);

// test betiği için: bölüme ya da durağa anında gider
(window as unknown as { __akis: unknown }).__akis = {
  git: (i: number) => akis.scrollTo({ top: bolumler[i].el.offsetTop }),
  durak: (k: number) => akis.scrollTo({ top: duraklar()[k] }),
  say: bolumler.length,
  durakSay: () => duraklar().length,
};
