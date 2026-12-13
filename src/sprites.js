// Sprite Loader with lightweight WebP sprites, auto-retry, and pre-baked white hit-flash silhouettes

const SPRITE_PATHS = {
  hero: './assets/sprites/hero.webp',
  hero_portrait: './assets/sprites/hero_portrait.webp',
  enemy_skeleton: './assets/sprites/enemy_skeleton.webp',
  enemy_bat: './assets/sprites/enemy_bat.webp',
  enemy_brute: './assets/sprites/enemy_brute.webp',
  enemy_cultist: './assets/sprites/enemy_cultist.webp',
  enemy_exploder: './assets/sprites/enemy_exploder.webp',
  enemy_summoner: './assets/sprites/enemy_summoner.webp',
  enemy_imp: './assets/sprites/enemy_imp.webp',
  enemy_golem: './assets/sprites/enemy_golem.webp',
  floor_catacomb: './assets/sprites/floor_catacomb.webp',
  boss_bone_warden: './assets/sprites/boss_bone_warden.webp',
  boss_crimson_reaver: './assets/sprites/boss_crimson_reaver.webp',
  boss_ember_overlord: './assets/sprites/boss_ember_overlord.webp',
  // Hero holding each weapon (same body size/position as hero.webp, canvas a bit bigger)
  hero_daggers: './assets/sprites/hero_daggers.webp',
  hero_crossbow: './assets/sprites/hero_crossbow.webp',
  hero_staff: './assets/sprites/hero_staff.webp',
  // Greatsword split in two so the blade can swing (see assets/novas_armas/split_sword.py)
  weapon_greatsword: './assets/sprites/weapon_greatsword.webp',
  hero_body_greatsword_noarm: './assets/sprites/hero_body_greatsword_noarm.webp',
  arm_greatsword: './assets/sprites/arm_greatsword.webp',
  // 2D animated hero (no weapon in hand) + the greatsword drawn on its own in the fist
  hero_anim: './assets/sprites/hero_anim.webp',
  hero_sword: './assets/sprites/hero_sword.webp',
  // Projectiles (point to the right)
  proj_bolt: './assets/sprites/proj_bolt.webp',
  proj_dagger: './assets/sprites/proj_dagger.webp',
  proj_arcane_orb: './assets/sprites/proj_arcane_orb.webp',
  proj_fire_orb: './assets/sprites/proj_fire_orb.webp',
  proj_orbit_blade: './assets/sprites/proj_orbit_blade.webp'
};

// No white hit-flash needed for these
const NO_FLASH = new Set(['hero_portrait', 'proj_bolt', 'proj_dagger', 'proj_arcane_orb', 'proj_fire_orb', 'proj_orbit_blade', 'floor_catacomb']);

// Hero sprite per weapon style. heightRatio = canvas height / hero.webp height,
// so the body is drawn at the same size whatever the weapon.
export const HERO_VARIANTS = {
  melee_arc: {
    key: 'hero',
    heightRatio: 1,
    // Body without the sword + the sword drawn on its own, rotating around the hand.
    // x0/y0 = where the weapon sprite sits inside hero.webp, px/py = hand pivot in it.
    // Body without arm/sword, the arm (pivot = shoulder) and the sword (pivot = hand).
    // x0/y0 = where each part sits inside hero.webp, px/py = its pivot inside the part.
    body: 'hero_body_greatsword_noarm',
    arm: { key: 'arm_greatsword', x0: 109, y0: 56, w: 24, h: 54, px: 9, py: 6 },
    weapon: { key: 'weapon_greatsword', x0: 115, y0: 91, w: 77, h: 98, px: 11, py: 15 }
  },
  rapid_flurry: { key: 'hero_daggers', heightRatio: 206 / 189 },
  pierce_bolt: { key: 'hero_crossbow', heightRatio: 206 / 189 },
  arcane_blast: { key: 'hero_staff', heightRatio: 206 / 189 }
};

