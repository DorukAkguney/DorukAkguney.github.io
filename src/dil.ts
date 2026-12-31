// İki dil. Sayfanın kendi metni İngilizce ve HTML'de durur, Türkçesi buradaki sözlükten gelir.
// Sözlüğün anahtarı İngilizce metnin kendisidir. Karşılığı olmayan metin olduğu gibi kalır (özel adlar, makale başlığı, sayılar).
// Dil sırası: adresteki ?dil=tr, daha önce seçilmiş dil, sonra tarayıcının dili. Bunu index.html içindeki küçük betik belirler.
export type Dil = 'en' | 'tr';

const kok = document.documentElement;
let dil: Dil = kok.lang === 'tr' ? 'tr' : 'en';

const TR: Record<string, string> = {
  // sayfa adı ve üst çubuk
  'Faik Doruk Akgüney, computer vision engineer': 'Faik Doruk Akgüney, bilgisayarlı görü mühendisi',
  'Faik Doruk Akgüney, Computer Vision, Electrical and Electronics Engineer in Ankara. Education, projects, publications and contact.':
    "Faik Doruk Akgüney, Ankara'da bilgisayarlı görü alanında çalışan elektrik elektronik mühendisi. Eğitim, projeler, yayınlar ve iletişim.",
  'Skip to contact': 'İletişime geç',
  'Sections': 'Bölümler',
  'Index': 'Dizin',
  'Close': 'Kapat',
  'Light': 'Açık',
  'Dark': 'Koyu',
  'Switch to the dark look': 'Koyu görünüme geç',
  'Switch to the light look': 'Açık görünüme geç',
  'Illustration': 'Temsili',

  // bölüm adları
  'About': 'Hakkında',
  'Projects': 'Projeler',
  'Compression': 'Sıkıştırma',
  'Quantization': 'Kuantizasyon',
  'Detection': 'Tespit',
  'Second look': 'İkinci bakış',
  'Tables': 'Tablolar',
  'Raster to CAD': "Resimden CAD'e",
  'Measuring': 'Ölçü alma',
  'Model to sheet': 'Modelden paftaya',
  'Embedded': 'Gömülü',
  'Publications': 'Yayınlar',
  'Contact': 'İletişim',

  // giriş
  'A wide street photographed from above. Thin boxes mark the cars and the people.': 'Yukarıdan çekilmiş geniş bir cadde. İnce kutular arabaları ve insanları gösteriyor.',
  'Stock photo. The boxes are placed by hand, they are not model output.': 'Stok fotoğraf. Kutular elle yerleştirildi, model çıktısı değil.',
  'Computer Vision, Electrical and Electronics Engineer. Ankara.': 'Bilgisayarlı Görü, Elektrik Elektronik Mühendisi. Ankara.',
  'MSc': 'Y. Lisans',
  'BSc': 'Lisans',
  'Work': 'İş',
  'Computer Engineering': 'Bilgisayar Mühendisliği',
  'Electrical and Electronics Engineering': 'Elektrik Elektronik Mühendisliği',
  'Çankaya University': 'Çankaya Üniversitesi',
  'Design Engineer': 'Tasarım Mühendisi',
  '2024 to 2026': '2024 ila 2026',
  '2017 to 2022': '2017 ila 2022',
  '2022 to 2026': '2022 ila 2026',
  'Email': 'E-posta',

  // 01 sıkıştırma
  'A road photographed from above, shown as three stacked layers. The top layer holds the cars in full detail, the middle one is a bit map, the bottom one is the road in coarse blocks. Drag sideways to turn it.':
    'Yukarıdan çekilmiş bir yol, üst üste üç katman olarak gösteriliyor. Üst katmanda arabalar tam ayrıntıyla duruyor, ortadaki bit haritası, alttaki ise kaba bloklarla yol. Döndürmek için yana sürükle.',
  'Steps of the method': 'Yöntemin adımları',
  'Detect': 'Tespit',
  'Split': 'Ayır',
  'Send': 'Gönder',
  'Stock photo. The layers show the idea, they are not codec output.': 'Stok fotoğraf. Katmanlar fikri gösteriyor, kodlayıcı çıktısı değil.',
  'IEEE Access, December 2026': 'IEEE Access, Aralık 2026',
  '36% fewer bits, same detections': '%36 daha az bit, aynı tespitler',
  'Aerial images are large, and sending them is slow. My method finds the objects first. They keep their detail. The empty road gets fewer bits.':
    'Hava görüntüleri büyüktür ve gönderilmeleri yavaştır. Yöntemim önce nesneleri bulur. Nesneler ayrıntısını korur. Boş yola daha az bit ayrılır.',
  'Bits needed for the same detection score. Plain HEVC 100, ROI aware 64.': 'Aynı tespit başarısı için gereken bit. Düz HEVC 100, ROI duyarlı 64.',
  'Plain HEVC': 'Düz HEVC',
  'ROI aware': 'ROI duyarlı',
  'Bits for the same detection score, F1 0.93. Measured on the iSAID dataset.': 'Aynı tespit başarısı için gereken bit, F1 0,93. iSAID veri setinde ölçüldü.',
  'Read the paper': 'Makaleyi oku',
  'Objects': 'Nesneler',
  'full detail': 'tam ayrıntı',
  'Bit map': 'Bit haritası',
  'bits per block': 'blok başına bit',
  'Background': 'Arka plan',
  'coarse blocks': 'kaba bloklar',

  // 02 kuantizasyon. Büyük harfle yazılan özel adlar öyle kalır: etiketler büyük harfe çevrilirken "ORIN" bozulmasın diye.
  'A small black computer board on a base plate, with a fan on top, a row of coloured pins and metal sockets along one edge. Drag sideways to turn it.':
    'Taban plakası üstünde küçük siyah bir bilgisayar kartı. Üstünde fan, bir kenarında renkli pin sırası ve metal soketler var. Döndürmek için yana sürükle.',
  '3D model built in code, not a photo. The speeds are measured, the strips replay them.': 'Kodla kurulmuş 3B model, fotoğraf değil. Hızlar ölçüldü, şeritler onları canlandırıyor.',
  'Jetson Orin NX 8 GB': 'JETSON ORIN NX 8 GB',
  'From 6.8 to 34.7 frames a second': 'Saniyede 6,8 kareden 34,7 kareye',
  'The detector from my thesis runs on this small board. Converting it to TensorRT INT8 made it five times faster and cost 2.69 mAP points.':
    "Tezimdeki dedektör bu küçük kartta çalışıyor. TensorRT INT8'e çevirmek onu beş kat hızlandırdı ve 2,69 mAP puanına mal oldu.",

  // 03 tespit
  'A street photographed from above. Red boxes mark every car and every person.': 'Yukarıdan çekilmiş bir cadde. Kırmızı kutular her arabayı ve her insanı gösteriyor.',
  'YOLO26 on VisDrone': 'VISDRONE üzerinde YOLO26',
  'Finding cars and people from above': 'Arabaları ve insanları yukarıdan bulmak',
  'I trained five sizes of the YOLO26 detector on drone images, where the people and cars are very small.':
    'YOLO26 dedektörünün beş boyutunu drone görüntülerinde eğittim. Bu görüntülerde insanlar ve arabalar çok küçük.',
  '0.538': '0,538',
  'best mAP50 on test-dev tiles': 'test-dev karolarında en iyi mAP50',
  '4.6 ms': '4,6 ms',
  'smallest model, per 1024 px tile': 'en küçük model, 1024 px karo başına',
  'Code on GitHub': "Kod GitHub'da",
  'OBJECTS': 'NESNE',

  // 04 ikinci bakış
  'A wet road seen from a high balcony, with parked cars, a bus and cars driving past.': 'Yüksek bir balkondan görülen ıslak bir yol. Park etmiş arabalar, bir otobüs ve geçen arabalar var.',
  'Boxes around the cars, the bus and the people walking on the path. One box is checked by the VLM.': 'Arabaların, otobüsün ve yolda yürüyen insanların çevresinde kutular. Kutulardan birini VLM denetliyor.',
  'In the frame now': 'Şu an karede',
  'cars': 'araba',
  'bus': 'otobüs',
  'people': 'insan',
  'Scroll once more to open the monitor.': 'Monitörü açmak için bir kez daha kaydır.',
  'Camera': 'Kamera',
  'Processed': 'İşlenen',
  '19.4': '19,4',
  'Waiting': 'Bekliyor',
  'Asked': 'Soruldu',
  'Yes': 'Evet',
  'No': 'Hayır',
  'yes': 'evet',
  'no': 'hayır',
  'No open question. The detector runs on every frame.': 'Açık soru yok. Dedektör her karede çalışıyor.',
  'Events, newest first': 'Olaylar, en yenisi üstte',
  '10%': '%10',
  '47%': '%47',
  'Memory': 'Bellek',
  '5.0 of 7.4 GB': '5,0 / 7,4 GB',
  'Power': 'Güç',
  '13.7 W': '13,7 W',
  'Steps of the system': 'Sistemin adımları',
  'Monitor': 'Monitör',
  'My own video. The boxes are drawn for this page, they are not model output. The monitor replays one real run.':
    'Kendi videom. Kutular bu sayfa için çizildi, model çıktısı değil. Monitör gerçek bir çalıştırmayı yeniden oynatıyor.',
  'Paper in preparation': 'Bildiri hazırlanıyor',
  'A second opinion that does not stop the detector': 'Dedektörü durdurmayan ikinci görüş',
  'A YOLO detector looks at every camera frame. When it is not sure about an object, it asks a vision language model. The detector does not wait. It keeps working while the answer is on its way.':
    'Bir YOLO dedektörü kameradan gelen her kareye bakar. Bir nesneden emin olamazsa bir görsel dil modeline sorar. Dedektör beklemez. Cevap gelirken çalışmaya devam eder.',
  'one VLM answer in this run': 'bu çalıştırmada bir VLM cevabı',
  '11 frames': '11 kare',
  'the detector processed in that time': 'dedektörün o sürede işlediği',

  // 05 tablolar
  'An assembly drawing with two views of a steel lattice part and a long material table on its right side. The table is found with a light blue frame, then lifted out and read row by row. One cell is flagged in red.':
    'Çelik kafes bir parçanın iki görünüşünü ve sağında uzun bir malzeme tablosunu içeren montaj çizimi. Tablo açık mavi bir çerçeveyle bulunur, sonra dışarı alınır ve satır satır okunur. Bir hücre kırmızıyla işaretlenir.',
  'Steps of the program': 'Programın adımları',
  'Drawing': 'Çizim',
  'Find': 'Bul',
  'Read': 'Oku',
  "A synthetic drawing. Rows P01 to P26 and the red flag are the program's own output. The rows after them are added for this page.":
    'Sentetik bir çizim. P01 ile P26 arasındaki satırlar ve kırmızı işaret programın kendi çıktısı. Sonraki satırlar bu sayfa için eklendi.',
  'No silent errors': 'Sessiz hata yok',
  'A program that finds the material list on an assembly drawing and reads it into Excel. When it is not sure about a cell, it flags the cell and tells you.':
    "Montaj çizimindeki malzeme listesini bulan ve Excel'e aktaran bir program. Bir hücreden emin değilse hücreyi işaretler ve sana söyler.",
  '610 of 618': "618'de 610",
  'cells read right, on five real lists': 'doğru okunan hücre, beş gerçek listede',
  'wrong cells left without a flag': 'işaretsiz kalan yanlış hücre',
  'TABLE': 'TABLO',
  'Not a valid profile name': 'Geçerli bir profil adı değil',

  // 06 resimden CAD'e
  'A slightly tilted scan of a technical drawing of a plate with two holes and a slot. In the second step the same drawing appears straight on a dark CAD screen, drawn object by object.':
    'İki delikli ve bir kanallı bir plakanın teknik çiziminin hafif eğik taraması. İkinci adımda aynı çizim koyu bir CAD ekranında düz durur ve nesne nesne çizilir.',
  'Scan': 'Tarama',
  'A made-up drawing. The CAD copy is drawn for this page, it is not program output yet.': 'Uydurma bir çizim. CAD kopyası bu sayfa için çizildi, henüz program çıktısı değil.',
  'Raster2CAD, in progress': 'Raster2CAD, sürüyor',
  'From a picture of a drawing to real CAD objects': 'Çizim resminden gerçek CAD nesnelerine',
  'The program reads a picture of a technical drawing and rebuilds it as editable CAD: lines, arcs, circles, text and dimensions. It uses only the pixels. Classic image processing finds the geometry. Two small neural networks separate the text from the lines and read it.':
    'Program bir teknik çizimin resmini okur ve onu düzenlenebilir CAD olarak yeniden kurar: çizgiler, yaylar, daireler, yazılar ve ölçüler. Yalnızca pikselleri kullanır. Geometriyi klasik görüntü işleme bulur. İki küçük sinir ağı yazıyı çizgilerden ayırır ve okur.',
  '92.1%': '%92,1',
  'line coverage on six assembly drawings, up from 20.8%': "altı montaj çiziminde çizgi kapsaması, %20,8'den çıktı",
  'automated tests, all passing': 'otomatik test, hepsi geçiyor',
  'Still in progress. Not yet tested widely on real scans and phone photos.': 'Çalışma sürüyor. Gerçek taramalarda ve telefon fotoğraflarında henüz geniş çapta denenmedi.',

  // 07 ölçü alma
  'A technical drawing of a plate with two holes. Tap two points to measure between them.': 'İki delikli bir plakanın teknik çizimi. Aralarını ölçmek için iki noktaya dokun.',
  'The drawing is made up. Tap two points: the tap snaps to a line end, a crossing, a line centre or a hole edge.':
    'Çizim uydurma. İki noktaya dokun: dokunuş çizgi ucuna, kesişime, çizgi eksenine ya da delik kenarına oturur.',
  'Measure straight from the PDF': 'Doğrudan PDF üstünden ölç',
  'A desktop program for PDF technical drawings. It finds the centre of every line and snaps your click to it, so the measurement lands on the drawing and not next to it.':
    'PDF teknik çizimler için bir masaüstü programı. Her çizginin eksenini bulur ve tıklamanı oraya oturtur. Böylece ölçü çizginin yanına değil, tam üstüne düşer.',
  '42.0 mm': '42,0 mm',
  'Hole edge to hole edge': 'Delik kenarından delik kenarına',
  'Tap two points on the drawing to measure between them.': 'Aralarını ölçmek için çizimde iki noktaya dokun.',
  'Line end': 'Çizgi ucu',
  'Crossing': 'Kesişim',
  'Hole edge': 'Delik kenarı',
  'Line centre': 'Çizgi ekseni',

  // 08 modelden paftaya
  'Sheet': 'Pafta',
  'A made-up tower. The program drew the sheet. I added one missing bar by hand and translated the table headings.':
    'Uydurma bir kule. Paftayı program çizdi. Eksik bir çubuğu elle ekledim ve tablo başlıklarını çevirdim.',
  'Personal project': 'Kişisel proje',
  'From a 3D tower model to a drawing sheet': '3B kule modelinden çizim paftasına',
  'Engineers design steel lattice towers as 3D models. The first drawing sheet is still a lot of careful hand work. My program reads the model file, finds the views and the sections, and draws the sheet with sizes and a material list. It works inside AutoCAD, and also on its own in Windows.':
    "Mühendisler çelik kafes kuleleri 3B model olarak tasarlar. İlk çizim paftası ise bugün de dikkat isteyen uzun bir el işi. Programım model dosyasını okur, görünüşleri ve kesitleri bulur, paftayı ölçüleri ve malzeme listesiyle çizer. AutoCAD içinde çalışır, Windows'ta tek başına da çalışır.",
  'views on one sheet': 'tek paftada görünüş',
  '1 second': '1 saniye',
  'from model file to sheet, on my PC': 'model dosyasından paftaya, kendi bilgisayarımda',
  'Previous view': 'Önceki görünüş',
  'Next view': 'Sonraki görünüş',
  'Whole sheet': 'Tüm pafta',
  'Pick a view to see where it comes from.': 'Nereden geldiğini görmek için bir görünüş seç.',
  'Each view is the same tower, seen from another side.': 'Her görünüş aynı kule, başka bir yönden.',
  'Drag the tower to turn it.': 'Döndürmek için kuleyi sürükle.',
  'The tower with the bars of this view marked, and the view itself.': 'Bu görünüşün çubukları işaretlenmiş kule ve görünüşün kendisi.',
  'Drawing sheet of a made-up lattice tower with front view, side view, sections and a material list.':
    'Uydurma bir kafes kulenin çizim paftası. Ön görünüş, yan görünüş, kesitler ve malzeme listesi var.',
  'A made-up lattice tower as a 3D line model.': 'Çizgilerle kurulmuş 3B model olarak uydurma bir kafes kule.',

  // 09 gömülü
  'A small four wheeled rover with an antenna, a camera and a distance sensor drives over a rocky trail.': 'Anteni, kamerası ve mesafe sensörü olan dört tekerlekli küçük bir araç taşlı bir yolda ilerliyor.',
  'Distance': 'Mesafe',
  'Command': 'Komut',
  'Forward': 'İleri',
  'Back': 'Geri',
  'Stop': 'Dur',
  'Generated video, not our real car. The panel is redrawn and its readings are examples.': 'Üretilmiş video, gerçek arabamız değil. Panel yeniden çizildi, değerleri örnek.',
  'BSc project, 2022': 'Bitirme projesi, 2022',
  'A scout car for places people should not enter': 'İnsanların girmemesi gereken yerler için keşif arabası',
  'Our graduation project. The idea: a small car goes first into a place that is too dangerous for people and shows what is there. It was driven only by remote control. A C# program on a PC showed its camera, GPS position and distance sensor, and sent the drive commands over an RF link. The board was an STM32F407 with drivers written in C.':
    "Bitirme projemiz. Fikir şu: insanlar için fazla tehlikeli bir yere önce küçük bir araba girer ve orada ne olduğunu gösterir. Yalnızca uzaktan kumandayla sürülüyordu. Bilgisayardaki bir C# programı kamerasını, GPS konumunu ve mesafe sensörünü gösteriyor, sürüş komutlarını RF üzerinden kablosuz gönderiyordu. Kart STM32F407'ydi, sürücüler C ile yazıldı.",

  // yayınlar
  'IEEE Access, December 2026, Early Access': 'IEEE Access, Aralık 2026, erken erişim',
  'F. D. Akgüney and A. Bostan': 'F. D. Akgüney ve A. Bostan',
  'Study': 'Çalışma',
  'Eight detectors trained and compared on iSAID': 'iSAID üzerinde sekiz dedektör eğitildi ve karşılaştırıldı',
  'YOLOv8 n, m, l and x, Mask R-CNN, RetinaNet, Cascade R-CNN, Deformable DETR': 'YOLOv8 n, m, l ve x, Mask R-CNN, RetinaNet, Cascade R-CNN, Deformable DETR',
  'Method': 'Yöntem',
  'HEVC gives more bits to the regions the detector marks': 'HEVC, dedektörün işaretlediği bölgelere daha çok bit verir',
  'Encoder: Kvazaar': 'Kodlayıcı: Kvazaar',
  'Result': 'Sonuç',
  '36% fewer bits than plain HEVC': "Düz HEVC'ye göre %36 daha az bit",
  'At the same detection score, F1 0.93': 'Aynı tespit başarısında, F1 0,93',

  // iletişim
  'Programs that speed up the daily work at ŞA-RA Group': "ŞA-RA Group'ta günlük işi hızlandıran programlar",
  'Written in Python and C#. One check went from 1 to 2 days down to 5 minutes.': 'Python ve C# ile yazıldı. Bir kontrolün süresi bir iki günden 5 dakikaya indi.',
  'Also': 'Ayrıca',
  'Image captioning with BLIP': 'BLIP ile görüntüye açıklama yazma',
  'The model looks at a picture and writes one sentence about it.': 'Model bir resme bakar ve onun hakkında bir cümle yazar.',
};

