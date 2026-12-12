import { CHAPTERS, ENEMY_TYPES, RUN_BUFFS, RARITIES, ELITE } from './data.js';
import { computeHeroStats } from './storage.js';
import { audio } from './audio.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function fmtClock(sec) {
  const t = Math.max(0, Math.ceil(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class GameEngine {
  constructor(canvas, renderer, callbacks) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.cb = callbacks; // { onHudUpdate, onLevelUp, onBanner, onRunEnd }

    this.mode = 'camp'; // 'camp' | 'run'
    this.paused = false;
    this.awaitingBuff = false;
    this.save = null;
    this.state = null;

    this.keys = new Set();
    this.activeTouchId = null;
    this.joystick = { active: false, originX: 0, originY: 0, currX: 0, currY: 0, dx: 0, dy: 0, maxDist: 48 };

    this._raf = null;
    this._hitstop = 0;
    this._hitstopCd = 0;
    this._lastTs = 0;
    this._campTime = 0;

    this._bindInputs();
  }

  setSave(save) {
    this.save = save;
  }

  startLoop() {
    if (this._raf) return;
    this._lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
      this._lastTs = ts;
      this._campTime += dt;

      if (this.mode === 'camp') {
        const heroInfo = this.save ? computeHeroStats(this.save) : null;
        this.renderer.renderCamp(this._campTime, heroInfo);
        if (this.cb.onCampTick) this.cb.onCampTick(this._campTime);
      } else if (this.mode === 'run' && this.state) {
        if (!this.paused) {
          // Hitstop: a few frames of near-freeze on heavy hits sell the impact.
          let step = dt;
          if (this._hitstop > 0) {
            this._hitstop -= dt;
            step = dt * 0.1;
          }
          this._hitstopCd = Math.max(0, this._hitstopCd - dt);
          this._updateRun(step);
        }
        this.renderer.renderRun(this.state);
      }
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  startRun(chapterId) {
    const chapter = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
    const stats = computeHeroStats(this.save);
    const arenaSize = 1040;
    const map = chapter.map || 'arena';
    const torches = [];
    let world;
    let startX;
    let startY;
    if (map === 'infinite') {
      world = { minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity };
      startX = 0;
      startY = 0;
    } else if (map === 'corridor') {
      const cw = chapter.corridorWidth || 760;
      world = { minX: 0, maxX: cw, minY: -Infinity, maxY: Infinity };
      startX = cw / 2;
      startY = 0;
    } else {
      world = { minX: 0, maxX: arenaSize, minY: 0, maxY: arenaSize };
      startX = arenaSize / 2;
      startY = arenaSize / 2;
      // Wall torches placed evenly around perimeter
      for (let i = 1; i <= 5; i++) {
        const pos = (arenaSize / 6) * i;
        torches.push({ x: pos, y: 14, phase: i * 1.1 });
        torches.push({ x: pos, y: arenaSize - 14, phase: i * 2.3 });
        torches.push({ x: 14, y: pos, phase: i * 1.7 });
        torches.push({ x: arenaSize - 14, y: pos, phase: i * 3.1 });
      }
    }

    this.state = {
      time: 0,
      arenaSize,
      map,
      world,
      chapter,
      stats,
      torches,
      camera: { x: startX, y: startY },
      shake: 0,
      hero: {
        x: startX,
        y: startY,
        radius: 15,
        facing: 0,
        walkPhase: 0,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        invulnTimer: 0,
        hitFlash: 0,
        hurtScreenAlpha: 0,
        attackTimer: 0.2,
        // Visual only (weapon swing animation)
        swingT: 9,
        attackInterval: 1,
        dashCooldownTimer: 0,
        dashTimer: 0,
        dashDirX: 1,
        dashDirY: 0,
        afterimageTick: 0
      },
      runMods: {
        damageMult: 1,
        attackSpeedMult: 1,
        extraStrikes: 0,
        critChanceBonus: 0,
        critMult: stats.critMult,
        subWeaponLevel: 1,
        lifeOnKill: 0,
        moveSpeedMult: 1,
        dashCooldownMult: 1,
        magnetMult: 1,
        xpMult: 1,
        dashNovaLevel: 0,
        damageReduction: stats.armorReduction || 0,
        executeBonus: 0,
        goldMult: 1,
        buffStacks: {}
      },
      level: 1,
      xp: 0,
      xpToNext: 65,
      goldEarned: 0,
      kills: 0,
      waveIndex: 0,
      surviveTime: chapter.surviveTime || 180,
      surviveElapsed: 0,
      spawnTimer: 0.9,
      hordeTimer: 32,
      crystalsEarned: 0,
      bossSpawned: false,
      boss: null,
      ended: false,
      lockedTarget: null,
      subTimer: 1.0,
      orbitAngle: 0,
      orbitBlades: [],
      enemies: [],
      projectiles: [],
      pickups: [],
      slashes: [],
      lightnings: [],
      shockwaves: [],
      telegraphs: [],
      particles: [],
      floatingTexts: [],
      afterimages: [],
      joystick: this.joystick
    };

    this.joystick.active = false;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
    this.activeTouchId = null;
    this.paused = false;
    this.awaitingBuff = false;
    this.mode = 'run';
    audio.setMusicTrack('battle');

    this._hitstop = 0;
    this.cb.onBanner(`CAPÍTULO ${chapter.id} — SOBREVIVA ${fmtClock(chapter.surviveTime || 180)} E MATE O CHEFE`, false);
    this._syncHud(true);
  }

  stopToCamp() {
    this.mode = 'camp';
    this.paused = false;
    this.awaitingBuff = false;
    this.joystick.active = false;
    this.activeTouchId = null;
    audio.setMusicTrack('camp');
  }

  setPaused(flag) {
    // Never unpause behind an open level-up card choice
    this.paused = flag || this.awaitingBuff;
  }

  triggerDash() {
    if (this.mode !== 'run' || this.paused || !this.state || this.state.ended) return;
    const { hero, runMods, stats } = this.state;
    if (hero.dashCooldownTimer > 0 || hero.dashTimer > 0) return;

    const mv = this._getMoveVector();
    let dx = mv.x;
    let dy = mv.y;
    if (Math.hypot(dx, dy) < 0.1) {
      dx = Math.cos(hero.facing);
      dy = Math.sin(hero.facing);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    hero.dashDirX = dx;
    hero.dashDirY = dy;
    hero.dashTimer = 0.2;
    hero.invulnTimer = Math.max(hero.invulnTimer, 0.34);
    hero.dashCooldownTimer = stats.dashCooldown * runMods.dashCooldownMult;
    hero.facing = Math.atan2(dy, dx);
    audio.playDash();
    this._spawnParticles(hero.x, hero.y, '#ffb347', 10, 120);
  }

  _tryLevelUp() {
    const s = this.state;
    if (!s || s.ended || this.awaitingBuff || s.xp < s.xpToNext) return false;
    s.xp -= s.xpToNext;
    s.level += 1;
    s.xpToNext = Math.round(65 * Math.pow(1.3, s.level - 1));
    audio.playLevelUp();
    this.paused = true;
    this.awaitingBuff = true;
    this._syncHud(true);
    this.cb.onLevelUp(s.level, this.rollBuffChoices());
    return true;
  }

  applyBuff(buff) {
    if (!this.state) return;
    const { runMods, hero } = this.state;
    runMods.buffStacks[buff.id] = (runMods.buffStacks[buff.id] || 0) + 1;
    buff.apply(runMods, hero);
    this.awaitingBuff = false;
    this.paused = false;
    this._spawnParticles(hero.x, hero.y, '#fde047', 16, 150);
    this._syncHud(true);
    this._tryLevelUp(); // carried-over XP may already be enough for the next level
  }

  _rollBuffRarity(level) {
    // Higher run levels slightly increase higher-rarity odds
    const luck = Math.min(8, Math.max(0, level - 2));
    const weights = [
      { rarity: 'common', w: Math.max(18, 44 - luck * 3) },
      { rarity: 'uncommon', w: 30 },
      { rarity: 'rare', w: 16 + luck * 1.4 },
      { rarity: 'epic', w: 7 + luck * 1.1 },
      { rarity: 'legendary', w: 3 + luck * 0.5 }
    ];
    const total = weights.reduce((acc, r) => acc + r.w, 0);
    let roll = Math.random() * total;
    for (const row of weights) {
      roll -= row.w;
      if (roll <= 0) return row.rarity;
    }
    return 'common';
  }

  rollBuffChoices() {
    if (!this.state) return [];
    const stacks = this.state.runMods.buffStacks;
    const eligible = RUN_BUFFS.filter((b) => (stacks[b.id] || 0) < b.maxStacks);
    const pool = eligible.length >= 3 ? [...eligible] : [...RUN_BUFFS];
    const picked = [];
    while (picked.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      const base = pool.splice(idx, 1)[0];
      const rarity = this._rollBuffRarity(this.state.level);
      const built = base.build(rarity);
      picked.push({
        id: base.id,
        name: base.name,
        icon: base.icon,
        rarity,
        desc: built.desc,
        apply: built.apply
      });
    }
    return picked;
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (this.mode === 'run' && !this.paused) {
        if (k === ' ' || k === 'shift') {
          e.preventDefault();
          this.triggerDash();
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.joystick.active = false;
      this.activeTouchId = null;
    });

    // Pointer events for floating virtual joystick (works with touch AND mouse drag!)
    const getLocalPos = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      audio.unlock();
      if (this.mode !== 'run' || this.paused) return;
      if (this.activeTouchId !== null) return;
      this.activeTouchId = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
      const pos = getLocalPos(e.clientX, e.clientY);
      this.joystick.active = true;
      this.joystick.originX = pos.x;
      this.joystick.originY = pos.y;
      this.joystick.currX = pos.x;
      this.joystick.currY = pos.y;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activeTouchId || !this.joystick.active) return;
      const pos = getLocalPos(e.clientX, e.clientY);
      const vx = pos.x - this.joystick.originX;
      const vy = pos.y - this.joystick.originY;
      const d = Math.hypot(vx, vy);
      const maxD = this.joystick.maxDist;
      if (d > maxD) {
        this.joystick.currX = this.joystick.originX + (vx / d) * maxD;
        this.joystick.currY = this.joystick.originY + (vy / d) * maxD;
        this.joystick.dx = vx / d;
        this.joystick.dy = vy / d;
      } else {
        this.joystick.currX = pos.x;
        this.joystick.currY = pos.y;
        this.joystick.dx = d > 4 ? vx / maxD : 0;
        this.joystick.dy = d > 4 ? vy / maxD : 0;
      }
    });

    const releasePointer = (e) => {
      if (e.pointerId !== this.activeTouchId) return;
      this.activeTouchId = null;
      this.joystick.active = false;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    };
    this.canvas.addEventListener('pointerup', releasePointer);
    this.canvas.addEventListener('pointercancel', releasePointer);
  }

  _getMoveVector() {
    let x = this.joystick.active ? this.joystick.dx : 0;
    let y = this.joystick.active ? this.joystick.dy : 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  _updateRun(dt) {
    const s = this.state;
    const { hero, stats, runMods } = s;
    s.time += dt;
    s.shake = Math.max(0, s.shake - dt * 28);
    hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);
    hero.hitFlash = Math.max(0, hero.hitFlash - dt);
    hero.hurtScreenAlpha = Math.max(0, hero.hurtScreenAlpha - dt * 2.4);
    hero.dashCooldownTimer = Math.max(0, hero.dashCooldownTimer - dt);

    // 1. Hero Movement or Dash
    if (hero.dashTimer > 0) {
      hero.isMoving = true;
      hero.dashTimer -= dt;
      const dashSpeed = 590;
      hero.x += hero.dashDirX * dashSpeed * dt;
      hero.y += hero.dashDirY * dashSpeed * dt;
      hero.afterimageTick -= dt;
      if (hero.afterimageTick <= 0) {
        hero.afterimageTick = 0.035;
        s.afterimages.push({ x: hero.x, y: hero.y, alpha: 0.9 });
      }
      if (hero.dashTimer <= 0 && runMods.dashNovaLevel > 0) {
        this._triggerDashNova();
      }
    } else {
      const mv = this._getMoveVector();
      const mag = Math.hypot(mv.x, mv.y);
      hero.isMoving = mag > 0.08;
      const speed = stats.moveSpeed * runMods.moveSpeedMult;
      hero.x += mv.x * speed * dt;
      hero.y += mv.y * speed * dt;
      if (mag > 0.08) {
        hero.walkPhase += dt * 13 * mag;
        if (!s.lockedTarget) {
          hero.facing = Math.atan2(mv.y, mv.x);
        }
      }
    }

    this._clampWorld(hero, hero.radius + 8);

    // Smooth camera follow
    s.camera.x += (hero.x - s.camera.x) * Math.min(1, dt * 8.5);
    s.camera.y += (hero.y - s.camera.y) * Math.min(1, dt * 8.5);

    // 2. Auto-target nearest enemy within weapon range
    const range = stats.weaponTemplate.range;
    let nearest = null;
    let nearestDist = Infinity;
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(hero.x, hero.y, e.x, e.y) - e.radius;
      if (d <= range && d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }
    s.lockedTarget = nearest;
    if (nearest && hero.dashTimer <= 0) {
      hero.facing = Math.atan2(nearest.y - hero.y, nearest.x - hero.x);
    }

    // 3. Auto-Attack Main Weapon
    hero.attackTimer -= dt;
    hero.swingT += dt;
    if (nearest && hero.attackTimer <= 0 && hero.dashTimer <= 0) {
      this._fireMainWeapon(nearest);
      const rate = stats.weaponTemplate.attackRate * runMods.attackSpeedMult;
      hero.attackTimer = 1 / Math.max(0.4, rate);
      hero.swingT = 0;
      hero.attackInterval = hero.attackTimer;
    }

    // 4. Automatic Sub-Weapon
    this._updateSubWeapon(dt);

    // 5. Wave & Boss Spawner
    this._updateSpawner(dt);

    // 6. Enemies & Boss AI
    this._updateEnemies(dt);

    // 7. Telegraphed Boss Attacks
    this._updateTelegraphs(dt);

    // 8. Projectiles
    this._updateProjectiles(dt);

    // 9. Pickups & Magnet
    this._updatePickups(dt);

    // 10. Visual effects timers
    this._updateVfx(dt);

    // 11. Periodic HUD refresh
    this._syncHud(false);
  }

  _rollDamage(baseDmg) {
    const { stats, runMods } = this.state;
    const critChance = Math.min(0.85, stats.critChance + runMods.critChanceBonus);
    const isCrit = Math.random() < critChance;
    const variance = 0.92 + Math.random() * 0.16;
    const raw = baseDmg * runMods.damageMult * variance * (isCrit ? runMods.critMult : 1);
    return { dmg: Math.max(1, Math.round(raw)), isCrit };
  }

  _fireMainWeapon(target) {
    const s = this.state;
    const { hero, stats, runMods } = s;
    const wTpl = stats.weaponTemplate;
    const rarColor = RARITIES[stats.weaponItem.rarity]?.color || wTpl.color;
    const baseAngle = Math.atan2(target.y - hero.y, target.x - hero.x);
    const totalStrikes = 1 + runMods.extraStrikes;

    audio.playAttack(wTpl.style);

    if (wTpl.style === 'melee_arc') {
      const arc = wTpl.arcRad;
      const radius = wTpl.range + 12;
      for (let i = 0; i < totalStrikes; i++) {
        const offsetAngle = i === 0 ? 0 : (i % 2 === 1 ? Math.PI : 0.35);
        const swingAngle = baseAngle + offsetAngle;
        s.slashes.push({
          x: hero.x,
          y: hero.y,
          angle: swingAngle,
          arc,
          radius,
          color: rarColor,
          timer: 0.26, // visual only
          duration: 0.26
        });
        for (const e of s.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(hero.x, hero.y, e.x, e.y) - e.radius;
          if (d <= radius) {
            const ang = Math.atan2(e.y - hero.y, e.x - hero.x);
            if (Math.abs(angleDiff(swingAngle, ang)) <= arc / 2 + 0.18) {
              const { dmg, isCrit } = this._rollDamage(stats.weaponDamage * (i === 0 ? 1 : 0.72));
              this._damageEnemy(e, dmg, isCrit, Math.cos(ang) * wTpl.knockback, Math.sin(ang) * wTpl.knockback);
            }
          }
        }
      }
      s.shake = Math.max(s.shake, 2.5);
    } else if (wTpl.style === 'rapid_flurry') {
      const count = 1 + totalStrikes; // shoots 2 daggers baseline, scales up!
      const spread = 0.16;
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i - (count - 1) / 2) * spread;
        s.projectiles.push({
          kind: 'dagger',
          fromEnemy: false,
          x: hero.x + Math.cos(a) * 14,
          y: hero.y + Math.sin(a) * 14,
          vx: Math.cos(a) * wTpl.projSpeed,
          vy: Math.sin(a) * wTpl.projSpeed,
          radius: 7,
          damage: stats.weaponDamage * 0.78,
          pierce: 1,
          hitIds: new Set(),
          knockback: wTpl.knockback,
          life: 0.36,
          color: rarColor
        });
      }
    } else if (wTpl.style === 'pierce_bolt') {
      const spread = 0.12;
      for (let i = 0; i < totalStrikes; i++) {
        const a = baseAngle + (i - (totalStrikes - 1) / 2) * spread;
        s.projectiles.push({
          kind: 'bolt',
          fromEnemy: false,
          x: hero.x + Math.cos(a) * 16,
          y: hero.y + Math.sin(a) * 16,
          vx: Math.cos(a) * wTpl.projSpeed,
          vy: Math.sin(a) * wTpl.projSpeed,
          radius: 7,
          damage: stats.weaponDamage,
          pierce: wTpl.pierce + Math.floor(runMods.extraStrikes / 2),
          hitIds: new Set(),
          knockback: wTpl.knockback,
          life: 0.75,
          color: rarColor
        });
      }
    } else {
      // Arcane Staff: homing explosive orb
      const spread = 0.24;
      for (let i = 0; i < totalStrikes; i++) {
        const a = baseAngle + (i - (totalStrikes - 1) / 2) * spread;
        s.projectiles.push({
          kind: 'arcane',
          fromEnemy: false,
          x: hero.x + Math.cos(a) * 16,
          y: hero.y + Math.sin(a) * 16,
          vx: Math.cos(a) * wTpl.projSpeed,
          vy: Math.sin(a) * wTpl.projSpeed,
          speed: wTpl.projSpeed,
          homing: true,
          radius: 8.5,
          damage: stats.weaponDamage,
          splashRadius: wTpl.splashRadius,
          pierce: 1,
          hitIds: new Set(),
          knockback: wTpl.knockback,
          life: 1.15,
          color: rarColor
        });
      }
    }
  }

  _updateSubWeapon(dt) {
    const s = this.state;
    const { hero, stats, runMods } = s;
    const subTpl = stats.subTemplate;
    const subLv = runMods.subWeaponLevel;
    const rarColor = RARITIES[stats.subItem.rarity]?.color || subTpl.color;
    const subDmg = stats.subDamage * (1 + (subLv - 1) * 0.3);

    if (subTpl.id === 'orbit_blades') {
      const count = subTpl.baseCount + (subLv - 1);
      s.orbitAngle += dt * (subTpl.orbitSpeed + (subLv - 1) * 0.25);
      const blades = [];
      for (let i = 0; i < count; i++) {
        const a = s.orbitAngle + (i / count) * Math.PI * 2;
        const bx = hero.x + Math.cos(a) * subTpl.orbitRadius;
        const by = hero.y + Math.sin(a) * subTpl.orbitRadius;
        blades.push({ x: bx, y: by, angle: a, color: rarColor });
        for (const e of s.enemies) {
          if (e.hp <= 0 || e.orbitHitCd > 0) continue;
          if (dist(bx, by, e.x, e.y) <= e.radius + 14) {
            e.orbitHitCd = 0.36;
            const { dmg, isCrit } = this._rollDamage(subDmg);
            const ang = Math.atan2(e.y - hero.y, e.x - hero.x);
            this._damageEnemy(e, dmg, isCrit, Math.cos(ang) * 70, Math.sin(ang) * 70);
          }
        }
      }
      s.orbitBlades = blades;
    } else if (subTpl.id === 'chain_lightning') {
      s.orbitBlades = [];
      s.subTimer -= dt;
      if (s.subTimer <= 0 && s.enemies.length > 0) {
        let first = null;
        let bestD = subTpl.range;
        for (const e of s.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(hero.x, hero.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            first = e;
          }
        }
        if (first) {
          s.subTimer = Math.max(0.95, subTpl.cooldown * Math.pow(0.9, subLv - 1));
          const maxJumps = subTpl.baseChains + (subLv - 1);
          const hitSet = new Set();
          const points = [{ x: hero.x, y: hero.y }];
          let curr = first;
          for (let j = 0; j < maxJumps && curr; j++) {
            hitSet.add(curr);
            points.push({
              x: curr.x + (Math.random() - 0.5) * 10,
              y: curr.y + (Math.random() - 0.5) * 10
            });
            const { dmg, isCrit } = this._rollDamage(subDmg * (1 - j * 0.08));
            this._damageEnemy(curr, dmg, isCrit, 0, 0);
            // Find next nearest unhit
            let next = null;
            let nd = 165;
            for (const cand of s.enemies) {
              if (cand.hp <= 0 || hitSet.has(cand)) continue;
              const d = dist(curr.x, curr.y, cand.x, cand.y);
              if (d < nd) {
                nd = d;
                next = cand;
              }
            }
            curr = next;
          }
          s.lightnings.push({ points, timer: 0.24, duration: 0.24 });
          audio.playLightning();
        }
      }
    } else if (subTpl.id === 'fire_orb') {
      s.orbitBlades = [];
      s.subTimer -= dt;
      if (s.subTimer <= 0 && s.enemies.length > 0) {
        let target = null;
        let bestD = subTpl.range;
        for (const e of s.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(hero.x, hero.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
        if (target) {
          s.subTimer = Math.max(1.2, subTpl.cooldown * Math.pow(0.9, subLv - 1));
          const count = 1 + Math.floor((subLv - 1) / 2);
          const baseA = Math.atan2(target.y - hero.y, target.x - hero.x);
          for (let i = 0; i < count; i++) {
            const a = baseA + (i - (count - 1) / 2) * 0.35;
            s.projectiles.push({
              kind: 'fireball',
              fromEnemy: false,
              x: hero.x + Math.cos(a) * 14,
              y: hero.y + Math.sin(a) * 14,
              vx: Math.cos(a) * 320,
              vy: Math.sin(a) * 320,
              radius: 10,
              damage: subDmg,
              splashRadius: subTpl.splashRadius + (subLv - 1) * 10,
              pierce: 1,
              hitIds: new Set(),
              knockback: 110,
              life: 1.1,
              color: rarColor
            });
          }
          audio.playAttack('arcane_blast');
        }
      }
    }
  }

  _triggerDashNova() {
    const s = this.state;
    const { hero, stats, runMods } = s;
    const rad = 75 + runMods.dashNovaLevel * 14;
    s.shockwaves.push({ x: hero.x, y: hero.y, maxRadius: rad, color: '#fb923c', timer: 0.28, duration: 0.28 });
    this._spawnParticles(hero.x, hero.y, '#fb923c', 16, 170);
    audio.playExplosion();
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(hero.x, hero.y, e.x, e.y);
      if (d <= rad + e.radius) {
        const ang = Math.atan2(e.y - hero.y, e.x - hero.x);
        const { dmg, isCrit } = this._rollDamage(stats.weaponDamage * (0.9 + runMods.dashNovaLevel * 0.4));
        this._damageEnemy(e, dmg, isCrit, Math.cos(ang) * 180, Math.sin(ang) * 180);
      }
    }
  }

  _clampWorld(o, margin) {
    const w = this.state.world;
    o.x = clamp(o.x, w.minX + margin, w.maxX - margin);
    o.y = clamp(o.y, w.minY + margin, w.maxY - margin);
  }

  // Radius just outside the visible screen (open maps spawn there).
  _offscreenRadius() {
    const r = this.renderer || {};
    const vw = r.width || 800;
    const vh = r.height || 600;
    return clamp(Math.hypot(vw, vh) / 2 + 50, 300, 720);
  }

  _maxAlive() {
    const s = this.state;
    if (s.bossSpawned) return 12;
    return 16 + s.waveIndex * 6;
  }

  _updateSpawner(dt) {
    const s = this.state;
    if (s.ended) return;
    const waves = s.chapter.waves;

    if (!s.bossSpawned) {
      s.surviveElapsed += dt;
      const progress = Math.min(1, s.surviveElapsed / s.surviveTime);
      const phase = Math.min(waves.length - 1, Math.floor(progress * waves.length));
      if (phase !== s.waveIndex) {
        s.waveIndex = phase;
        this.cb.onBanner(`A HORDA FICA MAIS FORTE — ${fmtClock(s.surviveTime - s.surviveElapsed)}`, false);
      }
      if (s.surviveElapsed >= s.surviveTime) {
        this._spawnBoss();
        return;
      }

      // Horde burst: a ring of enemies closing in from every side
      s.hordeTimer -= dt;
      if (s.hordeTimer <= 0) {
        s.hordeTimer = Math.max(22, 40 - s.waveIndex * 4);
        const pool = waves[s.waveIndex].pool;
        const n = 7 + s.waveIndex * 2;
        const r = s.map === 'arena' ? 300 : this._offscreenRadius();
        const base = Math.random() * Math.PI * 2;
        for (let i = 0; i < n; i++) {
          const ang = base + (i / n) * Math.PI * 2;
          this._spawnEnemy(i % 3 === 0 ? pool[Math.floor(Math.random() * pool.length)] : 'skeleton', {
            x: s.hero.x + Math.cos(ang) * r,
            y: s.hero.y + Math.sin(ang) * r
          });
        }
        this.cb.onBanner('⚠ HORDA!', false);
      }
    }

    const wDef = waves[s.waveIndex];
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      s.spawnTimer = wDef.interval * (s.bossSpawned ? 2.8 : 1);
      if (s.enemies.length < this._maxAlive()) {
        const typeKey = wDef.pool[Math.floor(Math.random() * wDef.pool.length)];
        this._spawnEnemy(typeKey);
      }
    }
  }

  _pickSpawnPoint() {
    const s = this.state;
    const { hero, world } = s;
    const open = s.map !== 'arena';
    const pos = { x: 0, y: 0 };
    for (let attempt = 0; attempt < 10; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const r = open ? this._offscreenRadius() + Math.random() * 90 : 240 + Math.random() * 140;
      pos.x = clamp(hero.x + Math.cos(ang) * r, world.minX + 45, world.maxX - 45);
      pos.y = clamp(hero.y + Math.sin(ang) * r, world.minY + 45, world.maxY - 45);
      if (dist(pos.x, pos.y, hero.x, hero.y) > (open ? 240 : 165)) break;
    }
    return pos;
  }

  _spawnEnemy(typeKey, opts = {}) {
    const s = this.state;
    const tpl = ENEMY_TYPES[typeKey] || ENEMY_TYPES.skeleton;
    const { chapter } = s;

    let x;
    let y;
    if (opts.x != null) {
      const w = s.world;
      x = clamp(opts.x, w.minX + 45, w.maxX - 45);
      y = clamp(opts.y, w.minY + 45, w.maxY - 45);
    } else {
      ({ x, y } = this._pickSpawnPoint());
    }

    const elite = !opts.minion && !s.bossSpawned
      && Math.random() < ELITE.baseChance + s.waveIndex * ELITE.perPhase;
    const minionMult = opts.minion ? 0.55 : 1;
    let hp = Math.round(tpl.hp * chapter.hpScale * (1 + s.waveIndex * 0.18) * minionMult);
    let dmg = Math.round(tpl.damage * chapter.dmgScale * (1 + s.waveIndex * 0.1));
    let gold = Math.max(2, Math.round(tpl.gold * chapter.goldScale * minionMult));
    let xp = Math.max(2, Math.round(tpl.xp * minionMult));
    let radius = tpl.radius;
    if (elite) {
      hp = Math.round(hp * ELITE.hpMult);
      dmg = Math.round(dmg * ELITE.dmgMult);
      gold = Math.round(gold * ELITE.goldMult);
      xp = Math.round(xp * ELITE.xpMult);
      radius = Math.round(radius * ELITE.sizeMult);
    }
    s.enemies.push({
      id: Math.random().toString(36).slice(2),
      isBoss: false,
      typeKey,
      name: tpl.name,
      role: tpl.role,
      x,
      y,
      vx: 0,
      vy: 0,
      kbX: 0,
      kbY: 0,
      radius,
      hp,
      maxHp: hp,
      speed: tpl.speed * (elite ? 0.92 : 1),
      damage: dmg,
      xp,
      gold,
      elite,
      minion: !!opts.minion,
      spriteKey: `enemy_${tpl.sprite || typeKey}`,
      filter: tpl.filter || null,
      drawH: tpl.drawH || 0,
      drawScale: elite ? ELITE.sizeMult : 1,
      fuseRange: tpl.fuseRange || 0,
      fuseTime: tpl.fuseTime || 0,
      blastRadius: tpl.blastRadius || 0,
      fuseTimer: -1,
      summonTimer: (tpl.summonCd || 5) * (0.5 + Math.random() * 0.4),
      summonCd: tpl.summonCd || 5,
      spread: tpl.spread || 1,
      orbColor: tpl.orbColor || '#fb7185',
      splitInto: tpl.splitInto || null,
      splitCount: tpl.splitCount || 0,
      color: tpl.color,
      accent: tpl.accent,
      preferDist: tpl.preferDist || 0,
      shootTimer: (tpl.shootCd || 2.5) * (0.6 + Math.random() * 0.5),
      shootCd: tpl.shootCd || 2.5,
      projSpeed: tpl.projSpeed || 190,
      hitFlash: 0,
      orbitHitCd: 0,
      phase: Math.random() * Math.PI * 2
    });
  }

  _spawnBoss() {
    const s = this.state;
    if (s.bossSpawned) return;
    s.bossSpawned = true;
    const b = s.chapter.boss;
    const { hero, arenaSize, world } = s;

    let bx;
    let by;
    if (s.map === 'arena') {
      // Spawn boss across from player
      bx = clamp(hero.x > arenaSize / 2 ? hero.x - 210 : hero.x + 210, 90, arenaSize - 90);
      by = clamp(hero.y > arenaSize / 2 ? hero.y - 180 : hero.y + 180, 90, arenaSize - 90);
    } else {
      const a = s.map === 'corridor' ? (Math.random() < 0.5 ? -Math.PI / 2 : Math.PI / 2) : Math.random() * Math.PI * 2;
      bx = clamp(hero.x + Math.cos(a) * 260, world.minX + 90, world.maxX - 90);
      by = clamp(hero.y + Math.sin(a) * 260, world.minY + 90, world.maxY - 90);
    }

    const boss = {
      id: 'boss_' + b.id,
      bossId: b.id,
      isBoss: true,
      name: b.name,
      role: 'boss',
      x: bx,
      y: by,
      vx: 0,
      vy: 0,
      kbX: 0,
      kbY: 0,
      radius: b.radius,
      hp: b.hp,
      maxHp: b.hp,
      speed: b.speed,
      damage: b.damage,
      xp: b.xp,
      gold: b.gold,
      color: b.color,
      accent: b.accent,
      hitFlash: 0,
      orbitHitCd: 0,
      phase: 0,
      skillTimer: 2.2,
      skillIndex: 0,
      charging: false,
      chargeTimer: 0,
      chargeVx: 0,
      chargeVy: 0
    };
    s.boss = boss;
    s.enemies.push(boss);
    s.shake = 10;
    this._spawnParticles(bx, by, b.accent, 28, 200);
    audio.playBossWarning();
    audio.setMusicTrack('boss');
    this.cb.onBanner(`⚠ CHEFE: ${b.name.toUpperCase()} ⚠`, true);
    this._syncHud(true);
  }

  _updateEnemies(dt) {
    const s = this.state;
    const { hero } = s;
    const open = s.map !== 'arena';
    const leash = open ? this._offscreenRadius() + 420 : Infinity;

    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.orbitHitCd = Math.max(0, e.orbitHitCd - dt);

      const dx = hero.x - e.x;
      const dy = hero.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;

      // Open maps: enemies left far behind come back around the hero
      if (d > leash) {
        if (e.isBoss) {
          const a = Math.random() * Math.PI * 2;
          e.x = hero.x + Math.cos(a) * 420;
          e.y = hero.y + Math.sin(a) * 420;
          this._clampWorld(e, e.radius + 8);
        } else if (e.fuseTimer < 0) {
          const p = this._pickSpawnPoint();
          e.x = p.x;
          e.y = p.y;
        }
        continue;
      }

      if (e.isBoss) {
        this._updateBossAI(e, dt, nx, ny, d);
      } else if (e.role === 'exploder') {
        if (e.fuseTimer >= 0) {
          // Lit fuse: stops in place, blinking, then blows up
          e.fuseTimer -= dt;
          e.vx = 0;
          e.vy = 0;
        } else {
          e.vx = nx * e.speed;
          e.vy = ny * e.speed;
          if (d < e.fuseRange) {
            e.fuseTimer = e.fuseTime;
            s.telegraphs.push({
              type: 'circle',
              x: e.x,
              y: e.y,
              radius: e.blastRadius,
              damage: Math.round(e.damage * 1.3),
              source: e,
              timer: e.fuseTime,
              duration: e.fuseTime
            });
          }
        }
      } else if (e.role === 'ranged' || e.role === 'summoner') {
        if (d > e.preferDist + 24) {
          e.vx = nx * e.speed;
          e.vy = ny * e.speed;
        } else if (d < e.preferDist - 40) {
          e.vx = -nx * e.speed * 0.7;
          e.vy = -ny * e.speed * 0.7;
        } else {
          // Strafe smoothly
          e.vx = -ny * e.speed * 0.45;
          e.vy = nx * e.speed * 0.45;
        }
        if (e.role === 'summoner') {
          e.summonTimer -= dt;
          if (e.summonTimer <= 0 && d < 460) {
            e.summonTimer = e.summonCd;
            if (s.enemies.length < this._maxAlive() + 8) {
              const n = e.elite ? 4 : 3;
              for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2 + Math.random();
                this._spawnEnemy(Math.random() < 0.65 ? 'skeleton' : 'bat', {
                  x: e.x + Math.cos(a) * 34,
                  y: e.y + Math.sin(a) * 34,
                  minion: true
                });
              }
              s.shockwaves.push({ x: e.x, y: e.y, maxRadius: 60, color: e.accent, timer: 0.35, duration: 0.35 });
              this._spawnParticles(e.x, e.y, e.accent, 14, 120);
            }
          }
        }
        e.shootTimer -= dt;
        if (e.role === 'ranged' && e.shootTimer <= 0 && d < 320) {
          e.shootTimer = e.shootCd;
          const baseA = Math.atan2(ny, nx);
          for (let k = 0; k < e.spread; k++) {
            const a = baseA + (k - (e.spread - 1) / 2) * 0.26;
            s.projectiles.push({
              kind: 'enemy_orb',
              fromEnemy: true,
              x: e.x + Math.cos(a) * (e.radius + 4),
              y: e.y + Math.sin(a) * (e.radius + 4),
              vx: Math.cos(a) * e.projSpeed,
              vy: Math.sin(a) * e.projSpeed,
              radius: 6.5,
              damage: e.damage,
              life: 2.4,
              color: e.orbColor
            });
          }
        }
      } else {
        // Basic, Fast (slight weave), Tank
        const weave = e.role === 'fast' ? Math.sin(s.time * 7 + e.phase) * 0.45 : 0;
        e.vx = (nx - ny * weave) * e.speed;
        e.vy = (ny + nx * weave) * e.speed;
      }

      // Soft separation between enemies
      for (const other of s.enemies) {
        if (other === e || other.hp <= 0) continue;
        const sx = e.x - other.x;
        const sy = e.y - other.y;
        const sd = Math.hypot(sx, sy);
        const minD = e.radius + other.radius;
        if (sd > 0.01 && sd < minD) {
          const push = (minD - sd) * 3.5;
          e.vx += (sx / sd) * push;
          e.vy += (sy / sd) * push;
        }
      }

      e.x += (e.vx + e.kbX) * dt;
      e.y += (e.vy + e.kbY) * dt;
      e.kbX *= Math.pow(0.001, dt);
      e.kbY *= Math.pow(0.001, dt);

      this._clampWorld(e, e.radius + 8);

      // Contact damage with hero
      if (dist(e.x, e.y, hero.x, hero.y) < e.radius + hero.radius - 2) {
        this._damageHero(e.damage);
      }
    }

    // Clean up dead enemies
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  }

  _updateBossAI(boss, dt, nx, ny) {
    const s = this.state;
    const { hero } = s;

    if (boss.charging) {
      boss.chargeTimer -= dt;
      boss.vx = boss.chargeVx;
      boss.vy = boss.chargeVy;
      if (Math.random() < 0.45) {
        this._spawnParticles(boss.x, boss.y, boss.accent, 2, 70);
      }
      if (boss.chargeTimer <= 0) {
        boss.charging = false;
        s.shake = Math.max(s.shake, 6);
        audio.playBossSlam();
      }
      return;
    }

    boss.vx = nx * boss.speed;
    boss.vy = ny * boss.speed;

    const enraged = boss.hp < boss.maxHp * 0.5;
    boss.skillTimer -= dt;
    if (boss.skillTimer <= 0) {
      boss.skillTimer = enraged ? 2.55 : 3.35;
      const pattern = boss.skillIndex % 3;
      boss.skillIndex += 1;

      if (pattern === 0) {
        // Telegraphed Seismic Slam circles near hero
        const count = enraged ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const offsetR = i === 0 ? 0 : 75 + Math.random() * 45;
          const offsetA = Math.random() * Math.PI * 2;
          const tx = clamp(hero.x + Math.cos(offsetA) * offsetR, s.world.minX + 65, s.world.maxX - 65);
          const ty = clamp(hero.y + Math.sin(offsetA) * offsetR, s.world.minY + 65, s.world.maxY - 65);
          s.telegraphs.push({
            type: 'circle',
            x: tx,
            y: ty,
            radius: 74,
            damage: Math.round(boss.damage * 1.25),
            timer: enraged ? 0.95 : 1.15,
            duration: enraged ? 0.95 : 1.15
          });
        }
      } else if (pattern === 1) {
        // Telegraphed Brutal Charge corridor
        const ang = Math.atan2(hero.y - boss.y, hero.x - boss.x);
        const chargeLen = 290;
        s.telegraphs.push({
          type: 'line',
          x: boss.x,
          y: boss.y,
          angle: ang,
          length: chargeLen,
          width: boss.radius * 2.1,
          bossRef: boss,
          chargeSpeed: enraged ? 560 : 470,
          timer: 0.9,
          duration: 0.9
        });
      } else {
        // Ring Slam around boss + radial projectiles + 2 skeletons
        s.telegraphs.push({
          type: 'circle',
          x: boss.x,
          y: boss.y,
          radius: 135,
          damage: Math.round(boss.damage * 1.2),
          radialBurst: true,
          timer: 1.05,
          duration: 1.05
        });
        if (s.enemies.length < 7) {
          this._spawnEnemy('skeleton', { minion: true });
          this._spawnEnemy('bat', { minion: true });
        }
      }
    }
  }

  _updateTelegraphs(dt) {
    const s = this.state;
    const { hero } = s;

    for (let i = s.telegraphs.length - 1; i >= 0; i--) {
      const tg = s.telegraphs[i];
      // Exploder killed before its fuse ran out: the blast is cancelled
      if (tg.source && tg.source.hp <= 0 && !tg.source.exploded) {
        s.telegraphs.splice(i, 1);
        continue;
      }
      if (tg.source) {
        tg.x = tg.source.x;
        tg.y = tg.source.y;
      }
      tg.timer -= dt;
      if (tg.timer > 0) continue;

      if (tg.type === 'circle') {
        s.shockwaves.push({
          x: tg.x,
          y: tg.y,
          maxRadius: tg.radius,
          color: '#ef4444',
          timer: 0.32,
          duration: 0.32
        });
        this._spawnParticles(tg.x, tg.y, '#ff6b35', tg.source ? 26 : 18, 175);
        s.shake = Math.max(s.shake, tg.source ? 6 : 7.5);
        if (tg.source) {
          tg.source.exploded = true;
          tg.source.hp = 0;
          audio.playExplosion();
        } else {
          audio.playBossSlam();
        }

        if (dist(hero.x, hero.y, tg.x, tg.y) <= tg.radius + hero.radius * 0.6) {
          this._damageHero(tg.damage);
        }

        if (tg.radialBurst) {
          const bolts = 10;
          for (let k = 0; k < bolts; k++) {
            const a = (k / bolts) * Math.PI * 2;
            s.projectiles.push({
              kind: 'enemy_orb',
              fromEnemy: true,
              x: tg.x,
              y: tg.y,
              vx: Math.cos(a) * 205,
              vy: Math.sin(a) * 205,
              radius: 7,
              damage: Math.round(tg.damage * 0.72),
              life: 2.2,
              color: '#fb923c'
            });
          }
        }
      } else if (tg.type === 'line' && tg.bossRef && tg.bossRef.hp > 0) {
        const b = tg.bossRef;
        b.charging = true;
        b.chargeTimer = tg.length / tg.chargeSpeed;
        b.chargeVx = Math.cos(tg.angle) * tg.chargeSpeed;
        b.chargeVy = Math.sin(tg.angle) * tg.chargeSpeed;
        audio.playDash();
      }
      s.telegraphs.splice(i, 1);
    }
  }

  _updateProjectiles(dt) {
    const s = this.state;
    const { hero, world } = s;
    const farLimit = this._offscreenRadius() + 260;

    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      p.life -= dt;

      // Homing steering for Arcane Staff
      if (p.homing && s.enemies.length > 0) {
        let best = null;
        let bd = 220;
        for (const e of s.enemies) {
          if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
        if (best) {
          const desired = Math.atan2(best.y - p.y, best.x - p.x);
          const curr = Math.atan2(p.vy, p.vx);
          const nextA = curr + clamp(angleDiff(curr, desired), -5.5 * dt, 5.5 * dt);
          p.vx = Math.cos(nextA) * p.speed;
          p.vy = Math.sin(nextA) * p.speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0 || p.x < world.minX || p.x > world.maxX || p.y < world.minY || p.y > world.maxY
        || dist(p.x, p.y, hero.x, hero.y) > farLimit) {
        s.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        if (dist(p.x, p.y, hero.x, hero.y) <= p.radius + hero.radius - 2) {
          this._damageHero(p.damage);
          this._spawnParticles(p.x, p.y, p.color, 6, 90);
          s.projectiles.splice(i, 1);
        }
      } else {
        let consumed = false;
        for (const e of s.enemies) {
          if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
          if (dist(p.x, p.y, e.x, e.y) <= p.radius + e.radius) {
            p.hitIds.add(e.id);
            const { dmg, isCrit } = this._rollDamage(p.damage);
            const ang = Math.atan2(p.vy, p.vx);
            this._damageEnemy(e, dmg, isCrit, Math.cos(ang) * p.knockback, Math.sin(ang) * p.knockback);

            if (p.splashRadius) {
              s.shockwaves.push({
                x: p.x,
                y: p.y,
                maxRadius: p.splashRadius,
                color: p.color,
                timer: 0.24,
                duration: 0.24
              });
              this._spawnParticles(p.x, p.y, p.color, 12, 130);
              if (p.kind === 'fireball') audio.playExplosion();
              for (const other of s.enemies) {
                if (other === e || other.hp <= 0) continue;
                if (dist(p.x, p.y, other.x, other.y) <= p.splashRadius + other.radius) {
                  const splash = this._rollDamage(p.damage * 0.7);
                  this._damageEnemy(other, splash.dmg, splash.isCrit, 0, 0);
                }
              }
            }

            p.pierce -= 1;
            if (p.pierce <= 0) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) s.projectiles.splice(i, 1);
      }
    }
  }

  _damageEnemy(e, dmg, isCrit, kbX, kbY) {
    const s = this.state;
    if (e.hp <= 0) return;
    if (s.runMods.executeBonus > 0 && e.hp < e.maxHp * 0.35) {
      dmg = Math.round(dmg * (1 + s.runMods.executeBonus));
    }
    e.hp -= dmg;
    e.hitFlash = 0.095;
    if (!e.isBoss) {
      e.kbX += kbX;
      e.kbY += kbY;
    } else {
      e.kbX += kbX * 0.12;
      e.kbY += kbY * 0.12;
    }

    audio.playHit(isCrit);
    this._spawnParticles(e.x, e.y, isCrit ? '#fde047' : '#fff2dc', isCrit ? 8 : 4, isCrit ? 140 : 95);
    s.floatingTexts.push({
      x: e.x + (Math.random() - 0.5) * 16,
      y: e.y - e.radius - 4,
      vy: isCrit ? -78 : -48,
      text: isCrit ? `${dmg}!` : `${dmg}`,
      color: isCrit ? '#fbbf24' : '#ffffff',
      isCrit,
      life: isCrit ? 0.85 : 0.65,
      maxLife: isCrit ? 0.85 : 0.65
    });

    if (isCrit) {
      s.shake = Math.max(s.shake, 4.6);
      this._hitStop(0.035, true);
    }

    if (e.hp <= 0) {
      this._onEnemyKilled(e);
    }
  }

  _hitStop(t, minor = false) {
    if (minor) {
      if (this._hitstopCd > 0) return;
      this._hitstopCd = 0.32;
    }
    this._hitstop = Math.max(this._hitstop, t);
  }

  _onEnemyKilled(e) {
    const s = this.state;
    const { hero, runMods } = s;
    s.kills += 1;

    audio.playEnemyDeath(e.isBoss);
    const big = e.isBoss || e.elite;
    this._spawnParticles(e.x, e.y, e.accent, e.isBoss ? 40 : e.elite ? 26 : 14, e.isBoss ? 240 : big ? 190 : 150);
    this._spawnParticles(e.x, e.y, '#fff2dc', big ? 10 : 4, big ? 160 : 110);
    // Death pop: quick ring in the enemy's color
    s.shockwaves.push({
      x: e.x,
      y: e.y,
      maxRadius: e.radius * (big ? 3.4 : 2.2),
      color: e.accent,
      timer: big ? 0.34 : 0.2,
      duration: big ? 0.34 : 0.2
    });
    if (e.elite) {
      s.shake = Math.max(s.shake, 6);
      this._hitStop(0.08);
      if (Math.random() < ELITE.crystalChance) {
        s.crystalsEarned += 1;
        s.floatingTexts.push({
          x: e.x, y: e.y - e.radius - 14, vy: -40, text: '+1 💎', color: '#38bdf8',
          isCrit: true, life: 1.0, maxLife: 1.0
        });
      }
    }

    if (runMods.lifeOnKill > 0 && hero.hp < hero.maxHp) {
      hero.hp = Math.min(hero.maxHp, hero.hp + runMods.lifeOnKill);
      s.floatingTexts.push({
        x: hero.x,
        y: hero.y - 22,
        vy: -36,
        text: `+${runMods.lifeOnKill}`,
        color: '#4ade80',
        isCrit: false,
        life: 0.55,
        maxLife: 0.55
      });
    }

    // Spawn XP Gem
    s.pickups.push({
      kind: 'xp',
      x: e.x + (Math.random() - 0.5) * 16,
      y: e.y + (Math.random() - 0.5) * 16,
      value: e.xp,
      magnetized: false,
      phase: Math.random() * 6
    });

    // Spawn Gold Coin(s)
    // Golem breaks into smaller explosive pieces
    if (e.splitInto && !s.ended) {
      for (let k = 0; k < e.splitCount; k++) {
        const a = (k / e.splitCount) * Math.PI * 2 + Math.random();
        this._spawnEnemy(e.splitInto, { x: e.x + Math.cos(a) * 26, y: e.y + Math.sin(a) * 26, minion: true });
      }
    }

    const coinCount = e.isBoss ? 8 : e.elite ? 5 : e.role === 'tank' ? 3 : 1;
    const goldPerCoin = Math.max(1, Math.round(e.gold / coinCount));
    for (let i = 0; i < coinCount; i++) {
      s.pickups.push({
        kind: 'gold',
        x: e.x + (Math.random() - 0.5) * 28,
        y: e.y + (Math.random() - 0.5) * 28,
        value: goldPerCoin,
        magnetized: false,
        phase: Math.random() * 6
      });
    }

    // Occasional Health Heart drop from tanks or lucky kills
    if (((e.role === 'tank' || e.elite) && Math.random() < 0.45) || (!e.minion && Math.random() < 0.038)) {
      s.pickups.push({
        kind: 'heart',
        x: e.x + (Math.random() - 0.5) * 20,
        y: e.y + (Math.random() - 0.5) * 20,
        value: Math.round(hero.maxHp * 0.18),
        magnetized: false,
        phase: Math.random() * 6
      });
    }

    if (e.isBoss && !s.ended) {
      s.boss = null;
      s.shake = 14;
      audio.playVictory();
      // Pull all remaining coins/xp instantly and complete chapter!
      s.goldEarned += e.gold;
      this._finishRun(true);
    }
  }

  _damageHero(amount) {
    const s = this.state;
    const { hero } = s;
    if (hero.invulnTimer > 0 || s.ended) return;

    amount = Math.max(1, Math.round(amount * (1 - s.runMods.damageReduction)));
    hero.hp = Math.max(0, hero.hp - amount);
    this._hitStop(0.05);
    hero.invulnTimer = 0.62;
    hero.hitFlash = 0.14;
    hero.hurtScreenAlpha = 1.0;
    s.shake = Math.max(s.shake, 7);
    audio.playPlayerHurt();
    this._spawnParticles(hero.x, hero.y, '#ef4444', 10, 140);
    s.floatingTexts.push({
      x: hero.x,
      y: hero.y - 24,
      vy: -52,
      text: `-${amount}`,
      color: '#f87171',
      isCrit: false,
      life: 0.7,
      maxLife: 0.7
    });

    if (hero.hp <= 0) {
      audio.playDefeat();
      this._finishRun(false);
    }
  }

  _updatePickups(dt) {
    const s = this.state;
    const { hero, stats, runMods } = s;
    const magRadius = stats.magnetRadius * runMods.magnetMult;

    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const p = s.pickups[i];
      const d = dist(hero.x, hero.y, p.x, p.y);
      if (s.map !== 'arena' && d > 1600) {
        s.pickups.splice(i, 1);
        continue;
      }
      if (d <= magRadius) {
        p.magnetized = true;
      }
      if (p.magnetized) {
        const pullSpeed = 380 + (1 - Math.min(1, d / Math.max(1, magRadius))) * 260;
        const nx = (hero.x - p.x) / (d || 1);
        const ny = (hero.y - p.y) / (d || 1);
        p.x += nx * pullSpeed * dt;
        p.y += ny * pullSpeed * dt;
      }

      if (d <= hero.radius + 14) {
        if (p.kind === 'xp') {
          audio.playGem();
          s.xp += Math.round(p.value * runMods.xpMult);
          s.pickups.splice(i, 1);
          // Fix: two gems in the same frame used to fire two level-ups at once, and the
          // second card set replaced the first (one buff silently lost). Now we stop here
          // and any extra XP triggers the next level-up right after the pick.
          if (this._tryLevelUp()) return;
          continue;
        } else if (p.kind === 'gold') {
          audio.playGold();
          s.goldEarned += Math.round(p.value * runMods.goldMult);
        } else if (p.kind === 'heart') {
          audio.playGem();
          const heal = p.value;
          hero.hp = Math.min(hero.maxHp, hero.hp + heal);
          s.floatingTexts.push({
            x: hero.x,
            y: hero.y - 24,
            vy: -42,
            text: `+${heal} HP`,
            color: '#4ade80',
            isCrit: false,
            life: 0.7,
            maxLife: 0.7
          });
        }
        s.pickups.splice(i, 1);
      }
    }
  }

  _updateVfx(dt) {
    const s = this.state;
    for (let i = s.slashes.length - 1; i >= 0; i--) {
      s.slashes[i].timer -= dt;
      if (s.slashes[i].timer <= 0) s.slashes.splice(i, 1);
    }
    for (let i = s.lightnings.length - 1; i >= 0; i--) {
      s.lightnings[i].timer -= dt;
      if (s.lightnings[i].timer <= 0) s.lightnings.splice(i, 1);
    }
    for (let i = s.shockwaves.length - 1; i >= 0; i--) {
      s.shockwaves[i].timer -= dt;
      if (s.shockwaves[i].timer <= 0) s.shockwaves.splice(i, 1);
    }
    for (let i = s.afterimages.length - 1; i >= 0; i--) {
      s.afterimages[i].alpha -= dt * 4.5;
      if (s.afterimages[i].alpha <= 0) s.afterimages.splice(i, 1);
    }
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.08, dt);
      pt.vy *= Math.pow(0.08, dt);
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
      const ft = s.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.3, dt);
      ft.life -= dt;
      if (ft.life <= 0) s.floatingTexts.splice(i, 1);
    }
  }

  _spawnParticles(x, y, color, count, maxSpeed) {
    const s = this.state;
    if (!s || s.particles.length > 180) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * maxSpeed;
      const maxLife = 0.22 + Math.random() * 0.25;
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 2.8,
        color,
        life: maxLife,
        maxLife
      });
    }
  }

  _finishRun(victory) {
    const s = this.state;
    if (s.ended) return;
    s.ended = true;
    this.paused = true;
    this.joystick.active = false;
    this.activeTouchId = null;

    const bonusGold = victory ? s.chapter.clearBonusGold : 0;
    const bonusCrystals = (victory ? s.chapter.clearBonusCrystals : Math.floor(s.kills / 18)) + s.crystalsEarned;

    this.cb.onRunEnd({
      victory,
      chapter: s.chapter,
      waveReached: Math.min(s.chapter.waves.length, s.waveIndex + 1),
      totalWaves: s.chapter.waves.length,
      timeSurvived: s.surviveElapsed,
      surviveTime: s.surviveTime,
      bossReached: s.bossSpawned,
      kills: s.kills,
      level: s.level,
      goldEarned: s.goldEarned + bonusGold,
      crystalsEarned: bonusCrystals
    });
  }

  _syncHud(force) {
    const s = this.state;
    if (!s) return;
    const { hero, stats, runMods } = s;
    const maxCd = stats.dashCooldown * runMods.dashCooldownMult;
    this.cb.onHudUpdate({
      force,
      chapterId: s.chapter.id,
      waveLabel: s.bossSpawned ? 'CHEFE' : `⏳ ${fmtClock(s.surviveTime - s.surviveElapsed)}`,
      level: s.level,
      xpPct: Math.min(100, (s.xp / s.xpToNext) * 100),
      gold: s.goldEarned,
      kills: s.kills,
      dashPct: maxCd > 0 ? clamp(1 - hero.dashCooldownTimer / maxCd, 0, 1) : 1,
      dashReady: hero.dashCooldownTimer <= 0,
      boss: s.boss
        ? {
            name: s.boss.name,
            hpPct: Math.max(0, Math.min(100, (s.boss.hp / s.boss.maxHp) * 100))
          }
        : null,
      buffStacks: runMods.buffStacks
    });
  }
}
