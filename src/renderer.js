import { RARITIES } from './data.js';
import { drawPixelHero, HERO_THEMES } from './pixelHero.js';
import { getSprite, getFlashSprite, getCrispSprite, getHeroVariant, HERO_ANIM, heroAnimKey, heroAnimReady } from './sprites.js';

// Player projectile sprites: h = drawn height in multiples of p.radius,
// head = anchor the front (orb head) on the projectile position.
const PROJ_SPRITES = {
  bolt: { key: 'proj_bolt', h: 0.75, head: 0 },
  dagger: { key: 'proj_dagger', h: 1.0, head: 0 },
  arcane: { key: 'proj_arcane_orb', h: 2.7, head: 1, pulse: true },
  fireball: { key: 'proj_fire_orb', h: 2.6, head: 1, pulse: true }
};

// Weapon swing pose from the attack timers (visual only).
// Wind-up (blade raised back) just before the hit, fast strike at the hit,
// then an eased return to rest. Angles in radians, positive = blade swings
// forward/down in the hero's facing direction.
const SWING_UP = -2.0;   // raised behind the head
const SWING_DOWN = 0.45; // follow-through
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function swingPose(h) {
  const t = h.swingT == null ? 9 : h.swingT;
  // After the hit: strike then recover
  let angle = 0;
  let lunge = 0;
  const STRIKE = 0.07, RECOVER = 0.26;
  if (t < STRIKE) {
    angle = SWING_UP + (SWING_DOWN - SWING_UP) * easeOut(t / STRIKE);
    lunge = 3 * (t / STRIKE);
  } else if (t < STRIKE + RECOVER) {
    const u = (t - STRIKE) / RECOVER;
    angle = SWING_DOWN * (1 - easeInOut(u));
    lunge = 3 * (1 - u);
  }
  // Before the next hit: wind up (only while an attack is actually coming)
  const interval = h.attackInterval || 1;
  const windup = Math.min(0.16, interval * 0.35);
  const left = h.attackTimer;
  if (left > 0 && left < windup && t > STRIKE) {
    const u = easeOut(1 - left / windup);
    angle = angle + (SWING_UP - angle) * u;
    lunge = lunge * (1 - u) - 1.5 * u;
  }
  return { angle, lunge };
}

