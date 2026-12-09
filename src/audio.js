// Real Audio Engine: Web Audio API SFX (preloaded MP3 AudioBuffers) + Dynamic Looping BGM

const SFX_FILES = {
  sword: './assets/audio/sword.mp3',
  sword2: './assets/audio/sword2.mp3',
  dagger: './assets/audio/dagger.mp3',
  bow: './assets/audio/bow.mp3',
  magic: './assets/audio/magic.mp3',
  hit: './assets/audio/hit.mp3',
  crit: './assets/audio/crit.mp3',
  death1: './assets/audio/death1.mp3',
  death2: './assets/audio/death2.mp3',
  boss_death: './assets/audio/boss_death.mp3',
  boss_warn: './assets/audio/boss_warn.mp3',
  hurt: './assets/audio/hurt.mp3',
  dash: './assets/audio/dash.mp3',
  gold: './assets/audio/gold.mp3',
  gem: './assets/audio/gem.mp3',
  chest: './assets/audio/chest.mp3',
  click: './assets/audio/click.mp3',
  explosion: './assets/audio/explosion.mp3',
  lightning: './assets/audio/lightning.mp3',
  levelup: './assets/audio/levelup.mp3'
};

const BGM_FILES = {
  camp: './assets/audio/bgm_camp.mp3',
  battle: './assets/audio/bgm_battle.mp3',
  boss: './assets/audio/bgm_boss.mp3'
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.buffers = {};
    this.loading = false;
    this.muted = false;
    this.musicMuted = false;

    this.lastPlayed = {};
    this.gemStreak = 0;
    this.lastGemTime = 0;

    // BGM state (HTMLAudioElement for instant streaming & low RAM on mobile)
    this.currentTrack = null;
    this.bgmAudio = {};
    this._bgmTargetVol = 0.34;
    this._fadeTimer = null;
    this._unlocked = false;
  }

  setMuted(muted) {
    this.muted = !!muted;
    this._syncBgmState();
  }

  setMusicMuted(muted) {
    this.musicMuted = !!muted;
    this._syncBgmState();
  }

  unlock() {
    this._unlocked = true;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(comp);
        comp.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loading) {
      this.loading = true;
      this._preloadAllSfx();
    }
    this._syncBgmState();
  }

  async _preloadAllSfx() {
    if (!this.ctx) return;
    await Promise.all(
      Object.entries(SFX_FILES).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          this.buffers[key] = await this.ctx.decodeAudioData(arr);
        } catch {
          // Skip failed decode gracefully
        }
      })
    );
  }

  _getBgmEl(track) {
    if (!BGM_FILES[track]) return null;
    if (!this.bgmAudio[track]) {
      const el = new Audio(BGM_FILES[track]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      this.bgmAudio[track] = el;
    }
    return this.bgmAudio[track];
  }

  setMusicTrack(track) {
    if (this.currentTrack === track) {
      this._syncBgmState();
      return;
    }
    this.currentTrack = track;
    this._syncBgmState();
  }

  _syncBgmState() {
    if (!this._unlocked) return;
    const shouldPlay = !this.muted && !this.musicMuted && !!this.currentTrack;

    clearInterval(this._fadeTimer);

    // Ensure active track starts playing if allowed
    if (shouldPlay) {
      const activeEl = this._getBgmEl(this.currentTrack);
      if (activeEl && activeEl.paused) {
        activeEl.play().catch(() => {});
      }
    }

    // Smooth crossfade across all BGM tracks
    this._fadeTimer = setInterval(() => {
      let allSettled = true;
      for (const [key, el] of Object.entries(this.bgmAudio)) {
        const target = shouldPlay && key === this.currentTrack ? this._bgmTargetVol : 0;
        const diff = target - el.volume;
        if (Math.abs(diff) < 0.02) {
          el.volume = target;
          if (target === 0 && !el.paused) {
            el.pause();
          }
        } else {
          el.volume = Math.max(0, Math.min(1, el.volume + Math.sign(diff) * 0.04));
          allSettled = false;
        }
      }
      if (allSettled) {
        clearInterval(this._fadeTimer);
        this._fadeTimer = null;
      }
    }, 45);
  }

  _playBuffer(key, { vol = 0.65, rate = 1.0, jitter = 0.07, minGapMs = 40 } = {}) {
    if (this.muted) return false;
    if (!this.ctx || !this.sfxGain) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const buf = this.buffers[key];
    if (!buf) return false;

    const nowMs = performance.now();
    if (minGapMs > 0 && nowMs - (this.lastPlayed[key] || 0) < minGapMs) {
      return true;
    }
    this.lastPlayed[key] = nowMs;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pitch = rate * (1 + (Math.random() * 2 - 1) * jitter);
    src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2.0, pitch)), this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);

    src.connect(gain);
    gain.connect(this.sfxGain);
    src.start(0);
    return true;
  }

  playClick() {
    this._playBuffer('click', { vol: 0.45, rate: 1.05, jitter: 0.04, minGapMs: 30 });
  }

  playAttack(style) {
    if (style === 'melee_arc') {
      const k = Math.random() < 0.5 ? 'sword' : 'sword2';
      this._playBuffer(k, { vol: 0.58, rate: 0.96, jitter: 0.08, minGapMs: 70 });
    } else if (style === 'rapid_flurry') {
      this._playBuffer('dagger', { vol: 0.42, rate: 1.15, jitter: 0.1, minGapMs: 65 });
    } else if (style === 'pierce_bolt') {
      this._playBuffer('bow', { vol: 0.55, rate: 1.04, jitter: 0.07, minGapMs: 75 });
    } else {
      this._playBuffer('magic', { vol: 0.5, rate: 1.05, jitter: 0.08, minGapMs: 90 });
    }
  }

  playHit(isCrit = false) {
    if (isCrit) {
      this._playBuffer('hit', { vol: 0.62, rate: 0.88, jitter: 0.06, minGapMs: 45 });
      this._playBuffer('crit', { vol: 0.48, rate: 1.18, jitter: 0.06, minGapMs: 60 });
    } else {
      this._playBuffer('hit', { vol: 0.44, rate: 1.06, jitter: 0.1, minGapMs: 45 });
    }
  }

  playEnemyDeath(isBoss = false) {
    if (isBoss) {
      this._playBuffer('boss_death', { vol: 0.9, rate: 0.88, jitter: 0.02, minGapMs: 0 });
      this._playBuffer('explosion', { vol: 0.72, rate: 0.8, jitter: 0.03, minGapMs: 0 });
    } else {
      const k = Math.random() < 0.55 ? 'death1' : 'death2';
      this._playBuffer(k, { vol: 0.42, rate: 1.02, jitter: 0.14, minGapMs: 85 });
    }
  }

  playPlayerHurt() {
    this._playBuffer('hurt', { vol: 0.78, rate: 0.92, jitter: 0.06, minGapMs: 120 });
    this._playBuffer('hit', { vol: 0.55, rate: 0.7, jitter: 0.05, minGapMs: 120 });
  }

  playDash() {
    this._playBuffer('dash', { vol: 0.7, rate: 1.12, jitter: 0.06, minGapMs: 100 });
  }

  playGem() {
    const now = performance.now();
    if (now - this.lastGemTime < 450) {
      this.gemStreak = Math.min(8, this.gemStreak + 1);
    } else {
      this.gemStreak = 0;
    }
    this.lastGemTime = now;
    const rate = 0.92 + this.gemStreak * 0.055;
    this._playBuffer('gem', { vol: 0.34, rate, jitter: 0.02, minGapMs: 55 });
  }

  playGold() {
    this._playBuffer('gold', { vol: 0.45, rate: 1.04, jitter: 0.08, minGapMs: 65 });
  }

  playLightning() {
    this._playBuffer('lightning', { vol: 0.55, rate: 1.25, jitter: 0.08, minGapMs: 120 });
  }

  playExplosion() {
    this._playBuffer('explosion', { vol: 0.7, rate: 0.98, jitter: 0.08, minGapMs: 90 });
  }

  playLevelUp() {
    this._playBuffer('levelup', { vol: 0.72, rate: 1.0, jitter: 0.02, minGapMs: 0 });
  }

  playBossWarning() {
    this._playBuffer('boss_warn', { vol: 0.88, rate: 0.85, jitter: 0.02, minGapMs: 0 });
  }

  playBossSlam() {
    this._playBuffer('explosion', { vol: 0.82, rate: 0.78, jitter: 0.05, minGapMs: 90 });
  }

  playChest(rarity) {
    const rate = rarity === 'legendary' || rarity === 'epic' ? 1.12 : 1.0;
    this._playBuffer('chest', { vol: 0.68, rate, jitter: 0.03, minGapMs: 0 });
    if (rarity === 'epic' || rarity === 'legendary') {
      this._playBuffer('levelup', { vol: 0.55, rate: 1.15, jitter: 0.02, minGapMs: 0 });
    }
  }

  playVictory() {
    this._playBuffer('levelup', { vol: 0.8, rate: 1.05, jitter: 0.0, minGapMs: 0 });
    this._playBuffer('chest', { vol: 0.65, rate: 1.0, jitter: 0.0, minGapMs: 0 });
  }

  playDefeat() {
    this._playBuffer('boss_warn', { vol: 0.72, rate: 0.72, jitter: 0.0, minGapMs: 0 });
  }
}

export const audio = new SoundEngine();
