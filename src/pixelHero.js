import { getSprite, getCrispSprite } from './sprites.js';

// Procedural Pixel Art Hero Sprite Renderer & Portrait Renderer

export const HERO_THEMES = {
  ember: {
    id: 'ember',
    name: 'Cinzas',
    title: 'Cavaleiro das Cinzas',
    filter: 'none',
    cape: '#b91c1c',
    capeDark: '#7f1d1d',
    armor: '#475569',
    armorLight: '#94a3b8',
    armorDark: '#1e293b',
    trim: '#f59e0b',
    visor: '#ff9642',
    visorGlow: '#fef08a'
  },
  frost: {
    id: 'frost',
    name: 'Arcano',
    title: 'Guardião da Névoa',
    filter: 'hue-rotate(195deg) saturate(1.15)',
    cape: '#1d4ed8',
    capeDark: '#1e3a8a',
    armor: '#334155',
    armorLight: '#cbd5e1',
    armorDark: '#0f172a',
    trim: '#38bdf8',
    visor: '#38bdf8',
    visorGlow: '#e0f2fe'
  },
  void: {
    id: 'void',
    name: 'Abissal',
    title: 'Caçador das Sombras',
    filter: 'hue-rotate(272deg) saturate(1.25)',
    cape: '#7e22ce',
    capeDark: '#4c1d95',
    armor: '#2e243d',
    armorLight: '#7c6f94',
    armorDark: '#15101f',
    trim: '#c084fc',
    visor: '#e879f9',
    visorGlow: '#fae8ff'
  },
  solar: {
    id: 'solar',
    name: 'Solar',
    title: 'Paladino da Aurora',
    filter: 'hue-rotate(28deg) brightness(1.12) saturate(1.2)',
    cape: '#c2410c',
    capeDark: '#7c2d12',
    armor: '#78716c',
    armorLight: '#e7e5e4',
    armorDark: '#292524',
    trim: '#fbbf24',
    visor: '#fde047',
    visorGlow: '#ffffff'
  }
};

// 16x16 Hero Pixel Grid
// Legend:
// . = transparent
// o = outline (#0d0a12)
// h = armorDark (helm shadow / boots)
// a = armor (mid steel)
// l = armorLight (highlight)
// t = trim (gold/accent)
// v = visor (glowing eye)
// g = visorGlow (eye core)
// c = cape
// d = capeDark
const GRID_IDLE_A = [
  '.....oooooo.....',
  '....oohllhoo....',
  '...oohalllhoo...',
  '...oohtttthoo...',
  '...oohvgvghoo...',
  '....oohhhhoo....',
  '..ccoottttooo...',
  '.cdccoaalaoo....',
  '.cdccoattaoo....',
  '.cdccoaalaoo....',
  '..dccohhhhoo....',
  '..dd.oohhoo.....',
  '.....oo..oo.....',
  '.....oh..ho.....',
  '....ooh..hoo....',
  '................'
];

const GRID_IDLE_B = [
  '................',
  '.....oooooo.....',
  '....oohllhoo....',
  '...oohalllhoo...',
  '...oohtttthoo...',
  '...oohvgvghoo...',
  '..cc.oohhhhoo...',
  '.cdccottttooo...',
  '.cdccoaalaoo....',
  '.cdccoattaoo....',
  '..dccoaalaoo....',
  '..dd.ohhhhoo....',
  '.....oo..oo.....',
  '.....oh..ho.....',
  '....ooh..hoo....',
  '................'
];

const GRID_WALK_A = [
  '.....oooooo.....',
  '....oohllhoo....',
  '...oohalllhoo...',
  '...oohtttthoo...',
  '...oohvgvghoo...',
  '....oohhhhoo....',
  '.cccoottttooo...',
  'cdcccoaalaoo....',
  'cdcccoattaoo....',
  '.dcccoaalaoo....',
  '..dd.ohhhhoo....',
  '....ooo..ooo....',
  '...ooh....hoo...',
  '...oo......oo...',
  '................',
  '................'
];