function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 390;
    this.height = 844;
    this.dpr = 1;
    // Render at the phone's real pixel density (up to 3x) so nothing gets
    // stretched by the browser. If the device can't keep up, drop to 2x.
    this.maxDpr = 3;
    this._slowFrames = 0;
    this._frameCount = 0;
    this._lastFrameAt = 0;
    this.campEmbers = Array.from({ length: 26 }, (_, i) => ({
      x: (Math.random() - 0.5) * 140,
      y: Math.random() * 140,
      vx: (Math.random() - 0.5) * 18,
      vy: 24 + Math.random() * 34,
      size: 1.5 + Math.random() * 2.5,
      phase: i * 0.7
    }));
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(240, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  renderCamp(time, heroInfo) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Dark stone tile backdrop
    ctx.fillStyle = '#120f18';
    ctx.fillRect(0, 0, w, h);

    const tile = 48;
    const cols = Math.ceil(w / tile) + 1;
    const rows = Math.ceil(h / tile) + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const alt = (r + c) % 2 === 0;
        ctx.fillStyle = alt ? '#171320' : '#1b1625';
        ctx.fillRect(c * tile + 1, r * tile + 1, tile - 2, tile - 2);
        const hVal = hash2(c, r);
        if (hVal > 0.8) {
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(c * tile + 10, r * tile + 14);
          ctx.lineTo(c * tile + 24, r * tile + 26);
          ctx.lineTo(c * tile + 18, r * tile + 36);
          ctx.stroke();
        }
      }
    }

    // Ruin pillars framing the camp
    const cx = w * 0.5;
    const cy = h * 0.37;
    const pillars = [
      [cx - 125, cy - 68],
      [cx + 125, cy - 68],
      [cx - 142, cy + 52],
      [cx + 142, cy + 52]
    ];
    for (const [px, py] of pillars) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(px, py + 12, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#292135';
      ctx.strokeStyle = '#3b304b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px - 16, py - 24, 32, 34, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Flickering warm campfire radial glow
    const flicker = 1 + Math.sin(time * 9.5) * 0.05 + Math.sin(time * 16.3) * 0.03;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 210 * flicker);
    glow.addColorStop(0, 'rgba(255, 162, 58, 0.42)');
    glow.addColorStop(0.35, 'rgba(255, 96, 28, 0.2)');
    glow.addColorStop(0.75, 'rgba(130, 36, 18, 0.07)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Stone fire ring
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = cx + Math.cos(a) * 24;
      const sy = cy + Math.sin(a) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#43384f' : '#352b40';
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crossed logs
    ctx.strokeStyle = '#5c3322';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 4);
    ctx.lineTo(cx + 14, cy - 6);
    ctx.moveTo(cx - 12, cy - 6);
    ctx.lineTo(cx + 14, cy + 5);
    ctx.stroke();

    // Animated layered flames
    const sway = Math.sin(time * 7.2) * 4;
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 2);
    ctx.quadraticCurveTo(cx - 12, cy - 26, cx + sway, cy - 38 * flicker);
    ctx.quadraticCurveTo(cx + 14, cy - 24, cx + 16, cy + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 2);
    ctx.quadraticCurveTo(cx - 7, cy - 18, cx + sway * 0.7, cy - 29 * flicker);
    ctx.quadraticCurveTo(cx + 9, cy - 17, cx + 10, cy + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 1);
    ctx.quadraticCurveTo(cx, cy - 15, cx + sway * 0.4, cy - 17 * flicker);
    ctx.quadraticCurveTo(cx + 5, cy - 11, cx + 5, cy + 1);
    ctx.closePath();
    ctx.fill();

    // Campfire Hero resting to the left of the fire (Pixel Art!)
    const hx = cx - 64;
    const hy = cy + 6;
    this._drawHeroSprite(ctx, {
      x: hx,
      y: hy,
      facing: 0.12,
      moving: false,
      themeId: heroInfo?.heroTheme || 'ember',
      weaponStyle: heroInfo?.weaponTemplate?.style || 'melee_arc',
      weaponColor: RARITIES[heroInfo?.weaponItem?.rarity || 'common']?.color || '#ff9642',
      invuln: 0,
      hitFlash: 0,
      dashing: false,
      spriteHeight: 74
    }, time);

    // Rising embers
    for (const e of this.campEmbers) {
      const progress = ((time * e.vy + e.phase * 25) % 150) / 150;
      const ex = cx + e.x * 0.35 + Math.sin(time * 2.2 + e.phase) * 14;
      const ey = cy - 8 - progress * 155;
      const alpha = (1 - progress) * 0.85;
      ctx.fillStyle = `rgba(255, ${150 + Math.round(progress * 90)}, 60, ${alpha})`;
      ctx.beginPath();
      ctx.arc(ex, ey, e.size * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,3,8,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  _watchPerformance() {
    const now = performance.now();
    const dt = now - this._lastFrameAt;
    this._lastFrameAt = now;
    if (this.dpr <= 2 || dt > 250) return; // already low-res, or tab was hidden
    this._frameCount++;
    if (dt > 24) this._slowFrames++;
    if (this._frameCount >= 120) {
      if (this._slowFrames > 70) {
        this.maxDpr = 2;
        this.resize();
      }
      this._frameCount = 0;
      this._slowFrames = 0;
    }
  }

  renderRun(state) {
    this._watchPerformance();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const { hero, chapter, camera, time } = state;
    const theme = chapter.theme;

    ctx.fillStyle = '#09070d';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    const shakeX = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const shakeY = state.shake > 0.2 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const camX = Math.round(camera.x - w / 2 + shakeX);
    const camY = Math.round(camera.y - h / 2 + shakeY);
    ctx.translate(-camX, -camY);

    // 1. Dungeon Floor & Perimeter Walls
    this._drawDungeonFloor(ctx, state, camX, camY, w, h, theme, time);

    // 2. Telegraphed Boss Danger Zones (ground layer)
    this._drawTelegraphs(ctx, state.telegraphs, time);

    // 3. Soft Weapon Range Indicator & Target Reticle
    this._drawHeroRangeAndTarget(ctx, state, time);

    // 4. Pickups (XP Gems, Gold, Hearts)
    this._drawPickups(ctx, state.pickups, time);

    // 5. Dash Afterimages
    const ghostVar = getHeroVariant(state.stats.weaponTemplate.style);
    const heroFlash = getFlashSprite(ghostVar.key);
    for (const ghost of state.afterimages) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.42;
      if (state.stats.weaponTemplate.style === 'melee_arc' && heroAnimReady()) {
        const M = HERO_ANIM, k = 56 / 189, flip = Math.cos(hero.facing) < -0.15;
        this._blitCrisp(ctx, heroAnimKey('dash', 1), M.cellH * k,
          ghost.x + (M.cellW / 2 - M.anchorX + M.offsetX) * k * (flip ? -1 : 1),
          ghost.y - 6 + 94.5 * k + (M.cellH / 2 - M.anchorY) * k, { flash: true, flip });
      } else if (heroFlash) {
        this._blitCrisp(ctx, ghostVar.key, 56 * ghostVar.heightRatio, ghost.x, ghost.y - 6, { flash: true, flip: Math.cos(hero.facing) < -0.15 });
      } else {
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, hero.radius * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Enemies & Boss (Y-sorted with crisp sprites!)
    const sortedEnemies = [...state.enemies].sort((a, b) => a.y - b.y);
    for (const enemy of sortedEnemies) {
      this._drawEnemy(ctx, enemy, time, hero.x);
    }

    // 7. Hero (Pixel Art!)
    this._drawHeroSprite(ctx, {
      x: hero.x,
      y: hero.y,
      facing: hero.facing,
      moving: hero.isMoving || hero.dashTimer > 0,
      themeId: state.stats.heroTheme || 'ember',
      weaponStyle: state.stats.weaponTemplate.style,
      weaponColor: RARITIES[state.stats.weaponItem.rarity]?.color || state.stats.weaponTemplate.color,
      invuln: hero.invulnTimer,
      hitFlash: hero.hitFlash,
      dashing: hero.dashTimer > 0,
      dashT: hero.dashTimer,
      swingT: hero.swingT,
      attackTimer: hero.attackTimer,
      attackInterval: hero.attackInterval,
      spriteHeight: 58
    }, time);
    this._drawHeroHpBar(ctx, hero);

    // 8. Orbiting Sub-weapon Blades
    if (state.orbitBlades.length > 0) {
      this._drawOrbitBlades(ctx, state.orbitBlades, time);
    }

    // 9. Melee Slash Arcs & Lightning Bolts & Shockwaves
    this._drawSlashes(ctx, state.slashes);
    this._drawLightning(ctx, state.lightnings, time);
    this._drawShockwaves(ctx, state.shockwaves);

    // 10. Projectiles (player + enemy)
    this._drawProjectiles(ctx, state.projectiles, time);

    // 11. Particles
    this._drawParticles(ctx, state.particles);

    // 12. Floating Damage Numbers
    this._drawFloatingTexts(ctx, state.floatingTexts);

    // 13. Torch Warm Lighting Overlay (additive glow)
    this._drawTorchLighting(ctx, state, camX, camY, w, h, theme, time);

    ctx.restore();

    // Screen-space subtle vignette + hurt flash
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,3,9,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (hero.hurtScreenAlpha > 0.01) {
      ctx.fillStyle = `rgba(220, 38, 38, ${hero.hurtScreenAlpha * 0.38})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Screen-space Floating Virtual Joystick
    if (state.joystick.active) {
      this._drawJoystick(ctx, state.joystick);
    }
  }

  _drawDungeonFloor(ctx, state, camX, camY, w, h, theme, time) {
    const map = state.map || 'arena';
    const scenery = state.chapter.scenery || 'crypt';
    const wb = state.world || { minX: 0, maxX: state.arenaSize, minY: 0, maxY: state.arenaSize };
    const tile = 56;
    const x0 = Math.max(camX - tile, wb.minX);
    const x1 = Math.min(camX + w + tile, wb.maxX);
    const y0 = Math.max(camY - tile, wb.minY);
    const y1 = Math.min(camY + h + tile, wb.maxY);
    const lights = (this._lights = []);

    // Outside the corridor walls: lava rivers (volcano) or void
    if (map === 'corridor') this._drawCorridorOutside(ctx, wb, camX, camY, w, h, scenery, time);

    if (x1 > x0 && y1 > y0) {
      const floorImg = scenery === 'catacomb' ? getSprite('floor_catacomb') : null;
      if (floorImg) {
        // Seamless painted texture tiled across the world (anchored at world origin)
        if (!this._floorPattern || this._floorPatternImg !== floorImg) {
          this._floorPattern = ctx.createPattern(floorImg, 'repeat');
          this._floorPatternImg = floorImg;
        }
        ctx.fillStyle = this._floorPattern;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      } else {
        ctx.fillStyle = theme.grout;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        const startCol = Math.floor(x0 / tile);
        const endCol = Math.ceil(x1 / tile);
        const startRow = Math.floor(y0 / tile);
        const endRow = Math.ceil(y1 / tile);
        for (let r = startRow; r < endRow; r++) {
          for (let c = startCol; c < endCol; c++) {
            this._drawFloorTile(ctx, scenery, c * tile, r * tile, tile, hash2(c, r), hash2(c + 91, r - 37), theme, time);
          }
        }
      }
      // Props on a coarse grid (decoration only, no collision)
      const cell = 168;
      for (let r = Math.floor(y0 / cell); r <= Math.ceil(y1 / cell); r++) {
        for (let c = Math.floor(x0 / cell); c <= Math.ceil(x1 / cell); c++) {
          const p = hash2(c * 3.7 + 11, r * 5.3 - 7);
          const px = c * cell + 30 + hash2(c - 5, r + 9) * (cell - 60);
          const py = r * cell + 30 + hash2(c + 13, r - 3) * (cell - 60);
          if (px < wb.minX + 50 || px > wb.maxX - 50 || py < wb.minY + 50 || py > wb.maxY - 50) continue;
          if (Math.abs(px - state.hero.x) < 1 && Math.abs(py - state.hero.y) < 1) continue;
          this._drawProp(ctx, scenery, px, py, p, theme, time, lights);
        }
      }
    }

    if (map === 'arena') {
      // Center ritual circle subtle decoration
      const mid = state.arenaSize / 2;
      ctx.save();
      ctx.strokeStyle = theme.ambient;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mid, mid, 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mid, mid, 84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const arena = state.arenaSize;
      const wallT = 36;
      ctx.fillStyle = theme.wall;
      ctx.fillRect(-wallT, -wallT, arena + wallT * 2, wallT);
      ctx.fillRect(-wallT, arena, arena + wallT * 2, wallT);
      ctx.fillRect(-wallT, 0, wallT, arena);
      ctx.fillRect(arena, 0, wallT, arena);
      ctx.strokeStyle = 'rgba(255, 165, 90, 0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, arena, arena);
      for (const t of state.torches) lights.push(t);
    } else if (map === 'corridor') {
      const wallT = 40;
      const top = camY - 10;
      const hh = h + 20;
      ctx.fillStyle = theme.wall;
      ctx.fillRect(wb.minX - wallT, top, wallT, hh);
      ctx.fillRect(wb.maxX, top, wallT, hh);
      // Stone block seams on the walls
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      const seam = 48;
      for (let y = Math.floor(top / seam) * seam; y < top + hh; y += seam) {
        ctx.beginPath();
        ctx.moveTo(wb.minX - wallT, y);
        ctx.lineTo(wb.minX, y);
        ctx.moveTo(wb.maxX, y + seam / 2);
        ctx.lineTo(wb.maxX + wallT, y + seam / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = scenery === 'volcano' ? 'rgba(255, 110, 40, 0.45)' : 'rgba(255, 165, 90, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wb.minX, top);
      ctx.lineTo(wb.minX, top + hh);
      ctx.moveTo(wb.maxX, top);
      ctx.lineTo(wb.maxX, top + hh);
      ctx.stroke();
      // Braziers along both walls
      const step = 240;
      for (let k = Math.floor((camY - 100) / step); k <= Math.ceil((camY + h + 100) / step); k++) {
        lights.push({ x: wb.minX + 14, y: k * step, phase: k * 1.3 });
        lights.push({ x: wb.maxX - 14, y: k * step + step / 2, phase: k * 2.1 });
      }
    }

    // Torches / braziers / candles
    for (const t of lights) {
      if (t.x < camX - 80 || t.x > camX + w + 80 || t.y < camY - 80 || t.y > camY + h + 80) continue;
      const flick = 0.88 + Math.sin(time * 12 + t.phase) * 0.14;
      if (t.candle) {
        for (let k = 0; k < 3; k++) {
          const ox = (k - 1) * 9;
          const oy = k === 1 ? -3 : 2;
          ctx.fillStyle = '#d6d3c4';
          ctx.fillRect(t.x + ox - 2.5, t.y + oy - 8, 5, 10);
          ctx.fillStyle = theme.torch;
          ctx.beginPath();
          ctx.arc(t.x + ox, t.y + oy - 11, 3 * flick, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }
      ctx.fillStyle = '#2d2335';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.torch;
      ctx.beginPath();
      ctx.arc(t.x, t.y - 2, 5.5 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(t.x, t.y - 3, 2.5 * flick, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawCorridorOutside(ctx, wb, camX, camY, w, h, scenery, time) {
    const leftW = wb.minX - 40 - camX;
    const rightX = wb.maxX + 40;
    const rightW = camX + w - rightX;
    if (scenery !== 'volcano') return;
    const drawLava = (x, width) => {
      if (width <= 0) return;
      ctx.fillStyle = '#7c1d06';
      ctx.fillRect(x, camY, width, h);
      // Slow glowing bands flowing downwards
      const band = 70;
      const off = (time * 26) % band;
      for (let y = Math.floor(camY / band) * band - band; y < camY + h + band; y += band) {
        const yy = y + off;
        const g = 0.35 + 0.25 * Math.sin(yy * 0.05 + time * 2);
        ctx.fillStyle = `rgba(255, 120, 30, ${g})`;
        ctx.fillRect(x, yy, width, band * 0.45);
        ctx.fillStyle = `rgba(255, 220, 120, ${g * 0.5})`;
        ctx.fillRect(x, yy + band * 0.12, width, band * 0.12);
      }
    };
    drawLava(camX, leftW);
    drawLava(rightX, rightW);
  }

  _drawFloorTile(ctx, scenery, x, y, tile, n, n2, theme, time) {
    if (scenery === 'catacomb') {
      // Irregular old flagstones with moss
      ctx.fillStyle = n < 0.5 ? theme.floorA : theme.floorB;
      const ins = 2 + Math.floor(n2 * 3);
      ctx.fillRect(x + ins, y + ins, tile - ins * 2, tile - ins * 2);
      if (n2 > 0.82) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.09)';
        ctx.beginPath();
        ctx.ellipse(x + tile * 0.5, y + tile * 0.55, 18, 11, n * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (n > 0.88) {
        ctx.strokeStyle = 'rgba(0,0,0,0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 30);
        ctx.lineTo(x + 24, y + 22);
        ctx.lineTo(x + 40, y + 34);
        ctx.stroke();
      }
      return;
    }
    if (scenery === 'volcano') {
      // Dark obsidian with glowing lava cracks
      ctx.fillStyle = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0 ? theme.floorA : theme.floorB;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      if (n > 0.8) {
        const glow = 0.35 + 0.3 * Math.sin(time * 2.4 + n * 20);
        ctx.strokeStyle = `rgba(255, 110, 30, ${glow})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 14 + n2 * 20);
        ctx.lineTo(x + 22, y + 26);
        ctx.lineTo(x + 30, y + 18 + n2 * 14);
        ctx.lineTo(x + 50, y + 34);
        ctx.stroke();
      } else if (n < 0.1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(x + 10, y + 10, 14, 6);
      }
      return;
    }
    // crypt (chapter 1 look)
    ctx.fillStyle = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0 ? theme.floorA : theme.floorB;
    ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    if (n > 0.84) {
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 16);
      ctx.lineTo(x + 28, y + 26);
      ctx.lineTo(x + 20, y + 42);
      ctx.stroke();
    } else if (n < 0.08) {
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      ctx.fillRect(x + 8, y + 8, 12, 12);
    }
  }

  _drawProp(ctx, scenery, x, y, p, theme, time, lights) {
    if (scenery === 'catacomb') {
      if (p < 0.1) {
        // Tombstone
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(x, y + 12, 15, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3d4a4c';
        ctx.beginPath();
        ctx.moveTo(x - 11, y + 12);
        ctx.lineTo(x - 11, y - 8);
        ctx.arc(x, y - 8, 11, Math.PI, 0);
        ctx.lineTo(x + 11, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#273133';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x, y + 2);
        ctx.moveTo(x - 5, y - 7);
        ctx.lineTo(x + 5, y - 7);
        ctx.stroke();
      } else if (p < 0.19) {
        // Bone pile + skull
        ctx.strokeStyle = '#a8a29e';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 12, y + 4);
        ctx.lineTo(x + 6, y - 2);
        ctx.moveTo(x - 4, y + 8);
        ctx.lineTo(x + 12, y + 6);
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.fillStyle = '#d6d3d1';
        ctx.beginPath();
        ctx.arc(x + 2, y - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(x - 1, y - 7, 2, 2);
        ctx.fillRect(x + 3, y - 7, 2, 2);
      } else if (p < 0.26) {
        // Puddle
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.beginPath();
        ctx.ellipse(x, y, 26, 12, p * 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.12)';
        ctx.fillRect(x - 8, y - 3, 10, 2);
      } else if (p < 0.31) {
        // Broken pillar base
        ctx.fillStyle = '#263234';
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#34413f';
        ctx.beginPath();
        ctx.arc(x - 2, y - 3, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (p > 0.86) {
        lights.push({ x, y, phase: p * 40, candle: true });
      }
      return;
    }
    if (scenery === 'volcano') {
      if (p < 0.11) {
        // Obsidian shards
        ctx.fillStyle = '#2a1430';
        ctx.beginPath();
        ctx.moveTo(x - 12, y + 10);
        ctx.lineTo(x - 4, y - 16);
        ctx.lineTo(x + 2, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x + 8, y - 8);
        ctx.lineTo(x + 13, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(216, 180, 254, 0.25)';
        ctx.fillRect(x - 5, y - 10, 2, 12);
      } else if (p < 0.2) {
        // Lava vent
        const g = 0.5 + 0.3 * Math.sin(time * 3 + p * 30);
        ctx.fillStyle = '#1a0a08';
        ctx.beginPath();
        ctx.ellipse(x, y, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 100, 20, ${g})`;
        ctx.beginPath();
        ctx.ellipse(x, y, 11, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 230, 140, ${g * 0.6})`;
        ctx.beginPath();
        ctx.ellipse(x, y - 1, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        lights.push({ x, y, phase: p * 50, vent: true });
      } else if (p < 0.28) {
        // Ash rocks
        ctx.fillStyle = '#3a2a2a';
        ctx.beginPath();
        ctx.arc(x - 6, y, 8, 0, Math.PI * 2);
        ctx.arc(x + 7, y + 3, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // crypt: occasional rubble
    if (p < 0.06) {
      ctx.fillStyle = 'rgba(60, 50, 72, 0.9)';
      ctx.fillRect(x - 6, y - 4, 9, 7);
      ctx.fillRect(x + 4, y + 2, 6, 5);
    }
  }

  _drawTorchLighting(ctx, state, camX, camY, w, h, theme, time) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Hero warm lantern aura
    const hGlow = ctx.createRadialGradient(state.hero.x, state.hero.y, 12, state.hero.x, state.hero.y, 155);
    hGlow.addColorStop(0, 'rgba(255, 166, 82, 0.13)');
    hGlow.addColorStop(1, 'rgba(255, 166, 82, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(state.hero.x, state.hero.y, 155, 0, Math.PI * 2);
    ctx.fill();

    // Torch / brazier / candle pools
    for (const t of this._lights || state.torches) {
      if (t.x < camX - 180 || t.x > camX + w + 180 || t.y < camY - 180 || t.y > camY + h + 180) continue;
      const flick = 1 + Math.sin(time * 10 + t.phase) * 0.06;
      const r = 130 * flick;
      const g = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, r);
      g.addColorStop(0, theme.ambient);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTelegraphs(ctx, telegraphs, time) {
    for (const tg of telegraphs) {
      const pct = Math.min(1, 1 - tg.timer / tg.duration);
      const pulse = 0.75 + Math.sin(time * 24) * 0.25;
      ctx.save();
      if (tg.type === 'circle') {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pct * 0.18})`;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner expanding timing fill
        ctx.fillStyle = `rgba(249, 115, 22, ${0.22 + pct * 0.34})`;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(254, 202, 202, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tg.type === 'line') {
        ctx.translate(tg.x, tg.y);
        ctx.rotate(tg.angle);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.16 + pct * 0.18})`;
        ctx.fillRect(0, -tg.width / 2, tg.length, tg.width);

        ctx.fillStyle = `rgba(251, 146, 60, ${0.25 + pct * 0.35})`;
        ctx.fillRect(0, -tg.width / 2, tg.length * pct, tg.width);

        ctx.strokeStyle = `rgba(254, 202, 202, ${0.6 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(0, -tg.width / 2, tg.length, tg.width);
      }
      ctx.restore();
    }
  }

  _drawHeroRangeAndTarget(ctx, state, time) {
    const { hero, stats, lockedTarget } = state;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 196, 128, 0.11)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, stats.weaponTemplate.range, 0, Math.PI * 2);
    ctx.stroke();

    if (lockedTarget && lockedTarget.hp > 0) {
      const r = lockedTarget.radius + 7 + Math.sin(time * 10) * 2;
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 138, 52, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lockedTarget.x, lockedTarget.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPickups(ctx, pickups, time) {
    for (const p of pickups) {
      const bob = Math.sin(time * 6 + p.phase) * 2.2;
      const y = p.y + bob;
      ctx.save();
      if (p.kind === 'xp') {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.beginPath();
        ctx.arc(p.x, y, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.value >= 25 ? '#a855f7' : '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(p.x, y - 6);
        ctx.lineTo(p.x + 5, y);
        ctx.lineTo(p.x, y + 6);
        ctx.lineTo(p.x - 5, y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ecfeff';
        ctx.fillRect(p.x - 1.5, y - 2.5, 2.5, 2.5);
      } else if (p.kind === 'gold') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.beginPath();
        ctx.arc(p.x, y, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(p.x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(p.x - 1.5, y - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'heart') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.beginPath();
        ctx.arc(p.x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(p.x - 3, y - 2, 4, 0, Math.PI * 2);
        ctx.arc(p.x + 3, y - 2, 4, 0, Math.PI * 2);
        ctx.lineTo(p.x, y + 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawHeroSprite(ctx, h, time) {
    // Invulnerability / Dash aura ring
    if (h.invuln > 0) {
      ctx.save();
      ctx.strokeStyle = h.dashing ? 'rgba(255, 200, 90, 0.85)' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const facingLeft = Math.cos(h.facing) < -0.15;
    const variant = getHeroVariant(h.weaponStyle);
    const sprite = h.hitFlash > 0 ? getFlashSprite(variant.key) : getSprite(variant.key);

    if (sprite) {
      const targetH = h.spriteHeight || 58;
      const targetW = (192 / 189) * targetH; // body width (shadow), same for every weapon
      const theme = HERO_THEMES[h.themeId] || HERO_THEMES.ember;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(h.x, h.y + 15, targetW * 0.34, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated 2D hero (greatsword only): frames + sword drawn in the fist
      if (h.weaponStyle === 'melee_arc' && heroAnimReady()) {
        this._drawHeroAnim(ctx, h, time, targetH, theme, facingLeft);
        return;
      }

      // Walk hop / idle breathing (vertical only, so the pixels stay on the grid)
      const bob = h.dashing ? 2 : h.moving ? Math.abs(Math.sin(time * 14)) * 4.5 : Math.sin(time * 3.4) * 1.2;

      // Split body + swinging weapon (greatsword)
      if (variant.body && getSprite(variant.body) && getSprite(variant.arm.key) && getSprite(variant.weapon.key)) {
        const swing = swingPose(h);
        const lunge = swing.lunge * (facingLeft ? -1 : 1);
        const opts = { flash: h.hitFlash > 0, filter: theme.filter, flip: facingLeft };
        this._blitCrisp(ctx, variant.body, targetH, h.x + lunge, h.y - bob - 6, opts);
        this._drawArmAndWeapon(ctx, variant, targetH, h.x + lunge, h.y - bob - 6, swing.angle, opts);
        return;
      }

      this._blitCrisp(ctx, variant.key, targetH * variant.heightRatio, h.x, h.y - bob - 6, {
        flash: h.hitFlash > 0,
        filter: theme.filter,
        flip: facingLeft
      });
      return;
    }

    drawPixelHero(ctx, h.x, h.y, h.scale || 2.35, {
      themeId: h.themeId || 'ember',
      weaponStyle: h.weaponStyle,
      weaponColor: h.weaponColor,
      facingLeft,
      moving: !!h.moving,
      time,
      hitFlash: h.hitFlash > 0,
      dashing: !!h.dashing
    });
  }

  /**
   * Picks the hero animation frame + sword angle from the hero state.
   * Returns { anim, i, sword (deg), lunge (css px) }.
   */
  _heroAnimPose(h, time) {
    const A = HERO_ANIM.anims;
    const sw = HERO_ANIM.sword;
    const hasAttack = A.attack && getSprite(heroAnimKey('attack', A.attack.frames - 1));
    if (h.dashing) {
      const p = 1 - Math.max(0, Math.min(1, (h.dashT || 0) / 0.2));
      const i = Math.min(A.dash.frames - 1, Math.floor(p * A.dash.frames));
      return { anim: 'dash', i, sword: A.dash.sword ? A.dash.sword[i] : 140, lunge: 0 };
    }
    const base = h.moving
      ? { anim: 'walk', i: Math.floor(time * 10) % A.walk.frames }
      : { anim: 'idle', i: Math.floor(time * 3.5) % A.idle.frames };
    if (hasAttack) {
      const t = h.swingT == null ? 9 : h.swingT;
      const windup = Math.min(0.16, (h.attackInterval || 1) * 0.35);
      let i = -1;
      if (h.attackTimer > 0 && h.attackTimer < windup && t > 0.07) i = 1;
      else if (t < 0.07) i = 2;
      else if (t < 0.17) i = 3;
      else if (t < 0.33) i = 4;
      if (i >= 0) return { anim: 'attack', i, sword: A.attack.sword[i], lunge: 0 };
    }
    // No attack frames yet: keep the body frame and swing only the sword
    const swing = swingPose(h);
    return { ...base, sword: sw.rest + (swing.angle * 1.45 * 180) / Math.PI, lunge: swing.lunge };
  }

  _drawHeroAnim(ctx, h, time, targetH, theme, facingLeft) {
    const M = HERO_ANIM;
    const pose = this._heroAnimPose(h, time);
    const a = M.anims[pose.anim];
    const k = targetH / 189; // css px per sheet px (same body size as hero.webp)
    const dir = facingLeft ? -1 : 1;
    const opts = { flash: h.hitFlash > 0, filter: theme.filter, flip: facingLeft };
    const feetX = h.x + (pose.lunge + M.offsetX * k) * dir;
    const feetY = h.y - 6 + 94.5 * k;
    this._blitCrisp(ctx, heroAnimKey(pose.anim, pose.i), M.cellH * k,
      feetX + (M.cellW / 2 - M.anchorX) * k * dir, feetY + (M.cellH / 2 - M.anchorY) * k, opts);

    // Sword in the front fist
    const s = M.sword;
    const img = getCrispSprite(s.key, s.h * k * this.dpr, opts);
    const fist = a.fist[pose.i];
    if (!img || !fist) return;
    ctx.save();
    ctx.translate(feetX + fist[0] * k * dir, feetY + fist[1] * k);
    ctx.scale(dir * k, k); // sheet pixels, facing right
    ctx.rotate((pose.sword * Math.PI) / 180);
    ctx.drawImage(img, -s.px, -s.py, s.w, s.h);
    ctx.restore();
    // Closed hand over the grip
    this._blitCrisp(ctx, heroAnimKey(pose.anim, pose.i) + '_fist', M.cellH * k,
      feetX + (M.cellW / 2 - M.anchorX) * k * dir, feetY + (M.cellH / 2 - M.anchorY) * k, opts);
  }

  /**
   * Draws a hand-held weapon sprite rotated by `angle` around the hand pivot.
   * (x, y) = centre of the 192x189 hero sprite, cssH = its drawn height.
   */
  _drawArmAndWeapon(ctx, variant, cssH, x, y, angle, opts) {
    const k = cssH / 189; // css px per sprite px
    const dir = opts.flip ? -1 : 1;
    const arm = variant.arm, wp = variant.weapon;
    if (Math.abs(angle) < 0.004) {
      // At rest: pixel-exact blits, lined up with the body like the original sprite
      for (const part of [arm, wp]) {
        const cx = x + (part.x0 + part.w / 2 - 96) * k * dir;
        const cy = y + (part.y0 + part.h / 2 - 94.5) * k;
        this._blitCrisp(ctx, part.key, part.h * k, cx, cy, opts);
      }
      return;
    }
    const armImg = getCrispSprite(arm.key, arm.h * k * this.dpr, opts);
    const wpImg = getCrispSprite(wp.key, wp.h * k * this.dpr, opts);
    if (!armImg || !wpImg) return;
    // Most of the swing comes from the shoulder, the rest from the wrist
    const armAngle = angle * 0.75;
    const wristAngle = angle - armAngle;
    const sx = arm.x0 + arm.px, sy = arm.y0 + arm.py; // shoulder (hero sprite px)
    const hx = wp.x0 + wp.px, hy = wp.y0 + wp.py;     // hand
    ctx.save();
    ctx.translate(x + (sx - 96) * k * dir, y + (sy - 94.5) * k);
    ctx.scale(dir * k, k); // from here on: hero sprite pixels, facing right
    ctx.rotate(armAngle);
    ctx.drawImage(armImg, -arm.px, -arm.py, arm.w, arm.h);
    ctx.translate(hx - sx, hy - sy);
    ctx.rotate(wristAngle);
    ctx.drawImage(wpImg, -wp.px, -wp.py, wp.w, wp.h);
    ctx.restore();
  }

  /**
   * Draws a pre-scaled sprite pixel-perfect: 1 sprite pixel = 1 screen pixel,
   * snapped to the device pixel grid (no resampling at draw time = no blur).
   * (x, y) is the sprite centre in the current world transform.
   */
  _blitCrisp(ctx, key, cssH, x, y, opts = {}) {
    const img = getCrispSprite(key, cssH * this.dpr, opts);
    if (!img) return false;
    const t = ctx.getTransform();
    const left = Math.round(t.a * x + t.e - img.width / 2);
    const top = Math.round(t.d * y + t.f - img.height / 2);
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
    if (opts.flip) {
      ctx.setTransform(-1, 0, 0, 1, left + img.width, 0);
      ctx.drawImage(img, 0, top);
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(img, left, top);
    }
    ctx.restore();
    return true;
  }

  _drawHeroHpBar(ctx, hero) {
    const bw = 42;
    const bh = 5;
    const x = hero.x - bw / 2;
    const y = hero.y + 23;
    const pct = Math.max(0, Math.min(1, hero.hp / hero.maxHp));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(x - 1, y - 1, bw + 2, bh + 2);
    ctx.fillStyle = pct > 0.35 ? '#22c55e' : '#ef4444';
    ctx.fillRect(x, y, bw * pct, bh);
  }

  _drawEnemy(ctx, e, time, heroX = 0) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const fuseBlink = e.fuseTimer >= 0 && Math.sin(time * (18 + (1 - Math.max(0, e.fuseTimer) / (e.fuseTime || 1)) * 30)) > 0;
    const flash = e.hitFlash > 0 || fuseBlink;
    const spriteKey = e.isBoss ? `boss_${e.bossId}` : e.spriteKey || `enemy_${e.typeKey}`;
    const sprite = flash ? getFlashSprite(spriteKey) : getSprite(spriteKey);

    if (sprite) {
      let targetH = 50;
      if (e.isBoss) targetH = 118;
      else if (e.drawH) targetH = e.drawH;
      else if (e.role === 'tank') targetH = 72;
      else if (e.role === 'fast') targetH = 44;
      else if (e.role === 'ranged') targetH = 54;
      targetH = Math.round(targetH * (e.drawScale || 1));
      const targetW = (sprite.width / sprite.height) * targetH;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, e.radius * 0.78, targetW * 0.36, Math.max(7, e.radius * 0.36), 0, 0, Math.PI * 2);
      ctx.fill();

      // Boss menacing aura ring
      if (e.isBoss) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 + Math.sin(time * 7) * 0.22})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, e.radius * 0.65, e.radius * 1.45, e.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Elite: pulsing golden ring
      if (e.elite) {
        const a = 0.5 + Math.sin(time * 6 + e.phase) * 0.25;
        ctx.strokeStyle = `rgba(250, 204, 21, ${a})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, e.radius * 0.65, e.radius * 1.35, e.radius * 0.66, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(250, 204, 21, ${a * 0.18})`;
        ctx.fill();
      }
      // Exploder fuse: growing red warning circle
      if (e.fuseTimer >= 0) {
        const k = 1 - Math.max(0, e.fuseTimer) / (e.fuseTime || 1);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.12 + k * 0.25})`;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * (1.2 + k * 1.4), 0, Math.PI * 2);
        ctx.fill();
      }

      // Per-archetype bob (vertical only: keeps the pixel art crisp)
      const freq = e.role === 'fast' ? 15 : e.isBoss ? 6 : 10;
      const bob = e.role === 'fast'
        ? Math.sin(time * freq + e.phase) * 5.5 - 8
        : Math.abs(Math.sin(time * freq + e.phase)) * (e.isBoss ? 4 : 3);
      this._blitCrisp(ctx, spriteKey, targetH, 0, -bob - targetH * 0.14, {
        flash,
        filter: e.filter || null,
        flip: heroX < e.x
      });
      if (e.elite) {
        ctx.font = '900 13px -apple-system, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.fillText('★', 0, -targetH * 0.64 - 12);
      }

      // Mini HP bar for damaged non-boss enemies
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = Math.max(26, e.radius * 1.9);
        const y = -targetH * 0.64 - 6;
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillRect(-bw / 2, y, bw, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-bw / 2, y, bw * Math.max(0, e.hp / e.maxHp), 4);
      }

      ctx.restore();
      return;
    }

    // Fallback geometric render while sprites preload
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.72, e.radius * 0.9, e.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    const wobble = Math.sin(time * (e.role === 'fast' ? 16 : 8) + e.phase) * 2;
    ctx.translate(0, wobble);

    ctx.fillStyle = flash ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();

    if (!e.isBoss && e.hp < e.maxHp) {
      const bw = Math.max(24, e.radius * 1.8);
      const y = -e.radius - 10;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(-bw / 2, y, bw, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-bw / 2, y, bw * Math.max(0, e.hp / e.maxHp), 4);
    }

    ctx.restore();
  }

  _drawOrbitBlades(ctx, blades, time) {
    for (const b of blades) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(time * 9 + b.angle);
      // Sprite already has its own glow: no background disc behind it
      if (this._drawRotSprite(ctx, 'proj_orbit_blade', 30, 0)) {
        ctx.restore();
        continue;
      }
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawSlashes(ctx, slashes) {
    // Translucent fire-orange cone over the area the swing hits.
    // It sweeps open fast, then fades. No shadowBlur (slow on phones).
    for (const s of slashes) {
      const t = 1 - s.timer / s.duration;            // 0 -> 1
      const open = Math.min(1, t / 0.35);            // sweep in the first ~60ms
      const fade = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65;
      const half = s.arc / 2;
      const a0 = -half, a1 = -half + s.arc * (1 - (1 - open) * (1 - open));
      const r = s.radius;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = Math.max(0, fade);
      const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
      g.addColorStop(0, 'rgba(255, 150, 50, 0)');
      g.addColorStop(0.55, 'rgba(255, 140, 40, 0.16)');
      g.addColorStop(0.9, 'rgba(255, 120, 30, 0.34)');
      g.addColorStop(1, 'rgba(255, 110, 25, 0.12)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a0, a1);
      ctx.closePath();
      ctx.fill();
      // bright leading edge along the outer rim
      ctx.strokeStyle = 'rgba(255, 190, 90, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.97, a0, a1);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawLightning(ctx, lightnings, time = 0) {
    // Jagged bolt + small branches + sparks. No shadowBlur (slow on phones):
    // the glow is a wide translucent stroke under the white core.
    const tick = Math.floor(time * 30);
    for (const l of lightnings) {
      const alpha = l.timer / l.duration;
      const pts = l.points;
      if (!pts || pts.length < 2) continue;
      // Build the jagged path (re-jittered a few times per second = crackle)
      const path = [pts[0]];
      const branches = [];
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const steps = Math.max(2, Math.min(7, Math.round(len / 22)));
        for (let k = 1; k < steps; k++) {
          const t = k / steps;
          const r = hash2(i * 13.1 + k * 3.7, tick + i) - 0.5;
          const off = r * Math.min(18, len * 0.22);
          const q = { x: p0.x + dx * t + nx * off, y: p0.y + dy * t + ny * off };
          path.push(q);
          if (hash2(k * 7.3 + i, tick * 0.5 + i * 2.1) > 0.72) {
            const side = r > 0 ? 1 : -1;
            const bl = 10 + hash2(i, k + tick) * 14;
            const ang = Math.atan2(dy, dx) + side * (0.6 + hash2(k, i) * 0.6);
            const mid = { x: q.x + Math.cos(ang) * bl * 0.55 + nx * side * 3, y: q.y + Math.sin(ang) * bl * 0.55 + ny * side * 3 };
            branches.push([q, mid, { x: q.x + Math.cos(ang) * bl, y: q.y + Math.sin(ang) * bl }]);
          }
        }
        path.push(p1);
      }
      const stroke = (list, w, color, a) => {
        ctx.globalAlpha = alpha * a;
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(list[0].x, list[0].y);
        for (let j = 1; j < list.length; j++) ctx.lineTo(list[j].x, list[j].y);
        ctx.stroke();
      };
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      stroke(path, 11, '#38bdf8', 0.22);
      stroke(path, 5, '#7dd3fc', 0.85);
      stroke(path, 2, '#ffffff', 1);
      for (const br of branches) {
        stroke(br, 3, '#7dd3fc', 0.7);
        stroke(br, 1.2, '#ffffff', 0.9);
      }
      // Impact sparks on every hit point
      ctx.fillStyle = '#e0f2fe';
      for (let i = 1; i < pts.length; i++) {
        const pt = pts[i];
        ctx.globalAlpha = alpha * 0.35;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9 * alpha + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        for (let k = 0; k < 4; k++) {
          const ang = hash2(i * 5.1 + k, tick) * Math.PI * 2;
          const d = 5 + (1 - alpha) * 14;
          ctx.fillRect(pt.x + Math.cos(ang) * d - 1, pt.y + Math.sin(ang) * d - 1, 2, 2);
        }
      }
      ctx.restore();
    }
  }

  _drawShockwaves(ctx, shockwaves) {
    for (const sw of shockwaves) {
      const pct = 1 - sw.timer / sw.duration;
      const r = sw.maxRadius * (0.2 + pct * 0.8);
      ctx.save();
      ctx.globalAlpha = (1 - pct) * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 6 * (1 - pct) + 1.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = sw.color;
      ctx.globalAlpha = (1 - pct) * 0.22;
      ctx.fill();
      ctx.restore();
    }
  }

  _drawProjectiles(ctx, projectiles, time) {
    for (const p of projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      // Cheap glow (shadowBlur on every projectile is very slow on phones)
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const spr = p.fromEnemy ? null : PROJ_SPRITES[p.kind];
      if (spr) {
        const pulse = spr.pulse ? 1 + Math.sin(time * 20) * 0.06 : 1;
        if (this._drawRotSprite(ctx, spr.key, p.radius * spr.h * pulse, spr.head)) {
          ctx.restore();
          continue;
        }
      }

      if (p.fromEnemy) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff1f2';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bolt') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-10, -2.5, 20, 5);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(-4, -1.2, 12, 2.4);
      } else if (p.kind === 'dagger') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 5);
        ctx.closePath();
        ctx.fill();
      } else {
        // Arcane / Fire Orb
        const pulse = 1 + Math.sin(time * 20) * 0.12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Draws a pre-scaled sprite in the current (rotated) transform.
   * cssH = drawn height; head = 0 centres the sprite, 1 puts the right edge
   * minus half the height (the orb head / arrow tip area) on the origin.
   */
  _drawRotSprite(ctx, key, cssH, head) {
    const img = getCrispSprite(key, cssH * this.dpr);
    if (!img) return false;
    const h = cssH;
    const w = (img.width / img.height) * h;
    const ox = head ? -(w - h / 2) : -w / 2;
    ctx.drawImage(img, ox, -h / 2, w, h);
    return true;
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx, texts) {
    for (const ft of texts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      const age = ft.maxLife - ft.life;
      const pop = ft.isCrit ? 1 + Math.max(0, 0.6 - age * 4) : 1;
      const scale = (ft.isCrit ? 1.6 : 1.0) * pop;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(14 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10, 6, 14, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  _drawJoystick(ctx, joy) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, joy.maxDist, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 166, 82, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(joy.currX, joy.currY, 22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 138, 52, 0.55)';
    ctx.fill();
    ctx.strokeStyle = '#ffe5b4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}