/** Metnin o anki dildeki karşılığı. */
export const t = (s: string) => (dil === 'tr' ? (TR[s] ?? s) : s);
export const turkce = () => dil === 'tr';
/** Büyük harf: Türkçede i harfi İ olur, bunu tarayıcının dil kuralı yapar. */
export const buyuk = (s: string) => s.toLocaleUpperCase(dil === 'tr' ? 'tr' : 'en');
/** Ondalık sayı: Türkçede virgülle yazılır. */
export const sayi = (x: number, hane: number) => (dil === 'tr' ? x.toFixed(hane).replace('.', ',') : x.toFixed(hane));

// ölçü ekranı: "çizgi ucundan delik kenarına" gibi iki noktalı cümle. Türkçede adlar ek alır, o yüzden hazır yazıldı.
const HAL: Record<string, [string, string]> = {
  'Line end': ['Çizgi ucundan', 'çizgi ucuna'],
  'Crossing': ['Kesişimden', 'kesişime'],
  'Hole edge': ['Delik kenarından', 'delik kenarına'],
  'Line centre': ['Çizgi ekseninden', 'çizgi eksenine'],
};
export const ikiNokta = (a: string, b: string) => (dil === 'tr' && HAL[a] && HAL[b] ? `${HAL[a][0]} ${HAL[b][1]}` : `${a} to ${b.toLowerCase()}`);

