"""Cuts the sword arm out of hero_body_greatsword.webp so it can swing.
Outputs: hero_body_greatsword_noarm.webp (192x189, hole behind the arm filled)
         arm_greatsword.webp (cropped at X0,Y0; shoulder pivot SHOULDER in hero coords)."""
import numpy as np
from PIL import Image, ImageDraw
SP = 'assets/sprites/'
POLY = [(110, 60), (124, 56), (131, 66), (133, 88), (135, 104), (133, 114), (120, 117), (112, 104), (109, 82)]
body = np.array(Image.open(SP + 'hero_body_greatsword.webp').convert('RGBA'))
H, W = body.shape[:2]
m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(POLY, fill=255)
mask = np.array(m) > 0
arm = np.zeros_like(body); arm[mask] = body[mask]
out = body.copy(); out[mask] = 0
# fill the torso behind the arm: mirror a few columns from the left edge, darkened
for y in range(H):
    xs = np.where(mask[y])[0]
    if not len(xs): continue
    xl = xs[0]
    for i, x in enumerate(range(xl, min(xl + 6, xs[-1] + 1))):
        src = body[y, xl - 1 - i]
        if src[3] > 200:
            out[y, x] = [int(src[0] * .6), int(src[1] * .6), int(src[2] * .6), 255]
ys, xs = np.where(arm[..., 3] > 0)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
Image.fromarray(out).save(SP + 'hero_body_greatsword_noarm.webp', lossless=True)
Image.fromarray(arm[y0:y1, x0:x1]).save(SP + 'arm_greatsword.webp', lossless=True)
print('arm crop', x0, y0, x1 - x0, y1 - y0)
