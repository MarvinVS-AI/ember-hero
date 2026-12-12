import {
  RARITIES,
  RARITY_ORDER,
  WEAPONS,
  SUB_WEAPONS,
  ARMORS,
  ARMOR_SLOTS,
  BONFIRE_UPGRADES,
  CHEST_COSTS,
  ARMOR_SETS,
  CHEST_WEIGHTS,
  ITEM_LEVEL_DMG,
  ITEM_LEVEL_COST,
  MERGE_COST
} from './data.js';

const SAVE_KEY = 'ember_hero_save_v1';

export const ARMOR_KEYS = ARMOR_SLOTS.map((a) => a.key);
export const ALL_SLOTS = ['weapon', 'subweapon', ...ARMOR_KEYS];

function emptyArmor() {
  return { helmet: null, chest: null, legs: null, boots: null };
}

/** Is this item equipped in any slot? */
export function isEquipped(save, uid) {
  if (uid === save.equippedWeaponUid || uid === save.equippedSubWeaponUid) return true;
  const ea = save.equippedArmor || {};
  return ARMOR_KEYS.some((k) => ea[k] === uid);
}

/** The item equipped in a slot (armor slots may be empty -> null). */
export function getEquippedInSlot(save, slot) {
  if (slot === 'weapon') return getEquippedWeapon(save);
  if (slot === 'subweapon') return getEquippedSubWeapon(save);
  const uid = (save.equippedArmor || {})[slot];
  return uid ? save.inventory.find((i) => i.uid === uid) || null : null;
}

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
    rarity: 'common',
    level: 1
  };
  const starterSub = {
    uid: 'starter_orbit',
    slot: 'subweapon',
    templateId: 'orbit_blades',
    rarity: 'common',
    level: 1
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
    equippedArmor: emptyArmor(),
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
    // Drop broken items, give old items a level
    merged.inventory = merged.inventory
      .filter((i) => i && getItemTemplate(i) && RARITIES[i.rarity])
      .map((i) => ({ ...i, level: Math.max(1, Math.min(getMaxLevel(i), i.level || 1)) }));
    if (merged.inventory.length === 0) merged.inventory = base.inventory;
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
    merged.equippedArmor = { ...emptyArmor(), ...(parsed.equippedArmor || {}) };
    for (const k of ARMOR_KEYS) {
      const it = merged.inventory.find((i) => i.uid === merged.equippedArmor[k]);
      if (!it || it.slot !== k) merged.equippedArmor[k] = null;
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

export function isArmorSlot(slot) {
  return ARMOR_KEYS.includes(slot);
}

export function getItemTemplate(item) {
  if (item.slot === 'weapon') return WEAPONS[item.templateId];
  if (item.slot === 'subweapon') return SUB_WEAPONS[item.templateId];
  const tpl = ARMORS[item.templateId];
  return tpl && tpl.slot === item.slot ? tpl : undefined;
}

export function computeItemStats(item) {
  const tpl = getItemTemplate(item);
  const rar = RARITIES[item.rarity] || RARITIES.common;
  const level = item.level || 1;
  if (isArmorSlot(item.slot)) {
    const m = rar.mult * (1 + (level - 1) * ITEM_LEVEL_DMG);
    const hp = Math.round((tpl.hp || 0) * m);
    const armor = Math.round((tpl.armor || 0) * m * 1000) / 10; // %
    const speed = Math.round((tpl.speed || 0) * m * 1000) / 10; // %
    const crit = Math.round((tpl.crit || 0) * m * 1000) / 10; // %
    const atk = Math.round((tpl.atk || 0) * m);
    return {
      armorItem: true,
      hp,
      armor,
      speed,
      crit,
      atk,
      damage: 0,
      dps: 0,
      critPct: crit,
      power: Math.round(hp * 0.6 + armor * 5 + speed * 3.5 + crit * 2.2 + atk * 3)
    };
  }
  const damage = Math.round(tpl.baseDamage * rar.mult * (1 + (level - 1) * ITEM_LEVEL_DMG));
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

  // Armor pieces
  const arm = { hp: 0, armor: 0, speed: 0, crit: 0, atk: 0 };
  const armorItems = {};
  for (const k of ARMOR_KEYS) {
    const it = getEquippedInSlot(save, k);
    armorItems[k] = it;
    if (!it || !getItemTemplate(it)) continue;
    const st = computeItemStats(it);
    arm.hp += st.hp;
    arm.armor += st.armor;
    arm.speed += st.speed;
    arm.crit += st.crit;
    arm.atk += st.atk;
  }

  // Set completo: as 4 peças do mesmo set
  const activeSets = getSetProgress(armorItems).filter((x) => x.complete).map((x) => x.set);
  for (const set of activeSets) {
    for (const [k, v] of Object.entries(set.bonus)) arm[k] += v;
  }

  const bonusAtk = save.upgrades.attack * 4 + arm.atk;
  const maxHp = 95 + save.upgrades.maxHp * 20 + arm.hp;
  const critChance = Math.min(
    0.75,
    0.05 + save.upgrades.critChance * 0.02 + (wTpl.critBonus || 0) + wRar.bonusCrit + sRar.bonusCrit * 0.5 + arm.crit / 100
  );
  const armorReduction = Math.min(0.5, arm.armor / 100);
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
    armorItems,
    armorReduction,
    armorTotals: arm,
    activeSets,
    moveSpeed: Math.round(180 * (1 + arm.speed / 100)),
    magnetRadius,
    dashCooldown: 2.5
  };
}

/** Quantas peças de cada set estão equipadas. armorItems: { helmet, chest, legs, boots }. */
export function getSetProgress(armorItems) {
  const ids = Object.values(armorItems || {}).filter(Boolean).map((it) => it.templateId);
  return Object.values(ARMOR_SETS).map((set) => {
    const count = set.pieces.filter((p) => ids.includes(p)).length;
    return { set, count, total: set.pieces.length, complete: count === set.pieces.length };
  });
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
    stats.critChance * 140 +
    stats.activeSets.length * 60 +
    ARMOR_KEYS.reduce((acc, k) => {
      const it = stats.armorItems[k];
      return acc + (it ? computeItemStats(it).power : 0);
    }, 0)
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

/**
 * kind: 'weapons' (65% arma / 35% sub) ou 'armor' (25% cada slot).
 * currency: 'gold' ou 'mystic' (cristais, raridade melhor).
 * Compatível com a chamada antiga rollChest(save, 'gold' | 'mystic').
 */
export function rollChest(save, kind, currency) {
  if (kind === 'gold' || kind === 'mystic') {
    currency = kind;
    kind = 'weapons';
  }
  if (kind !== 'armor') kind = 'weapons';
  if (currency !== 'mystic') currency = 'gold';
  const cost = CHEST_COSTS[kind][currency];
  if (currency === 'gold') {
    if (save.gold < cost) return { ok: false, reason: 'gold' };
    save.gold -= cost;
  } else {
    if (save.crystals < cost) return { ok: false, reason: 'crystals' };
    save.crystals -= cost;
  }

  const rarity = pickWeightedRarity(currency);
  let slot;
  let poolKeys;
  if (kind === 'weapons') {
    if (Math.random() < 0.65) {
      slot = 'weapon';
      poolKeys = Object.keys(WEAPONS);
    } else {
      slot = 'subweapon';
      poolKeys = Object.keys(SUB_WEAPONS);
    }
  } else {
    slot = ARMOR_KEYS[Math.floor(Math.random() * ARMOR_KEYS.length)];
    poolKeys = Object.keys(ARMORS).filter((k) => ARMORS[k].slot === slot);
  }
  const templateId = poolKeys[Math.floor(Math.random() * poolKeys.length)];

  const item = {
    uid: makeUid(),
    slot,
    templateId,
    rarity,
    level: 1
  };
  save.inventory.push(item);
  saveGame(save);
  return { ok: true, item };
}

export function equipItem(save, uid) {
  const item = save.inventory.find((i) => i.uid === uid);
  if (!item) return false;
  if (item.slot === 'weapon') save.equippedWeaponUid = item.uid;
  else if (item.slot === 'subweapon') save.equippedSubWeaponUid = item.uid;
  else {
    save.equippedArmor = save.equippedArmor || emptyArmor();
    save.equippedArmor[item.slot] = item.uid;
  }
  saveGame(save);
  return true;
}

/** Equips the highest-power item in every slot. Returns how many slots changed. */
export function equipBest(save) {
  const slots = ['weapon', 'subweapon', ...ARMOR_KEYS];
  let changed = 0;
  for (const slot of slots) {
    let best = null;
    let bestPow = -1;
    for (const it of save.inventory) {
      if (it.slot !== slot || !getItemTemplate(it)) continue;
      const pow = computeItemStats(it).power;
      if (pow > bestPow) { best = it; bestPow = pow; }
    }
    if (!best) continue;
    const cur = getEquippedInSlot(save, slot);
    if (cur && cur.uid === best.uid) continue;
    if (cur && computeItemStats(cur).power >= bestPow) continue;
    if (slot === 'weapon') save.equippedWeaponUid = best.uid;
    else if (slot === 'subweapon') save.equippedSubWeaponUid = best.uid;
    else {
      save.equippedArmor = save.equippedArmor || emptyArmor();
      save.equippedArmor[slot] = best.uid;
    }
    changed++;
  }
  if (changed) saveGame(save);
  return changed;
}

/** Armor slots can be emptied (weapons always stay equipped). */
export function unequipSlot(save, slot) {
  if (!isArmorSlot(slot) || !save.equippedArmor) return false;
  save.equippedArmor[slot] = null;
  saveGame(save);
  return true;
}

export function recycleItem(save, uid) {
  if (isEquipped(save, uid)) {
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
  // Recycles unequipped, never-upgraded items whose rarity is below the equipped item
  // of the same slot. Same-or-higher rarity is kept: it is fodder for merging.
  const eqRank = {};
  for (const slot of ALL_SLOTS) {
    const eq = getEquippedInSlot(save, slot);
    eqRank[slot] = eq ? RARITY_ORDER.indexOf(eq.rarity) : -1;
  }
  let count = 0;
  let totalGold = 0;
  let totalCrystals = 0;
  save.inventory = save.inventory.filter((item) => {
    if (isEquipped(save, item.uid)) return true;
    if ((item.level || 1) > 1) return true;
    if (RARITY_ORDER.indexOf(item.rarity) >= eqRank[item.slot]) return true;
    const rar = RARITIES[item.rarity] || RARITIES.common;
    count += 1;
    totalGold += rar.recycleGold;
    totalCrystals += rar.recycleCrystals;
    return false;
  });
  if (count > 0) {
    save.gold += totalGold;
    save.crystals += totalCrystals;
    saveGame(save);
  }
  return { count, gold: totalGold, crystals: totalCrystals };
}

// ---------------------------------------------------------------------------
// Item level (forge upgrade)
// ---------------------------------------------------------------------------
export function getMaxLevel(item) {
  return (RARITIES[item.rarity] || RARITIES.common).maxLevel || 5;
}

export function getItemLevelCost(item) {
  const lv = item.level || 1;
  const rank = Math.max(0, RARITY_ORDER.indexOf(item.rarity));
  return Math.round(ITEM_LEVEL_COST.base * Math.pow(ITEM_LEVEL_COST.scale, lv - 1) * (1 + rank * 0.6));
}

export function upgradeItemLevel(save, uid) {
  const item = save.inventory.find((i) => i.uid === uid);
  if (!item) return { ok: false, reason: 'missing' };
  const lv = item.level || 1;
  if (lv >= getMaxLevel(item)) return { ok: false, reason: 'max' };
  const cost = getItemLevelCost(item);
  if (save.gold < cost) return { ok: false, reason: 'gold' };
  save.gold -= cost;
  item.level = lv + 1;
  saveGame(save);
  return { ok: true, level: item.level, cost };
}

// ---------------------------------------------------------------------------
// Merge: 3 items of the same slot + rarity -> 1 item of the next rarity.
// The chosen base keeps its weapon type; the best level of the three carries over.
// ---------------------------------------------------------------------------
export function getNextRarity(rarity) {
  const i = RARITY_ORDER.indexOf(rarity);
  return i >= 0 && i < RARITY_ORDER.length - 1 ? RARITY_ORDER[i + 1] : null;
}

export function getMergeCost(rarity) {
  return MERGE_COST[rarity] || 0;
}

/** The 2 items that would be consumed together with `baseUid` (or null if not enough). */
export function findMergePartners(save, baseUid) {
  const base = save.inventory.find((i) => i.uid === baseUid);
  if (!base || !getNextRarity(base.rarity)) return null;
  const isEq = (i) => isEquipped(save, i.uid);
  const pool = save.inventory
    .filter((i) => i.uid !== base.uid && i.slot === base.slot && i.rarity === base.rarity)
    .sort((a, b) =>
      (isEq(a) - isEq(b)) ||
      ((a.templateId !== base.templateId) - (b.templateId !== base.templateId)) ||
      ((a.level || 1) - (b.level || 1))
    );
  return pool.length >= 2 ? pool.slice(0, 2) : null;
}

export function mergeItems(save, baseUid) {
  const base = save.inventory.find((i) => i.uid === baseUid);
  if (!base) return { ok: false, reason: 'missing' };
  const next = getNextRarity(base.rarity);
  if (!next) return { ok: false, reason: 'max' };
  const partners = findMergePartners(save, baseUid);
  if (!partners) return { ok: false, reason: 'count' };
  const cost = getMergeCost(base.rarity);
  if (save.gold < cost) return { ok: false, reason: 'gold' };

  const used = [base, ...partners];
  const usedUids = new Set(used.map((i) => i.uid));
  const wasEquipped = used.some((i) => isEquipped(save, i.uid));
  const item = {
    uid: makeUid(),
    slot: base.slot,
    templateId: base.templateId,
    rarity: next,
    level: 1
  };
  item.level = Math.min(getMaxLevel(item), Math.max(...used.map((i) => i.level || 1)));

  save.gold -= cost;
  save.inventory = save.inventory.filter((i) => !usedUids.has(i.uid));
  save.inventory.push(item);
  if (wasEquipped) {
    if (item.slot === 'weapon') save.equippedWeaponUid = item.uid;
    else if (item.slot === 'subweapon') save.equippedSubWeaponUid = item.uid;
    else save.equippedArmor[item.slot] = item.uid;
  }
  saveGame(save);
  return { ok: true, item, cost, equipped: wasEquipped };
}

/**
 * Forja automática: funde tudo o que der, da raridade mais baixa para a mais alta
 * (fusões novas podem liberar outras na raridade seguinte). Para quando acaba o ouro.
 */
export function autoMergeAll(save) {
  const results = [];
  let spent = 0;
  let blockedByGold = false;
  const isEq = (i) => isEquipped(save, i.uid);

  for (let guard = 0; guard < 200; guard++) {
    let merged = false;
    for (const rarity of RARITY_ORDER) {
      if (!getNextRarity(rarity)) continue;
      for (const slot of ALL_SLOTS) {
        const group = save.inventory.filter((i) => i.slot === slot && i.rarity === rarity);
        if (group.length < 3) continue;
        if (save.gold < getMergeCost(rarity)) {
          blockedByGold = true;
          continue;
        }
        // Base: o item equipado; senão o tipo com mais cópias, e o de maior nível.
        const counts = {};
        for (const i of group) counts[i.templateId] = (counts[i.templateId] || 0) + 1;
        const base = [...group].sort((a, b) =>
          (isEq(b) - isEq(a)) ||
          (counts[b.templateId] - counts[a.templateId]) ||
          ((b.level || 1) - (a.level || 1))
        )[0];
        const res = mergeItems(save, base.uid);
        if (res.ok) {
          results.push(res.item);
          spent += res.cost;
          merged = true;
          break;
        }
      }
      if (merged) break;
    }
    if (!merged) break;
  }
  return { count: results.length, spent, items: results, blockedByGold };
}
