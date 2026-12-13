# Deixa floor_catacomb.png sem emenda e escuro, salva assets/sprites/floor_catacomb.webp
import os, numpy as np
from PIL import Image, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = 512        # tamanho final do ladrilho (px do mundo)
BAND = 0.18      # faixa da borda que e misturada
DARK = 0.55      # brilho final

img = Image.open(os.path.join(HERE, 'floor_catacomb.png')).convert('RGB')
s = min(img.size); img = img.crop((0, 0, s, s)).resize((1024, 1024), Image.LANCZOS)
a = np.asarray(img).astype(np.float32)
n = a.shape[0]
r = np.roll(a, (n // 2, n // 2), axis=(0, 1))
t = np.linspace(0, 1, n)
d = np.minimum(t, 1 - t) / BAND          # 0 na borda, 1 a partir da faixa
w1 = np.clip(d, 0, 1); w1 = w1 * w1 * (3 - 2 * w1)
w = np.minimum.outer(w1, w1)[..., None]  # 1 no centro, 0 nas bordas
out = a * w + r * (1 - w)
res = Image.fromarray(out.clip(0, 255).astype(np.uint8))
res = ImageEnhance.Brightness(res).enhance(DARK)
res = ImageEnhance.Color(res).enhance(0.85)
res = res.resize((OUT, OUT), Image.LANCZOS)
res.save(os.path.join(HERE, '..', 'sprites', 'floor_catacomb.webp'), quality=82)
print('ok', os.path.getsize(os.path.join(HERE, '..', 'sprites', 'floor_catacomb.webp')) // 1024, 'KB')
