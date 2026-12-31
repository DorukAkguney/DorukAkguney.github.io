# Elde çekilmiş videoyu ilk kareye sabitler ve kesitini kare kare yazar. Sabit kamera gibi olunca kutular yerinde durur.
#   python -I tools/video_sabitle.py <video> <cikti_klasoru> [sure_sn]
# Kareler <cikti_klasoru>/k0000.jpg ... olarak yazılır (846x600, saniyede 30).
# İki adım: önce nokta eşleştirmeyle kaba hizalama (homografi), sonra görüntü farkını en aza indiren ince ayar (ECC).
# Hareket eden yol ve sallanan ağaç hizalamaya katılmaz.
import os
import sys

import cv2
import numpy as np

kaynak = sys.argv[1]
cikti = sys.argv[2]
sure = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0
os.makedirs(cikti, exist_ok=True)
for f in os.listdir(cikti):
    if f.startswith('k') and f.endswith('.jpg'):
        os.remove(os.path.join(cikti, f))

# kesit: 3840x2160 karede (1100,300) köşeli 1550x1100. Bina ve balkon korkuluğu dışarıda kalır.
OLCEK = 846 / 1550
KX, KY, KW, KH = int(round(1100 * OLCEK)), int(round(300 * OLCEK)), 846, 600
T = np.float64([[1, 0, KX], [0, 1, KY], [0, 0, 1]])

# kesit içinde sabit sayılan yerler: yol şeridi ve sol kenardaki ağaç hariç
sabit = np.full((KH, KW), 255, np.uint8)
cv2.fillPoly(sabit, [np.array([[0, 40], [215, 196], [515, 385], [800, 600], [340, 600], [30, 305], [0, 290]], np.int32)], 0)
cv2.rectangle(sabit, (0, 180), (60, 330), 0, -1)

cap = cv2.VideoCapture(kaynak)
fps = cap.get(cv2.CAP_PROP_FPS)
adim = max(1, round(fps / 30))
orb = cv2.ORB_create(4000)
bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
olcut = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 60, 1e-6)
ilk = None
ref = None
n = 0
i = -1
while True:
    ok, kare = cap.read()
    if not ok:
        break
    i += 1
    if i % adim:
        continue
    if i / fps >= sure:
        break
    kucuk = cv2.resize(kare, None, fx=OLCEK, fy=OLCEK, interpolation=cv2.INTER_AREA)
    gri = cv2.cvtColor(kucuk, cv2.COLOR_BGR2GRAY)
    maske = np.zeros_like(gri)
    maske[KY - 30:KY + KH + 30, KX - 30:KX + KW + 30] = 255
    maske[KY:KY + KH, KX:KX + KW] = sabit
    kp, ds = orb.detectAndCompute(gri, maske)
    if ilk is None:
        ilk = (kp, ds)
        M = T.copy()
        ref = gri[KY:KY + KH, KX:KX + KW].copy()
    else:
        es = bf.match(ds, ilk[1])
        a = np.float32([kp[m.queryIdx].pt for m in es])
        b = np.float32([ilk[0][m.trainIdx].pt for m in es])
        Hm, _ = cv2.findHomography(a, b, cv2.RANSAC, 1.5)  # bu kare -> ilk kare
        Hters = np.linalg.inv(Hm)
        kaba = cv2.warpPerspective(gri, Hters @ T, (KW, KH), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        R = np.eye(3, dtype=np.float32)
        try:
            _, R = cv2.findTransformECC(ref, kaba, R, cv2.MOTION_HOMOGRAPHY, olcut, sabit, 5)
        except cv2.error:
            R = np.eye(3, dtype=np.float32)
        M = Hters @ T @ R.astype(np.float64)  # ilk karenin kesit koordinatı -> bu kare
    duz = cv2.warpPerspective(kucuk, M, (KW, KH), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    cv2.imwrite(os.path.join(cikti, 'k%04d.jpg' % n), duz, [cv2.IMWRITE_JPEG_QUALITY, 96])
    n += 1
cap.release()

# kalan titreme: sabit üç parçanın ilk kareye göre kayması (piksel)
kareler = [cv2.imread(os.path.join(cikti, 'k%04d.jpg' % j), 0).astype(np.float32) for j in range(0, n, 3)]
for ad, (x, y, w, h) in {'otobüs': (600, 285, 220, 100), 'park': (20, 400, 200, 150), 'ust cim': (300, 60, 300, 120)}.items():
    k = np.array([cv2.phaseCorrelate(kareler[0][y:y + h, x:x + w], f[y:y + h, x:x + w])[0] for f in kareler[1:]])
    print('%-8s en büyük kayma x %.2f y %.2f  ortalama %.2f' % (ad, np.abs(k[:, 0]).max(), np.abs(k[:, 1]).max(), np.abs(k).mean()))
print('kare:', n)
