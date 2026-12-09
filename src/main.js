import { CHAPTERS } from './data.js';
import { loadSave, saveGame, resetSave } from './storage.js';
import { audio } from './audio.js';
import { preloadSprites } from './sprites.js';
import { GameRenderer } from './renderer.js';
import { GameEngine } from './engine.js';
import { UIController } from './ui.js';

function boot() {
  preloadSprites();
  let save = loadSave();
  audio.setMuted(save.muted);
  audio.setMusicMuted(save.musicMuted);
  audio.setMusicTrack('camp');

  // Unlock Web Audio & start camp BGM on the very first user gesture anywhere
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  const canvas = document.getElementById('game-canvas');
  const renderer = new GameRenderer(canvas);
  window.addEventListener('resize', () => renderer.resize());

  let ui = null;
  const engine = new GameEngine(canvas, renderer, {
    onCampTick(time) {
      if (ui) ui.tickHeroPortrait(time);
    },
    onHudUpdate(data) {
      ui.updateHud(data);
    },
    onLevelUp(level, choices) {
      ui.showLevelUp(level, choices);
    },
    onBanner(text, isBoss) {
      ui.showBanner(text, isBoss);
    },
    onRunEnd(summary) {
      save.gold += summary.goldEarned;
      save.crystals += summary.crystalsEarned;
      save.career = save.career || { runs: 0, kills: 0, bossesDefeated: 0, totalGold: 0, bestLevel: 1 };
      save.career.runs += 1;
      save.career.kills += summary.kills;
      save.career.totalGold += summary.goldEarned;
      save.career.bestLevel = Math.max(save.career.bestLevel || 1, summary.level);
      if (summary.victory) {
        save.career.bossesDefeated += 1;
      }
      let unlockedNew = false;
      if (summary.victory) {
        if (!save.clearedChapters.includes(summary.chapter.id)) {
          save.clearedChapters.push(summary.chapter.id);
        }
        if (summary.chapter.id >= save.unlockedChapter && save.unlockedChapter < CHAPTERS.length) {
          save.unlockedChapter = summary.chapter.id + 1;
          save.selectedChapter = save.unlockedChapter;
          unlockedNew = true;
        }
      }
      saveGame(save);
      ui.showResult(summary, unlockedNew);
    }
  });
  engine.setSave(save);

  ui = new UIController(save, {
    onStartRun(chapterId) {
      ui.showHud();
      engine.startRun(chapterId);
    },
    onResume() {
      engine.setPaused(false);
    },
    onRestartRun() {
      // Fix: restarting from the pause menu used to throw away the gold collected so far
      // (quitting to camp kept it). Keep it in both cases.
      if (engine.mode === 'run' && engine.state && !engine.state.ended && engine.state.goldEarned > 0) {
        save.gold += engine.state.goldEarned;
        saveGame(save);
        ui.showToast(`+${engine.state.goldEarned} Ouro salvo no acampamento!`);
      }
      ui.showHud();
      engine.startRun(save.selectedChapter);
    },
    onQuitToCamp() {
      // Save partial gold collected if quitting mid-run
      if (engine.mode === 'run' && engine.state && !engine.state.ended && engine.state.goldEarned > 0) {
        save.gold += engine.state.goldEarned;
        saveGame(save);
        ui.showToast(`+${engine.state.goldEarned} Ouro salvo no acampamento!`);
      }
      engine.stopToCamp();
      ui.showCamp();
    },
    onPickBuff(buff) {
      engine.applyBuff(buff);
    },
    onDash() {
      engine.triggerDash();
    },
    onToggleMute() {
      save.muted = !save.muted;
      audio.setMuted(save.muted);
      saveGame(save);
      ui.syncMuteButtons();
      if (!save.muted) audio.playClick();
    },
    onToggleMusic() {
      save.musicMuted = !save.musicMuted;
      audio.setMusicMuted(save.musicMuted);
      saveGame(save);
      ui.syncMuteButtons();
      ui.showToast(save.musicMuted ? 'Música desativada' : 'Música ativada 🎵');
    },
    onResetSave() {
      save = resetSave();
      engine.setSave(save);
      ui.save = save;
      audio.setMuted(save.muted);
      audio.setMusicMuted(save.musicMuted);
      ui.syncMuteButtons();
      ui.renderCamp();
      ui.showToast('Progresso reiniciado! Boa sorte na masmorra.');
    },
    onPauseRequest() {
      if (engine.mode !== 'run' || !engine.state || engine.state.ended || engine.awaitingBuff) return;
      engine.setPaused(true);
      ui.showPause(engine.state);
    }
  });

  engine.startLoop();

  // Phone call / app switch / screen lock: open the pause menu instead of throwing
  // the player back into the fight with no warning when they return.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.mode === 'run' && engine.state && !engine.state.ended && !engine.paused) {
      engine.setPaused(true);
      ui.showPause(engine.state);
    }
  });

  // Test hook for automated QA (only with ?debug in the URL)
  if (location.search.includes('debug')) {
    window.__ember = { engine, ui, getSave: () => save };
  }

  // Register basic PWA Service Worker
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot();