const GRID_WALK_B = [
  '................',
  '.....oooooo.....',
  '....oohllhoo....',
  '...oohalllhoo...',
  '...oohtttthoo...',
  '...oohvgvghoo...',
  '..cc.oohhhhoo...',
  '.cdccottttooo...',
  '.cdccoaalaoo....',
  '.cdccoattaoo....',
  '..dccohhhhoo....',
  '.....oo..oo.....',
  '......ooho......',
  '.....oo..oo.....',
  '.....oh..ho.....',
  '................'
];

// Pixel weapon patterns (drawn relative to hero hand)
const WEAPON_GRIDS = {
  melee_arc: {
    ox: 11,
    oy: 1,
    rows: [
      '...ww.',
      '..wbbw',
      '..wbbw',
      '.wbbw.',
      '.wbbw.',
      'wbbw..',
      'wbbw..',
      'tttt..',
      '.hh...',
      'h.....'
    ]
  },
  rapid_flurry: {
    ox: 11,
    oy: 6,
    rows: [
      '..ww',
      '.wbw',
      'wbw.',
      'tt..',
      'h...'
    ]
  },
  pierce_bolt: {
    ox: 10,
    oy: 5,
    rows: [
      '..tt..',
      '.t..t.',
      'tbbbbb',
      'twwwww',
      '.t..t.',
      '..tt..'
    ]
  },
  arcane_blast: {
    ox: 11,
    oy: 1,
    rows: [
      '.www.',
      'wbbbw',
      'wbgbw',
      'wbbbw',
      '.ttt.',
      '..h..',
      '..h..',
      '..h..',
      '..h..',
      '..h..',
      '..t..'
    ]
  }
};

export function drawPixelHero(ctx, x, y, scale, opts = {}) {
  const {
    themeId = 'ember',
    weaponStyle = 'melee_arc',
    weaponColor = '#ff9642',
    facingLeft = false,
    moving = false,
    time = 0,
    hitFlash = false,
    dashing = false
  } = opts;

  const theme = HERO_THEMES[themeId] || HERO_THEMES.ember;
  const frameTick = Math.floor(time * (moving ? 9 : 2.6)) % 2;
  const grid = moving
    ? (frameTick === 0 ? GRID_WALK_A : GRID_WALK_B)
    : (frameTick === 0 ? GRID_IDLE_A : GRID_IDLE_B);

  const palette = hitFlash
    ? {
        o: '#ffffff',
        h: '#ffffff',
        a: '#ffffff',
        l: '#ffffff',
        t: '#ffffff',
        v: '#ffffff',
        g: '#ffffff',
        c: '#ffffff',
        d: '#ffffff'
      }
    : {
        o: '#0b0812',
        h: theme.armorDark,
        a: theme.armor,
        l: theme.armorLight,
        t: theme.trim,
        v: theme.visor,
        g: theme.visorGlow,
        c: theme.cape,
        d: theme.capeDark
      };

  const s = Math.max(1, scale);
  const w = 16 * s;
  const h = 16 * s;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));

  // Pixelated ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(Math.round(-5 * s), Math.round(6.5 * s), Math.round(10 * s), Math.round(2 * s));
  ctx.fillRect(Math.round(-4 * s), Math.round(5.8 * s), Math.round(8 * s), Math.round(3.4 * s));

  if (dashing) {
    ctx.globalAlpha = 0.88;
  }

  if (facingLeft) {
    ctx.scale(-1, 1);
  }

  const startX = Math.round(-w / 2);
  const startY = Math.round(-h / 2 - s * 1.5);

  // Draw Hero pixels
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(startX + Math.round(c * s), startY + Math.round(r * s), Math.ceil(s), Math.ceil(s));
    }
  }

  // Draw Equipped Pixel Weapon
  const wDef = WEAPON_GRIDS[weaponStyle] || WEAPON_GRIDS.melee_arc;
  const wPalette = hitFlash
    ? { w: '#ffffff', b: '#ffffff', t: '#ffffff', h: '#ffffff', g: '#ffffff' }
    : {
        w: '#fff7ed',
        b: weaponColor,
        t: '#d4a359',
        h: '#5c3322',
        g: '#ffffff'
      };

  const bobY = frameTick === 1 ? 1 : 0;
  for (let r = 0; r < wDef.rows.length; r++) {
    const row = wDef.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = wPalette[ch] || weaponColor;
      ctx.fillRect(
        startX + Math.round((wDef.ox + c) * s),
        startY + Math.round((wDef.oy + r + bobY) * s),
        Math.ceil(s),
        Math.ceil(s)
      );
    }
  }

  // Second dagger in off-hand for rapid_flurry
  if (weaponStyle === 'rapid_flurry') {
    const offRows = WEAPON_GRIDS.rapid_flurry.rows;
    for (let r = 0; r < offRows.length; r++) {
      const row = offRows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = wPalette[ch] || weaponColor;
        ctx.fillRect(
          startX + Math.round((2 - c) * s),
          startY + Math.round((7 + r + bobY) * s),
          Math.ceil(s),
          Math.ceil(s)
        );
      }
    }
  }

  ctx.restore();
}

