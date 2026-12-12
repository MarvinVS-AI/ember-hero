"""Processa as imagens de armas (fundo verde) para assets/sprites/*.webp.

Uso: python assets/novas_armas/process.py
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'sprites'))

# Geometria do hero.webp original (192x189): topo do capuz y=0, pés y=188,
# centro do capuz x~92.5. O sprite é desenhado centrado no canvas.
REF_W, REF_H = 192, 189
REF_BODY_H = 188.0
REF_HOOD_X = 92.5


def chroma(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx = np.maximum(r, b)
    green = g - mx
    # Fundo: muito verde e claro. Rampa de alpha entre 40 e 110 de "verdice".
    alpha = 1.0 - np.clip((green - 40.0) / 70.0, 0, 1)
    # Brilhos verdes de efeito (pouco saturados) ficam: só some o verde forte e claro.
    alpha = np.where((g > 150) & (green > 110), 0.0, alpha)
    # Despill nas bordas
    g2 = np.where(alpha < 1.0, np.minimum(g, mx + 10), np.minimum(g, mx + 60))
    out = np.dstack([r, g2, b, alpha * 255.0])
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')
    # limpa pixels quase transparentes (ruído do jpg)
    a = np.asarray(img)[..., 3].copy()
    a[a < 24] = 0
    arr = np.asarray(img).copy()
    arr[..., 3] = a
    return Image.fromarray(arr, 'RGBA')


def bbox(img, thr=40):
    a = np.asarray(img)[..., 3]
    ys, xs = np.where(a > thr)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def save(img, name):
    p = os.path.join(OUT, name + '.webp')
    img.save(p, 'WEBP', quality=90, method=6)
    print(name, img.size, os.path.getsize(p) // 1024, 'KB')


def heroes():
    names = ['hero_daggers', 'hero_staff', 'hero_crossbow']
    imgs = {n: chroma(os.path.join(HERE, n + '.jpg')) for n in names}
    # Medidas do corpo no hero_daggers (corpo idêntico nos 3): topo do capuz e pés.
    a = np.asarray(imgs['hero_daggers'])[..., 3]
    ys = np.where(a.max(1) > 40)[0]
    top, feet = ys.min(), ys.max()
    row = np.where(a[top + 15] > 40)[0]
    hood_x = (row.min() + row.max()) / 2.0
    s = REF_BODY_H / (feet - top)
    # Ponto da imagem que fica no centro do canvas (mesma posição do hero.webp)
    cx = hood_x + (REF_W / 2 - REF_HOOD_X) / s
    cy = top + (REF_H / 2) / s
    # Retângulo comum: simétrico em torno do centro e cobrindo as 3 variantes
    hw = hh = 0
    for n in names:
        x0, y0, x1, y1 = bbox(imgs[n])
        hw = max(hw, cx - x0, x1 - cx)
        hh = max(hh, cy - y0, y1 - cy)
    hw += 4 / s
    hh += 4 / s
    W = int(round(2 * hw * s))
    H = int(round(2 * hh * s))
    print('scale', s, 'canvas', W, H, 'heightRatio', H / REF_H)
    for n in names:
        crop = imgs[n].crop((int(cx - hw), int(cy - hh), int(cx + hw), int(cy + hh)))
        save(crop.resize((W, H), Image.LANCZOS), n)
    return H / REF_H


def fit(name, size=None, height=None, pad=0.06, mirror=False):
    img = chroma(os.path.join(HERE, name + '.jpg'))
    if mirror:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    x0, y0, x1, y1 = bbox(img)
    img = img.crop((x0, y0, x1, y1))
    w, h = img.size
    if size:
        side = int(max(w, h) * (1 + 2 * pad))
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(img, ((side - w) // 2, (side - h) // 2))
        save(sq.resize((size, size), Image.LANCZOS), name)
    else:
        nw = max(1, round(w * height / h))
        save(img.resize((nw, height), Image.LANCZOS), name)


if __name__ == '__main__':
    heroes()
    for n in ['icon_greatsword', 'icon_daggers', 'icon_crossbow', 'icon_staff',
              'icon_orbit_blades', 'icon_chain_lightning', 'icon_fire_orb']:
        fit(n, size=128)
    fit('proj_orbit_blade', size=64)
    for n in ['proj_bolt', 'proj_dagger']:
        fit(n, height=32)
    for n in ['proj_arcane_orb', 'proj_fire_orb']:
        fit(n, height=64)
    # Armaduras: processa so as que ja foram baixadas (.jpg ou .png)
    for a in ['iron_helm', 'hunter_hood', 'plate_chest', 'ember_robe',
              'iron_greaves', 'leather_pants', 'iron_boots', 'swift_boots']:
        n = 'icon_' + a
        for ext in ('.jpg', '.png'):
            src = os.path.join(HERE, n + ext)
            if os.path.exists(src):
                if ext == '.png':
                    Image.open(src).convert('RGB').save(os.path.join(HERE, n + '.jpg'), quality=95)
                fit(n, size=128)
                break
        else:
            print('faltando:', n)
    # Inimigos novos (sprite base olhando para a direita)
    for n, h, m in [('enemy_exploder', 150, True), ('enemy_summoner', 160, False),
                    ('enemy_imp', 120, True), ('enemy_golem', 180, False)]:
        if os.path.exists(os.path.join(HERE, n + '.jpg')):
            fit(n, height=h, mirror=m)
