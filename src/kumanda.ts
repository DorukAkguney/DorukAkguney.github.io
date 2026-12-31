// Bitirme projesi ekranı: üstte arabanın görüntüsü, altta kumanda paneli.
// Video üretilmiş bir görüntü, gerçek araba değil. Panel de yeniden çizildi, değerleri örnek. Sayfada böyle yazıyor.
// Video ileri ve geri olmak üzere iki yarıdan oluşur (4 sn ileri, aynı 4 sn tersten) ve kesintisiz döner.
// Panel yalnızca gösterir: tuşlara basılmaz, o anda hangi komutun gittiği yanar.
import { dilDegisince, t } from './dil';

const YARI = 4;
const AD: Record<string, string> = { ileri: 'Forward', geri: 'Back', dur: 'Stop' };

export function kumanda(video: HTMLVideoElement, panel: HTMLElement, videoUrl: string, still: boolean) {
  const $ = (id: string) => document.getElementById(id)!;
  const gps = $('kGps');
  const mesafe = $('kMesafe');
  const komut = $('kKomut');
  const tus = [...panel.querySelectorAll<HTMLElement>('[data-y]')];
  let istendi = false;
  let sonYon = '';
  let sonOkuma = 0;

  function yon(y: string) {
    if (y === sonYon) return;
    sonYon = y;
    komut.textContent = t(AD[y]);
    tus.forEach((t) => t.classList.toggle('acik', t.dataset.y === y));
  }
  yon('dur');
  dilDegisince(() => {
    const y = sonYon || 'dur';
    sonYon = '';
    yon(y);
  });

  return {
    yukle() {
      if (istendi) return;
      istendi = true;
      video.loop = true;
      video.src = videoUrl;
      if (still) video.preload = 'auto';
    },
    gor(acik: boolean) {
      if (acik) this.yukle();
      if (acik && !still) video.play().catch(() => {});
      else video.pause();
    },
    draw(now: number) {
      const t = video.currentTime || 0;
      const p = t <= YARI ? t : 2 * YARI - t; // yol üzerindeki yer, 0 ile 4 arası
      // dönüş anlarında kısa bir duruş gösterilir
      const donus = t < 0.2 || Math.abs(t - YARI) < 0.2 || t > 2 * YARI - 0.2;
      yon(video.paused || donus ? 'dur' : t < YARI ? 'ileri' : 'geri');
      // okumalar örnek değer. Araba birkaç adım gidiyor: mesafe biraz değişir, GPS neredeyse sabit kalır.
      if (now - sonOkuma > 260) {
        sonOkuma = now;
        const oyna = still ? 0 : Math.round(Math.sin(now / 410) * 1.3);
        mesafe.textContent = `${Math.round(164 - 11 * p) + oyna} cm`;
        gps.textContent = `39.9208${p > 2.6 ? 1 : 0} N, 32.8541${Math.min(2, Math.floor(p / 1.5))} E`;
      }
    },
  };
}
