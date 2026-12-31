# Sabitlenmiş karelerde hareket eden araçları ve yayaları bulur, kare kare kutularını yazar.
# Yöntem basit: arka planın ortancası, fark, eşik, bağlı bileşenler, en yakın merkeze göre izleme.
# Bu bir dedektör değil; sayfada kutuların sonradan çizildiği yazıyor.
#   python -I tools/iz_cikar.py <kare_klasoru> <cikti.json> <kontrol.jpg>
import glob
import json
import os
import sys

import cv2
import numpy as np

klasor, cikti, kontrol = sys.argv[1:4]
YUK = 560  # alttaki balkon kenarı dışarıda kalır
dosya = sorted(glob.glob(os.path.join(klasor, 'k*.jpg')))
kare = [cv2.imread(f)[:YUK] for f in dosya]
N = len(kare)
H, W = kare[0].shape[:2]
gri = [cv2.GaussianBlur(cv2.cvtColor(k, cv2.COLOR_BGR2GRAY), (5, 5), 0) for k in kare]
arka = np.median(np.stack(gri[::5]), axis=0).astype(np.uint8)

# yol: kaldırım çizgisi ile çit arasındaki şerit. Sol kenardaki sallanan ağaç dışarıda.
yol = np.zeros((H, W), np.uint8)
cv2.fillPoly(yol, [np.array([[52, 95], [210, 206], [505, 392], [770, 560], [372, 560], [52, 310]], np.int32)], 255)
# yürüyüş yolu: kırmızı şeridin çevresi
orta = [(125, 0), (206, 28), (275, 47), (350, 94), (437, 134), (519, 156), (625, 188), (737, 219), (846, 262)]
yaya = np.zeros((H, W), np.uint8)
cv2.fillPoly(yaya, [np.array([(x, y - 38) for x, y in orta] + [(x, y + 12) for x, y in reversed(orta)], np.int32)], 255)


def bul(maske, esik, cek, min_alan, min_w, min_h, bag, min_kare, min_yol, tur):
    izler = []
    for i in range(N):
        fark = cv2.absdiff(gri[i], arka)
        _, m = cv2.threshold(fark, esik, 255, cv2.THRESH_BINARY)
        m = cv2.bitwise_and(m, maske)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cek, iterations=2)
        n, _, st, mer = cv2.connectedComponentsWithStats(m)
        for j in range(1, n):
            x, y, w, h, alan = st[j]
            if alan < min_alan or w < min_w or h < min_h:
                continue
            cx, cy = mer[j]
            en_iyi = None
            for z in izler:
                if i - z['son'] > 6:
                    continue
                _, zx, zy, zw, zh = z['k'][-1]
                d = np.hypot(zx + zw / 2 - cx, zy + zh / 2 - cy)
                if d < bag and (en_iyi is None or d < en_iyi[0]):
                    en_iyi = (d, z)
            if en_iyi:
                en_iyi[1]['k'].append((i, int(x), int(y), int(w), int(h)))
                en_iyi[1]['son'] = i
            else:
                izler.append({'k': [(i, int(x), int(y), int(w), int(h))], 'son': i})
    sonuc = []
    for z in izler:
        k = z['k']
        if len(k) < min_kare:
            continue
        f = np.array([a[0] for a in k])
        b = np.array([a[1:] for a in k], dtype=np.float64)
        # her kareye yay, boşlukları doldur, yumuşat
        tam = np.arange(f[0], f[-1] + 1)
        d = np.stack([np.interp(tam, f, b[:, c]) for c in range(4)], axis=1)
        cx = d[:, 0] + d[:, 2] / 2
        cy = d[:, 1] + d[:, 3] / 2
        p = 7 if tur == 'car' else 15
        cek2 = np.ones(p) / p
        yum = lambda v: np.convolve(np.pad(v, p // 2, mode='edge'), cek2, mode='valid')
        cx, cy, w, h = yum(cx), yum(cy), yum(d[:, 2]), yum(d[:, 3])
        if float(np.hypot(cx[-1] - cx[0], cy[-1] - cy[0])) < min_yol:
            continue
        if tur == 'car':
            # araba biçiminde olmayan izler elenir. Islak yoldaki yansıma kutuyu aşağı uzatır: alttan biraz kısılır.
            if np.median(w / np.maximum(h * 0.86, 1)) < 1.0:
                continue
            kutu = np.stack([cx - w / 2, cy - h / 2, w, h * 0.86], axis=1)
        else:
            # yaya küçük görünür: kutu en az 10 x 22 piksel olsun
            w = np.maximum(w + 4, 10)
            h = np.maximum(h + 4, 22)
            kutu = np.stack([cx - w / 2, cy - h / 2, w, h], axis=1)
        sonuc.append({'tur': tur, 'ilk': int(tam[0]), 'kutu': [[round(float(v) / s, 4) for v, s in zip(r, (W, H, W, H))] for r in kutu]})
    return sonuc


sonuc = bul(yol, 30, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)), 100, 10, 7, 46, 18, 90, 'car')
sonuc += bul(yaya, 20, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 7)), 14, 3, 6, 12, 50, 12, 'person')
json.dump({'kare': N, 'fps': 30, 'en': W, 'boy': H, 'izler': sonuc}, open(cikti, 'w'), separators=(',', ':'))
print('kare', N, 'iz', [(s['tur'], s['ilk'], len(s['kutu'])) for s in sonuc], os.path.getsize(cikti), 'bayt')

# kontrol: on altı kare, kutular üstünde
sec = [int(v) for v in np.linspace(2, N - 3, 16)]
par = []
for i in sec:
    g = kare[i].copy()
    for s in sonuc:
        j = i - s['ilk']
        if 0 <= j < len(s['kutu']):
            x, y, w, h = s['kutu'][j]
            renk = (40, 80, 255) if s['tur'] == 'car' else (0, 230, 255)
            cv2.rectangle(g, (int(x * W), int(y * H)), (int((x + w) * W), int((y + h) * H)), renk, 2)
    par.append(cv2.resize(g, (423, 280)))
cv2.imwrite(kontrol, np.vstack([np.hstack(par[r * 4:r * 4 + 4]) for r in range(4)]), [cv2.IMWRITE_JPEG_QUALITY, 80])
