(() => {
  'use strict';

  // --- DOM Elements ---
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = document.getElementById('canvas-wrap');

  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hud-score');
  const hudDistance = document.getElementById('hud-distance');
  const hudSpeed = document.getElementById('hud-speed');
  const hudComboWrap = document.getElementById('hud-combo-wrap');
  const hudCombo = document.getElementById('hud-combo');
  const nitroFill = document.getElementById('nitro-fill');
  const healthPips = document.getElementById('health-pips');
  const toastBanner = document.getElementById('toast-banner');

  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenGameOver = document.getElementById('screen-gameover');

  const startBest = document.getElementById('start-best');
  const goScore = document.getElementById('go-score');
  const goDistance = document.getElementById('go-distance');
  const goTopSpeed = document.getElementById('go-topspeed');
  const goNearMiss = document.getElementById('go-nearmiss');
  const goBest = document.getElementById('go-best');
  const newRecordBadge = document.getElementById('new-record-badge');

  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnMute = document.getElementById('btn-mute');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnRetry = document.getElementById('btn-retry');
  const btnMenu = document.getElementById('btn-menu');
  const carOptions = document.getElementById('car-options');
  const diffOptions = document.getElementById('diff-options');
  const themeOptions = document.getElementById('theme-options');
  const leaderboardList = document.getElementById('leaderboard-list');
  const chkShowControls = document.getElementById('chk-show-controls');
  const chkAutoGas = document.getElementById('chk-auto-gas');
  const btnTouchToggle = document.getElementById('btn-touch-toggle');
  const touchControls = document.getElementById('touch-controls');

  // --- Constants & Config ---
  const STORAGE_KEY = 'apex_turbo_best_v1';
  const BOARD_KEY = 'apex_turbo_board_v1';
  const LOGICAL_W = 480;
  let LOGICAL_H = 720;

  const LANE_COUNT = 4;
  const ROAD_W = 340;
  const ROAD_LEFT = (LOGICAL_W - ROAD_W) / 2;
  const ROAD_RIGHT = ROAD_LEFT + ROAD_W;
  const LANE_W = ROAD_W / LANE_COUNT;

  const CARS = {
    viper: {
      name: 'Viper GT',
      color: '#ff3b5c',
      accent: '#ffffff',
      maxSpeed: 1080,
      accel: 640,
      handling: 420,
      armor: 3,
    },
    phantom: {
      name: 'Phantom X',
      color: '#00e5ff',
      accent: '#0d1526',
      maxSpeed: 1220,
      accel: 700,
      handling: 450,
      armor: 2,
    },
    titan: {
      name: 'Titan RS',
      color: '#ffb800',
      accent: '#1b1f2e',
      maxSpeed: 1000,
      accel: 580,
      handling: 390,
      armor: 4,
    },
  };

  const TRAFFIC_TYPES = [
    { kind: 'sedan', w: 42, h: 78, speedMin: 240, speedMax: 370, colors: ['#5b8cff', '#9aa5c4', '#e2e8f0', '#a855f7'] },
    { kind: 'sports', w: 42, h: 74, speedMin: 340, speedMax: 480, colors: ['#ff6b35', '#2ee59d', '#f43f5e'] },
    { kind: 'truck', w: 48, h: 110, speedMin: 180, speedMax: 270, colors: ['#64748b', '#475569', '#d97706'] },
  ];

  const DIFFICULTIES = {
    easy: {
      label: 'Easy',
      trafficSpeedMult: 0.8,
      spawnIntervalMult: 1.35,
      maxWaveCars: 1,
      switchBonus: 0,
      scoreMult: 0.85,
      bonusArmor: 1,
      cruiseBase: 460,
    },
    normal: {
      label: 'Normal',
      trafficSpeedMult: 1.0,
      spawnIntervalMult: 1.0,
      maxWaveCars: 2,
      switchBonus: 0.15,
      scoreMult: 1.0,
      bonusArmor: 0,
      cruiseBase: 540,
    },
    hard: {
      label: 'Hard',
      trafficSpeedMult: 1.25,
      spawnIntervalMult: 0.74,
      maxWaveCars: 3,
      switchBonus: 0.35,
      scoreMult: 1.5,
      bonusArmor: 0,
      cruiseBase: 640,
    },
  };

  const THEMES = {
    night: {
      label: 'Neon Night',
      grass: '#0d1a1a',
      road: '#1b2030',
      curbA: '#ff3b5c',
      curbB: '#e2e8f0',
      grip: 1.0,
      scoreMult: 1.0,
      rain: false,
    },
    sunset: {
      label: 'Sunset',
      grass: '#261822',
      road: '#241d2e',
      curbA: '#ffb800',
      curbB: '#fef08a',
      grip: 1.0,
      scoreMult: 1.0,
      rain: false,
    },
    rain: {
      label: 'Rain Storm',
      grass: '#09131c',
      road: '#141b29',
      curbA: '#00e5ff',
      curbB: '#94a3b8',
      grip: 0.88,
      scoreMult: 1.1,
      rain: true,
    },
  };

  // --- Sound Engine (Web Audio API) ---
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.engineOsc = null;
      this.engineGain = null;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Subtle continuous engine hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain.gain.value = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    setEngine(speedRatio, active) {
      if (!this.ctx || !this.engineGain) return;
      const targetGain = this.muted || !active ? 0 : 0.035;
      const targetFreq = 48 + speedRatio * 95;
      this.engineGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.06);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.06);
    }

    tone(freq, endFreq, duration, type = 'sine', volume = 0.12) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    coin() {
      this.tone(740, 1180, 0.12, 'triangle', 0.11);
    }

    nitroPickup() {
      this.tone(420, 960, 0.18, 'sawtooth', 0.08);
    }

    shieldPickup() {
      this.tone(520, 780, 0.22, 'sine', 0.12);
    }

    nearMiss() {
      this.tone(320, 620, 0.14, 'sine', 0.08);
    }

    crash() {
      this.tone(150, 38, 0.28, 'sawtooth', 0.18);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this.setEngine(0, false);
      return this.muted;
    }
  }

  const sfx = new SoundEngine();

  // --- Game State ---
  let selectedCarKey = 'viper';
  let selectedDiffKey = 'normal';
  let selectedThemeKey = 'night';
  let showOnScreenControls = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;
  let autoAccelerate = true;
  if (chkShowControls) chkShowControls.checked = showOnScreenControls;

  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  startBest.textContent = bestScore.toLocaleString();

  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    nitro: false,
  };
  let pointerSteer = 0; // -1 left, 0 none, 1 right

  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let lastTime = 0;
  let toastTimer = 0;

  const game = {
    score: 0,
    distance: 0, // meters
    speed: 320,
    topSpeedKmh: 0,
    nearMisses: 0,
    combo: 1,
    comboTimer: 0,
    roadOffset: 0,
    spawnTimer: 0,
    pickupTimer: 1.5,
    shakeTime: 0,
    shakePower: 0,
    level: 1,
    nextMilestoneKm: 1,
    player: {
      x: LOGICAL_W / 2,
      y: LOGICAL_H - 130,
      w: 44,
      h: 82,
      vx: 0,
      tilt: 0,
      nitro: 100,
      usingNitro: false,
      hp: 3,
      maxHp: 3,
      shield: false,
      magnetTimer: 0,
      invuln: 0,
    },
    traffic: [],
    pickups: [],
    particles: [],
    floatTexts: [],
    scenery: [],
    rainDrops: [],
  };

  // --- Resize & Canvas Setup ---
  function resizeCanvas() {
    const rect = canvasWrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    LOGICAL_H = Math.max(560, Math.round(LOGICAL_W * (rect.height / rect.width)));
    game.player.y = LOGICAL_H - 125;
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Show on-screen controls when toggled or on touch/narrow screens
  function updateTouchVisibility() {
    touchControls.classList.toggle('hidden', !showOnScreenControls || state !== 'playing');
  }

  // --- Helpers ---
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function laneCenter(laneIndex) {
    return ROAD_LEFT + LANE_W * (laneIndex + 0.5);
  }

  function showToast(text) {
    toastBanner.textContent = text;
    toastBanner.classList.remove('hidden');
    toastTimer = 1.8;
  }

  function renderHealthPips() {
    healthPips.innerHTML = '';
    for (let i = 0; i < game.player.maxHp; i++) {
      const pip = document.createElement('span');
      pip.className = 'pip' + (i < game.player.hp ? ' active' : '');
      healthPips.appendChild(pip);
    }
    if (game.player.shield) {
      const s = document.createElement('span');
      s.className = 'pip shield';
      healthPips.appendChild(s);
    }
  }

  function initScenery() {
    game.scenery = [];
    for (let y = -40; y < LOGICAL_H + 80; y += 90) {
      game.scenery.push({ side: 'left', x: rand(14, ROAD_LEFT - 22), y, size: rand(12, 18), type: Math.random() < 0.35 ? 'lamp' : 'tree' });
      game.scenery.push({ side: 'right', x: rand(ROAD_RIGHT + 22, LOGICAL_W - 14), y: y + 45, size: rand(12, 18), type: Math.random() < 0.35 ? 'lamp' : 'tree' });
    }
    game.rainDrops = Array.from({ length: 45 }, () => ({
      x: rand(0, LOGICAL_W),
      y: rand(0, LOGICAL_H),
      len: rand(14, 26),
      spd: rand(650, 920),
    }));
  }

  function resetGame() {
    const spec = CARS[selectedCarKey];
    const diff = DIFFICULTIES[selectedDiffKey];
    game.score = 0;
    game.distance = 0;
    game.speed = 360;
    game.topSpeedKmh = 0;
    game.nearMisses = 0;
    game.combo = 1;
    game.comboTimer = 0;
    game.roadOffset = 0;
    game.spawnTimer = 0.6;
    game.pickupTimer = 1.8;
    game.shakeTime = 0;
    game.shakePower = 0;
    game.level = 1;
    game.nextMilestoneKm = 1;

    game.player.x = LOGICAL_W / 2;
    game.player.y = LOGICAL_H - 125;
    game.player.vx = 0;
    game.player.tilt = 0;
    game.player.nitro = 100;
    game.player.usingNitro = false;
    game.player.hp = spec.armor + diff.bonusArmor;
    game.player.maxHp = spec.armor + diff.bonusArmor;
    game.player.shield = false;
    game.player.magnetTimer = 0;
    game.player.invuln = 0;

    game.traffic = [];
    game.pickups = [];
    game.particles = [];
    game.floatTexts = [];
    initScenery();
    renderHealthPips();
  }

  function startRace() {
    sfx.init();
    sfx.resume();
    resetGame();
    state = 'playing';
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenGameOver.classList.add('hidden');
    hud.classList.remove('hidden');
    updateTouchVisibility();
    showToast('GO! DODGE TRAFFIC!');
  }

  function pauseRace() {
    if (state !== 'playing') return;
    state = 'paused';
    sfx.setEngine(0, false);
    screenPause.classList.remove('hidden');
    updateTouchVisibility();
  }

  function resumeRace() {
    if (state !== 'paused') return;
    state = 'playing';
    screenPause.classList.add('hidden');
    updateTouchVisibility();
  }

  function saveAndRenderLeaderboard(finalScore) {
    let board = [];
    try {
      board = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]');
    } catch {
      board = [];
    }
    board.push({
      score: finalScore,
      car: CARS[selectedCarKey].name,
      diff: DIFFICULTIES[selectedDiffKey].label,
    });
    board.sort((a, b) => b.score - a.score);
    board = board.slice(0, 5);
    localStorage.setItem(BOARD_KEY, JSON.stringify(board));

    if (leaderboardList) {
      leaderboardList.innerHTML = board
        .map(
          (entry, idx) =>
            `<li><span>#${idx + 1} ${entry.car} (${entry.diff})</span><strong>${entry.score.toLocaleString()}</strong></li>`
        )
        .join('');
    }
  }

  function endRace() {
    state = 'gameover';
    sfx.setEngine(0, false);
    hud.classList.add('hidden');
    updateTouchVisibility();

    const finalScore = Math.floor(game.score);
    let isNewRecord = false;
    if (finalScore > bestScore) {
      bestScore = finalScore;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
      isNewRecord = true;
    }

    goScore.textContent = finalScore.toLocaleString();
    goDistance.textContent = (game.distance / 1000).toFixed(2) + ' km';
    goTopSpeed.textContent = Math.round(game.topSpeedKmh) + ' km/h';
    goNearMiss.textContent = String(game.nearMisses);
    goBest.textContent = bestScore.toLocaleString();
    startBest.textContent = bestScore.toLocaleString();
    newRecordBadge.classList.toggle('hidden', !isNewRecord);
    saveAndRenderLeaderboard(finalScore);

    screenGameOver.classList.remove('hidden');
  }

  // --- Spawning ---
  function spawnTrafficWave() {
    const diff = DIFFICULTIES[selectedDiffKey];
    const progress = Math.min(1, game.distance / 5500);
    const extraWaveChance = 0.25 + progress * 0.4;
    const maxCarsInWave = Math.min(diff.maxWaveCars, Math.random() < extraWaveChance ? diff.maxWaveCars : 1);
    const lanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5);

    let spawned = 0;
    for (const lane of lanes) {
      if (spawned >= maxCarsInWave) break;
      const x = laneCenter(lane);
      // Avoid overlapping an existing car near the top
      const blocked = game.traffic.some((t) => Math.abs(t.x - x) < 48 && t.y < 150);
      if (blocked) continue;

      const template = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
      const color = template.colors[Math.floor(Math.random() * template.colors.length)];
      const baseSpeed = (rand(template.speedMin, template.speedMax) + progress * 90) * diff.trafficSpeedMult;

      game.traffic.push({
        kind: template.kind,
        lane,
        targetLane: lane,
        x,
        y: -template.h - rand(10, 60),
        w: template.w,
        h: template.h,
        speed: baseSpeed,
        color,
        nearMissed: false,
        canSwitch: Math.random() < diff.switchBonus + progress * 0.2,
        switchChecked: false,
      });
      spawned++;
    }
  }

  function spawnPickup() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = laneCenter(lane);
    const blocked = game.traffic.some((t) => Math.abs(t.x - x) < 40 && t.y < 100);
    if (blocked) return;

    const r = Math.random();
    let type = 'coin';
    if (r < 0.2) type = 'nitro';
    else if (r < 0.3 && !game.player.shield) type = 'shield';
    else if (r < 0.38 && game.player.hp < game.player.maxHp) type = 'repair';
    else if (r < 0.45 && game.player.magnetTimer <= 0) type = 'magnet';

    game.pickups.push({
      type,
      x,
      y: -30,
      radius: 14,
      pulse: 0,
    });
  }

  function emitParticles(x, y, color, count = 8, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const spd = rand(40, 200) * speedScale;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: rand(0.22, 0.5),
        maxLife: 0.5,
        size: rand(2.5, 5.5),
        color,
      });
    }
  }

  function addFloatText(x, y, text, color = '#00e5ff') {
    game.floatTexts.push({ x, y, text, color, life: 0.9 });
  }

  // --- Update Loop ---
  function update(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastBanner.classList.add('hidden');
    }

    if (state !== 'playing') return;

    const spec = CARS[selectedCarKey];
    const diff = DIFFICULTIES[selectedDiffKey];
    const theme = THEMES[selectedThemeKey];
    const p = game.player;

    // Speed & Nitro
    const wantsNitro = keys.nitro && p.nitro > 4;
    p.usingNitro = wantsNitro;

    let targetMax = spec.maxSpeed + game.level * 22;
    let accel = spec.accel;

    if (wantsNitro) {
      targetMax *= 1.28;
      accel *= 1.8;
      p.nitro = Math.max(0, p.nitro - 28 * dt);
      if (Math.random() < 0.7) {
        game.particles.push({
          x: p.x + rand(-8, 8),
          y: p.y + p.h / 2 + 4,
          vx: rand(-25, 25),
          vy: rand(160, 280),
          life: 0.22,
          maxLife: 0.22,
          size: rand(4, 7),
          color: Math.random() < 0.5 ? '#00e5ff' : '#ff6b35',
        });
      }
    } else {
      p.nitro = Math.min(100, p.nitro + 6 * dt);
    }

    if (keys.up) {
      game.speed = Math.min(targetMax, game.speed + accel * dt);
    } else if (keys.down) {
      game.speed = Math.max(200, game.speed - accel * 1.45 * dt);
    } else if (autoAccelerate) {
      const cruise = wantsNitro ? targetMax : Math.min(targetMax, diff.cruiseBase + game.level * 30);
      if (game.speed < cruise) {
        game.speed = Math.min(cruise, game.speed + accel * 0.55 * dt);
      } else {
        game.speed = Math.max(cruise, game.speed - 220 * dt);
      }
    } else {
      // Manual throttle mode: coast gently down toward idle speed
      const idleSpeed = wantsNitro ? targetMax : 240;
      if (game.speed < idleSpeed) {
        game.speed = Math.min(idleSpeed, game.speed + accel * 0.6 * dt);
      } else {
        game.speed = Math.max(idleSpeed, game.speed - 180 * dt);
      }
    }

    const kmh = game.speed * 0.24;
    if (kmh > game.topSpeedKmh) game.topSpeedKmh = kmh;
    sfx.setEngine(Math.min(1, game.speed / 1300), true);

    // Steering (Keyboard + On-Screen + Pointer/Touch Canvas)
    let steerDir = 0;
    if (keys.left) steerDir -= 1;
    if (keys.right) steerDir += 1;
    if (steerDir === 0 && pointerSteer !== 0) steerDir = pointerSteer;

    const targetVx = steerDir * spec.handling * theme.grip;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * (14 * theme.grip));
    p.x += p.vx * dt;
    p.tilt = (p.vx / spec.handling) * 0.14;

    const minX = ROAD_LEFT + p.w / 2 + 6;
    const maxX = ROAD_RIGHT - p.w / 2 - 6;
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }

    if (p.invuln > 0) p.invuln -= dt;
    if (p.magnetTimer > 0) p.magnetTimer -= dt;
    if (game.shakeTime > 0) game.shakeTime -= dt;

    // Combo decay
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) game.combo = 1;
    }

    // Distance, score, level & milestones
    const meters = (game.speed * dt) / 14;
    game.distance += meters;
    game.score += meters * 1.5 * diff.scoreMult * theme.scoreMult * (wantsNitro ? 1.5 : 1);

    if (game.distance >= game.nextMilestoneKm * 1000) {
      showToast(`${game.nextMilestoneKm}.0 KM MILESTONE! +250`);
      game.score += 250;
      game.nextMilestoneKm += 1;
    }

    const newLevel = 1 + Math.floor(game.distance / 800);
    if (newLevel > game.level) {
      game.level = newLevel;
      showToast(`SECTOR ${game.level} — SPEED UP!`);
    }

    // Scroll road & scenery
    game.roadOffset = (game.roadOffset + game.speed * dt) % 80;
    for (const s of game.scenery) {
      s.y += game.speed * dt;
      if (s.y > LOGICAL_H + 50) {
        s.y = -50;
        s.x = s.side === 'left' ? rand(14, ROAD_LEFT - 22) : rand(ROAD_RIGHT + 22, LOGICAL_W - 14);
      }
    }

    // Spawners
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnTrafficWave();
      const baseInterval = Math.max(0.4, (1.18 - game.level * 0.065) * diff.spawnIntervalMult);
      game.spawnTimer = rand(baseInterval * 0.75, baseInterval * 1.15);
    }

    game.pickupTimer -= dt;
    if (game.pickupTimer <= 0) {
      spawnPickup();
      game.pickupTimer = rand(1.6, 3.0);
    }

    // Traffic update & collisions
    for (let i = game.traffic.length - 1; i >= 0; i--) {
      const t = game.traffic[i];
      t.y += (game.speed - t.speed) * dt;

      // Occasional lane switch
      if (t.canSwitch && !t.switchChecked && t.y > 120 && t.y < LOGICAL_H * 0.45) {
        t.switchChecked = true;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const nextLane = t.lane + dir;
        if (nextLane >= 0 && nextLane < LANE_COUNT) {
          const nextX = laneCenter(nextLane);
          const clear = !game.traffic.some(
            (other) => other !== t && Math.abs(other.x - nextX) < 42 && Math.abs(other.y - t.y) < 130
          );
          if (clear) t.targetLane = nextLane;
        }
      }

      const targetX = laneCenter(t.targetLane);
      t.x += (targetX - t.x) * Math.min(1, dt * 5);

      // Collision AABB (slightly forgiving hitbox)
      const hitW = (p.w + t.w) * 0.42;
      const hitH = (p.h + t.h) * 0.44;
      const dx = Math.abs(p.x - t.x);
      const dy = Math.abs(p.y - t.y);

      if (dx < hitW && dy < hitH) {
        if (p.invuln <= 0) {
          sfx.crash();
          emitParticles((p.x + t.x) / 2, (p.y + t.y) / 2, '#ff3b5c', 18, 1.4);
          game.shakeTime = 0.28;
          game.shakePower = 9;
          game.combo = 1;

          if (p.shield) {
            p.shield = false;
            p.invuln = 1.4;
            addFloatText(p.x, p.y - 45, 'SHIELD SAVED!', '#00e5ff');
          } else {
            p.hp -= 1;
            p.invuln = 1.4;
            game.speed = Math.max(240, game.speed * 0.55);
            if (p.hp <= 0) {
              renderHealthPips();
              endRace();
              return;
            }
          }
          renderHealthPips();
        }
        // Knock traffic car away
        game.traffic.splice(i, 1);
        continue;
      }

      // Near miss bonus
      if (!t.nearMissed && dy < hitH + 22 && dx < hitW + 28 && t.y > p.y - 10) {
        t.nearMissed = true;
        game.nearMisses += 1;
        game.combo = Math.min(5, game.combo + 1);
        game.comboTimer = 3.2;
        const bonus = 120 * game.combo;
        game.score += bonus;
        p.nitro = Math.min(100, p.nitro + 10);
        sfx.nearMiss();
        addFloatText(p.x, p.y - 50, `NEAR MISS! +${bonus}`, '#ffb800');
      }

      if (t.y > LOGICAL_H + 140 || t.y < -300) {
        game.traffic.splice(i, 1);
      }
    }

    // Pickups update
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.y += game.speed * dt;
      pk.pulse += dt * 6;

      // Magnet attraction for coins
      if (pk.type === 'coin' && p.magnetTimer > 0) {
        const mdx = p.x - pk.x;
        const mdy = p.y - pk.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < 210 && mdist > 1) {
          pk.x += (mdx / mdist) * 440 * dt;
          pk.y += (mdy / mdist) * 440 * dt;
        }
      }

      const dist = Math.hypot(p.x - pk.x, p.y - pk.y);
      if (dist < pk.radius + 26) {
        if (pk.type === 'coin') {
          const pts = 100 * game.combo;
          game.score += pts;
          sfx.coin();
          emitParticles(pk.x, pk.y, '#ffb800', 10);
          addFloatText(pk.x, pk.y - 20, `+${pts}`, '#ffb800');
        } else if (pk.type === 'nitro') {
          p.nitro = Math.min(100, p.nitro + 35);
          sfx.nitroPickup();
          emitParticles(pk.x, pk.y, '#00e5ff', 12);
          addFloatText(pk.x, pk.y - 20, 'NITRO +35%', '#00e5ff');
        } else if (pk.type === 'shield') {
          p.shield = true;
          renderHealthPips();
          sfx.shieldPickup();
          emitParticles(pk.x, pk.y, '#2ee59d', 12);
          addFloatText(pk.x, pk.y - 20, 'SHIELD ON!', '#2ee59d');
        } else if (pk.type === 'repair') {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          renderHealthPips();
          sfx.shieldPickup();
          emitParticles(pk.x, pk.y, '#2ee59d', 12);
          addFloatText(pk.x, pk.y - 20, 'ARMOR +1', '#2ee59d');
        } else if (pk.type === 'magnet') {
          p.magnetTimer = 7;
          sfx.nitroPickup();
          emitParticles(pk.x, pk.y, '#c084fc', 12);
          addFloatText(pk.x, pk.y - 20, 'COIN MAGNET!', '#c084fc');
        }
        game.pickups.splice(i, 1);
        continue;
      }

      if (pk.y > LOGICAL_H + 40) {
        game.pickups.splice(i, 1);
      }
    }

    // Rain animation
    if (theme.rain) {
      for (const rd of game.rainDrops) {
        rd.y += rd.spd * dt;
        rd.x -= 90 * dt;
        if (rd.y > LOGICAL_H) {
          rd.y = -20;
          rd.x = rand(0, LOGICAL_W + 40);
        }
      }
    }

    // Particles & Float Texts
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) game.particles.splice(i, 1);
    }

    for (let i = game.floatTexts.length - 1; i >= 0; i--) {
      const ft = game.floatTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt;
      if (ft.life <= 0) game.floatTexts.splice(i, 1);
    }

    // Update HUD
    hudScore.textContent = Math.floor(game.score).toLocaleString();
    hudDistance.textContent = (game.distance / 1000).toFixed(2) + ' km';
    hudSpeed.textContent = Math.round(kmh) + ' km/h';
    nitroFill.style.width = `${Math.round(p.nitro)}%`;
    if (hudComboWrap && hudCombo) {
      hudComboWrap.classList.toggle('hidden', game.combo <= 1);
      hudCombo.textContent = `x${game.combo}`;
    }
  }

  // --- Rendering ---
  function drawCar(x, y, w, h, color, accent, tilt = 0, isPlayer = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 3, -h / 2 + 5, w, h, 9);
    ctx.fill();

    // Headlight beams for player
    if (isPlayer) {
      const grad = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - 130);
      grad.addColorStop(0, 'rgba(255, 250, 210, 0.28)');
      grad.addColorStop(1, 'rgba(255, 250, 210, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-w * 0.35, -h / 2);
      ctx.lineTo(-w * 0.85, -h / 2 - 130);
      ctx.lineTo(w * 0.85, -h / 2 - 130);
      ctx.lineTo(w * 0.35, -h / 2);
      ctx.closePath();
      ctx.fill();
    }

    // Body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 9);
    ctx.fill();

    // Racing stripe
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(-4, -h / 2 + 3, 8, h - 6);
    }

    // Windshield & Cabin
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h * 0.22, w * 0.72, h * 0.38, 5);
    ctx.fill();

    // Windshield glare
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.3, -h * 0.19, w * 0.6, h * 0.12, 3);
    ctx.fill();

    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-w * 0.38, -h / 2 + 2, 7, 4);
    ctx.fillRect(w * 0.38 - 7, -h / 2 + 2, 7, 4);

    // Taillights
    ctx.fillStyle = isPlayer && keys.down ? '#ff1e42' : '#ef4444';
    ctx.fillRect(-w * 0.38, h / 2 - 5, 8, 4);
    ctx.fillRect(w * 0.38 - 8, h / 2 - 5, 8, 4);

    ctx.restore();
  }

  function render() {
    ctx.save();
    const scaleX = canvas.width / LOGICAL_W;
    const scaleY = canvas.height / LOGICAL_H;
    ctx.scale(scaleX, scaleY);

    // Screen shake
    if (game.shakeTime > 0) {
      const mag = game.shakePower * (game.shakeTime / 0.28);
      ctx.translate(rand(-mag, mag), rand(-mag, mag));
    }

    const theme = THEMES[selectedThemeKey];

    // Grass / Off-road
    ctx.fillStyle = theme.grass;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Road surface
    ctx.fillStyle = theme.road;
    ctx.fillRect(ROAD_LEFT, 0, ROAD_W, LOGICAL_H);

    // Rumble strips
    const stripH = 40;
    const startY = (game.roadOffset % (stripH * 2)) - stripH * 2;
    for (let y = startY; y < LOGICAL_H + stripH; y += stripH) {
      const isAlt = Math.floor((y - startY) / stripH) % 2 === 0;
      ctx.fillStyle = isAlt ? theme.curbA : theme.curbB;
      ctx.fillRect(ROAD_LEFT - 8, y, 8, stripH);
      ctx.fillRect(ROAD_RIGHT, y, 8, stripH);
    }

    // Lane dividers
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const lx = ROAD_LEFT + lane * LANE_W - 2;
      for (let y = game.roadOffset - 80; y < LOGICAL_H + 40; y += 80) {
        ctx.fillRect(lx, y, 4, 38);
      }
    }

    // Scenery
    for (const s of game.scenery) {
      if (s.type === 'tree') {
        ctx.fillStyle = '#13382c';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d5240';
        ctx.beginPath();
        ctx.arc(s.x - 2, s.y - 2, s.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Pickups
    for (const pk of game.pickups) {
      const r = pk.radius + Math.sin(pk.pulse) * 2;
      ctx.save();
      ctx.translate(pk.x, pk.y);
      if (pk.type === 'coin') {
        ctx.fillStyle = 'rgba(255, 184, 0, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffb800';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 1);
      } else if (pk.type === 'nitro') {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.roundRect(-8, -12, 16, 24, 5);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N', 0, 1);
      } else if (pk.type === 'shield') {
        ctx.fillStyle = 'rgba(46, 229, 157, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2ee59d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pk.type === 'repair') {
        ctx.fillStyle = 'rgba(46, 229, 157, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2ee59d';
        ctx.fillRect(-3, -9, 6, 18);
        ctx.fillRect(-9, -3, 18, 6);
      } else {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M', 0, 1);
      }
      ctx.restore();
    }

    // Traffic cars
    for (const t of game.traffic) {
      drawCar(t.x, t.y, t.w, t.h, t.color, null, 0, false);
    }

    // Player car
    const p = game.player;
    const spec = CARS[selectedCarKey];
    const blink = p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0;
    if (!blink) {
      drawCar(p.x, p.y, p.w, p.h, spec.color, spec.accent, p.tilt, true);
    }

    // Shield ring
    if (p.shield) {
      ctx.strokeStyle = 'rgba(46, 229, 157, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.w * 0.78, p.h * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Magnet aura
    if (p.magnetTimer > 0) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Rain overlay
    if (theme.rain) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
      ctx.lineWidth = 1.5;
      for (const rd of game.rainDrops) {
        ctx.beginPath();
        ctx.moveTo(rd.x, rd.y);
        ctx.lineTo(rd.x - 4, rd.y + rd.len);
        ctx.stroke();
      }
    }

    // Speed lines when using nitro
    if (p.usingNitro && state === 'playing') {
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const lx = rand(ROAD_LEFT, ROAD_RIGHT);
        const ly = rand(0, LOGICAL_H);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 45);
        ctx.stroke();
      }
    }

    // Particles
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating texts
    for (const ft of game.floatTexts) {
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.fillStyle = ft.color;
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- Input Handling ---
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      keys.nitro = true;
      if (state === 'playing') e.preventDefault();
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') pauseRace();
      else if (state === 'paused') resumeRace();
    }
    if (code === 'KeyM') {
      const muted = sfx.toggleMute();
      btnMute.textContent = muted ? '🔇' : '🔊';
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keys.nitro = false;
  });

  // Touch button bindings
  function bindTouch(id, keyName) {
    const el = document.getElementById(id);
    if (!el) return;
    const set = (val) => (e) => {
      e.preventDefault();
      keys[keyName] = val;
    };
    el.addEventListener('touchstart', set(true), { passive: false });
    el.addEventListener('touchend', set(false), { passive: false });
    el.addEventListener('touchcancel', set(false), { passive: false });
    el.addEventListener('mousedown', set(true));
    el.addEventListener('mouseup', set(false));
    el.addEventListener('mouseleave', set(false));
  }

  bindTouch('touch-steer-left', 'left');
  bindTouch('touch-steer-right', 'right');
  bindTouch('touch-gas', 'up');
  bindTouch('touch-brake', 'down');
  bindTouch('touch-nitro', 'nitro');

  // Canvas pointer/touch steering (left/right half of road)
  function handleCanvasPointer(clientX) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    pointerSteer = clientX < rect.left + rect.width / 2 ? -1 : 1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'playing') return;
    handleCanvasPointer(e.clientX);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state !== 'playing' || e.buttons === 0) return;
    handleCanvasPointer(e.clientX);
  });
  window.addEventListener('pointerup', () => {
    pointerSteer = 0;
  });
  window.addEventListener('pointercancel', () => {
    pointerSteer = 0;
  });

  // UI Buttons
  carOptions.addEventListener('click', (e) => {
    const card = e.target.closest('.car-card');
    if (!card) return;
    selectedCarKey = card.dataset.car;
    carOptions.querySelectorAll('.car-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
  });

  diffOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.diff-btn');
    if (!btn) return;
    selectedDiffKey = btn.dataset.diff;
    diffOptions.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  });

  themeOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-btn');
    if (!btn) return;
    selectedThemeKey = btn.dataset.theme;
    themeOptions.querySelectorAll('.theme-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
  });

  chkShowControls.addEventListener('change', () => {
    showOnScreenControls = chkShowControls.checked;
    updateTouchVisibility();
  });

  chkAutoGas.addEventListener('change', () => {
    autoAccelerate = chkAutoGas.checked;
  });

  btnTouchToggle.addEventListener('click', () => {
    showOnScreenControls = !showOnScreenControls;
    chkShowControls.checked = showOnScreenControls;
    updateTouchVisibility();
  });

  btnStart.addEventListener('click', startRace);
  btnRetry.addEventListener('click', startRace);
  btnRestartPause.addEventListener('click', startRace);
  btnPause.addEventListener('click', pauseRace);
  btnResume.addEventListener('click', resumeRace);

  btnMenu.addEventListener('click', () => {
    state = 'menu';
    screenGameOver.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  btnMute.addEventListener('click', () => {
    sfx.init();
    const muted = sfx.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  });

  // Initialize road preview in background
  initScenery();
  requestAnimationFrame(loop);
})();
