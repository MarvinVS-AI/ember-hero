export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITIES = {
  common: {
    id: 'common',
    name: 'Comum',
    color: '#9ca3af',
    glow: 'rgba(156, 163, 175, 0.35)',
    mult: 1.0,
    recycleGold: 22,
    recycleCrystals: 2,
    bonusCrit: 0
  },
  uncommon: {
    id: 'uncommon',
    name: 'Incomum',
    color: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.42)',
    mult: 1.28,
    recycleGold: 42,
    recycleCrystals: 5,
    bonusCrit: 0.02
  },
  rare: {
    id: 'rare',
    name: 'Raro',
    color: '#3b82f6',
    glow: 'rgba(59, 130, 246, 0.5)',
    mult: 1.62,
    recycleGold: 75,
    recycleCrystals: 10,
    bonusCrit: 0.04
  },
  epic: {
    id: 'epic',
    name: 'Épico',
    color: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.55)',
    mult: 2.08,
    recycleGold: 130,
    recycleCrystals: 20,
    bonusCrit: 0.07
  },
  legendary: {
    id: 'legendary',
    name: 'Lendário',
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.65)',
    mult: 2.7,
    recycleGold: 240,
    recycleCrystals: 40,
    bonusCrit: 0.12
  }
};

export const CHEST_COSTS = {
  gold: 80,
  mystic: 25
};

export const CHEST_WEIGHTS = {
  gold: [
    { rarity: 'common', weight: 46 },
    { rarity: 'uncommon', weight: 30 },
    { rarity: 'rare', weight: 15 },
    { rarity: 'epic', weight: 7 },
    { rarity: 'legendary', weight: 2 }
  ],
  mystic: [
    { rarity: 'rare', weight: 58 },
    { rarity: 'epic', weight: 30 },
    { rarity: 'legendary', weight: 12 }
  ]
};

export const WEAPONS = {
  greatsword: {
    id: 'greatsword',
    slot: 'weapon',
    name: 'Espada Larga',
    icon: '🗡️',
    img: './assets/sprites/icon_greatsword.webp',
    style: 'melee_arc',
    desc: 'Golpe amplo em arco que empurra e corta vários inimigos.',
    baseDamage: 14,
    attackRate: 0.92, // attacks/sec
    range: 102,
    arcRad: 2.0,
    knockback: 110,
    critBonus: 0.04,
    color: '#ff9642'
  },
  daggers: {
    id: 'daggers',
    slot: 'weapon',
    name: 'Adagas Sombrias',
    icon: '⚔️',
    img: './assets/sprites/icon_daggers.webp',
    style: 'rapid_flurry',
    desc: 'Cortes ultrarrápidos com lâminas curtas e alto crítico.',
    baseDamage: 7,
    attackRate: 2.25,
    range: 118,
    projSpeed: 520,
    knockback: 35,
    critBonus: 0.12,
    color: '#38bdf8'
  },
  crossbow: {
    id: 'crossbow',
    slot: 'weapon',
    name: 'Besta Caçadora',
    icon: '🏹',
    img: './assets/sprites/icon_crossbow.webp',
    style: 'pierce_bolt',
    desc: 'Dispara virotes velozes de longo alcance que perfuram alvos.',
    baseDamage: 12,
    attackRate: 1.25,
    range: 255,
    projSpeed: 620,
    pierce: 2,
    knockback: 55,
    critBonus: 0.07,
    color: '#fbbf24'
  },
  staff: {
    id: 'staff',
    slot: 'weapon',
    name: 'Cajado Arcano',
    icon: '🪄',
    img: './assets/sprites/icon_staff.webp',
    style: 'arcane_blast',
    desc: 'Orbes teleguiados que explodem em área ao atingir o alvo.',
    baseDamage: 13,
    attackRate: 1.02,
    range: 230,
    projSpeed: 375,
    splashRadius: 48,
    knockback: 65,
    critBonus: 0.05,
    color: '#c084fc'
  }
};

