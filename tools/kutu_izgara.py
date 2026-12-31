# Fotoğrafı parçalara bölüp büyütür, var olan kutuları ve koordinat ızgarasını üstüne çizer. Eksik kutuları elle bulmak için.
#   python -I tools/kutu_izgara.py   -> .shots/kutu/p-*.png
import os
import re

import cv2

kok = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = cv2.imread(os.path.join(kok, 'src', 'cadde.jpg'))
ts = open(os.path.join(kok, 'src', 'kutular.ts'), encoding='utf-8').read()
kutu = [tuple(map(int, m)) for m in re.findall(r'\[(\d+), (\d+), (\d+), (\d+), (\d)\]', ts)]
for x0, y0, x1, y1, _ in kutu:
    cv2.rectangle(im, (x0, y0), (x1, y1), (40, 60, 255), 1)
os.makedirs(os.path.join(kok, '.shots', 'kutu'), exist_ok=True)
Z = 2
parca = [(0, 0), (520, 0), (0, 520), (520, 520), (0, 1040), (520, 1040), (0, 1227), (520, 1227)]
for n, (px, py) in enumerate(parca):
    c = im[py:py + 600, px:px + 680].copy()
    c = cv2.resize(c, None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC)
    for gx in range((px // 50) * 50, px + 680, 50):
        if gx < px:
            continue
        kalin = gx % 100 == 0
        cv2.line(c, ((gx - px) * Z, 0), ((gx - px) * Z, c.shape[0]), (255, 220, 0) if kalin else (120, 110, 60), 1)
        if kalin:
            cv2.putText(c, str(gx), ((gx - px) * Z + 3, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)
    for gy in range((py // 50) * 50, py + 600, 50):
        if gy < py:
            continue
        kalin = gy % 100 == 0
        cv2.line(c, (0, (gy - py) * Z), (c.shape[1], (gy - py) * Z), (255, 220, 0) if kalin else (120, 110, 60), 1)
        if kalin:
            cv2.putText(c, str(gy), (3, (gy - py) * Z - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(os.path.join(kok, '.shots', 'kutu', 'p-%d.png' % n), c)
print(len(kutu), 'kutu')