// Animated hero sheet (assets/ficha_heroi/build_anim.py -> hero_anim.json).
// One row per animation, cells of cellW x cellH, (anchorX, anchorY) = feet.
// fist = front fist per frame, relative to the feet (sheet px); sword = blade
// angle in degrees (0 = tip up, 90 = tip forward, 180 = tip down).
export const HERO_ANIM = {
  // offsetX: feet anchor -> hero x, so the head lines up with hero.webp
  cellW: 206, cellH: 207, anchorX: 81, anchorY: 204, bodyH: 188, offsetX: -10, fistR: 8,
  anims: {
    idle: { row: 0, frames: 4, fist: [[33, -86], [35, -87], [33, -86], [35, -85]] },
    walk: { row: 1, frames: 6, fist: [[36, -88], [33, -82], [29, -86], [36, -87], [31, -87], [33, -90]] },
    dash: { row: 2, frames: 3, fist: [[67, -91], [109, -105], [58, -94]] },
    // ready, wind-up (front fist raised above the hood), strike, follow-through (low), recover
    attack: { row: 3, frames: 5, fist: [[52, -101], [38, -195], [68, -118], [87, -62], [52, -101]],
      sword: [135, -55, 90, 162, 140] }
  },
  // Sword sprite (tip up). px/py = middle of the grip.
  sword: { key: 'hero_sword', w: 42, h: 132, px: 21, py: 98, rest: 135 }
};

export function heroAnimKey(anim, i) {
  return `hero_anim_${anim}_${i}`;
}

function sliceHeroAnim(img) {
  const { cellW, cellH, anims } = HERO_ANIM;
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  for (const [name, a] of Object.entries(anims)) {
    if ((a.row + 1) * cellH > sh) continue;
    for (let i = 0; i < a.frames; i++) {
      if ((i + 1) * cellW > sw) break;
      const c = document.createElement('canvas');
      c.width = cellW;
      c.height = cellH;
      c.getContext('2d').drawImage(img, i * cellW, a.row * cellH, cellW, cellH, 0, 0, cellW, cellH);
      const key = heroAnimKey(name, i);
      loaded[key] = c;
      flashCache[key] = buildWhiteFlash(c);
      // Fist overlay: a small round cut of the frame around the fist, drawn
      // over the sword so the grip passes through the closed hand.
      const f = a.fist && a.fist[i];
      if (!f) continue;
      const o = document.createElement('canvas');
      o.width = cellW;
      o.height = cellH;
      const ox = o.getContext('2d');
      ox.drawImage(c, 0, 0);
      const cx = HERO_ANIM.anchorX + f[0], cy = HERO_ANIM.anchorY + f[1];
      const r = f[2] || HERO_ANIM.fistR;
      const g = ox.createRadialGradient(cx, cy, r * 0.75, cx, cy, r);
      g.addColorStop(0, '#000');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ox.globalCompositeOperation = 'destination-in';
      ox.fillStyle = g;
      ox.fillRect(0, 0, cellW, cellH);
      loaded[key + '_fist'] = o;
      flashCache[key + '_fist'] = buildWhiteFlash(o);
    }
  }
}

// True when the animated hero (frames + separate sword) can be drawn.
export function heroAnimReady() {
  return !!(loaded[heroAnimKey('walk', 0)] && loaded.hero_sword);
}

export function getHeroVariant(style) {
  const v = HERO_VARIANTS[style];
  if (v && loaded[v.key]) return v;
  return HERO_VARIANTS.melee_arc;
}

const loaded = {};
const flashCache = {};

function buildWhiteFlash(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function loadOne(key, src, attempt = 0) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loaded[key] = img;
    if (key === 'hero_anim') {
      sliceHeroAnim(img);
      return;
    }
    if (!NO_FLASH.has(key)) {
      flashCache[key] = buildWhiteFlash(img);
    }
  };
  img.onerror = () => {
    if (attempt < 4) {
      setTimeout(() => loadOne(key, src, attempt + 1), 600 * (attempt + 1));
    }
  };
  img.src = attempt === 0 ? src : `${src}?r=${attempt}`;
}

export function preloadSprites() {
  for (const [key, src] of Object.entries(SPRITE_PATHS)) {
    loadOne(key, src, 0);
  }
}

export function getSprite(key) {
  return loaded[key] || null;
}