export const SUB_WEAPONS = {
  orbit_blades: {
    id: 'orbit_blades',
    slot: 'subweapon',
    name: 'Lâminas Orbitais',
    icon: '🌀',
    img: './assets/sprites/icon_orbit_blades.webp',
    desc: 'Lâminas rúnicas giram ao seu redor cortando quem se aproximar.',
    baseDamage: 6,
    baseCount: 1,
    orbitRadius: 64,
    orbitSpeed: 2.8,
    color: '#38bdf8'
  },
  chain_lightning: {
    id: 'chain_lightning',
    slot: 'subweapon',
    name: 'Raio em Cadeia',
    icon: '⚡',
    img: './assets/sprites/icon_chain_lightning.webp',
    desc: 'Dispara raios automáticos que saltam entre múltiplos monstros.',
    baseDamage: 10,
    cooldown: 3.1,
    baseChains: 2,
    range: 215,
    color: '#67e8f9'
  },
  fire_orb: {
    id: 'fire_orb',
    slot: 'subweapon',
    name: 'Orbe de Fogo',
    icon: '☄️',
    img: './assets/sprites/icon_fire_orb.webp',
    desc: 'Lança esferas flamejantes que detonam em explosão solar.',
    baseDamage: 15,
    cooldown: 3.6,
    splashRadius: 62,
    range: 225,
    color: '#fb923c'
  }
};

export const BONFIRE_UPGRADES = [
  {
    key: 'attack',
    name: 'Lâmina Incandescente',
    icon: '⚔️',
    statLabel: 'Ataque Base',
    perLevel: 4,
    unit: '',
    baseCost: 30,
    costScale: 1.36,
    maxLevel: 30
  },
  {
    key: 'maxHp',
    name: 'Vigor das Brasas',
    icon: '❤️',
    statLabel: 'Vida Máxima',
    perLevel: 20,
    unit: ' HP',
    baseCost: 28,
    costScale: 1.34,
    maxLevel: 30
  },
  {
    key: 'critChance',
    name: 'Olho do Caçador',
    icon: '🎯',
    statLabel: 'Chance Crítica',
    perLevel: 2,
    unit: '%',
    baseCost: 40,
    costScale: 1.42,
    maxLevel: 20
  },
  {
    key: 'magnet',
    name: 'Ímã da Cripta',
    icon: '🧲',
    statLabel: 'Alcance do Imã',
    perLevel: 18,
    unit: 'px',
    baseCost: 30,
    costScale: 1.34,
    maxLevel: 15
  }
];

export const BUFF_RARITY_MULT = {
  common: 1.0,
  uncommon: 1.25,
  rare: 1.55,
  epic: 1.95,
  legendary: 2.5
};

