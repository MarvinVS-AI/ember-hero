"""Monta a folha de animação do herói 2D a partir das tiras do Gemini (fundo verde).

Uso: python assets/ficha_heroi/build_anim.py
Lê  assets/ficha_heroi/pose_<anim>.jpg (uma tira por animação, quadros lado a lado)
Gera assets/sprites/hero_anim.webp (uma linha por animação, células do mesmo tamanho)
     assets/ficha_heroi/hero_anim.json (metadados para src/sprites.js)
     assets/ficha_heroi/hero_anim_preview.png (conferência)

Escala: o quadro de referência de cada tira (herói em pé) fica com 188 px do topo do
capuz aos pés, igual ao hero.webp. Âncora de cada quadro = pés (x = meio da parte de
baixo da armadura, sem a capa vermelha; y = ponto mais baixo).
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'assets', 'novas_armas'))
from process import chroma  # noqa: E402

BODY_H = 188.0  # altura do corpo no hero.webp (px)
PAD = 3

# nome: (arquivo, nº de quadros, índice do quadro de referência em pé)
ANIMS = {
    'idle': ('pose_idle.jpg', 4, 0),
    'walk': ('pose_walk.jpg', 6, None),   # None = quadro mais alto
    'dash': ('pose_dash.jpg', 3, 2),
    'attack': ('pose_attack_v3.jpg', 5, 0),
}


def split_frames(img, n):
    """Corta a tira em n quadros. Onde as capas se encostam, corta na coluna mais
    vazia perto da divisão esperada e depois descarta pedaços soltos do vizinho."""
    arr = np.asarray(img)
    a = arr[..., 3] > 40
    cols = np.convolve(a.sum(0).astype(float), np.ones(9) / 9, mode='same')
    xs = np.where(cols > 2)[0]
    x0, x1 = xs.min(), xs.max() + 1
    cell = (x1 - x0) / n
    cuts = [x0]
    for i in range(1, n):
        c = x0 + i * cell
        lo, hi = int(c - cell * 0.35), int(c + cell * 0.35)
        cuts.append(lo + int(np.argmin(cols[lo:hi])))
    cuts.append(x1)
    frames = []
    for i in range(n):
        sub = arr[:, cuts[i]:cuts[i + 1]].copy()
        m = sub[..., 3] > 40
        lab, k = ndimage.label(m)
        if k > 1:
            sizes = ndimage.sum(m, lab, range(1, k + 1))
            big = sizes.max()
            keep = np.zeros(k + 1, bool)
            for j, sz in enumerate(sizes, 1):
                ys, xx = np.where(lab == j)
                touches = xx.min() == 0 or xx.max() == m.shape[1] - 1
                keep[j] = sz == big or (sz > big * 0.002 and not (touches and sz < big * 0.15))
            sub[~keep[lab] & m] = 0
        # tira também o ruído fraco de alpha fora do que ficou
        solid = ndimage.binary_dilation(sub[..., 3] > 40, iterations=2)
        sub[~solid] = 0
        im = Image.fromarray(sub, 'RGBA')
        bb = im.getbbox()
        frames.append(im.crop(bb))
    return frames


def anchor(fr):
    arr = np.asarray(fr).astype(np.int32)
    r, g, b, al = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    solid = al > 40
    red = (r > g + 35) & (r > b + 25)
    armor = solid & ~red
    ys = np.where(armor.any(1))[0]
    feet = ys.max()
    h = fr.size[1]
    band = armor[int(h * 0.80):feet + 1]
    xs = np.where(band)[1]
    return float(np.median(xs)), float(feet + 1)


def main():
    rows = []
    for name, (fn, n, ref) in ANIMS.items():
        p = os.path.join(HERE, fn)
        if not os.path.exists(p):
            print('falta', fn, '- pulando', name)
            continue
        frames = split_frames(chroma(p), n)
        heights = [f.size[1] for f in frames]
        ref_h = max(heights) if ref is None else heights[ref]
        s = BODY_H / ref_h
        out = []
        for f in frames:
            f = f.resize((max(1, round(f.size[0] * s)), max(1, round(f.size[1] * s))), Image.LANCZOS)
            ax, ay = anchor(f)
            out.append((f, ax, ay))
        rows.append((name, out))
        print(name, 'quadros', len(out), 'escala', round(s, 4), 'alturas', [f.size[1] for f, _, _ in out])

    # célula comum: maior alcance em volta da âncora
    L = R = U = D = 0
    for _, out in rows:
        for f, ax, ay in out:
            L = max(L, ax)
            R = max(R, f.size[0] - ax)
            U = max(U, ay)
            D = max(D, f.size[1] - ay)
    cw = int(np.ceil(L + R)) + 2 * PAD
    ch = int(np.ceil(U + D)) + 2 * PAD
    cax = int(np.ceil(L)) + PAD
    cay = int(np.ceil(U)) + PAD
    ncol = max(len(out) for _, out in rows)
    sheet = Image.new('RGBA', (cw * ncol, ch * len(rows)), (0, 0, 0, 0))
    meta = {'cellW': cw, 'cellH': ch, 'anchorX': cax, 'anchorY': cay, 'bodyH': BODY_H, 'anims': {}}
    for ri, (name, out) in enumerate(rows):
        for ci, (f, ax, ay) in enumerate(out):
            sheet.alpha_composite(f, (ci * cw + round(cax - ax), ri * ch + round(cay - ay)))
        meta['anims'][name] = {'row': ri, 'frames': len(out)}

    sp = os.path.join(ROOT, 'assets', 'sprites', 'hero_anim.webp')
    sheet.save(sp, 'WEBP', quality=90, method=6)
    with open(os.path.join(HERE, 'hero_anim.json'), 'w') as fh:
        json.dump(meta, fh, indent=1)
    prev = Image.new('RGBA', sheet.size, (40, 36, 48, 255))
    prev.alpha_composite(sheet)
    prev.convert('RGB').save(os.path.join(HERE, 'hero_anim_preview.png'))
    print('folha', sheet.size, os.path.getsize(sp) // 1024, 'KB', meta)


if __name__ == '__main__':
    main()
