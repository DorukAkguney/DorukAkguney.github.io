# Fotoğrafın bir bölgesini büyütür, var olan kutuları ve ızgarayı çizer.
#   python -I tools/kutu_yakin.py <ad> x0 y0 x1 y1 [buyutme] [adim]
import os
import re
import sys

import cv2

kok = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ad = sys.argv[1]
x0, y0, x1, y1 = map(int, sys.argv[2:6])
Z = int(sys.argv[6]) if len(sys.argv) > 6 else 4
adim = int(sys.argv[7]) if len(sys.argv) > 7 else 20
im = cv2.imread(os.path.join(kok, 'src', 'cadde.jpg'))
ts = open(os.path.join(kok, 'src', 'kutular.ts'), encoding='utf-8').read()
c = cv2.resize(im[y0:y1, x0:x1], None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC)
for m in re.findall(r'\[(\d+), (\d+), (\d+), (\d+), (\d)\]', ts):
    a, b, d, e, _ = map(int, m)
    cv2.rectangle(c, ((a - x0) * Z, (b - y0) * Z), ((d - x0) * Z, (e - y0) * Z), (40, 60, 255), 1)
for gx in range(-(-x0 // adim) * adim, x1, adim):
    cv2.line(c, ((gx - x0) * Z, 0), ((gx - x0) * Z, c.shape[0]), (150, 140, 40), 1)
    cv2.putText(c, str(gx), ((gx - x0) * Z + 2, 11), cv2.FONT_HERSHEY_SIMPLEX, 0.36, (0, 255, 255), 1, cv2.LINE_AA)
for gy in range(-(-y0 // adim) * adim, y1, adim):
    cv2.line(c, (0, (gy - y0) * Z), (c.shape[1], (gy - y0) * Z), (150, 140, 40), 1)
    cv2.putText(c, str(gy), (2, (gy - y0) * Z - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.36, (0, 255, 255), 1, cv2.LINE_AA)
cv2.imwrite(os.path.join(kok, '.shots', 'kutu', ad + '.png'), c)