export const RUN_BUFFS = [
  {
    id: 'fury',
    name: 'Fúria',
    icon: '🔥',
    maxStacks: 6,
    build(rarity) {
      const pct = Math.round(13 * BUFF_RARITY_MULT[rarity]);
      return {
        desc: `+${pct}% Dano em todos os ataques.`,
        apply(run) { run.damageMult += pct / 100; }
      };
    }
  },
  {
    id: 'haste',
    name: 'Frenesi',
    icon: '⚡',
    maxStacks: 6,
    build(rarity) {
      const pct = Math.round(12 * BUFF_RARITY_MULT[rarity]);
      return {
        desc: `+${pct}% Velocidade de Ataque.`,
        apply(run) { run.attackSpeedMult += pct / 100; }
      };
    }
  },
  {
    id: 'multishot',
    name: 'Eco de Guerra',
    icon: '✨',
    maxStacks: 3,
    build(rarity) {
      const extra = rarity === 'legendary' ? 2 : 1;
      const bonusDmg = rarity === 'epic' ? 12 : rarity === 'rare' ? 6 : 0;
      return {
        desc: bonusDmg > 0
          ? `+${extra} Golpe extra e +${bonusDmg}% Dano.`
          : `+${extra} Golpe ou projétil extra.`,
        apply(run) {
          run.extraStrikes += extra;
          if (bonusDmg > 0) run.damageMult += bonusDmg / 100;
        }
      };
    }
  },
  {
    id: 'crit_edge',
    name: 'Gume Letal',
    icon: '💥',
    maxStacks: 5,
    build(rarity) {
      const m = BUFF_RARITY_MULT[rarity];
      const critPct = Math.round(6 * m);
      const critDmgPct = Math.round(22 * m);
      return {
        desc: `+${critPct}% Crit e +${critDmgPct}% Dano Crit.`,
        apply(run) {
          run.critChanceBonus += critPct / 100;
          run.critMult += critDmgPct / 100;
        }
      };
    }
  },
  {
    id: 'sub_power',
    name: 'Runa Arcana',
    icon: '🌀',
    maxStacks: 5,
    build(rarity) {
      const levels = rarity === 'legendary' ? 3 : (rarity === 'epic' || rarity === 'rare') ? 2 : 1;
      return {
        desc: `Sub-arma +${levels} Nv (dano e projéteis).`,
        apply(run) { run.subWeaponLevel += levels; }
      };
    }
  },
  {
    id: 'vitality',
    name: 'Sangue Dragão',
    icon: '❤️',
    maxStacks: 5,
    build(rarity) {
      const m = BUFF_RARITY_MULT[rarity];
      const hpPct = Math.round(16 * m);
      const healPct = Math.min(80, Math.round(24 * m));
      return {
        desc: `+${hpPct}% HP Máx e cura ${healPct}%.`,
        apply(run, hero) {
          const gain = Math.round(hero.maxHp * (hpPct / 100));
          hero.maxHp += gain;
          hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * (healPct / 100)));
        }
      };
    }
  },
  {
    id: 'vampirism',
    name: 'Sede Sombria',
    icon: '🩸',
    maxStacks: 4,
    build(rarity) {
      const heal = Math.max(1, Math.round(1.8 * BUFF_RARITY_MULT[rarity]));
      return {
        desc: `Cura +${heal} HP ao abater inimigos.`,
        apply(run) { run.lifeOnKill += heal; }
      };
    }
  },
  {
    id: 'swift',
    name: 'Passos Velozes',
    icon: '🥾',
    maxStacks: 4,
    build(rarity) {
      const m = BUFF_RARITY_MULT[rarity];
      const spdPct = Math.round(9 * m);
      const cdPct = Math.min(35, Math.round(12 * m));
      return {
        desc: `+${spdPct}% Veloc. e -${cdPct}% CD Dash.`,
        apply(run) {
          run.moveSpeedMult += spdPct / 100;
          run.dashCooldownMult *= 1 - cdPct / 100;
        }
      };
    }
  },
  {
    id: 'magnet_run',
    name: 'Vórtice Alma',
    icon: '🧲',
    maxStacks: 4,
    build(rarity) {
      const m = BUFF_RARITY_MULT[rarity];
      const magPct = Math.round(40 * m);
      const xpPct = Math.round(12 * m);
      return {
        desc: `+${magPct}% Imã e +${xpPct}% XP ganho.`,
        apply(run) {
          run.magnetMult += magPct / 100;
          run.xpMult += xpPct / 100;
        }
      };
    }
  },
  {
    id: 'dash_nova',
    name: 'Dash Brasa',
    icon: '☄️',
    maxStacks: 4,
    build(rarity) {
      const lv = rarity === 'legendary' ? 3 : (rarity === 'epic' || rarity === 'rare') ? 2 : 1;
      return {
        desc: `Dash explode em brasas (+${lv} Nv).`,
        apply(run) { run.dashNovaLevel += lv; }
      };
    }
  }
];

export const ENEMY_TYPES = {
  skeleton: {
    id: 'skeleton',
    name: 'Esqueleto',
    role: 'basic',
    hp: 68,
    speed: 82,
    damage: 16,
    radius: 14,
    xp: 10,
    gold: 5,
    color: '#d6d3d1',
    accent: '#ef4444'
  },
  bat: {
    id: 'bat',
    name: 'Espectro Veloz',
    role: 'fast',
    hp: 40,
    speed: 132,
    damage: 13,
    radius: 11,
    xp: 10,
    gold: 5,
    color: '#c084fc',
    accent: '#f472b6'
  },
  brute: {
    id: 'brute',
    name: 'Cavaleiro Bruto',
    role: 'tank',
    hp: 215,
    speed: 55,
    damage: 28,
    radius: 21,
    xp: 28,
    gold: 16,
    color: '#78716c',
    accent: '#f97316'
  },
  cultist: {
    id: 'cultist',
    name: 'Cultista Arcano',
    role: 'ranged',
    hp: 76,
    speed: 68,
    damage: 18,
    radius: 14,
    xp: 16,
    gold: 9,
    preferDist: 175,
    shootCd: 2.15,
    projSpeed: 215,
    color: '#7e22ce',
    accent: '#fb7185'
  }
};

