// Sprite Loader with lightweight WebP sprites, auto-retry, and pre-baked white hit-flash silhouettes

const SPRITE_PATHS = {
  hero: './assets/sprites/hero.webp',
  hero_portrait: './assets/sprites/hero_portrait.webp',
  enemy_skeleton: './assets/sprites/enemy_skeleton.webp',
  enemy_bat: './assets/sprites/enemy_bat.webp',
  enemy_brute: './assets/sprites/enemy_brute.webp',
  enemy_cultist: './assets/sprites/enemy_cultist.webp',
  boss_bone_warden: './assets/sprites/boss_bone_warden.webp',
  boss_crimson_reaver: './assets/sprites/boss_crimson_reaver.webp',
  boss_ember_overlord: './assets/sprites/boss_ember_overlord.webp'
};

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
    if (key !== 'hero_portrait') {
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
