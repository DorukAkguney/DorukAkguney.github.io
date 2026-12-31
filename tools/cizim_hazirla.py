# TableExport'un sentetik örnek çizimini site için hazırlar.
#   python -I tools/cizim_hazirla.py <web_ornek klasoru>
# Yaptıkları:
#   1. Ön ve yan görünüşten yalnızca gövdenin bir parçasını bırakır (iki yatay arası), onu büyütür.
#   2. Görünüşlerle tablo arasındaki detayları, notları ve görünüş yazılarını siler.
#   3. Anteti ve revizyon tablosunu okunamaz hale getirir.
#   4. Tablonun yerini boşaltır: tablo sitede veriden çizilir, böylece satır sayısı artırılabilir.
#   5. src/tabloveri.ts dosyasını yazar: ilk satırlar programın kendi çıktısı, kalanı bu betikte üretilir.
import io
import json
import random
import sys

import cv2
import numpy as np

o = sys.argv[1]
im = cv2.imread(o + '/drawing.webp')
H, W = im.shape[:2]
KAGIT = (233, 233, 233)
veri = json.load(io.open(o + '/data.json', encoding='utf-8'))


def parca(x0, y0, x1, y1, sag_ayak, temiz_y):
    """Görünüşten bir bant keser. sag_ayak: (x_ust, x_alt) sağ ayağın üstteki ve alttaki yeri.
    temiz_y: (y_a, y_b) bu satırlarda sağ ayağın sağındaki işaret çizgileri silinir."""
    p = im[y0:y1, x0:x1].copy()
    for y in range(temiz_y[0], temiz_y[1]):
        t = (y - y0) / (y1 - y0)
        ax = int(sag_ayak[0] + (sag_ayak[1] - sag_ayak[0]) * t) + 7
        p[y - y0, max(0, ax - x0):] = KAGIT
    K = 2.4
    b = cv2.resize(p, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
    # büyütünce kalınlaşan çizgiler biraz inceltilir
    return cv2.dilate(b, np.ones((3, 3), np.uint8))


# ön görünüş: 935 ve 1215 yatayları arası, sağda iki poz balonu kalır. Yan görünüş: aynı bant, balonsuz.
on = parca(318, 929, 700, 1222, (522, 573), (929, 990))
yan = parca(836, 929, 1052, 1222, (995, 1033), (929, 1222))

# görünüşler, detaylar, notlar, görünüş yazıları ve eski tablo silinir
cv2.rectangle(im, (125, 86), (2412, 1468), KAGIT, -1)
cv2.rectangle(im, (125, 1468), (1345, 1562), KAGIT, -1)

# parçalar boş alana ortalanarak yapıştırılır
bosluk = 150
toplam = on.shape[1] + bosluk + yan.shape[1]
x = 125 + (1845 - 125 - toplam) // 2
y = 100 + (1468 - 100 - on.shape[0]) // 2
im[y:y + on.shape[0], x:x + on.shape[1]] = on
x2 = x + on.shape[1] + bosluk
im[y:y + yan.shape[0], x2:x2 + yan.shape[1]] = yan

# kâğıt tek renge çekilir: yapıştırılan parçaların çevresinde ton farkı kalmasın (antet bulanıklaşmadan önce)
acik = im.min(axis=2) > 205
im[acik] = KAGIT

def bulanik(x0, y0, x1, y1):
    im[y0:y1, x0:x1] = cv2.GaussianBlur(im[y0:y1, x0:x1], (0, 0), 17)


bulanik(int(W * 0.545), int(H * 0.845), int(W * 0.985), int(H * 0.978))
bulanik(int(W * 0.278), int(H * 0.898), int(W * 0.538), int(H * 0.978))
k = cv2.resize(im, (1500, int(H * 1500 / W)), interpolation=cv2.INTER_AREA)
cv2.imwrite('src/medya/cizim.webp', k, [cv2.IMWRITE_WEBP_QUALITY, 76])
cv2.imwrite('.shots/video/cizim-kontrol.jpg', cv2.resize(k, (1000, int(k.shape[0] * 1000 / 1500))), [cv2.IMWRITE_JPEG_QUALITY, 82])

# ---------------------------------------------------------------- tablo verisi
gercek = [[c['text'] for c in r] for r in veri['rows']]
isaret = [[i, j] for i, r in enumerate(veri['rows']) for j, c in enumerate(r) if c['flagged']]
f = veri['flags'][0]
# çizimdeki doğru yazı: işaretli hücrede programın okuduğu değil, çizimde gerçekten yazan
dogru = [list(r) for r in gercek]
for i, j in isaret:
    dogru[i][j] = f['actual']
# eklenen satırlar: ağırlık = birim ağırlık x boy x adet, yani kendi içinde tutarlı
kose = {'L 40x40x4': 2.42, 'L 45x45x5': 3.38, 'L 50x50x5': 3.77, 'L 60x60x6': 5.42, 'L 65x65x7': 6.83, 'L 70x70x7': 7.38,
        'L 75x75x8': 8.99, 'L 80x80x8': 9.63, 'L 90x90x9': 12.2, 'L 100x100x10': 15.0, 'L 120x120x12': 21.6}
rnd = random.Random(26)
ek = []
for n in range(len(gercek) + 1, 71):
    adet = rnd.choice([2, 4, 4, 8, 8, 12, 16, 24])
    if rnd.random() < 0.24:
        kal, en = rnd.choice([(6, 120), (8, 150), (8, 180), (10, 200), (10, 220), (12, 240), (16, 300)])
        boy = rnd.randrange(160, 620, 5)
        ag = kal * en * boy * 7.85e-6 * adet
        ad = 'PL %dx%d' % (kal, en)
    else:
        ad = rnd.choice(list(kose))
        boy = rnd.randrange(420, 5200, 5)
        ag = kose[ad] * boy / 1000 * adet
    ek.append(['P%02d' % n, ad, str(boy), str(adet), '%.1f' % ag])

b = veri['table']['box']
ts = f"""// Tablo ekranının verisi. Bu dosya elle yazılmadı: tools/cizim_hazirla.py üretti.
// SATIR'ın ilk {len(gercek)} satırı TableExport'un sentetik örnek çizimdeki kendi çıktısı (web_ornek/data.json).
// Sonraki {len(ek)} satır tabloyu uzatmak için bu betikte üretildi, programın çıktısı değil.
export const GERCEK = {len(gercek)}; // programın çıktısı olan satır sayısı
export const KUTU = [{b['left'] / 100:.5f}, {b['top'] / 100:.5f}, {(b['left'] + b['width']) / 100:.5f}, 0.835]; // tablonun çizimdeki yeri: sol, üst, sağ, alt
export const ORAN = {veri['drawing']['width']} / {veri['drawing']['height']};
export const BASLIK = {json.dumps([c['name'] for c in veri['columns']])};
export const BIRIM = {json.dumps([c['unit'] for c in veri['columns']])};
export const SATIR: string[][] = {json.dumps(gercek + ek)};
export const CIZIMDE: string[][] = {json.dumps(dogru + ek)}; // çizimde yazan hâli
export const ISARET: number[][] = {json.dumps(isaret)}; // işaretlenen hücreler: satır, sütun
export const NEDEN = {json.dumps(f['reason'])}; // programın işaretleme nedeni
"""
io.open('src/tabloveri.ts', 'w', encoding='utf-8', newline='\n').write(ts)
print('satir', len(gercek), '+', len(ek), ' cizim', k.shape)
