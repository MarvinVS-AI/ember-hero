import {
  RARITIES,
  RARITY_ORDER,
  WEAPONS,
  SUB_WEAPONS,
  BONFIRE_UPGRADES,
  CHEST_COSTS,
  CHEST_WEIGHTS
} from './data.js';

const SAVE_KEY = 'ember_hero_save_v1';

let uidCounter = Date.now();
function makeUid() {
  uidCounter += 1;
  return 'it_' + uidCounter.toString(36);
}

export function createDefaultSave() {
  const starterWeapon = {
    uid: 'starter_sword',
    slot: 'weapon',
    templateId: 'greatsword',
    rarity: 'common'
  };
  const starterSub = {
    uid: 'starter_orbit',
    slot: 'subweapon',
    templateId: 'orbit_blades',
    rarity: 'common'
  };
  return {
    version: 1,
    heroName: 'Kael',
    heroTheme: 'ember',
    gold: 35,
    crystals: 4,
    unlockedChapter: 1,
    clearedChapters: [],
    selectedChapter: 1,
    muted: false,
    musicMuted: false,
    career: {
      runs: 0,
      kills: 0,
      bossesDefeated: 0,
      totalGold: 0,
      bestLevel: 1
    },
    upgrades: {
      attack: 0,
      maxHp: 0,
      critChance: 0,
      magnet: 0
    },
    equippedWeaponUid: starterWeapon.uid,
    equippedSubWeaponUid: starterSub.uid,
    inventory: [starterWeapon, starterSub]
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const base = createDefaultSave();
    const merged = {
      ...base,
      ...parsed,
      career: { ...base.career, ...(parsed.career || {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      clearedChapters: Array.isArray(parsed.clearedChapters) ? parsed.clearedChapters : [],
      inventory: Array.isArray(parsed.inventory) && parsed.inventory.length > 0 ? parsed.inventory : base.inventory
    };
    // Ensure equipped references still exist
    if (!merged.inventory.some((i) => i.uid === merged.equippedWeaponUid)) {
      const firstW = merged.inventory.find((i) => i.slot === 'weapon');
      if (firstW) {
        merged.equippedWeaponUid = firstW.uid;
      } else {
        merged.inventory.push(base.inventory[0]);
        merged.equippedWeaponUid = base.inventory[0].uid;
      }
    }
    if (!merged.inventory.some((i) => i.uid === merged.equippedSubWeaponUid)) {
      const firstS = merged.inventory.find((i) => i.slot === 'subweapon');
      if (firstS) {
        merged.equippedSubWeaponUid = firstS.uid;
      } else {
        merged.inventory.push(base.inventory[1]);
        merged.equippedSubWeaponUid = base.inventory[1].uid;
      }
    }
    return merged;
  } catch {
    return createDefaultSave();
  }
}

export function saveGame(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getItemTemplate(item) {
  return item.slot === 'weapon' ? WEAPONS[item.templateId] : SUB_WEAPONS[item.templateId];
}

export function computeItemStats(item) {
  const tpl = getItemTemplate(item);
  const rar = RARITIES[item.rarity] || RARITIES.common;
  const damage = Math.round(tpl.baseDamage * rar.mult);
  if (item.slot === 'weapon') {
    const dps = Math.round(damage * tpl.attackRate);
    const crit = Math.round(((tpl.critBonus || 0) + rar.bonusCrit) * 100);
    return {
      damage,
      dps,
      attackRate: tpl.attackRate,
      range: tpl.range,
      critPct: crit,
      power: Math.round(dps * 1.45 + crit * 1.8)
    };
  }
  const cd = tpl.cooldown || 1.2;
  const dps = Math.round((damage * (tpl.baseCount || tpl.baseChains || 1.4)) / cd);
  return {
    damage,
    dps,
    cooldown: tpl.cooldown || null,
    critPct: Math.round(rar.bonusCrit * 100),
    power: Math.round(damage * 2.1 + rar.mult * 18)
  };
}

export function getEquippedWeapon(save) {
  return save.inventory.find((i) => i.uid === save.equippedWeaponUid) || save.inventory.find((i) => i.slot === 'weapon');
}

export function getEquippedSubWeapon(save) {
  return save.inventory.find((i) => i.uid === save.equippedSubWeaponUid) || save.inventory.find((i) => i.slot === 'subweapon');
}

export function computeHeroStats(save) {
  const weaponItem = getEquippedWeapon(save);
  const subItem = getEquippedSubWeapon(save);
  const wTpl = getItemTemplate(weaponItem);
  const wStats = computeItemStats(weaponItem);
  const sStats = computeItemStats(subItem);
  const wRar = RARITIES[weaponItem.rarity] || RARITIES.common;
  const sRar = RARITIES[subItem.rarity] || RARITIES.common;

  const bonusAtk = save.upgrades.attack * 4;
  const maxHp = 95 + save.upgrades.maxHp * 20;
  const critChance = Math.min(
    0.75,
    0.05 + save.upgrades.critChance * 0.02 + (wTpl.critBonus || 0) + wRar.bonusCrit + sRar.bonusCrit * 0.5
  );
  const magnetRadius = 84 + save.upgrades.magnet * 18;

  const totalUpgrades =
    (save.upgrades.attack || 0) +
    (save.upgrades.maxHp || 0) +
    (save.upgrades.critChance || 0) +
    (save.upgrades.magnet || 0);
  const heroLevel = 1 + Math.floor(totalUpgrades / 2) + (save.career?.bossesDefeated || 0) * 2;
  const weaponDamage = wStats.damage + bonusAtk;
  const dps = Math.round(weaponDamage * wTpl.attackRate * (1 + critChance * 0.85));

  return {
    heroName: save.heroName || 'Kael',
    heroTheme: save.heroTheme || 'ember',
    heroLevel,
    weaponItem,
    weaponTemplate: wTpl,
    weaponDamage,
    attackRate: wTpl.attackRate,
    dps,
    subItem,
    subTemplate: getItemTemplate(subItem),
    subDamage: sStats.damage + Math.round(bonusAtk * 0.55),
    bonusAtk,
    maxHp,
    critChance,
    critMult: 1.75,
    moveSpeed: 180,
    magnetRadius,
    dashCooldown: 2.5
  };
}

export function computePowerScore(save) {
  const stats = computeHeroStats(save);
  const wStats = computeItemStats(stats.weaponItem);
  const sStats = computeItemStats(stats.subItem);
  return Math.round(
    wStats.power +
    sStats.power * 0.75 +
    stats.bonusAtk * 3.0 +
    (stats.maxHp - 95) * 0.55 +
    stats.critChance * 140
  );
}

export function resetSave() {
  const fresh = createDefaultSave();
  saveGame(fresh);
  return fresh;
}

export function getUpgradeCost(def, currentLevel) {
  return Math.round(def.baseCost * Math.pow(def.costScale, currentLevel));
}

export function upgradeBonfire(save, key) {
  const def = BONFIRE_UPGRADES.find((u) => u.key === key);
  if (!def) return { ok: false, reason: 'invalid' };
  const lv = save.upgrades[key] || 0;
  if (lv >= def.maxLevel) return { ok: false, reason: 'max' };
  const cost = getUpgradeCost(def, lv);
  if (save.gold < cost) return { ok: false, reason: 'gold' };
  save.gold -= cost;
  save.upgrades[key] = lv + 1;
  saveGame(save);
  return { ok: true, level: save.upgrades[key], cost };
}

function pickWeightedRarity(type) {
  const table = CHEST_WEIGHTS[type] || CHEST_WEIGHTS.gold;
  const total = table.reduce((acc, row) => acc + row.weight, 0);
  let r = Math.random() * total;
  for (const row of table) {
    r -= row.weight;
    if (r <= 0) return row.rarity;
  }
  return table[0].rarity;
}

export function rollChest(save, type) {
  if (type === 'gold') {
    if (save.gold < CHEST_COSTS.gold) return { ok: false, reason: 'gold' };
    save.gold -= CHEST_COSTS.gold;
  } else {
    if (save.crystals < CHEST_COSTS.mystic) return { ok: false, reason: 'crystals' };
    save.crystals -= CHEST_COSTS.mystic;
  }

  const rarity = pickWeightedRarity(type);
  const isWeapon = Math.random() < 0.64;
  const poolKeys = isWeapon ? Object.keys(WEAPONS) : Object.keys(SUB_WEAPONS);
  const templateId = poolKeys[Math.floor(Math.random() * poolKeys.length)];

  const item = {
    uid: makeUid(),
    slot: isWeapon ? 'weapon' : 'subweapon',
    templateId,
    rarity
  };
  save.inventory.push(item);
  saveGame(save);
  return { ok: true, item };
}

export function equipItem(save, uid) {
  const item = save.inventory.find((i) => i.uid === uid);
  if (!item) return false;
  if (item.slot === 'weapon') save.equippedWeaponUid = item.uid;
  else save.equippedSubWeaponUid = item.uid;
  saveGame(save);
  return true;
}

export function recycleItem(save, uid) {
  if (uid === save.equippedWeaponUid || uid === save.equippedSubWeaponUid) {
    return { ok: false, reason: 'equipped' };
  }
  const idx = save.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, reason: 'missing' };
  const [item] = save.inventory.splice(idx, 1);
  const rar = RARITIES[item.rarity] || RARITIES.common;
  save.gold += rar.recycleGold;
  save.crystals += rar.recycleCrystals;
  saveGame(save);
  return { ok: true, gold: rar.recycleGold, crystals: rar.recycleCrystals };
}

export function recycleWeakItems(save) {
  // Recycles unequipped items whose rarity is strictly lower than the best owned of the same template,
  // or any unequipped common/uncommon duplicates.
  const bestByTemplate = {};
  for (const item of save.inventory) {
    const k = item.slot + ':' + item.templateId;
    const rank = RARITY_ORDER.indexOf(item.rarity);
    if (bestByTemplate[k] === undefined || rank > bestByTemplate[k]) {
      bestByTemplate[k] = rank;
    }
  }

  let count = 0;
  let totalGold = 0;
  let totalCrystals = 0;
  const keptBestSeen = new Set();

  save.inventory = save.inventory.filter((item) => {
    if (item.uid === save.equippedWeaponUid || item.uid === save.equippedSubWeaponUid) {
      return true;
    }
    const k = item.slot + ':' + item.templateId;
    const rank = RARITY_ORDER.indexOf(item.rarity);
    const isBestRank = rank === bestByTemplate[k];
    if (isBestRank && !keptBestSeen.has(k) && rank >= 2) {
      // Keep at least one copy of Rare+ best tier per weapon type
      keptBestSeen.add(k);
      return true;
    }
    const rar = RARITIES[item.rarity] || RARITIES.common;
    // Recycle duplicates or anything weaker than best (or unequipped common/uncommon)
    if (!isBestRank || keptBestSeen.has(k) || rank <= 1) {
      count += 1;
      totalGold += rar.recycleGold;
      totalCrystals += rar.recycleCrystals;
      return false;
    }
    keptBestSeen.add(k);
    return true;
  });

  if (count > 0) {
    save.gold += totalGold;
    save.crystals += totalCrystals;
    saveGame(save);
  }
  return { count, gold: totalGold, crystals: totalCrystals };
}