export function renderHeroSheetPortrait(canvas, time, opts) {
  if (!canvas) return;
  // Match the canvas backing store to its real on-screen size so the browser
  // doesn't stretch a 128px image (that was blurry/blocky on phones).
  const rect = canvas.getBoundingClientRect();
  if (rect.width > 0) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const target = Math.round(rect.width * dpr);
    if (canvas.width !== target) {
      canvas.width = target;
      canvas.height = Math.round(rect.height * dpr) || target;
    }
  }
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const u = w / 128; // 1 "design pixel" of the old 128px canvas

  const theme = HERO_THEMES[opts.themeId] || HERO_THEMES.ember;
  const portrait = getSprite('hero_portrait');

  if (portrait) {
    ctx.save();
    ctx.fillStyle = '#0e0a14';
    ctx.fillRect(0, 0, w, h);
    // Breathing = tiny whole-pixel bob (a zoom wobble made the pixels shimmer)
    const bob = Math.round(Math.sin(time * 2.2) * u);
    if (h <= portrait.naturalHeight) {
      const img = getCrispSprite('hero_portrait', h, { filter: theme.filter });
      ctx.drawImage(img, Math.round((w - img.width) / 2), bob);
    } else {
      // Upscaling pixel art: keep hard pixel edges
      const tinted = getCrispSprite('hero_portrait', portrait.naturalHeight, { filter: theme.filter });
      ctx.imageSmoothingEnabled = false;
      const dw = Math.round((tinted.width / tinted.height) * h);
      ctx.drawImage(tinted, Math.round((w - dw) / 2), bob, dw, h);
    }

    // Subtle rising pixel embers over portrait
    const px = Math.max(2, Math.round(2 * u));
    for (let i = 0; i < 6; i++) {
      const p = ((time * (16 + i * 4) + i * 29) % 100) / 100;
      const ex = Math.round((w * 0.14 + (i * 21 * u) % (w * 0.74)) / px) * px;
      const ey = Math.round((h - 8 * u - p * (h - 14 * u)) / px) * px;
      ctx.fillStyle = i % 2 === 0 ? theme.trim : theme.visorGlow;
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.fillRect(ex, ey, px, px);
    }
    ctx.restore();
    return;
  }

  // Fallback procedural pixel portrait while image loads
  ctx.fillStyle = '#140f1c';
  ctx.fillRect(0, 0, w, h);
  drawPixelHero(ctx, w * 0.46, h * 0.54, 5 * u, {
    ...opts,
    time,
    moving: false
  });
}