export const CHAPTERS = [
  {
    id: 1,
    name: 'Cripta das Cinzas',
    desc: 'Salões de pedra antiga iluminados por tochas moribundas.',
    recommendedPower: 95,
    hpScale: 1.0,
    dmgScale: 1.0,
    goldScale: 1.0,
    clearBonusGold: 110,
    clearBonusCrystals: 14,
    theme: {
      floorA: '#17141f',
      floorB: '#1c1826',
      grout: '#0d0b12',
      torch: '#ff8a34',
      ambient: 'rgba(255, 118, 40, 0.14)',
      wall: '#261f30'
    },
    waves: [
      { count: 12, interval: 1.02, pool: ['skeleton', 'skeleton', 'bat'] },
      { count: 16, interval: 0.9, pool: ['skeleton', 'bat', 'bat', 'cultist'] },
      { count: 20, interval: 0.82, pool: ['skeleton', 'bat', 'cultist', 'brute'] },
      { count: 24, interval: 0.74, pool: ['skeleton', 'bat', 'cultist', 'brute', 'cultist'] },
      { count: 28, interval: 0.68, pool: ['bat', 'brute', 'brute', 'cultist', 'skeleton'] }
    ],
    boss: {
      id: 'bone_warden',
      name: 'Guardião Ósseo',
      hp: 1380,
      speed: 84,
      damage: 34,
      radius: 32,
      color: '#e7e5e4',
      accent: '#ff6b2b',
      gold: 100,
      xp: 160
    }
  },
  {
    id: 2,
    name: 'Catacumbas Profundas',
    desc: 'Corredores úmidos tomados por espectros e magos de sangue.',
    recommendedPower: 185,
    hpScale: 1.75,
    dmgScale: 1.45,
    goldScale: 1.5,
    clearBonusGold: 185,
    clearBonusCrystals: 24,
    theme: {
      floorA: '#121a1c',
      floorB: '#162024',
      grout: '#090e10',
      torch: '#34d399',
      ambient: 'rgba(52, 211, 153, 0.11)',
      wall: '#1d2b2e'
    },
    waves: [
      { count: 15, interval: 0.92, pool: ['skeleton', 'bat', 'cultist'] },
      { count: 20, interval: 0.82, pool: ['bat', 'bat', 'brute', 'cultist'] },
      { count: 24, interval: 0.74, pool: ['skeleton', 'bat', 'brute', 'cultist', 'cultist'] },
      { count: 28, interval: 0.66, pool: ['bat', 'brute', 'brute', 'cultist', 'cultist'] },
      { count: 32, interval: 0.6, pool: ['bat', 'brute', 'brute', 'cultist', 'cultist'] }
    ],
    boss: {
      id: 'crimson_reaver',
      name: 'Lorde Vampírico',
      hp: 2350,
      speed: 102,
      damage: 44,
      radius: 31,
      color: '#be123c',
      accent: '#fda4af',
      gold: 175,
      xp: 240
    }
  },
  {
    id: 3,
    name: 'Trono de Obsidiana',
    desc: 'O coração vulcânico da masmorra onde habita o Soberano.',
    recommendedPower: 310,
    hpScale: 2.75,
    dmgScale: 1.95,
    goldScale: 2.2,
    clearBonusGold: 320,
    clearBonusCrystals: 42,
    theme: {
      floorA: '#1b1116',
      floorB: '#23151b',
      grout: '#0f080b',
      torch: '#ff4d1a',
      ambient: 'rgba(255, 68, 24, 0.16)',
      wall: '#311a20'
    },
    waves: [
      { count: 18, interval: 0.84, pool: ['bat', 'brute', 'cultist'] },
      { count: 24, interval: 0.72, pool: ['skeleton', 'bat', 'brute', 'cultist'] },
      { count: 28, interval: 0.64, pool: ['bat', 'brute', 'brute', 'cultist', 'cultist'] },
      { count: 32, interval: 0.58, pool: ['bat', 'brute', 'brute', 'cultist', 'cultist'] },
      { count: 36, interval: 0.54, pool: ['bat', 'brute', 'brute', 'cultist', 'cultist'] }
    ],
    boss: {
      id: 'ember_overlord',
      name: 'Soberano das Brasas',
      hp: 3800,
      speed: 98,
      damage: 56,
      radius: 36,
      color: '#f97316',
      accent: '#fde047',
      gold: 300,
      xp: 360
    }
  }
];