/* ---------------------------------------------------------------- sayfadaki duran metinler */
interface Yazi { n: Text; en: string; on: string; arka: string }
interface Oz { el: Element; en: string }
const yazilar: Yazi[] = [];
const ozler: Oz[] = [];
const dinleyen: (() => void)[] = [];
const baslikEn = document.title;
const tanim = document.querySelector('meta[name=description]');
const tanimEn = tanim?.getAttribute('content') || '';
let dugme: HTMLElement | null = null;

function uygula() {
  kok.lang = dil;
  for (const y of yazilar) y.n.nodeValue = y.on + t(y.en) + y.arka;
  for (const o of ozler) o.el.setAttribute('aria-label', t(o.en));
  document.title = t(baslikEn);
  tanim?.setAttribute('content', t(tanimEn));
  if (dugme) {
    // düğme öbür dili gösterir
    const tr = dil === 'tr';
    dugme.textContent = tr ? 'EN' : 'TR';
    dugme.lang = tr ? 'en' : 'tr';
    dugme.setAttribute('aria-label', tr ? 'EN, English' : 'TR, Türkçe');
  }
  kok.setAttribute('data-dh', '');
}

/** Sayfa açılırken bir kez: çevrilecek metinleri bulur, seçili dili yazar. Sahneler kurulmadan önce çağrılır. */
export function dilKur(dilDugme: HTMLElement) {
  dugme = dilDugme;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    const ham = n.nodeValue || '';
    const en = ham.trim();
    if (!en || !(en in TR) || n.parentElement?.closest('script, noscript, style')) continue;
    const i = ham.indexOf(en);
    yazilar.push({ n, en, on: ham.slice(0, i), arka: ham.slice(i + en.length) });
  }
  for (const el of document.querySelectorAll('[aria-label]')) {
    const en = el.getAttribute('aria-label') || '';
    if (en in TR) ozler.push({ el, en });
  }
  dugme.addEventListener('click', () => {
    dil = dil === 'tr' ? 'en' : 'tr';
    try {
      localStorage.setItem('dil', dil);
    } catch {
      /* gizli sekmede saklanamayabilir, sorun değil */
    }
    uygula();
    for (const f of dinleyen) f();
  });
  uygula();
}
/** Dil değişince çağrılır: metnini kendisi yazan sahneler buraya yazılır. */
export const dilDegisince = (f: () => void) => {
  dinleyen.push(f);
};
