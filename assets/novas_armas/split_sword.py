"""Separa a espada do hero.webp em dois sprites:
  hero_body_greatsword.webp (corpo sem a espada, mesmo tamanho 192x189)
  weapon_greatsword.webp    (só a espada, recortada) + pivô impresso
Uso: python assets/novas_armas/split_sword.py
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SPR = os.path.normpath(os.path.join(HERE, '..', 'sprites'))

PIVOT = (126.0, 106.0)          # onde a mão segura o cabo (coords do hero.webp)
AX = np.array([0.62, 0.785])    # direção da lâmina (do cabo para a ponta)

src = np.asarray(Image.open(os.path.join(SPR, 'hero.webp')).convert('RGBA')).copy()
H, W = src.shape[:2]
ys, xs = np.mgrid[0:H, 0:W]
rx, ry = xs - PIVOT[0], ys - PIVOT[1]
along = rx * AX[0] + ry * AX[1]
perp = rx * AX[1] - ry * AX[0]
guard = (along >= -4) & (along <= 11) & (perp >= -9) & (perp <= 32)
blade = (along >= -4) & (along <= 120) & (perp >= -12) & (perp <= 13)
mask = (guard | blade) & (src[..., 3] > 0)

sword = src.copy()
sword[~mask] = 0
body = src.copy()
body[mask] = 0

x0, y0 = xs[mask].min(), ys[mask].min()
x1, y1 = xs[mask].max() + 1, ys[mask].max() + 1
Image.fromarray(body, 'RGBA').save(os.path.join(SPR, 'hero_body_greatsword.webp'), 'WEBP', lossless=True)
Image.fromarray(sword[y0:y1, x0:x1], 'RGBA').save(os.path.join(SPR, 'weapon_greatsword.webp'), 'WEBP', lossless=True)
print('crop', (x0, y0, x1, y1), 'size', (x1 - x0, y1 - y0),
      'pivot in weapon sprite', (PIVOT[0] - x0, PIVOT[1] - y0))
