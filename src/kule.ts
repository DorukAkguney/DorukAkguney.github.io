// "Modelden paftaya" ekranı. Görsel, Doruk'un paylaştığı hazır bileşen (kulepafta.js, aslı paylas/web/tower-sheet.js):
// uydurma bir kafes kulenin 3B modeli ile programın o modelden çizdiği pafta arasında gidip gelir.
// Burada bölüme yaklaşınca yüklenir, kaydırma aşamasına bağlanır (0 model, 1 pafta) ve alt satırdaki metinleri Türkçeye çevirir.
// Paftanın kendi yazıları (görünüş adları, tablo başlıkları) çizimin parçasıdır, çevrilmez.
import { dilDegisince, sayi, t, turkce } from './dil';
import type { KuleGorunus, KuleSekil } from './kulepafta.js';

// seçilen görünüşün Türkçe açıklaması. Boş dönerse bileşen kendi İngilizce cümlesini yazar.
function anlat(v: KuleGorunus, kisa: boolean) {
  if (!turkce()) return '';
  const n = `${v.bars.length} çubuk.`;
  if (v.kind === 'front') return `Ön görünüş. Kulenin önden görünüşü. ${n}`;
  if (v.kind === 'side') return `Yan görünüş. Aynı kule, 90 derece döndürülmüş. ${n}`;
  if (v.kind === 'body') return `${v.title.replace('BODY', 'gövde')}. Aynı model dosyasından daha kısa bir gövde. ${n}`;
  if (v.kind === 'leg') return `${v.title.replace('LEG', 'ayak')}. Engebeli zemin için başka bir ayak boyu. ${n}`;
  const ad = 'Kesit ' + v.title.replace('SECTION ', '');
  if (kisa) return `${ad}. Aynı kesit, daha kısa bir gövdede. ${n}`;
  return `${ad}. Zeminden ${sayi(v.z, 1)} m yukarıda yatay bir kesit, üstten görünüş. ${n}`;
}

export function kule(kok: HTMLElement, veriUrl: string, still: boolean) {
  let sekil: KuleSekil | null = null;
  let istendi = false;
  let asama = 0;
  const dugmeYaz = () => {
    const [once, sonra, hepsi] = kok.querySelectorAll<HTMLButtonElement>('.ts-nav button');
    once?.setAttribute('aria-label', t('Previous view'));
    sonra?.setAttribute('aria-label', t('Next view'));
    if (hepsi) hepsi.textContent = t('Whole sheet');
  };
  dilDegisince(dugmeYaz);
  return {
    yukle() {
      if (istendi) return;
      istendi = true;
      Promise.all([import('./kulepafta.js'), fetch(veriUrl).then((r) => r.json())])
        .then(([m, veri]) => {
          sekil = m.mount(kok, veri, { still, say: t, describe: anlat });
          dugmeYaz();
          if (asama) sekil.go(1);
        })
        .catch(() => kok.classList.add('yuklenemedi'));
    },
    adim(i: number) {
      if (i === asama) return;
      asama = i;
      sekil?.go(i ? 1 : 0);
    },
    draw() {},
  };
}
