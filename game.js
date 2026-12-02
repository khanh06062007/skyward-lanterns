(() => {
  'use strict';

  // Logical canvas dimensions (fixed for deterministic Daily Challenge parity)
  const W = 480;
  const H = 760;
  const DAILY_TARGET_ALT = 1200; // meters to reach 100% Golden Sunrise
  const STORAGE_KEY = 'skyward_lanterns_save_v1';
  const MAX_PETALS = 3;

  // Sky gradient keyframes: [progress (0..1), topRGB, bottomRGB]
  const SKY_STAGES = [
    { t: 0.0, top: [10, 15, 38], bottom: [27, 37, 75] },       // Midnight Indigo
    { t: 0.25, top: [26, 27, 65], bottom: [74, 44, 90] },      // Deep Twilight Violet
    { t: 0.5, top: [53, 35, 93], bottom: [141, 78, 109] },     // Lavender Dusk
    { t: 0.78, top: [88, 56, 106], bottom: [229, 122, 103] },  // Peach Dawn
    { t: 1.0, top: [118, 174, 214], bottom: [250, 206, 118] }  // Golden Sunrise
  ];

  // Pentatonic scale frequencies (C5..E6) for uplifting procedural chimes
  const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  // ---------- Date & Deterministic PRNG ----------
  function getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey(date = new Date()) {
    const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
    return getLocalDateKey(prev);
  }

  function hashStringFNV1a(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createMulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Color Helpers ----------
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerpRGB(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function sampleSkyGradient(progress) {
    const p = clamp(progress, 0, 1);
    for (let i = 0; i < SKY_STAGES.length - 1; i++) {
      const s0 = SKY_STAGES[i];
      const s1 = SKY_STAGES[i + 1];
      if (p >= s0.t && p <= s1.t) {
        const localT = (p - s0.t) / (s1.t - s0.t || 1);
        return {
          top: lerpRGB(s0.top, s1.top, localT),
          bottom: lerpRGB(s0.bottom, s1.bottom, localT)
        };
      }
    }
    const last = SKY_STAGES[SKY_STAGES.length - 1];
    return {
      top: `rgb(${last.top.join(',')})`,
      bottom: `rgb(${last.bottom.join(',')})`
    };
  }

  // ---------- Procedural Web Audio Engine ----------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastUpdraftTime = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    playSparkChime(combo) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const idx = Math.min(CHIME_NOTES.length - 1, Math.max(0, combo - 1));
      const freq = CHIME_NOTES[idx];

      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harm.type = 'triangle';
      harm.frequency.setValueAtTime(freq * 2, now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.03, now);
      harmGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);

      osc.connect(gain);
      harm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.4);
      harm.stop(now + 0.3);
    }

    playLanternIgnite(combo) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const baseIdx = Math.min(4, Math.floor(combo / 2));
      const notes = [CHIME_NOTES[baseIdx], CHIME_NOTES[baseIdx + 2], CHIME_NOTES[baseIdx + 3]];

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.045;

        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.1, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    }

    playUpdraft() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - this.lastUpdraftTime < 0.28) return;
      this.lastUpdraftTime = now;

      const bufferSize = Math.floor(ctx.sampleRate * 0.28);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(980, now + 0.22);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    }

    playHit() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.22);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    playVictory() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      fanfare.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.085;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.92);
      });
    }
  }

  // ---------- Persistence ----------
  function loadSave() {
    const defaults = {
      muted: false,
      endlessHighScore: 0,
      streak: 0,
      lastPlayedDailyDate: null,
      dailyRecords: {}
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed.muted),
        endlessHighScore: Number(parsed.endlessHighScore) || 0,
        streak: Number(parsed.streak) || 0,
        lastPlayedDailyDate: parsed.lastPlayedDailyDate || null,
        dailyRecords: parsed.dailyRecords && typeof parsed.dailyRecords === 'object' ? parsed.dailyRecords : {}
      };
    } catch {
      return defaults;
    }
  }

  function writeSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  // ---------- DOM Elements ----------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hud = document.getElementById('hud');
  const bottomHud = document.getElementById('bottomHud');
  const modeBadge = document.getElementById('modeBadge');
  const scoreValue = document.getElementById('scoreValue');
  const comboPill = document.getElementById('comboPill');
  const comboValue = document.getElementById('comboValue');
  const progressFill = document.getElementById('progressFill');
  const progressCaption = document.getElementById('progressCaption');
  const petalsDisplay = document.getElementById('petalsDisplay');
  const breezeFill = document.getElementById('breezeFill');

  const muteBtn = document.getElementById('muteBtn');
  const menuMuteBtn = document.getElementById('menuMuteBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const touchBoostBtn = document.getElementById('touchBoostBtn');

  const menuOverlay = document.getElementById('menuOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const resultOverlay = document.getElementById('resultOverlay');

  const todayChip = document.getElementById('todayChip');
  const dailyMeta = document.getElementById('dailyMeta');
  const endlessMeta = document.getElementById('endlessMeta');

  const startDailyBtn = document.getElementById('startDailyBtn');
  const startEndlessBtn = document.getElementById('startEndlessBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
  const menuFromPauseBtn = document.getElementById('menuFromPauseBtn');

  const resultBadge = document.getElementById('resultBadge');
  const resultTitle = document.getElementById('resultTitle');
  const resultSubtitle = document.getElementById('resultSubtitle');
  const finalScoreEl = document.getElementById('finalScore');
  const newBestBanner = document.getElementById('newBestBanner');
  const statProgress = document.getElementById('statProgress');
  const statProgressLabel = document.getElementById('statProgressLabel');
  const statLit = document.getElementById('statLit');
  const statCombo = document.getElementById('statCombo');
  const dailyCardPreview = document.getElementById('dailyCardPreview');
  const copyDailyBtn = document.getElementById('copyDailyBtn');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');

  // ---------- Game State ----------
  const sound = new SoundEngine();
  const save = loadSave();
  sound.setMuted(save.muted);

  let dpr = 1;
  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Ambient background stars & clouds
  const stars = Array.from({ length: 68 }, (_, i) => ({
    x: ((i * 73 + 19) % W),
    y: ((i * 137 + 41) % H),
    r: 0.8 + (i % 3) * 0.65,
    phase: i * 0.9,
    speed: 1.4 + (i % 4) * 0.55
  }));

  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (i * 110 + 30) % W,
    y: (i * 135 + 60) % H,
    w: 95 + (i % 3) * 38,
    h: 26 + (i % 2) * 10,
    drift: (i % 2 === 0 ? 1 : -1) * (8 + i * 2)
  }));

  const keys = new Set();
  const pointer = {
    active: false,
    x: W / 2,
    y: H * 0.72,
    boosting: false,
    mode: 'keyboard' // 'keyboard' | 'pointer'
  };

  let state = {
    phase: 'menu', // 'menu' | 'playing' | 'paused' | 'result'
    mode: 'daily', // 'daily' | 'endless'
    dateKey: getLocalDateKey(),
    rng: Math.random,
    time: 0,
    altitude: 0,
    nextSpawnAlt: 40,
    waveIndex: 0,
    scrollSpeed: 105,
    score: 0,
    lanternsLit: 0,
    combo: 1,
    comboTimer: 0,
    maxCombo: 1,
    petals: MAX_PETALS,
    breeze: 1,
    invulnTimer: 0,
    skyFlash: 0,
    screenShake: 0,
    lastShareText: '',
    player: {
      x: W / 2,
      y: H * 0.72,
      vx: 0,
      vy: 0,
      radius: 17,
      tilt: 0,
      tasselSwing: 0
    },
    sparks: [],
    unlitLanterns: [],
    litLanterns: [],
    hazards: [],
    particles: [],
    popups: []
  };

  // ---------- UI Sync ----------
  function syncMuteButtons() {
    const icon = save.muted ? '🔇' : '🔊';
    muteBtn.textContent = icon;
    menuMuteBtn.textContent = icon;
  }

  function refreshMenuMeta() {
    const today = getLocalDateKey();
    state.dateKey = today;
    todayChip.textContent = `Daily · ${today}`;

    const rec = save.dailyRecords[today];
    if (rec) {
      const status = rec.completed ? '100% ☀' : `${rec.bestPercent}%`;
      dailyMeta.textContent = `Today Best: ${rec.bestScore.toLocaleString()} (${status}) · Streak: ${save.streak} 🔥`;
    } else {
      dailyMeta.textContent = `Today Best: — · Streak: ${save.streak} 🔥`;
    }
    endlessMeta.textContent = `High Score: ${save.endlessHighScore.toLocaleString()}`;
  }

  function renderPetals() {
    petalsDisplay.innerHTML = '';
    for (let i = 0; i < MAX_PETALS; i++) {
      const span = document.createElement('span');
      span.className = 'petal-slot' + (i >= state.petals ? ' dim' : '');
      span.textContent = '🔥';
      petalsDisplay.appendChild(span);
    }
  }

  function updateHud() {
    scoreValue.textContent = Math.floor(state.score).toLocaleString();

    if (state.combo > 1 && state.comboTimer > 0) {
      comboPill.classList.remove('hidden');
      comboValue.textContent = `x${state.combo}`;
    } else {
      comboPill.classList.add('hidden');
    }

    if (state.mode === 'daily') {
      const pct = Math.min(100, Math.floor((state.altitude / DAILY_TARGET_ALT) * 100));
      progressFill.style.width = `${pct}%`;
      progressCaption.textContent = `${pct}% Sunrise`;
    } else {
      const cyclePct = Math.floor(((state.altitude % DAILY_TARGET_ALT) / DAILY_TARGET_ALT) * 100);
      progressFill.style.width = `${cyclePct}%`;
      progressCaption.textContent = `${Math.floor(state.altitude)}m Ascent`;
    }

    breezeFill.style.width = `${Math.round(state.breeze * 100)}%`;
  }

  function buildDailyShareText(record) {
    const pct = record.percent;
    const segments = 7;
    const filled = Math.round((pct / 100) * segments);
    const skyBarEmojis = ['🌑', '🌒', '🌓', '🌔', '🌆', '🌇', '🌅'];
    let bar = '';
    for (let i = 0; i < segments; i++) {
      if (i < filled) {
        bar += skyBarEmojis[i];
      } else if (i === filled && pct < 100) {
        bar += '🏮';
      } else {
        bar += '▫️';
      }
    }
    if (pct >= 100) bar += '✨';

    const header = record.completed
      ? `🌅 Sunrise Reached! (100%)`
      : `🌙 Dawn Ascent (${pct}%)`;

    return [
      `🏮 Skyward Lanterns — ${record.dateKey}`,
      header,
      bar,
      `Score: ${record.score.toLocaleString()} | Lit: ${record.lit} 🏮 | Max Combo: x${record.maxCombo}`,
      `Streak: ${save.streak} 🔥`
    ].join('\n');
  }

  // ---------- Run Setup & Spawning ----------
  function startGame(mode) {
    sound.ensureContext();
    state.mode = mode;
    state.dateKey = getLocalDateKey();

    if (mode === 'daily') {
      const seed = hashStringFNV1a(`skyward-lanterns:${state.dateKey}`);
      state.rng = createMulberry32(seed);
      modeBadge.textContent = 'DAILY';
    } else {
      state.rng = Math.random;
      modeBadge.textContent = 'ENDLESS';
    }

    state.phase = 'playing';
    state.time = 0;
    state.altitude = 0;
    state.nextSpawnAlt = 35;
    state.waveIndex = 0;
    state.scrollSpeed = 108;
    state.score = 0;
    state.lanternsLit = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.maxCombo = 1;
    state.petals = MAX_PETALS;
    state.breeze = 1;
    state.invulnTimer = 0;
    state.skyFlash = 0;
    state.screenShake = 0;

    state.player = {
      x: W / 2,
      y: H * 0.72,
      vx: 0,
      vy: 0,
      radius: 17,
      tilt: 0,
      tasselSwing: 0
    };

    state.sparks = [];
    state.unlitLanterns = [];
    state.litLanterns = [];
    state.hazards = [];
    state.particles = [];
    state.popups = [];

    pointer.x = W / 2;
    pointer.y = H * 0.72;

    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    bottomHud.classList.remove('hidden');

    renderPetals();
    updateHud();
  }

  function spawnWave() {
    const r = state.rng;
    const alt = state.altitude;
    const diff = state.mode === 'daily'
      ? clamp(alt / DAILY_TARGET_ALT, 0, 1)
      : clamp(alt / 2200, 0, 1.35);

    state.waveIndex += 1;
    const wave = state.waveIndex;

    // 1. Warm Spark Arc or Cluster
    const arcCount = 2 + Math.floor(r() * 3);
    const startX = 54 + r() * (W - 108);
    const driftDir = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < arcCount; i++) {
      const sx = clamp(startX + driftDir * i * 30, 34, W - 34);
      const sy = -24 - i * 32;
      state.sparks.push({
        x: sx,
        y: sy,
        baseX: sx,
        radius: 9,
        phase: r() * Math.PI * 2,
        vy: 14 + r() * 14
      });
    }

    // 2. Unlit Lanterns every 2nd wave (or guaranteed early)
    if (wave % 2 === 0 || wave === 1) {
      const lx = 58 + r() * (W - 116);
      state.unlitLanterns.push({
        x: lx,
        y: -48,
        baseX: lx,
        radius: 19,
        phase: r() * Math.PI * 2,
        vy: 10 + r() * 12
      });
    }

    // 3. Raindrops & Dark Storm Gusts (gentle intro on wave 1-2, then steady challenge)
    if (wave >= 2) {
      const gustChance = 0.42 + diff * 0.42;
      if (r() < gustChance) {
        const gx = 52 + r() * (W - 104);
        const speedMult = 1 + diff * 0.55;
        state.hazards.push({
          kind: 'gust',
          x: gx,
          y: -50,
          vx: (r() - 0.5) * (45 + diff * 40),
          vy: (52 + r() * 38) * speedMult,
          radius: 23 + r() * 7,
          phase: r() * Math.PI * 2
        });
      }

      const rainCount = 1 + Math.floor(r() * (1 + diff * 2.2));
      for (let i = 0; i < rainCount; i++) {
        const rx = 28 + r() * (W - 56);
        state.hazards.push({
          kind: 'rain',
          x: rx,
          y: -35 - r() * 75,
          vx: -18 - diff * 14,
          vy: 145 + r() * 85 + diff * 75,
          radius: 9,
          len: 20 + r() * 10
        });
      }
    }

    // Next deterministic altitude step
    const spacing = Math.max(58, 92 - diff * 24) + r() * 20;
    state.nextSpawnAlt += spacing;
  }

  // ---------- Particles & Popups ----------
  function emitParticles(x, y, color, count, speed = 110, life = 0.55) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        r: 2 + Math.random() * 2.6,
        color,
        life,
        maxLife: life
      });
    }
  }

  function addPopup(x, y, text, color = '#ffe599') {
    state.popups.push({
      x: clamp(x, 54, W - 54),
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9
    });
  }

  // ---------- Gameplay Update ----------
  function triggerComboBump() {
    comboPill.classList.remove('pop');
    void comboPill.offsetWidth;
    comboPill.classList.add('pop');
  }

  function finishRun(completedDaily) {
    state.phase = 'result';
    hud.classList.add('hidden');
    bottomHud.classList.add('hidden');

    if (completedDaily) {
      const petalBonus = state.petals * 250;
      state.score += petalBonus;
      sound.playVictory();
    }

    const finalScore = Math.floor(state.score);
    let isNewBest = false;

    if (state.mode === 'daily') {
      const pct = completedDaily
        ? 100
        : Math.min(99, Math.floor((state.altitude / DAILY_TARGET_ALT) * 100));

      const today = state.dateKey;
      const yesterday = getYesterdayKey();

      if (save.lastPlayedDailyDate !== today) {
        if (save.lastPlayedDailyDate === yesterday) {
          save.streak += 1;
        } else {
          save.streak = 1;
        }
        save.lastPlayedDailyDate = today;
      }

      const prev = save.dailyRecords[today];
      if (!prev || finalScore > prev.bestScore) {
        isNewBest = true;
      }

      save.dailyRecords[today] = {
        dateKey: today,
        bestScore: Math.max(prev ? prev.bestScore : 0, finalScore),
        bestPercent: Math.max(prev ? prev.bestPercent : 0, pct),
        completed: Boolean((prev && prev.completed) || completedDaily),
        bestLit: Math.max(prev ? prev.bestLit : 0, state.lanternsLit),
        bestCombo: Math.max(prev ? prev.bestCombo : 1, state.maxCombo)
      };
      writeSave(save);

      const shareText = buildDailyShareText({
        dateKey: today,
        score: finalScore,
        percent: pct,
        completed: completedDaily,
        lit: state.lanternsLit,
        maxCombo: state.maxCombo
      });
      state.lastShareText = shareText;

      resultBadge.textContent = completedDaily ? 'DAILY SUNRISE COMPLETE' : `DAILY ASCENT · ${today}`;
      resultTitle.textContent = completedDaily ? 'Golden Sunrise!' : 'The Night Gently Fades';
      resultSubtitle.textContent = completedDaily
        ? `Sunrise Petal Bonus: +${state.petals * 250} pts. Share your daily sky!`
        : 'Every spark pushed back the dark. Try today’s sky again!';

      statProgress.textContent = `${pct}%`;
      statProgressLabel.textContent = 'Sunrise';
      dailyCardPreview.textContent = shareText;
      dailyCardPreview.classList.remove('hidden');
      copyDailyBtn.classList.remove('hidden');
      copyDailyBtn.textContent = '📋 Copy Daily Result';
    } else {
      if (finalScore > save.endlessHighScore) {
        save.endlessHighScore = finalScore;
        isNewBest = true;
        writeSave(save);
      }
      resultBadge.textContent = 'ENDLESS SKY';
      resultTitle.textContent = finalScore >= 3000 ? 'Radiant Ascent!' : 'Lanterns in the Wind';
      resultSubtitle.textContent = `You carried light ${Math.floor(state.altitude)}m into the clouds.`;
      statProgress.textContent = `${Math.floor(state.altitude)}m`;
      statProgressLabel.textContent = 'Altitude';
      dailyCardPreview.classList.add('hidden');
      copyDailyBtn.classList.add('hidden');
    }

    finalScoreEl.textContent = finalScore.toLocaleString();
    newBestBanner.textContent = isNewBest ? '★ NEW PERSONAL BEST ★' : '';
    statLit.textContent = String(state.lanternsLit);
    statCombo.textContent = `x${state.maxCombo}`;

    refreshMenuMeta();
    resultOverlay.classList.remove('hidden');
  }

  function updateGame(dt) {
    state.time += dt;

    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.skyFlash > 0) state.skyFlash = Math.max(0, state.skyFlash - dt * 1.8);
    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);

    // Combo decay
    if (state.combo > 1) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 1;
        state.comboTimer = 0;
      }
    }

    // Input & Updraft Boost
    const p = state.player;
    const boostKey = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const wantsBoost = boostKey || pointer.boosting;
    const isBoosting = wantsBoost && state.breeze > 0.04;

    if (isBoosting) {
      state.breeze = Math.max(0, state.breeze - dt * 0.58);
      sound.playUpdraft();
      if (Math.random() < 0.55) {
        state.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y + 18,
          vx: (Math.random() - 0.5) * 24,
          vy: 130 + Math.random() * 60,
          r: 2 + Math.random() * 2,
          color: 'rgba(180, 238, 255, 0.85)',
          life: 0.35,
          maxLife: 0.35
        });
      }
    } else {
      state.breeze = Math.min(1, state.breeze + dt * 0.28);
    }

    // Movement
    let ix = 0;
    let iy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;

    if (ix !== 0 || iy !== 0) {
      pointer.mode = 'keyboard';
      const mag = Math.hypot(ix, iy);
      ix /= mag;
      iy /= mag;
      const maxSpd = isBoosting ? 335 : 275;
      p.vx = lerp(p.vx, ix * maxSpd, Math.min(1, dt * 11));
      p.vy = lerp(p.vy, iy * maxSpd, Math.min(1, dt * 11));
    } else if (pointer.mode === 'pointer') {
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const pull = Math.min(340, dist * 7.5);
        p.vx = lerp(p.vx, (dx / dist) * pull, Math.min(1, dt * 13));
        p.vy = lerp(p.vy, (dy / dist) * pull, Math.min(1, dt * 13));
      } else {
        p.vx *= Math.pow(0.05, dt);
        p.vy *= Math.pow(0.05, dt);
      }
    } else {
      // Gentle buoyancy float
      p.vx *= Math.pow(0.04, dt);
      p.vy *= Math.pow(0.04, dt);
    }

    if (isBoosting) {
      p.vy -= 140 * dt;
    }

    p.x = clamp(p.x + p.vx * dt, 26, W - 26);
    p.y = clamp(p.y + p.vy * dt, 76, H - 56);
    p.tilt = lerp(p.tilt, clamp(p.vx / 280, -0.32, 0.32), Math.min(1, dt * 10));
    p.tasselSwing = lerp(p.tasselSwing, clamp(-p.vx / 220, -0.45, 0.45), Math.min(1, dt * 8));

    // Scroll & Altitude progression
    const endlessFactor = state.mode === 'endless' ? Math.min(85, state.altitude * 0.032) : clamp(state.altitude / DAILY_TARGET_ALT, 0, 1) * 38;
    const targetScroll = (108 + endlessFactor) * (isBoosting ? 1.55 : 1.0);
    state.scrollSpeed = lerp(state.scrollSpeed, targetScroll, Math.min(1, dt * 5));

    const altGain = (state.scrollSpeed / 5.4) * dt;
    state.altitude += altGain;
    state.score += altGain * (1.2 + (state.combo - 1) * 0.25);

    while (state.altitude >= state.nextSpawnAlt) {
      if (state.mode === 'daily' && state.nextSpawnAlt > DAILY_TARGET_ALT - 20) {
        state.nextSpawnAlt += 9999;
        break;
      }
      spawnWave();
    }

    // Update Sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.phase += dt * 3.1;
      s.y += (state.scrollSpeed + s.vy) * dt;
      s.x = clamp(s.baseX + Math.sin(s.phase) * 14, 24, W - 24);

      // Gentle magnetic attraction when close
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 78 && dist > 1) {
        s.baseX += (dx / dist) * 115 * dt;
        s.y += (dy / dist) * 115 * dt;
      }

      if (dist < p.radius + s.radius + 4) {
        state.combo = Math.min(12, state.combo + 1);
        state.comboTimer = 3.6;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        const pts = 40 * state.combo;
        state.score += pts;
        state.breeze = Math.min(1, state.breeze + 0.08);
        sound.playSparkChime(state.combo);
        triggerComboBump();
        emitParticles(s.x, s.y, '#ffd778', 10, 105, 0.45);
        addPopup(s.x, s.y - 10, `+${pts}`, '#ffe89c');
        state.sparks.splice(i, 1);
        continue;
      }

      if (s.y > H + 40) {
        state.sparks.splice(i, 1);
      }
    }

    // Update Unlit Lanterns
    for (let i = state.unlitLanterns.length - 1; i >= 0; i--) {
      const l = state.unlitLanterns[i];
      l.phase += dt * 1.9;
      l.y += (state.scrollSpeed + l.vy) * dt;
      l.x = clamp(l.baseX + Math.sin(l.phase) * 18, 30, W - 30);

      const dist = Math.hypot(p.x - l.x, p.y - l.y);
      if (dist < p.radius + l.radius + 6) {
        state.lanternsLit += 1;
        state.combo = Math.min(12, state.combo + 2);
        state.comboTimer = 4.2;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        const pts = 150 * state.combo;
        state.score += pts;
        state.skyFlash = 0.55;
        state.breeze = Math.min(1, state.breeze + 0.25);

        // Uplifting mechanic: every 4 lanterns lit gently restores 1 lost flame petal
        let restored = false;
        if (state.lanternsLit % 4 === 0 && state.petals < MAX_PETALS) {
          state.petals += 1;
          restored = true;
          renderPetals();
        }

        sound.playLanternIgnite(state.combo);
        triggerComboBump();
        emitParticles(l.x, l.y, '#ffb357', 20, 145, 0.7);
        addPopup(
          l.x,
          l.y - 14,
          restored ? `IGNITED! +${pts} +1🔥` : `IGNITED! +${pts}`,
          '#ffd07b'
        );

        state.litLanterns.push({
          x: l.x,
          y: l.y,
          vx: (l.x - p.x) * 0.4,
          vy: -135 - Math.random() * 45,
          alpha: 1
        });
        state.unlitLanterns.splice(i, 1);
        continue;
      }

      if (l.y > H + 50) {
        state.unlitLanterns.splice(i, 1);
      }
    }

    // Update newly lit companion lanterns rising into the sky
    for (let i = state.litLanterns.length - 1; i >= 0; i--) {
      const fl = state.litLanterns[i];
      fl.x += fl.vx * dt;
      fl.y += fl.vy * dt;
      fl.alpha -= dt * 0.35;
      if (fl.y < -60 || fl.alpha <= 0) {
        state.litLanterns.splice(i, 1);
      }
    }

    // Update Hazards (Rain & Storm Gusts)
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const h = state.hazards[i];
      if (h.kind === 'gust') {
        h.phase += dt * 3.2;
        h.x += (h.vx + Math.sin(h.phase) * 25) * dt;
        h.y += (state.scrollSpeed * 0.85 + h.vy) * dt;
        if (h.x < 30 || h.x > W - 30) h.vx *= -1;
      } else {
        h.x += h.vx * dt;
        h.y += (state.scrollSpeed * 0.75 + h.vy) * dt;
      }

      const hitDist = p.radius + h.radius - 5;
      const dist = Math.hypot(p.x - h.x, p.y - h.y);
      if (dist < hitDist && state.invulnTimer <= 0) {
        state.petals -= 1;
        state.combo = 1;
        state.comboTimer = 0;
        state.invulnTimer = 1.6;
        state.screenShake = 8;
        sound.playHit();
        renderPetals();
        emitParticles(p.x, p.y, '#8fc3e8', 16, 130, 0.5);
        addPopup(p.x, p.y - 16, h.kind === 'gust' ? 'Storm Gust!' : 'Cold Rain!', '#9cd5ff');

        if (h.kind === 'rain') {
          state.hazards.splice(i, 1);
        }

        if (state.petals <= 0) {
          finishRun(false);
          return;
        }
        continue;
      }

      if (h.y > H + 70 || h.x < -70 || h.x > W + 70) {
        state.hazards.splice(i, 1);
      }
    }

    // Update Particles & Popups
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    // Check Daily Completion
    if (state.mode === 'daily' && state.altitude >= DAILY_TARGET_ALT) {
      state.altitude = DAILY_TARGET_ALT;
      finishRun(true);
      return;
    }

    updateHud();
  }

  // ---------- Ambient Menu Animation ----------
  const menuLanterns = Array.from({ length: 7 }, (_, i) => ({
    x: 50 + (i * 68) % (W - 80),
    y: 120 + (i * 105) % (H - 120),
    scale: 0.55 + (i % 3) * 0.2,
    speed: 14 + (i % 4) * 5,
    phase: i * 1.1
  }));

  function updateAmbient(dt) {
    state.time += dt;
    for (const ml of menuLanterns) {
      ml.y -= ml.speed * dt;
      ml.phase += dt * 1.4;
      if (ml.y < -50) {
        ml.y = H + 50;
      }
    }
  }

  // ---------- Rendering ----------
  function drawLanternShape(x, y, scale, tilt, lit, flamePulse, tasselSwing = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    if (lit) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 + flamePulse * 10);
      glow.addColorStop(0, 'rgba(255, 224, 140, 0.52)');
      glow.addColorStop(0.45, 'rgba(255, 152, 68, 0.22)');
      glow.addColorStop(1, 'rgba(255, 130, 50, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 66, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swaying tassel
    ctx.strokeStyle = lit ? '#ffcb6b' : '#7b86a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.quadraticCurveTo(tasselSwing * 14, 30, tasselSwing * 20, 39);
    ctx.stroke();

    // Main paper lantern body
    const bodyGrad = ctx.createRadialGradient(0, 2, 2, 0, 0, 24);
    if (lit) {
      bodyGrad.addColorStop(0, '#fff9de');
      bodyGrad.addColorStop(0.45, '#ffca6b');
      bodyGrad.addColorStop(1, '#e86f3a');
    } else {
      bodyGrad.addColorStop(0, '#6a749b');
      bodyGrad.addColorStop(0.6, '#485074');
      bodyGrad.addColorStop(1, '#2b314d');
    }

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical ribs
    ctx.strokeStyle = lit ? 'rgba(155, 58, 18, 0.35)' : 'rgba(18, 22, 40, 0.45)';
    ctx.lineWidth = 1.1;
    for (const rx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.abs(rx) + 0.5, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Wooden top & bottom rims
    ctx.fillStyle = lit ? '#3d1f12' : '#1b2036';
    ctx.fillRect(-9, -22, 18, 4);
    ctx.fillRect(-8, 18, 16, 4);

    // Inner flame dot when lit
    if (lit) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 4, 3.2 + flamePulse * 0.6, 5.2 + flamePulse * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }

    // Determine sky progress
    let skyProgress = 0.14;
    if (state.phase === 'playing' || state.phase === 'paused' || state.phase === 'result') {
      if (state.mode === 'daily') {
        skyProgress = clamp(state.altitude / DAILY_TARGET_ALT, 0, 1);
      } else {
        // Endless cycles smoothly from midnight to sunrise and lingers in golden-twilight waves
        skyProgress = clamp(state.altitude / DAILY_TARGET_ALT, 0, 1);
      }
    }

    const skyColors = sampleSkyGradient(skyProgress);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, skyColors.top);
    bgGrad.addColorStop(1, skyColors.bottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Rising golden sun halo near sunrise
    if (skyProgress > 0.55) {
      const sunAlpha = clamp((skyProgress - 0.55) / 0.45, 0, 1);
      const sunY = lerp(H + 60, H * 0.78, sunAlpha);
      const sunGrad = ctx.createRadialGradient(W / 2, sunY, 10, W / 2, sunY, 270);
      sunGrad.addColorStop(0, `rgba(255, 246, 195, ${0.72 * sunAlpha})`);
      sunGrad.addColorStop(0.4, `rgba(255, 190, 105, ${0.35 * sunAlpha})`);
      sunGrad.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // Twinkling stars (fade out as sunrise arrives)
    const starVis = clamp(1 - skyProgress * 1.15, 0.08, 1);
    for (const st of stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(state.time * st.speed + st.phase);
      const yOffset = (st.y + state.altitude * 0.35) % H;
      ctx.fillStyle = `rgba(255, 248, 228, ${twinkle * starVis * 0.85})`;
      ctx.beginPath();
      ctx.arc(st.x, yOffset, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent moon early in ascent
    if (skyProgress < 0.72) {
      const moonAlpha = clamp(1 - skyProgress / 0.72, 0, 1) * 0.82;
      const my = 95 + skyProgress * 140;
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      ctx.fillStyle = '#fff3d1';
      ctx.beginPath();
      ctx.arc(W - 86, my, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skyColors.top;
      ctx.beginPath();
      ctx.arc(W - 76, my - 5, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft drifting horizon clouds
    for (const c of clouds) {
      const cx = (c.x + state.time * c.drift + W * 4) % (W + 140) - 70;
      const cy = (c.y + state.altitude * 0.75) % (H + 80) - 40;
      ctx.fillStyle = `rgba(255, 232, 215, ${0.06 + skyProgress * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm flash when igniting a lantern
    if (state.skyFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 214, 130, ${state.skyFlash * 0.22})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Menu ambient lanterns
    if (state.phase === 'menu') {
      for (const ml of menuLanterns) {
        drawLanternShape(
          ml.x + Math.sin(ml.phase) * 14,
          ml.y,
          ml.scale,
          Math.sin(ml.phase) * 0.08,
          true,
          Math.sin(ml.phase * 2) * 0.3,
          0,
          0.7
        );
      }
      ctx.restore();
      return;
    }

    // Companion lit lanterns ascending
    for (const fl of state.litLanterns) {
      drawLanternShape(fl.x, fl.y, 0.78, 0, true, 0.3, 0, fl.alpha);
    }

    // Unlit drifting lanterns
    for (const l of state.unlitLanterns) {
      drawLanternShape(l.x, l.y, 0.92, Math.sin(l.phase) * 0.09, false, 0, 0, 0.95);
    }

    // Warm Sparks
    for (const s of state.sparks) {
      const pulse = 0.82 + 0.22 * Math.sin(s.phase * 2);
      const glow = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 20 * pulse);
      glow.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      glow.addColorStop(0.45, 'rgba(255, 198, 92, 0.55)');
      glow.addColorStop(1, 'rgba(255, 160, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffbe6';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4.2 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hazards (Rain & Dark Storm Gusts)
    for (const h of state.hazards) {
      if (h.kind === 'rain') {
        ctx.strokeStyle = 'rgba(170, 218, 255, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.x + 5, h.y - h.len);
        ctx.stroke();
      } else {
        // Dark storm gust cloud with readable indigo-violet rim
        ctx.save();
        ctx.translate(h.x, h.y);
        const r = h.radius;
        const gustGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.25);
        gustGrad.addColorStop(0, 'rgba(23, 29, 58, 0.92)');
        gustGrad.addColorStop(0.7, 'rgba(38, 48, 92, 0.82)');
        gustGrad.addColorStop(1, 'rgba(110, 145, 215, 0)');
        ctx.fillStyle = gustGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.fill();

        // Swirling wind arcs
        ctx.strokeStyle = 'rgba(178, 214, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.68, h.phase, h.phase + Math.PI * 1.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.4, -h.phase * 1.2, -h.phase * 1.2 + Math.PI);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Player Lantern
    const p = state.player;
    const blinkHide = state.invulnTimer > 0 && Math.floor(state.invulnTimer * 14) % 2 === 0;
    if (!blinkHide) {
      const flamePulse = 0.5 + 0.5 * Math.sin(state.time * 12);
      drawLanternShape(p.x, p.y, 1.05, p.tilt, true, flamePulse, p.tasselSwing, 1);

      if (state.invulnTimer > 0) {
        ctx.strokeStyle = 'rgba(255, 232, 175, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 29, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Score & Event Popups
    ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.fillStyle = 'rgba(8, 11, 24, 0.65)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------- Main Loop ----------
  let lastTimestamp = 0;
  function loop(ts) {
    if (!lastTimestamp) lastTimestamp = ts;
    const dt = Math.min(0.05, (ts - lastTimestamp) / 1000);
    lastTimestamp = ts;

    if (state.phase === 'playing') {
      updateGame(dt);
    } else if (state.phase === 'menu') {
      updateAmbient(dt);
    }

    render();
    requestAnimationFrame(loop);
  }

  // ---------- Input Handlers ----------
  function toggleMute() {
    save.muted = !save.muted;
    sound.setMuted(save.muted);
    writeSave(save);
    syncMuteButtons();
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function updatePointerCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = clamp(((clientX - rect.left) / rect.width) * W, 24, W - 24);
    pointer.y = clamp(((clientY - rect.top) / rect.height) * H, 76, H - 54);
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      if (state.phase === 'playing') e.preventDefault();
    }
    keys.add(e.code);

    if (e.code === 'KeyM') {
      toggleMute();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.phase === 'playing' || state.phase === 'paused') {
        togglePause();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('pointerdown', (e) => {
    sound.ensureContext();
    pointer.active = true;
    pointer.mode = 'pointer';
    updatePointerCoords(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') {
      pointer.boosting = true;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (state.phase !== 'playing') return;
    if (e.pointerType === 'mouse' || pointer.active) {
      pointer.mode = 'pointer';
      updatePointerCoords(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', () => {
    pointer.active = false;
    pointer.boosting = false;
  });

  window.addEventListener('pointercancel', () => {
    pointer.active = false;
    pointer.boosting = false;
  });

  // Touch / Mouse Updraft Button
  touchBoostBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.ensureContext();
    pointer.boosting = true;
    touchBoostBtn.classList.add('active');
  });

  const releaseBoostBtn = () => {
    pointer.boosting = false;
    touchBoostBtn.classList.remove('active');
  };
  touchBoostBtn.addEventListener('pointerup', releaseBoostBtn);
  touchBoostBtn.addEventListener('pointerleave', releaseBoostBtn);
  touchBoostBtn.addEventListener('pointercancel', releaseBoostBtn);

  // Buttons
  muteBtn.addEventListener('click', toggleMute);
  menuMuteBtn.addEventListener('click', toggleMute);
  pauseBtn.addEventListener('click', togglePause);

  startDailyBtn.addEventListener('click', () => startGame('daily'));
  startEndlessBtn.addEventListener('click', () => startGame('endless'));

  resumeBtn.addEventListener('click', togglePause);
  restartFromPauseBtn.addEventListener('click', () => startGame(state.mode));
  menuFromPauseBtn.addEventListener('click', () => {
    state.phase = 'menu';
    pauseOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    bottomHud.classList.add('hidden');
    refreshMenuMeta();
    menuOverlay.classList.remove('hidden');
  });

  playAgainBtn.addEventListener('click', () => startGame(state.mode));
  backToMenuBtn.addEventListener('click', () => {
    state.phase = 'menu';
    resultOverlay.classList.add('hidden');
    refreshMenuMeta();
    menuOverlay.classList.remove('hidden');
  });

  copyDailyBtn.addEventListener('click', async () => {
    if (!state.lastShareText) return;
    try {
      await navigator.clipboard.writeText(state.lastShareText);
      copyDailyBtn.textContent = '✓ Copied to Clipboard!';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = state.lastShareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        copyDailyBtn.textContent = '✓ Copied to Clipboard!';
      } catch {
        copyDailyBtn.textContent = 'Select & Copy Card Above';
      }
      document.body.removeChild(ta);
    }
  });

  // Initialize
  syncMuteButtons();
  refreshMenuMeta();
  requestAnimationFrame(loop);
})();
