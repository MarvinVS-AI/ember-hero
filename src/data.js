export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITIES = {
  common: {
    id: 'common',
    name: 'Comum',
    color: '#9ca3af',
    glow: 'rgba(156, 163, 175, 0.35)',
    mult: 1.0,
    maxLevel: 5,
    recycleGold: 22,
    recycleCrystals: 2,
    bonusCrit: 0
  },
  uncommon: {
    id: 'uncommon',
    name: 'Incomum',
    color: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.42)',
    mult: 1.5,
    maxLevel: 10,
    recycleGold: 45,
    recycleCrystals: 5,
    bonusCrit: 0.03
  },
  rare: {
    id: 'rare',
    name: 'Raro',
    color: '#3b82f6',
    glow: 'rgba(59, 130, 246, 0.5)',
    mult: 2.2,
    maxLevel: 15,
    recycleGold: 110,
    recycleCrystals: 14,
    bonusCrit: 0.06
  },
  epic: {
    id: 'epic',
    name: 'Épico',
    color: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.55)',
    mult: 3.3,
    maxLevel: 20,
    recycleGold: 260,
    recycleCrystals: 35,
    bonusCrit: 0.1
  },
  legendary: {
    id: 'legendary',
    name: 'Lendário',
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.65)',
    mult: 5.0,
    maxLevel: 25,
    recycleGold: 600,
    recycleCrystals: 80,
    bonusCrit: 0.16
  }
};

// Custo por tipo de baú (armas um pouco mais caro) e moeda (ouro ou cristais/místico)
export const CHEST_COSTS = {
  weapons: { gold: 100, mystic: 30 },
  armor: { gold: 80, mystic: 25 }
};

// Item level (forge): each level adds this much base damage, cost grows per level
export const ITEM_LEVEL_DMG = 0.1;
export const ITEM_LEVEL_COST = { base: 30, scale: 1.32 };
// Merge 3 items of one rarity into 1 of the next rarity (gold cost by source rarity)
export const MERGE_COST = { common: 40, uncommon: 120, rare: 350, epic: 900 };

