import {
  RARITIES,
  RARITY_ORDER,
  BONFIRE_UPGRADES,
  CHEST_COSTS,
  CHAPTERS,
  RUN_BUFFS,
  ARMOR_SLOTS
} from './data.js';
import {
  computeItemStats,
  computeHeroStats,
  computePowerScore,
  getEquippedWeapon,
  getEquippedSubWeapon,
  getItemTemplate,
  getUpgradeCost,
  upgradeBonfire,
  rollChest,
  equipItem,
  equipBest,
  recycleItem,
  recycleWeakItems,
  autoMergeAll,
  saveGame,
  getMaxLevel,
  getItemLevelCost,
  upgradeItemLevel,
  getNextRarity,
  getMergeCost,
  findMergePartners,
  mergeItems,
  isEquipped,
  isArmorSlot,
  getEquippedInSlot,
  unequipSlot,
  getSetProgress,
  ARMOR_KEYS
} from './storage.js';
import { audio } from './audio.js';
import { HERO_THEMES, renderHeroSheetPortrait } from './pixelHero.js';

// Weapon icon as an image, with the emoji as fallback if it fails to load
function weaponIcon(tpl, cls = '') {
  if (!tpl.img) return tpl.icon;
  const fb = String(tpl.icon).replace(/"/g, '&quot;');
  return `<img class="wico ${cls}" src="${tpl.img}" alt="" draggable="false" onerror="this.replaceWith(document.createTextNode('${fb}'))">`;
}

const DASH_CIRC = 175.93;

function levelTag(item) {
  return `<span class="lvl-tag">Nv ${item.level || 1}</span>`;
}

function slotName(slot) {
  if (slot === 'weapon') return 'Arma Principal';
  if (slot === 'subweapon') return 'Sub-Arma';
  return ARMOR_SLOTS.find((a) => a.key === slot)?.name || slot;
}

const ARMOR_STAT_DEFS = [
  { k: 'hp', ico: '❤', label: 'Vida', fmt: (v) => `+${v}` },
  { k: 'armor', ico: '🛡', label: 'Defesa (menos dano)', fmt: (v) => `${v}%` },
  { k: 'speed', ico: '🥾', label: 'Velocidade', fmt: (v) => `+${v}%` },
  { k: 'crit', ico: '💥', label: 'Crítico', fmt: (v) => `+${v}%` },
  { k: 'atk', ico: '⚔', label: 'Ataque', fmt: (v) => `+${v}` }
];

/** One-line stats of an item (weapons: damage/DPS, armor: its bonuses). */
function itemStatLine(st, short = false) {
  if (st.armorItem) {
    return ARMOR_STAT_DEFS.filter((d) => st[d.k]).map((d) => `${d.ico} ${d.fmt(st[d.k])}`).join(' • ');
  }
  return short
    ? `ATQ ${st.damage} • DPS ${st.dps}`
    : `Dano <strong>${st.damage}</strong> • DPS <strong>${st.dps}</strong>`;
}

/** Compare rows for armor: current -> other (with colored delta). */
function armorCompareRows(st, other, arrow = false) {
  return ARMOR_STAT_DEFS.filter((d) => st[d.k] || (other && other[d.k])).map((d) => {
    const v = st[d.k] || 0;
    if (!other) return `<div class="compare-row"><span>${d.ico} ${d.label}</span><strong>${d.fmt(v)}</strong></div>`;
    const o = other[d.k] || 0;
    if (arrow) {
      return `<div class="compare-row"><span>${d.ico} ${d.label}</span><strong>${d.fmt(v)}${o !== v ? ` → <span class="stat-up">${d.fmt(o)}</span>` : ''}</strong></div>`;
    }
    const diff = Math.round((v - o) * 10) / 10;
    const dTxt = diff > 0 ? `<span class="stat-up">+${diff}</span>` : diff < 0 ? `<span class="stat-down">${diff}</span>` : `<span style="color:#9ca3af">0</span>`;
    return `<div class="compare-row"><span>${d.ico} ${d.label}</span><strong>${d.fmt(v)} (${dTxt})</strong></div>`;
  }).join('');
}


function formatClock(sec) {
  const t = Math.max(0, Math.ceil(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export class UIController {
  constructor(save, actions) {
    this.save = save;
    this.actions = actions; // { onStartRun, onResume, onRestartRun, onQuitToCamp, onPickBuff, onDash, onToggleMute, onPauseRequest }
    this.invFilter = 'weapon';
    this.activeTab = 'play';
    this.activeBuffChoices = [];
    this._lastBuffSig = '';
    this._bannerTimeout = null;
    this._toastTimeout = null;

    this.$ = {
      hud: document.getElementById('hud'),
      hudXpFill: document.getElementById('hud-xp-fill'),
      hudLevel: document.getElementById('hud-level'),
      hudChapter: document.getElementById('hud-chapter'),
      hudWave: document.getElementById('hud-wave'),
      hudGold: document.getElementById('hud-gold'),
      hudKills: document.getElementById('hud-kills'),
      hudBuffs: document.getElementById('hud-buffs'),
      bossHud: document.getElementById('boss-hud'),
      bossName: document.getElementById('boss-name'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      runBanner: document.getElementById('run-banner'),
      btnDash: document.getElementById('btn-dash'),
      dashRingFg: document.getElementById('dash-ring-fg'),
      btnHudMusic: document.getElementById('btn-hud-music'),
      btnHudMute: document.getElementById('btn-hud-mute'),
      btnHudPause: document.getElementById('btn-hud-pause'),

      campOverlay: document.getElementById('camp-overlay'),
      campPower: document.getElementById('camp-power-badge'),
      campGold: document.getElementById('camp-gold'),
      campCrystals: document.getElementById('camp-crystals'),
      btnCampMusic: document.getElementById('btn-camp-music'),
      btnCampMute: document.getElementById('btn-camp-mute'),
      campEquippedSummary: document.getElementById('camp-equipped-summary'),
      btnEquipBest: document.getElementById('btn-equip-best'),
      sheetSets: document.getElementById('sheet-sets'),

      btnChapPrev: document.getElementById('btn-chap-prev'),
      btnChapNext: document.getElementById('btn-chap-next'),
      chapKicker: document.getElementById('chap-kicker'),
      chapTitle: document.getElementById('chap-title'),
      chapDesc: document.getElementById('chap-desc'),
      chapMeta: document.getElementById('chap-meta'),
      btnStartRun: document.getElementById('btn-start-run'),

      bonfireList: document.getElementById('bonfire-list'),
      heroSheetCanvas: document.getElementById('hero-sheet-canvas'),
      sheetLevelTag: document.getElementById('sheet-level-tag'),
      sheetClassTitle: document.getElementById('sheet-class-title'),
      sheetHeroName: document.getElementById('sheet-hero-name'),
      sheetPowerVal: document.getElementById('sheet-power-val'),
      sheetThemePicker: document.getElementById('sheet-theme-picker'),
      sheetAttrs: document.getElementById('sheet-attrs'),
      dollLeft: document.getElementById('doll-left'),
      dollRight: document.getElementById('doll-right'),
      sheetCareer: document.getElementById('sheet-career'),
      btnResetSave: document.getElementById('btn-reset-save'),
      chestBtns: Array.from(document.querySelectorAll('[data-chest]')),
      chestCosts: Array.from(document.querySelectorAll('[data-cost]')),
      btnRecycleDupes: document.getElementById('btn-recycle-dupes'),
      btnAutoForge: document.getElementById('btn-auto-forge'),
      forgeBoxSub: document.getElementById('forge-box-sub'),
      inventoryList: document.getElementById('inventory-list'),

      levelupModal: document.getElementById('levelup-modal'),
      levelupChoices: document.getElementById('levelup-choices'),
      chestModal: document.getElementById('chest-modal'),
      chestRevealContent: document.getElementById('chest-reveal-content'),
      pauseModal: document.getElementById('pause-modal'),
      pauseStats: document.getElementById('pause-stats'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartRun: document.getElementById('btn-restart-run'),
      btnQuitCamp: document.getElementById('btn-quit-camp'),

      resultModal: document.getElementById('result-modal'),
      resultKicker: document.getElementById('result-kicker'),
      resultTitle: document.getElementById('result-title'),
      resultSub: document.getElementById('result-sub'),
      resultStats: document.getElementById('result-stats'),
      btnResultAgain: document.getElementById('btn-result-again'),
      btnResultCamp: document.getElementById('btn-result-camp'),

      toast: document.getElementById('toast')
    };

    this._bindEvents();
    this.syncMuteButtons();
    this.renderCamp();
  }

  _bindEvents() {
    // Camp navigation tabs
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        this.switchTab(btn.dataset.tab);
      });
    });

    // Inventory filter tabs
    document.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.invFilter = btn.dataset.filter;
        document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderInventory();
      });
    });

    // Chapter arrows
    this.$.btnChapPrev.addEventListener('click', () => {
      audio.playClick();
      this.save.selectedChapter = Math.max(1, this.save.selectedChapter - 1);
      saveGame(this.save);
      this.renderChapterCard();
    });
    this.$.btnChapNext.addEventListener('click', () => {
      audio.playClick();
      this.save.selectedChapter = Math.min(CHAPTERS.length, this.save.selectedChapter + 1);
      saveGame(this.save);
      this.renderChapterCard();
    });

    this.$.btnStartRun.addEventListener('click', () => {
      audio.unlock();
      audio.playClick();
      this.actions.onStartRun(this.save.selectedChapter);
    });

    // Hero sheet name edit
    this.$.sheetHeroName.addEventListener('input', () => {
      const cleaned = this.$.sheetHeroName.value.trim();
      this.save.heroName = cleaned || 'Kael';
      saveGame(this.save);
    });

    // Chests & recycle
    this.$.chestBtns.forEach((btn) =>
      btn.addEventListener('click', () => this._handleChestOpen(btn.dataset.chest, btn.dataset.cur))
    );
    this.$.btnRecycleDupes.addEventListener('click', () => {
      const res = recycleWeakItems(this.save);
      if (res.count === 0) {
        this.showToast('Nenhum item fraco ou repetido para reciclar.');
        return;
      }
      audio.playGold();
      this.showToast(`Reciclados ${res.count} itens: +${res.gold} Ouro, +${res.crystals} Cristais!`);
      this.renderCamp();
    });

    this.$.btnAutoForge.addEventListener('click', () => {
      const res = autoMergeAll(this.save);
      if (res.count === 0) {
        audio.playClick();
        this.showToast(res.blockedByGold
          ? 'Ouro insuficiente para forjar.'
          : 'Nada para forjar: junte 3 itens da mesma raridade.');
        return;
      }
      audio.playGold();
      const best = [...res.items].sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity))[0];
      this.showToast(`Forjados ${res.count} itens (-${res.spent} Ouro)${res.blockedByGold ? ' • faltou ouro para o resto' : ''}`);
      this.renderCamp();
      this.showChestReveal(best);
    });

    // HUD buttons
    this.$.btnDash.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      this.actions.onDash();
    });

    const toggleMute = () => {
      audio.unlock();
      this.actions.onToggleMute();
    };
    this.$.btnCampMute.addEventListener('click', toggleMute);
    this.$.btnHudMute.addEventListener('click', toggleMute);

    const toggleMusic = () => {
      audio.unlock();
      this.actions.onToggleMusic();
    };
    this.$.btnCampMusic.addEventListener('click', toggleMusic);
    this.$.btnHudMusic.addEventListener('click', toggleMusic);

    // 2-tap confirm reset save button in Hero Sheet
    this._resetArmed = false;
    this._resetTimer = null;
    this.$.btnResetSave.addEventListener('click', () => {
      audio.unlock();
      audio.playClick();
      if (!this._resetArmed) {
        this._resetArmed = true;
        this.$.btnResetSave.textContent = '⚠ Toque de novo para confirmar';
        clearTimeout(this._resetTimer);
        this._resetTimer = setTimeout(() => {
          this._resetArmed = false;
          this.$.btnResetSave.textContent = '↻ Recomeçar do Zero';
        }, 3500);
        return;
      }
      this._resetArmed = false;
      clearTimeout(this._resetTimer);
      this.$.btnResetSave.textContent = '↻ Recomeçar do Zero';
      this.actions.onResetSave();
    });

    this.$.btnHudPause.addEventListener('click', () => {
      audio.playClick();
      this.actions.onPauseRequest();
    });

    // Pause modal actions
    this.$.btnResume.addEventListener('click', () => {
      audio.playClick();
      this.hidePause();
      this.actions.onResume();
    });
    this.$.btnRestartRun.addEventListener('click', () => {
      audio.playClick();
      this.hidePause();
      this.actions.onRestartRun();
    });
    this.$.btnQuitCamp.addEventListener('click', () => {
      audio.playClick();
      this.hidePause();
      this.actions.onQuitToCamp();
    });

    // Result modal actions
    this.$.btnResultAgain.addEventListener('click', () => {
      audio.playClick();
      this.hideResult();
      this.actions.onRestartRun();
    });
    this.$.btnResultCamp.addEventListener('click', () => {
      audio.playClick();
      this.hideResult();
      this.actions.onQuitToCamp();
    });

    // Keyboard shortcuts for level-up (1/2/3), mute (M), pause (Escape/P)
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (!this.$.levelupModal.classList.contains('hidden')) {
        if (k === '1' || k === '2' || k === '3') {
          const idx = Number(k) - 1;
          const choice = this.activeBuffChoices[idx];
          if (choice) {
            audio.playClick();
            this.hideLevelUp();
            this.actions.onPickBuff(choice);
          }
        }
        return;
      }
      if (k === 'm') {
        this.actions.onToggleMute();
      } else if (k === 'escape' || k === 'p') {
        if (!this.$.hud.classList.contains('hidden') && this.$.resultModal.classList.contains('hidden')) {
          if (this.$.pauseModal.classList.contains('hidden')) {
            this.actions.onPauseRequest();
          } else {
            this.hidePause();
            this.actions.onResume();
          }
        }
      }
    });
  }

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.camp-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
    this.renderCamp();
  }

  syncMuteButtons() {
    const icon = this.save.muted ? '🔇' : '🔊';
    this.$.btnCampMute.textContent = icon;
    this.$.btnHudMute.textContent = icon;
    const musicOff = this.save.muted || this.save.musicMuted;
    this.$.btnCampMusic.style.opacity = musicOff ? '0.45' : '1';
    this.$.btnHudMusic.style.opacity = musicOff ? '0.45' : '1';
  }

  showCamp() {
    this.$.hud.classList.add('hidden');
    this.$.levelupModal.classList.add('hidden');
    this.$.pauseModal.classList.add('hidden');
    this.$.resultModal.classList.add('hidden');
    this.$.campOverlay.classList.remove('hidden');
    this.renderCamp();
  }

  showHud() {
    this.$.campOverlay.classList.add('hidden');
    this.$.chestModal.classList.add('hidden');
    this.$.resultModal.classList.add('hidden');
    this.$.pauseModal.classList.add('hidden');
    this.$.hud.classList.remove('hidden');
    this._lastBuffSig = '';
    this.$.hudBuffs.innerHTML = '';
  }

  renderCamp() {
    this.$.campGold.textContent = this.save.gold;
    this.$.campCrystals.textContent = this.save.crystals;
    this.$.campPower.textContent = `Poder: ${computePowerScore(this.save)}`;
    this.$.chestCosts.forEach((el) => {
      const [kind, cur] = el.dataset.cost.split('-');
      el.textContent = CHEST_COSTS[kind][cur];
    });
    this.$.chestBtns.forEach((btn) => {
      const cost = CHEST_COSTS[btn.dataset.chest][btn.dataset.cur];
      btn.disabled = btn.dataset.cur === 'gold' ? this.save.gold < cost : this.save.crystals < cost;
    });

    this.renderEquippedSummary();
    this.renderChapterCard();
    this.renderHeroSheet();
    this.renderBonfire();
    this.renderInventory();
  }

  renderHeroSheet() {
    const hs = computeHeroStats(this.save);
    const theme = HERO_THEMES[hs.heroTheme] || HERO_THEMES.ember;
    const power = computePowerScore(this.save);

    this.$.sheetLevelTag.textContent = `NV ${hs.heroLevel}`;
    this.$.sheetClassTitle.textContent = theme.title;
    if (document.activeElement !== this.$.sheetHeroName) {
      this.$.sheetHeroName.value = hs.heroName;
    }
    this.$.sheetPowerVal.textContent = power;

    // Armor/Cape palette selector
    this.$.sheetThemePicker.innerHTML = Object.values(HERO_THEMES)
      .map(
        (t) => `
      <button class="theme-swatch ${t.id === hs.heroTheme ? 'active' : ''}" data-theme="${t.id}" type="button"
        title="${t.title}"
        style="background:linear-gradient(135deg, ${t.cape} 0%, ${t.armor} 60%, ${t.trim} 100%)"></button>
    `
      )
      .join('');

    this.$.sheetThemePicker.querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.save.heroTheme = btn.dataset.theme;
        saveGame(this.save);
        this.renderHeroSheet();
      });
    });

    // Combat Attributes Grid
    const attrs = [
      { ico: '⚔️', label: 'Ataque', val: `${hs.weaponDamage}` },
      { ico: '❤️', label: 'Vida Máx.', val: `${hs.maxHp}` },
      { ico: '💥', label: 'Crítico', val: `${Math.round(hs.critChance * 100)}% (x${hs.critMult.toFixed(2)})` },
      { ico: '⚡', label: 'DPS Base', val: `${hs.dps}/s` },
      { ico: '🥾', label: 'Veloc / Dash', val: `${hs.moveSpeed} • ${hs.dashCooldown.toFixed(1)}s` },
      { ico: '🧲', label: 'Imã', val: `${hs.magnetRadius}px` }
    ];
    this.$.sheetAttrs.innerHTML = attrs
      .map(
        (a) => `
      <div class="sheet-stat-box">
        <span class="sheet-stat-ico">${a.ico}</span>
        <div>
          <div class="sheet-stat-label">${a.label}</div>
          <div class="sheet-stat-val">${a.val}</div>
        </div>
      </div>
    `
      )
      .join('');

    // Paperdoll: armor slots on the left (head to feet), weapons on the right
    const renderSlot = (slot, side) => {
      const item = getEquippedInSlot(this.save, slot);
      const def = ARMOR_SLOTS.find((x) => x.key === slot);
      if (!item) {
        return `
          <button class="doll-slot empty ${side}" data-slot="${slot}" type="button">
            <div class="doll-slot-ico">${def ? def.icon : '➕'}</div>
            <div class="doll-slot-text">
              <span class="doll-slot-label">${slotName(slot)}</span>
              <span class="doll-slot-name" style="color:#8a7f78">Vazio</span>
            </div>
          </button>`;
      }
      const tpl = getItemTemplate(item);
      const rar = RARITIES[item.rarity] || RARITIES.common;
      const st = computeItemStats(item);
      return `
        <button class="doll-slot ${side}" data-slot="${slot}" type="button"
          style="border-color:${rar.color}aa;box-shadow:inset 0 0 14px ${rar.glow}">
          <div class="doll-slot-ico">${weaponIcon(tpl, 'wico-sm')}</div>
          <div class="doll-slot-text">
            <span class="doll-slot-label">${slotName(slot)} • Nv ${item.level || 1}</span>
            <span class="doll-slot-name" style="color:${rar.color}">${tpl.name}</span>
            <span class="doll-slot-sub">${itemStatLine(st, true)}</span>
          </div>
        </button>`;
    };
    this.$.dollLeft.innerHTML = ARMOR_KEYS.map((k) => renderSlot(k, 'left')).join('');
    this.$.dollRight.innerHTML = renderSlot('weapon', 'right') + renderSlot('subweapon', 'right');
    [this.$.dollLeft, this.$.dollRight].forEach((col) =>
      col.querySelectorAll('[data-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playClick();
          this.showSlotPicker(btn.dataset.slot);
        });
      })
    );

    // Sets de armadura: progresso e bônus
    this.$.sheetSets.innerHTML = getSetProgress(hs.armorItems)
      .map(
        ({ set, count, total, complete }) => `
      <div class="set-row ${complete ? 'active' : ''}" style="--set-color:${set.color}">
        <div class="set-head">
          <span class="set-name">${set.name}</span>
          <span class="set-count">${count}/${total}${complete ? ' ✔ ATIVO' : ''}</span>
        </div>
        <div class="set-desc">Set completo: ${set.desc}</div>
      </div>`
      )
      .join('');

    if (this.$.btnEquipBest && !this.$.btnEquipBest.dataset.bound) {
      this.$.btnEquipBest.dataset.bound = '1';
      this.$.btnEquipBest.addEventListener('click', () => {
        audio.playClick();
        const n = equipBest(this.save);
        this.showToast(n ? `Equipado o melhor (${n} ${n === 1 ? 'troca' : 'trocas'})!` : 'Já está com o melhor equipado.');
        this.renderHeroSheet();
        this.renderInventory?.();
      });
    }

    // Career Chronicles
    const c = this.save.career || {};
    this.$.sheetCareer.innerHTML = `
      <div class="career-tile"><div class="career-num">${c.kills || 0}</div><div class="career-lbl">Abates</div></div>
      <div class="career-tile"><div class="career-num">${c.bossesDefeated || 0}</div><div class="career-lbl">Chefes</div></div>
      <div class="career-tile"><div class="career-num">${c.runs || 0}</div><div class="career-lbl">Partidas</div></div>
    `;
  }

  tickHeroPortrait(time) {
    if (this.activeTab !== 'hero' || this.$.campOverlay.classList.contains('hidden')) return;
    const hs = computeHeroStats(this.save);
    const rar = RARITIES[hs.weaponItem.rarity] || RARITIES.common;
    renderHeroSheetPortrait(this.$.heroSheetCanvas, time, {
      themeId: hs.heroTheme,
      weaponStyle: hs.weaponTemplate.style,
      weaponColor: rar.color
    });
  }

  renderEquippedSummary() {
    const w = getEquippedWeapon(this.save);
    const s = getEquippedSubWeapon(this.save);
    const renderChip = (item, label) => {
      const tpl = getItemTemplate(item);
      const rar = RARITIES[item.rarity] || RARITIES.common;
      const stats = computeItemStats(item);
      return `
        <div class="equip-chip" style="border-color:${rar.color}66">
          <div class="equip-chip-ico">${weaponIcon(tpl)}</div>
          <div style="min-width:0">
            <div class="equip-chip-label">${label} • <span style="color:${rar.color}">${rar.name}</span></div>
            <div class="equip-chip-name">${tpl.name} ${levelTag(item)} <span style="color:#fbbf24;font-size:11px">(${stats.damage} ATQ)</span></div>
          </div>
        </div>
      `;
    };
    this.$.campEquippedSummary.innerHTML = renderChip(w, 'Arma') + renderChip(s, 'Sub');
  }

  renderChapterCard() {
    const chap = CHAPTERS.find((c) => c.id === this.save.selectedChapter) || CHAPTERS[0];
    const unlocked = chap.id <= this.save.unlockedChapter;
    const cleared = this.save.clearedChapters.includes(chap.id);
    const power = computePowerScore(this.save);

    this.$.chapKicker.textContent = `CAPÍTULO ${chap.id} DE ${CHAPTERS.length}`;
    this.$.chapTitle.textContent = chap.name;
    this.$.chapDesc.textContent = chap.desc;
    this.$.btnChapPrev.disabled = chap.id <= 1;
    this.$.btnChapNext.disabled = chap.id >= CHAPTERS.length;

    const tags = [
      `<span class="meta-tag">🗺 ${chap.mapLabel || 'Arena'}</span>`,
      `<span class="meta-tag">⏳ Sobreviva ${formatClock(chap.surviveTime || 180)}</span>`,
      `<span class="meta-tag">👑 Chefe: ${chap.boss.name}</span>`,
      `<span class="meta-tag">⚔ Rec: ${chap.recommendedPower}${power >= chap.recommendedPower ? ' ✓' : ''}</span>`,
      `<span class="meta-tag">● +${chap.clearBonusGold} Ouro</span>`
    ];
    if (cleared) tags.push(`<span class="meta-tag cleared">✓ Concluído</span>`);
    if (!unlocked) tags.push(`<span class="meta-tag locked">🔒 Vença o Cap. ${chap.id - 1}</span>`);
    this.$.chapMeta.innerHTML = tags.join('');

    this.$.btnStartRun.disabled = !unlocked;
    this.$.btnStartRun.querySelector('span:last-child').textContent = unlocked
      ? '⚔ ENTRAR NA MASMORRA'
      : `🔒 CAPÍTULO BLOQUEADO`;
  }

  renderBonfire() {
    const heroStats = computeHeroStats(this.save);
    const html = BONFIRE_UPGRADES.map((def) => {
      const lv = this.save.upgrades[def.key] || 0;
      const isMax = lv >= def.maxLevel;
      const cost = getUpgradeCost(def, lv);
      const canBuy = !isMax && this.save.gold >= cost;

      let currentText = '';
      if (def.key === 'attack') currentText = `${heroStats.weaponDamage} ATQ`;
      else if (def.key === 'maxHp') currentText = `${heroStats.maxHp} HP`;
      else if (def.key === 'critChance') currentText = `${Math.round(heroStats.critChance * 100)}% Crit`;
      else currentText = `${heroStats.magnetRadius}px`;

      return `
        <div class="upgrade-card">
          <div class="upgrade-ico">${def.icon}</div>
          <div class="upgrade-body">
            <div class="upgrade-top">
              <span class="upgrade-name">${def.name}</span>
              <span class="upgrade-lv">NV ${lv}/${def.maxLevel}</span>
            </div>
            <div class="upgrade-stat">
              ${def.statLabel}: <strong>${currentText}</strong>
              ${isMax ? '' : ` <span class="delta">(+${def.perLevel}${def.unit})</span>`}
            </div>
          </div>
          <button class="upgrade-buy-btn" data-upg="${def.key}" type="button" ${canBuy ? '' : 'disabled'}>
            ${isMax ? 'MÁX' : `● ${cost}`}
          </button>
        </div>
      `;
    }).join('');

    this.$.bonfireList.innerHTML = html;
    this.$.bonfireList.querySelectorAll('[data-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = upgradeBonfire(this.save, btn.dataset.upg);
        if (res.ok) {
          audio.playLevelUp();
          this.showToast(`Fogueira aprimorada! Nível ${res.level}`);
          this.renderCamp();
        }
      });
    });
  }

  renderInventory() {
    // Forge box: how many fusions are possible right now
    let ready = 0;
    for (const slot of ['weapon', 'subweapon', ...ARMOR_KEYS]) {
      for (const r of RARITY_ORDER.slice(0, -1)) {
        const n = this.save.inventory.filter((i) => i.slot === slot && i.rarity === r).length;
        ready += Math.floor(n / 3);
      }
    }
    this.$.forgeBoxSub.textContent = ready > 0
      ? `${ready} fusão${ready > 1 ? 'ões' : ''} pronta${ready > 1 ? 's' : ''}! 3 itens da mesma raridade viram 1 da seguinte.`
      : 'Funda 3 itens da mesma raridade em 1 da raridade seguinte.';
    this.$.btnAutoForge.classList.toggle('ready', ready > 0);
    const armorView = this.invFilter === 'armor';
    const eqStatsFor = {};
    for (const slot of ['weapon', 'subweapon', ...ARMOR_KEYS]) {
      const eqItem = getEquippedInSlot(this.save, slot);
      eqStatsFor[slot] = eqItem ? computeItemStats(eqItem) : null;
    }
    const slotOrder = (i) => ARMOR_KEYS.indexOf(i.slot);

    const items = this.save.inventory
      .filter((i) => (armorView ? isArmorSlot(i.slot) : i.slot === this.invFilter) && getItemTemplate(i))
      .sort((a, b) => {
        if (armorView && slotOrder(a) !== slotOrder(b)) return slotOrder(a) - slotOrder(b);
        const eqDiff = isEquipped(this.save, b.uid) - isEquipped(this.save, a.uid);
        if (eqDiff !== 0) return eqDiff;
        const rDiff = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
        if (rDiff !== 0) return rDiff;
        return computeItemStats(b).power - computeItemStats(a).power;
      });

    this.$.inventoryList.innerHTML = items.map((item) => {
      const tpl = getItemTemplate(item);
      const rar = RARITIES[item.rarity] || RARITIES.common;
      const st = computeItemStats(item);
      const isEq = isEquipped(this.save, item.uid);
      const eqStats = eqStatsFor[item.slot];
      let deltaHtml = '';
      if (!isEq && st.armorItem) {
        const diff = st.power - (eqStats ? eqStats.power : 0);
        if (diff > 0) deltaHtml = ` <span class="stat-up">(+${diff} poder)</span>`;
        else if (diff < 0) deltaHtml = ` <span class="stat-down">(${diff} poder)</span>`;
      } else if (!isEq && eqStats) {
        const diff = st.dps - eqStats.dps;
        if (diff > 0) deltaHtml = ` <span class="stat-up">(+${diff} DPS)</span>`;
        else if (diff < 0) deltaHtml = ` <span class="stat-down">(${diff} DPS)</span>`;
      }

      const canMerge = !!findMergePartners(this.save, item.uid);
      return `
        <div class="inv-item ${isEq ? 'equipped' : ''}" data-detail="${item.uid}" style="border-left-color:${rar.color}">
          <div class="inv-ico" style="box-shadow:inset 0 0 12px ${rar.glow}">${weaponIcon(tpl)}</div>
          <div class="inv-info">
            <div class="inv-title-row">
              <span class="inv-name">${tpl.name}</span>
              ${levelTag(item)}
              <span class="rarity-tag" style="color:${rar.color};border:1px solid ${rar.color}55">${rar.name}</span>
              ${armorView ? `<span class="rarity-tag" style="color:#b0a39a;border:1px solid #b0a39a55">${slotName(item.slot)}</span>` : ''}
            </div>
            <div class="inv-stats">
              ${itemStatLine(st)}${deltaHtml}
            </div>
            ${canMerge ? `<div class="inv-merge-hint">⚒ Pode fundir em ${RARITIES[getNextRarity(item.rarity)].name}</div>` : ''}
          </div>
          <div class="inv-actions">
            ${isEq
              ? `<span class="btn-mini equipped-badge">Equipado</span>`
              : `<button class="btn-mini equip" data-equip="${item.uid}" type="button">Equipar</button>`
            }
            <button class="btn-mini forge" data-detail-btn="${item.uid}" type="button" title="Melhorar / Fundir">⚒</button>
          </div>
        </div>
      `;
    }).join('');

    this.$.inventoryList.querySelectorAll('[data-detail]').forEach((row) => {
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-equip]')) return;
        audio.playClick();
        this.showItemDetail(row.dataset.detail);
      });
    });

    this.$.inventoryList.querySelectorAll('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        equipItem(this.save, btn.dataset.equip);
        this.showToast('Item equipado!');
        this.renderCamp();
      });
    });

  }

  /** Tapping a paperdoll slot: list every item for that slot to equip. */
  showSlotPicker(slot) {
    const eq = getEquippedInSlot(this.save, slot);
    const eqPower = eq ? computeItemStats(eq).power : 0;
    const items = this.save.inventory
      .filter((i) => i.slot === slot && getItemTemplate(i))
      .sort((a, b) =>
        (isEquipped(this.save, b.uid) - isEquipped(this.save, a.uid)) ||
        (computeItemStats(b).power - computeItemStats(a).power)
      );
    const def = ARMOR_SLOTS.find((x) => x.key === slot);
    const icon = def ? def.icon : slot === 'weapon' ? '⚔️' : '🌀';

    const rows = items.map((item) => {
      const tpl = getItemTemplate(item);
      const rar = RARITIES[item.rarity] || RARITIES.common;
      const st = computeItemStats(item);
      const isEq = isEquipped(this.save, item.uid);
      let delta = '';
      if (!isEq) {
        const d = st.power - eqPower;
        if (d > 0) delta = ` <span class="stat-up">(+${d} poder)</span>`;
        else if (d < 0) delta = ` <span class="stat-down">(${d} poder)</span>`;
      }
      return `
        <div class="slot-pick-row ${isEq ? 'equipped' : ''}" style="border-left-color:${rar.color}">
          <div class="inv-ico" style="box-shadow:inset 0 0 12px ${rar.glow}">${weaponIcon(tpl)}</div>
          <div class="inv-info">
            <div class="inv-title-row">
              <span class="inv-name">${tpl.name}</span>
              ${levelTag(item)}
              <span class="rarity-tag" style="color:${rar.color};border:1px solid ${rar.color}55">${rar.name}</span>
            </div>
            <div class="inv-stats">${itemStatLine(st)}${delta}</div>
          </div>
          <div class="inv-actions">
            ${isEq
              ? `<span class="btn-mini equipped-badge">Equipado</span>`
              : `<button class="btn-mini equip" data-pick-equip="${item.uid}" type="button">Equipar</button>`}
            <button class="btn-mini forge" data-pick-detail="${item.uid}" type="button" title="Melhorar / Fundir">⚒</button>
          </div>
        </div>`;
    }).join('');

    this.$.chestRevealContent.innerHTML = `
      <div class="modal-kicker">SLOT DE EQUIPAMENTO</div>
      <h2 class="modal-title" style="margin-bottom:2px">${icon} ${slotName(slot)}</h2>
      <div class="slot-pick-list">
        ${rows || `<div class="slot-pick-empty">Você ainda não tem nenhum item deste tipo.<br>Abra baús no Arsenal para conseguir!</div>`}
      </div>
      <div class="modal-actions-row">
        ${isArmorSlot(slot) && eq ? `<button id="btn-pick-unequip" class="btn-secondary" type="button">Desequipar</button>` : ''}
        <button id="btn-pick-arsenal" class="btn-secondary" type="button">🎒 Arsenal</button>
        <button id="btn-pick-close" class="btn-secondary" type="button">Fechar</button>
      </div>
    `;
    this.$.chestModal.classList.remove('hidden');

    const close = () => {
      this.$.chestModal.classList.add('hidden');
      this.renderCamp();
    };
    document.getElementById('btn-pick-close').addEventListener('click', () => {
      audio.playClick();
      close();
    });
    document.getElementById('btn-pick-unequip')?.addEventListener('click', () => {
      audio.playClick();
      unequipSlot(this.save, slot);
      this.showToast(`${slotName(slot)} removido`);
      this.renderCamp();
      this.showSlotPicker(slot);
    });
    document.getElementById('btn-pick-arsenal').addEventListener('click', () => {
      audio.playClick();
      this.$.chestModal.classList.add('hidden');
      this.invFilter = isArmorSlot(slot) ? 'armor' : slot;
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b.dataset.filter === this.invFilter));
      this.renderCamp();
      this.switchTab('forge');
    });
    this.$.chestRevealContent.querySelectorAll('[data-pick-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        equipItem(this.save, btn.dataset.pickEquip);
        const it = this.save.inventory.find((i) => i.uid === btn.dataset.pickEquip);
        this.showToast(`${getItemTemplate(it).name} equipado!`);
        close();
      });
    });
    this.$.chestRevealContent.querySelectorAll('[data-pick-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.showItemDetail(btn.dataset.pickDetail);
      });
    });
  }

  /** Item card: level up, merge 3 -> 1, equip, recycle. Reuses the chest modal. */
  showItemDetail(uid) {
    const item = this.save.inventory.find((i) => i.uid === uid);
    if (!item) {
      this.$.chestModal.classList.add('hidden');
      return;
    }
    const tpl = getItemTemplate(item);
    const rar = RARITIES[item.rarity] || RARITIES.common;
    const st = computeItemStats(item);
    const lv = item.level || 1;
    const maxLv = getMaxLevel(item);
    const isMax = lv >= maxLv;
    const lvCost = isMax ? 0 : getItemLevelCost(item);
    const nextSt = isMax ? null : computeItemStats({ ...item, level: lv + 1 });
    const isEq = isEquipped(this.save, item.uid);

    const nextRar = getNextRarity(item.rarity);
    const partners = nextRar ? findMergePartners(this.save, item.uid) : null;
    const mergeCost = nextRar ? getMergeCost(item.rarity) : 0;
    let mergeHtml = '';
    if (nextRar) {
      const nr = RARITIES[nextRar];
      const preview = { ...item, rarity: nextRar };
      preview.level = Math.min(getMaxLevel(preview), Math.max(lv, ...(partners || []).map((p) => p.level || 1)));
      const pst = computeItemStats(preview);
      const have = this.save.inventory.filter((i) => i.slot === item.slot && i.rarity === item.rarity).length;
      const usedList = partners
        ? partners.map((p) => `${getItemTemplate(p).name} Nv ${p.level || 1}`).join(' + ')
        : `Você tem ${have}/3 itens ${rar.name.toLowerCase()}s deste tipo de slot`;
      mergeHtml = `
        <div class="merge-box" style="border-color:${nr.color}66">
          <div class="merge-title">⚒ Fundir 3 → 1 <span style="color:${nr.color}">${nr.name}</span></div>
          <div class="merge-sub">${partners ? `Consome: este + ${usedList}` : usedList}</div>
          ${partners ? `<div class="merge-sub">Resultado: ${tpl.name} ${nr.name} Nv ${preview.level} • ${st.armorItem
            ? `Poder <strong>${pst.power}</strong> <span class="stat-up">(+${pst.power - st.power})</span>`
            : `Dano <strong>${pst.damage}</strong> <span class="stat-up">(+${pst.damage - st.damage})</span>`}</div>` : ''}
          <button id="btn-item-merge" class="btn-secondary merge-btn" type="button" ${partners && this.save.gold >= mergeCost ? '' : 'disabled'}>
            Fundir (● ${mergeCost})
          </button>
        </div>`;
    }

    this.$.chestRevealContent.innerHTML = `
      <div class="modal-kicker" style="color:${rar.color}">${rar.name.toUpperCase()} • ${slotName(item.slot).toUpperCase()}${isEq ? ' • EQUIPADO' : ''}</div>
      <div class="reveal-badge" style="border-color:${rar.color};box-shadow:0 0 30px ${rar.glow}">${weaponIcon(tpl)}</div>
      <h2 class="modal-title" style="color:${rar.color};margin-bottom:4px">${tpl.name} <span class="lvl-tag big">Nv ${lv}/${maxLv}</span></h2>
      <div class="compare-box">
        ${st.armorItem ? armorCompareRows(st, nextSt, true) : `
        <div class="compare-row"><span>Dano por Golpe</span><strong>${st.damage}${nextSt ? ` → <span class="stat-up">${nextSt.damage}</span>` : ''}</strong></div>
        <div class="compare-row"><span>DPS Estimado</span><strong>${st.dps}${nextSt ? ` → <span class="stat-up">${nextSt.dps}</span>` : ''}</strong></div>
        <div class="compare-row"><span>Bônus Crítico</span><strong>+${st.critPct}%</strong></div>`}
      </div>
      <div class="modal-actions-col">
        <button id="btn-item-level" class="btn-primary-cta" type="button" ${!isMax && this.save.gold >= lvCost ? '' : 'disabled'}>
          ${isMax ? `Nível máximo (${rar.name})` : `⬆ Melhorar para Nv ${lv + 1} (● ${lvCost})`}
        </button>
        ${mergeHtml}
        <div class="modal-actions-row">
          ${isEq ? '' : `<button id="btn-item-equip" class="btn-secondary" type="button">Equipar</button>`}
          ${isEq && isArmorSlot(item.slot) ? `<button id="btn-item-unequip" class="btn-secondary" type="button">Desequipar</button>` : ''}
          ${isEq ? '' : `<button id="btn-item-recycle" class="btn-secondary" type="button">♻ +${rar.recycleGold}● +${rar.recycleCrystals}◆</button>`}
          <button id="btn-item-close" class="btn-secondary" type="button">Fechar</button>
        </div>
      </div>
    `;
    this.$.chestModal.classList.remove('hidden');

    const close = () => {
      this.$.chestModal.classList.add('hidden');
      this.renderCamp();
    };
    document.getElementById('btn-item-close').addEventListener('click', () => {
      audio.playClick();
      close();
    });
    document.getElementById('btn-item-level').addEventListener('click', () => {
      const res = upgradeItemLevel(this.save, item.uid);
      if (!res.ok) {
        this.showToast(res.reason === 'gold' ? 'Ouro insuficiente!' : 'Nível máximo!');
        return;
      }
      audio.playLevelUp();
      this.showToast(`${tpl.name} agora é Nv ${res.level}!`);
      this.renderCamp();
      this.showItemDetail(item.uid);
    });
    document.getElementById('btn-item-merge')?.addEventListener('click', () => {
      const res = mergeItems(this.save, item.uid);
      if (!res.ok) {
        this.showToast(res.reason === 'gold' ? 'Ouro insuficiente!' : 'Faltam itens para fundir!');
        return;
      }
      audio.playChest(res.item.rarity);
      this.renderCamp();
      this.showChestReveal(res.item);
      this.showToast(`Fusão! ${tpl.name} ${RARITIES[res.item.rarity].name}${res.equipped ? ' (equipado)' : ''}`);
    });
    document.getElementById('btn-item-unequip')?.addEventListener('click', () => {
      audio.playClick();
      unequipSlot(this.save, item.slot);
      this.showToast(`${tpl.name} removido`);
      close();
    });
    document.getElementById('btn-item-equip')?.addEventListener('click', () => {
      audio.playClick();
      equipItem(this.save, item.uid);
      this.showToast(`${tpl.name} equipado!`);
      close();
    });
    document.getElementById('btn-item-recycle')?.addEventListener('click', () => {
      const r = recycleItem(this.save, item.uid);
      if (r.ok) {
        audio.playGold();
        this.showToast(`Reciclado: +${r.gold} Ouro, +${r.crystals} Cristais`);
      }
      close();
    });
  }

  _handleChestOpen(kind, currency) {
    audio.unlock();
    const res = rollChest(this.save, kind, currency);
    if (!res.ok) {
      this.showToast(res.reason === 'gold' ? 'Ouro insuficiente!' : 'Cristais insuficientes!');
      return;
    }
    const item = res.item;
    audio.playChest(item.rarity);
    this.renderCamp();
    this.showChestReveal(item);
  }

  showChestReveal(item) {
    const tpl = getItemTemplate(item);
    const rar = RARITIES[item.rarity] || RARITIES.common;
    const st = computeItemStats(item);
    const currentEq = getEquippedInSlot(this.save, item.slot);
    const curStats = currentEq && currentEq.uid !== item.uid ? computeItemStats(currentEq) : null;
    const curTpl = curStats ? getItemTemplate(currentEq) : null;

    const fmtDelta = (val, base) => {
      const d = val - base;
      if (d > 0) return `<span class="stat-up">+${d}</span>`;
      if (d < 0) return `<span class="stat-down">${d}</span>`;
      return `<span style="color:#9ca3af">0</span>`;
    };

    this.$.chestRevealContent.innerHTML = `
      <div class="modal-kicker" style="color:${rar.color}">${rar.name.toUpperCase()} • ${slotName(item.slot).toUpperCase()}</div>
      <div class="reveal-badge" style="border-color:${rar.color};box-shadow:0 0 30px ${rar.glow}">${weaponIcon(tpl)}</div>
      <h2 class="modal-title" style="color:${rar.color};margin-bottom:4px">${tpl.name} <span class="lvl-tag big">Nv ${item.level || 1}</span></h2>
      <p class="result-sub" style="margin-bottom:10px">${tpl.desc}</p>
      <div class="compare-box">
        <div style="font-size:10px;text-transform:uppercase;color:#b0a39a;margin-bottom:2px">${curTpl ? `Comparação vs ${curTpl.name}` : st.armorItem ? 'Slot vazio: tudo é ganho!' : 'Atributos'}</div>
        ${st.armorItem ? armorCompareRows(st, curStats || {}) : `
        <div class="compare-row"><span>Dano por Golpe</span><strong>${st.damage} (${fmtDelta(st.damage, curStats ? curStats.damage : 0)})</strong></div>
        <div class="compare-row"><span>DPS Estimado</span><strong>${st.dps} (${fmtDelta(st.dps, curStats ? curStats.dps : 0)})</strong></div>
        <div class="compare-row"><span>Bônus Crítico</span><strong>+${st.critPct}% (${fmtDelta(st.critPct, curStats ? curStats.critPct : 0)}%)</strong></div>`}
      </div>
      <div class="modal-actions-col">
        <button id="btn-reveal-equip" class="btn-primary-cta" type="button">⚔ Equipar Agora</button>
        <div class="modal-actions-row">
          <button id="btn-reveal-recycle" class="btn-secondary" type="button">♻ Reciclar (+${rar.recycleGold}● +${rar.recycleCrystals}◆)</button>
          <button id="btn-reveal-keep" class="btn-secondary" type="button">Guardar</button>
        </div>
      </div>
    `;

    this.$.chestModal.classList.remove('hidden');

    document.getElementById('btn-reveal-equip').addEventListener('click', () => {
      audio.playClick();
      equipItem(this.save, item.uid);
      this.$.chestModal.classList.add('hidden');
      this.showToast(`${tpl.name} equipado!`);
      this.renderCamp();
    });
    document.getElementById('btn-reveal-recycle').addEventListener('click', () => {
      const r = recycleItem(this.save, item.uid);
      this.$.chestModal.classList.add('hidden');
      if (r.ok) {
        audio.playGold();
        this.showToast(`Reciclado: +${r.gold} Ouro, +${r.crystals} Cristais`);
      }
      this.renderCamp();
    });
    document.getElementById('btn-reveal-keep').addEventListener('click', () => {
      audio.playClick();
      this.$.chestModal.classList.add('hidden');
      this.renderCamp();
    });
  }

  updateHud(data) {
    this.$.hudXpFill.style.width = `${data.xpPct.toFixed(1)}%`;
    this.$.hudLevel.textContent = `NV ${data.level}`;
    this.$.hudChapter.textContent = `CAP ${data.chapterId}`;
    this.$.hudWave.textContent = data.waveLabel;
    this.$.hudGold.textContent = data.gold;
    this.$.hudKills.textContent = data.kills;

    const offset = DASH_CIRC * (1 - data.dashPct);
    this.$.dashRingFg.style.strokeDashoffset = offset.toFixed(1);
    this.$.btnDash.classList.toggle('on-cooldown', !data.dashReady);

    if (data.boss) {
      this.$.bossHud.classList.remove('hidden');
      this.$.bossName.textContent = data.boss.name;
      this.$.bossHpFill.style.width = `${data.boss.hpPct.toFixed(1)}%`;
      this.$.bossHpText.textContent = `${Math.ceil(data.boss.hpPct)}%`;
    } else {
      this.$.bossHud.classList.add('hidden');
    }

    const sig = Object.entries(data.buffStacks).map(([k, v]) => `${k}:${v}`).join(',');
    if (sig !== this._lastBuffSig) {
      this._lastBuffSig = sig;
      this.$.hudBuffs.innerHTML = Object.entries(data.buffStacks)
        .map(([id, stacks]) => {
          const def = RUN_BUFFS.find((b) => b.id === id);
          if (!def) return '';
          return `<span class="buff-badge">${def.icon} ${stacks > 1 ? `x${stacks}` : ''}</span>`;
        })
        .join('');
    }
  }

  showBanner(text, isBoss = false) {
    this.$.runBanner.textContent = text;
    this.$.runBanner.classList.toggle('boss-alert', isBoss);
    this.$.runBanner.classList.remove('hidden');
    clearTimeout(this._bannerTimeout);
    this._bannerTimeout = setTimeout(() => {
      this.$.runBanner.classList.add('hidden');
    }, isBoss ? 2700 : 2000);
  }

  showLevelUp(level, choices) {
    this.activeBuffChoices = choices;
    this.$.levelupModal.querySelector('.modal-kicker').textContent = `NÍVEL ${level} ALCANÇADO!`;
    this.$.levelupChoices.innerHTML = choices
      .map((b, idx) => {
        const rar = RARITIES[b.rarity] || RARITIES.common;
        const isHigh = b.rarity === 'epic' || b.rarity === 'legendary';
        return `
      <button class="buff-card rarity-${b.rarity} ${isHigh ? 'high-rarity' : ''}" data-buff-idx="${idx}" type="button"
        style="--rar-color:${rar.color};--rar-glow:${rar.glow};animation-delay:${idx * 60}ms">
        <span class="buff-rarity-pill">${rar.name}</span>
        <div class="buff-ico">${b.icon}</div>
        <div class="buff-name">${b.name}</div>
        <div class="buff-desc">${b.desc}</div>
        <span class="buff-key">${idx + 1}</span>
      </button>
    `;
      })
      .join('');

    this.$.levelupChoices.querySelectorAll('[data-buff-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = choices[Number(btn.dataset.buffIdx)];
        audio.playClick();
        this.hideLevelUp();
        this.actions.onPickBuff(choice);
      });
    });

    this.$.levelupModal.classList.remove('hidden');
  }

  hideLevelUp() {
    this.$.levelupModal.classList.add('hidden');
    this.activeBuffChoices = [];
  }

  showPause(runState) {
    this.$.pauseStats.innerHTML = `
      <div class="stat-tile"><div class="stat-tile-label">Nível</div><div class="stat-tile-val">${runState.level}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">Abates</div><div class="stat-tile-val">${runState.kills}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">Ouro</div><div class="stat-tile-val" style="color:#fbbf24">+${runState.goldEarned}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">HP Atual</div><div class="stat-tile-val" style="color:#4ade80">${Math.ceil(runState.hero.hp)}/${runState.hero.maxHp}</div></div>
    `;
    this.$.pauseModal.classList.remove('hidden');
  }

  hidePause() {
    this.$.pauseModal.classList.add('hidden');
  }

  showResult(summary, unlockedNewChapter) {
    this.$.resultKicker.textContent = summary.victory ? 'VITÓRIA GLORIOSA!' : 'DERROTADO NA CRIPTA';
    this.$.resultKicker.style.color = summary.victory ? '#4ade80' : '#f87171';
    this.$.resultTitle.textContent = summary.victory
      ? `${summary.chapter.name} Purificada!`
      : summary.bossReached
        ? 'Caído diante do chefe'
        : `Caído aos ${formatClock(summary.timeSurvived || 0)} de ${formatClock(summary.surviveTime || 0)}`;
    this.$.resultSub.textContent = unlockedNewChapter
      ? `Novo capítulo desbloqueado: Capítulo ${summary.chapter.id + 1}!`
      : 'Todo o ouro coletado foi guardado no acampamento.';

    this.$.resultStats.innerHTML = `
      <div class="stat-tile"><div class="stat-tile-label">Ouro Ganho</div><div class="stat-tile-val" style="color:#fbbf24">+${summary.goldEarned}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">Cristais</div><div class="stat-tile-val" style="color:#38bdf8">+${summary.crystalsEarned}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">Monstros</div><div class="stat-tile-val">${summary.kills}</div></div>
      <div class="stat-tile"><div class="stat-tile-label">Nível na Run</div><div class="stat-tile-val">${summary.level}</div></div>
    `;
    this.$.resultModal.classList.remove('hidden');
  }

  hideResult() {
    this.$.resultModal.classList.add('hidden');
  }

  showToast(msg) {
    this.$.toast.textContent = msg;
    this.$.toast.classList.remove('hidden');
    clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => {
      this.$.toast.classList.add('hidden');
    }, 2200);
  }
}