export function getFlashSprite(key) {
  return flashCache[key] || null;
}

// ---------------------------------------------------------------------------
// Crisp sprite cache.
// Drawing a 190px sprite at ~58px every frame (plus rotate/squash and a live
// ctx.filter) makes the browser resample it with its cheap filter, which looks
// blurry and costs GPU time. Instead each sprite is resized ONCE, with
// high-quality step-down sampling, to the exact device-pixel size it will be
// drawn at, and tinted once per theme. The renderer then blits it 1:1.
// ---------------------------------------------------------------------------
const scaledCache = new Map();

function stepDown(src, targetW, targetH) {
  let cur = src;
  let w = src.naturalWidth || src.width;
  let h = src.naturalHeight || src.height;
  // Halve repeatedly while the image is > 2x the target (avoids aliasing on browsers
  // whose 'high' quality is still a single bilinear pass, e.g. Safari).
  while (w / 2 >= targetW && h / 2 >= targetH) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w / 2));
    c.height = Math.max(1, Math.round(h / 2));
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(cur, 0, 0, c.width, c.height);
    cur = c; w = c.width; h = c.height;
  }
  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ox = out.getContext('2d');
  ox.imageSmoothingEnabled = true;
  ox.imageSmoothingQuality = 'high';
  ox.drawImage(cur, 0, 0, targetW, targetH);
  return out;
}

// Same math as the CSS filters hue-rotate()/saturate()/brightness(), applied to pixels.
// Works on every browser (ctx.filter is missing on older iOS Safari, where the
// hero colour themes silently did nothing).
function colorMatrix({ hue = 0, sat = 1, bright = 1 }) {
  const a = (hue * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a);
  const H = [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072
  ];
  const S = [
    0.213 + 0.787 * sat, 0.715 - 0.715 * sat, 0.072 - 0.072 * sat,
    0.213 - 0.213 * sat, 0.715 + 0.285 * sat, 0.072 - 0.072 * sat,
    0.213 - 0.213 * sat, 0.715 - 0.715 * sat, 0.072 + 0.928 * sat
  ];
  const m = new Array(9);
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) {
      m[r * 3 + k] = (S[r * 3] * H[k] + S[r * 3 + 1] * H[3 + k] + S[r * 3 + 2] * H[6 + k]) * bright;
    }
  }
  return m;
}

export function parseCssFilter(filter) {
  if (!filter || filter === 'none') return null;
  const hue = /hue-rotate\(([-\d.]+)deg\)/.exec(filter);
  const sat = /saturate\(([-\d.]+)\)/.exec(filter);
  const bri = /brightness\(([-\d.]+)\)/.exec(filter);
  return {
    hue: hue ? parseFloat(hue[1]) : 0,
    sat: sat ? parseFloat(sat[1]) : 1,
    bright: bri ? parseFloat(bri[1]) : 1
  };
}

function tint(canvas, params) {
  const m = colorMatrix(params);
  const cx = canvas.getContext('2d');
  const img = cx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    d[i] = m[0] * r + m[1] * g + m[2] * b;
    d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
    d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
  }
  cx.putImageData(img, 0, 0);
}

/**
 * Returns a canvas of the sprite pre-scaled to `deviceH` device pixels tall
 * (white silhouette if flash, colour-shifted if `filter` is a CSS filter string).
 */
export function getCrispSprite(key, deviceH, { flash = false, filter = null } = {}) {
  const src = flash ? flashCache[key] : loaded[key];
  if (!src) return null;
  const dh = Math.max(1, Math.round(deviceH));
  const id = `${key}|${dh}|${flash ? 1 : 0}|${flash ? '' : filter || ''}`;
  let c = scaledCache.get(id);
  if (c) return c;
  const sw = src.naturalWidth || src.width;
  const sh = src.naturalHeight || src.height;
  const dw = Math.max(1, Math.round((sw / sh) * dh));
  c = stepDown(src, dw, dh);
  const params = flash ? null : parseCssFilter(filter);
  if (params) tint(c, params);
  scaledCache.set(id, c);
  return c;
}

export function clearCrispCache() {
  scaledCache.clear();
}