export const CHEST_WEIGHTS = {
  gold: [
    { rarity: 'common', weight: 70 },
    { rarity: 'uncommon', weight: 24 },
    { rarity: 'rare', weight: 5.2 },
    { rarity: 'epic', weight: 0.75 },
    { rarity: 'legendary', weight: 0.05 }
  ],
  mystic: [
    { rarity: 'uncommon', weight: 40 },
    { rarity: 'rare', weight: 46 },
    { rarity: 'epic', weight: 12 },
    { rarity: 'legendary', weight: 2 }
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

// ---------------------------------------------------------------------------
// Armaduras: 4 slots extras. Cada peça dá vida + um bônus próprio.
// hp = vida, armor = redução de dano, speed = velocidade, crit = crítico, atk = ataque.
// Tudo é multiplicado pela raridade e pelo nível da peça.
// ---------------------------------------------------------------------------
export const ARMOR_SLOTS = [
  { key: 'helmet', name: 'Capacete', icon: '⛑️' },
  { key: 'chest', name: 'Peitoral', icon: '🛡️' },
  { key: 'legs', name: 'Calça', icon: '👖' },
  { key: 'boots', name: 'Bota', icon: '🥾' }
];

export const ARMORS = {
  iron_helm: {
    id: 'iron_helm', slot: 'helmet', name: 'Elmo de Ferro', icon: '⛑️', img: './assets/sprites/icon_iron_helm.webp',
    desc: 'Elmo pesado de ferro batido. Aguenta pancada.',
    hp: 12, armor: 0.02
  },
  hunter_hood: {
    id: 'hunter_hood', slot: 'helmet', name: 'Capuz do Caçador', icon: '🎭', img: './assets/sprites/icon_hunter_hood.webp',
    desc: 'Capuz leve que aguça a mira: mais golpes críticos.',
    hp: 6, crit: 0.02
  },
  plate_chest: {
    id: 'plate_chest', slot: 'chest', name: 'Couraça de Placas', icon: '🛡️', img: './assets/sprites/icon_plate_chest.webp',
    desc: 'Placas de aço sobrepostas. Muita vida e defesa.',
    hp: 26, armor: 0.03
  },
  ember_robe: {
    id: 'ember_robe', slot: 'chest', name: 'Gibão do Caçador', icon: '🧥', img: './assets/sprites/icon_ember_robe.webp',
    desc: 'Gibão de couro do caçador, leve e firme: mais ataque.',
    hp: 14, atk: 3
  },
  iron_greaves: {
    id: 'iron_greaves', slot: 'legs', name: 'Grevas de Ferro', icon: '👖', img: './assets/sprites/icon_iron_greaves.webp',
    desc: 'Proteção reforçada para as pernas.',
    hp: 16, armor: 0.02
  },
  leather_pants: {
    id: 'leather_pants', slot: 'legs', name: 'Calça de Couro', icon: '🩳', img: './assets/sprites/icon_leather_pants.webp',
    desc: 'Couro macio que não atrapalha o movimento.',
    hp: 10, speed: 0.04
  },
  iron_boots: {
    id: 'iron_boots', slot: 'boots', name: 'Botas de Ferro', icon: '🥾', img: './assets/sprites/icon_iron_boots.webp',
    desc: 'Botas pesadas que firmam o passo.',
    hp: 10, armor: 0.015
  },
  swift_boots: {
    id: 'swift_boots', slot: 'boots', name: 'Botas Velozes', icon: '👟', img: './assets/sprites/icon_swift_boots.webp',
    desc: 'Botas leves de viajante: muito mais velocidade.',
    hp: 4, speed: 0.07
  }
};

// Sets: equipar as 4 peças do mesmo set dá um bônus extra.
// Bônus em % (armor, speed, crit) ou valor (hp, atk), somados aos das peças.
export const ARMOR_SETS = {
  iron: {
    id: 'iron', name: 'Set de Ferro', color: '#9ca3af',
    pieces: ['iron_helm', 'plate_chest', 'iron_greaves', 'iron_boots'],
    bonus: { hp: 40, armor: 8 },
    desc: '+40 de vida e +8% de redução de dano'
  },
  hunter: {
    id: 'hunter', name: 'Set do Caçador', color: '#4ade80',
    pieces: ['hunter_hood', 'ember_robe', 'leather_pants', 'swift_boots'],
    bonus: { speed: 8, crit: 6, atk: 4 },
    desc: '+8% de velocidade, +6% de crítico e +4 de ataque'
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
  },
  {
    id: 'stoneskin',
    name: 'Pele de Pedra',
    icon: '🛡️',
    maxStacks: 4,
    build(rarity) {
      const pct = Math.round(8 * BUFF_RARITY_MULT[rarity]);
      return {
        desc: `-${pct}% Dano recebido.`,
        apply(run) { run.damageReduction = Math.min(0.6, run.damageReduction + pct / 100); }
      };
    }
  },
  {
    id: 'executioner',
    name: 'Carrasco',
    icon: '🪓',
    maxStacks: 4,
    build(rarity) {
      const pct = Math.round(25 * BUFF_RARITY_MULT[rarity]);
      return {
        desc: `+${pct}% Dano em inimigos com menos de 35% de vida.`,
        apply(run) { run.executeBonus += pct / 100; }
      };
    }
  },
  {
    id: 'greed',
    name: 'Ganância',
    icon: '💰',
    maxStacks: 4,
    build(rarity) {
      const pct = Math.round(18 * BUFF_RARITY_MULT[rarity]);
      return {
        desc: `+${pct}% Ouro coletado na partida.`,
        apply(run) { run.goldMult += pct / 100; }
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
    hp: 24,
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
    hp: 204,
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
    hp: 40,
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
  },
  exploder: {
    id: 'exploder',
    name: 'Carniçal Explosivo',
    role: 'exploder',
    sprite: 'exploder',
    drawH: 46,
    hp: 46,
    speed: 104,
    damage: 30,
    radius: 13,
    xp: 14,
    gold: 7,
    fuseRange: 62,
    fuseTime: 0.75,
    blastRadius: 82,
    color: '#f97316',
    accent: '#fb923c'
  },
  summoner: {
    id: 'summoner',
    name: 'Necromante',
    role: 'summoner',
    sprite: 'summoner',
    drawH: 60,
    hp: 95,
    speed: 52,
    damage: 14,
    radius: 16,
    xp: 30,
    gold: 18,
    preferDist: 260,
    summonCd: 4.6,
    color: '#22c55e',
    accent: '#86efac'
  },
  imp: {
    id: 'imp',
    name: 'Diabrete de Fogo',
    role: 'ranged',
    sprite: 'imp',
    drawH: 46,
    hp: 34,
    speed: 118,
    damage: 15,
    radius: 12,
    xp: 15,
    gold: 9,
    preferDist: 210,
    shootCd: 2.4,
    projSpeed: 230,
    spread: 3,
    orbColor: '#fb923c',
    color: '#ea580c',
    accent: '#fdba74'
  },
  golem: {
    id: 'golem',
    name: 'Golem de Obsidiana',
    role: 'tank',
    sprite: 'golem',
    drawH: 88,
    hp: 420,
    speed: 44,
    damage: 36,
    radius: 26,
    xp: 48,
    gold: 30,
    splitInto: 'exploder',
    splitCount: 2,
    color: '#292524',
    accent: '#f97316'
  }
};

// Elite: chance por fase de um inimigo comum nascer elite (mais forte, brilha, dá mais ouro).
export const ELITE = {
  baseChance: 0.035,
  perPhase: 0.012,
  hpMult: 3.2,
  dmgMult: 1.35,
  sizeMult: 1.3,
  goldMult: 4,
  xpMult: 3,
  crystalChance: 0.35
};

export const CHAPTERS = [
  {
    id: 1,
    name: 'Cripta das Cinzas',
    desc: 'Salões de pedra antiga iluminados por tochas moribundas.',
    recommendedPower: 95,
    map: 'arena',
    scenery: 'crypt',
    mapLabel: 'Arena fechada',
    surviveTime: 150,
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
    desc: 'Catacumbas sem fim, cheias de túmulos, ossadas e musgo. Novos: Carniçal Explosivo e Necromante.',
    recommendedPower: 185,
    map: 'infinite',
    scenery: 'catacomb',
    mapLabel: 'Mapa infinito',
    surviveTime: 210,
    hpScale: 1.75,
    dmgScale: 1.45,
    goldScale: 1.5,
    clearBonusGold: 185,
    clearBonusCrystals: 24,
    theme: {
      floorA: '#181d16',
      floorB: '#1d2419',
      grout: '#0b0e09',
      torch: '#34d399',
      ambient: 'rgba(52, 211, 153, 0.11)',
      wall: '#27301f'
    },
    waves: [
      { count: 15, interval: 0.92, pool: ['skeleton', 'bat', 'cultist'] },
      { count: 20, interval: 0.82, pool: ['bat', 'bat', 'brute', 'cultist', 'exploder'] },
      { count: 24, interval: 0.74, pool: ['skeleton', 'bat', 'brute', 'cultist', 'exploder', 'summoner'] },
      { count: 28, interval: 0.66, pool: ['bat', 'brute', 'exploder', 'cultist', 'summoner'] },
      { count: 32, interval: 0.6, pool: ['bat', 'brute', 'brute', 'cultist', 'exploder', 'summoner'] }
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
    desc: 'Um corredor vulcânico entre rios de lava, sem fim para cima e para baixo. Novos: Diabrete de Fogo e Golem.',
    recommendedPower: 310,
    map: 'corridor',
    scenery: 'volcano',
    mapLabel: 'Corredor sem fim (cima/baixo)',
    corridorWidth: 760,
    surviveTime: 270,
    hpScale: 2.75,
    dmgScale: 1.95,
    goldScale: 2.2,
    clearBonusGold: 320,
    clearBonusCrystals: 42,
    theme: {
      floorA: '#16101a',
      floorB: '#1b1320',
      grout: '#0a060c',
      torch: '#ff4d1a',
      ambient: 'rgba(255, 68, 24, 0.16)',
      wall: '#311a20'
    },
    waves: [
      { count: 18, interval: 0.84, pool: ['bat', 'brute', 'cultist', 'exploder', 'imp'] },
      { count: 24, interval: 0.72, pool: ['skeleton', 'bat', 'imp', 'cultist', 'exploder', 'summoner'] },
      { count: 28, interval: 0.64, pool: ['bat', 'brute', 'exploder', 'imp', 'golem', 'summoner'] },
      { count: 32, interval: 0.58, pool: ['bat', 'imp', 'exploder', 'golem', 'cultist', 'summoner'] },
      { count: 36, interval: 0.54, pool: ['imp', 'brute', 'golem', 'exploder', 'cultist', 'summoner', 'imp'] }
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
