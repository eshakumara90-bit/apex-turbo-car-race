(() => {
  'use strict';

  // --- DOM Elements ---
  const canvas = document.getElementById('game-canvas');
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

  const LANE_COUNT = 4;
  const ROAD_W = 14;
  const LANE_W = ROAD_W / LANE_COUNT; // 3.5
  const ROAD_HALF = ROAD_W / 2;       // 7.0
  const WORLD_SPEED_SCALE = 0.095;    // maps arcade speed (~360-1300) to 3D units/sec

  const CARS = {
    viper: {
      name: 'Viper GT',
      color: 0xff3b5c,
      accent: 0xffffff,
      maxSpeed: 1080,
      accel: 640,
      handling: 18.5,
      armor: 3,
    },
    phantom: {
      name: 'Phantom X',
      color: 0x00e5ff,
      accent: 0x0d1526,
      maxSpeed: 1220,
      accel: 700,
      handling: 20.5,
      armor: 2,
    },
    titan: {
      name: 'Titan RS',
      color: 0xffb800,
      accent: 0x1b1f2e,
      maxSpeed: 1000,
      accel: 580,
      handling: 16.5,
      armor: 4,
    },
  };

  const TRAFFIC_TYPES = [
    { kind: 'sedan', w: 1.85, h: 1.15, l: 3.9, speedMin: 240, speedMax: 370, colors: [0x5b8cff, 0x9aa5c4, 0xe2e8f0, 0xa855f7] },
    { kind: 'sports', w: 1.9, h: 1.0, l: 3.8, speedMin: 340, speedMax: 480, colors: [0xff6b35, 0x2ee59d, 0xf43f5e] },
    { kind: 'truck', w: 2.2, h: 2.1, l: 6.2, speedMin: 180, speedMax: 270, colors: [0x64748b, 0x475569, 0xd97706] },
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
      sky: 0x090d1a,
      fog: 0x090d1a,
      grass: 0x0d1b1e,
      road: 0x1a1f2e,
      curb: 0xff3b5c,
      lamp: 0x00e5ff,
      grip: 1.0,
      scoreMult: 1.0,
      rain: false,
    },
    sunset: {
      label: 'Sunset',
      sky: 0x2b1628,
      fog: 0x2b1628,
      grass: 0x24161f,
      road: 0x221d2b,
      curb: 0xffb800,
      lamp: 0xffb800,
      grip: 1.0,
      scoreMult: 1.0,
      rain: false,
    },
    rain: {
      label: 'Rain Storm',
      sky: 0x08101c,
      fog: 0x08101c,
      grass: 0x08131a,
      road: 0x121824,
      curb: 0x00e5ff,
      lamp: 0x38bdf8,
      grip: 0.86,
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

    coin() { this.tone(740, 1180, 0.12, 'triangle', 0.11); }
    nitroPickup() { this.tone(420, 960, 0.18, 'sawtooth', 0.08); }
    shieldPickup() { this.tone(520, 780, 0.22, 'sine', 0.12); }
    nearMiss() { this.tone(320, 620, 0.14, 'sine', 0.08); }
    crash() { this.tone(150, 38, 0.28, 'sawtooth', 0.18); }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this.setEngine(0, false);
      return this.muted;
    }
  }

  const sfx = new SoundEngine();

  // --- Three.js Scene Setup ---
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(THEMES.night.sky);
  scene.fog = new THREE.Fog(THEMES.night.fog, 55, 195);

  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 240);
  camera.position.set(0, 5.2, 10.8);
  camera.lookAt(0, 1.4, -18);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
  dirLight.position.set(14, 28, 16);
  scene.add(dirLight);

  // Road & Ground
  const groundMat = new THREE.MeshLambertMaterial({ color: THEMES.night.grass });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.05, -90);
  scene.add(groundMesh);

  const roadMat = new THREE.MeshLambertMaterial({ color: THEMES.night.road });
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 260), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0, -90);
  scene.add(roadMesh);

  // Side curbs / rails
  const curbMat = new THREE.MeshBasicMaterial({ color: THEMES.night.curb });
  const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 260), curbMat);
  leftCurb.position.set(-ROAD_HALF - 0.18, 0.14, -90);
  scene.add(leftCurb);

  const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 260), curbMat);
  rightCurb.position.set(ROAD_HALF + 0.18, 0.14, -90);
  scene.add(rightCurb);

  // Dashed lane lines
  const dashGeo = new THREE.PlaneGeometry(0.18, 4.2);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 });
  const laneDashes = [];
  for (let lane = 1; lane < LANE_COUNT; lane++) {
    const lx = -ROAD_HALF + lane * LANE_W;
    for (let z = -200; z <= 20; z += 11) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.02, z);
      scene.add(dash);
      laneDashes.push(dash);
    }
  }

  // Roadside Scenery (Trees & Streetlamps)
  const sceneryItems = [];
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: THEMES.night.lamp });

  function createSceneryItem(side, z, isLamp) {
    const group = new THREE.Group();
    const xBase = side * (ROAD_HALF + 2.4 + (isLamp ? 0 : Math.random() * 10));
    if (isLamp) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.8, 6), poleMat);
      pole.position.y = 2.4;
      group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), poleMat);
      arm.position.set(-side * 0.65, 4.7, 0);
      group.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.35), lampBulbMat);
      bulb.position.set(-side * 1.2, 4.6, 0);
      group.add(bulb);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 6), trunkMat);
      trunk.position.y = 0.7;
      group.add(trunk);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.6, 7), leafMat);
      cone.position.y = 2.9;
      group.add(cone);
    }
    group.position.set(xBase, 0, z);
    scene.add(group);
    return { mesh: group, isLamp, side };
  }

  for (let z = -200; z <= 20; z += 18) {
    sceneryItems.push(createSceneryItem(-1, z, Math.abs(z) % 36 === 0));
    sceneryItems.push(createSceneryItem(1, z - 9, Math.abs(z) % 36 === 0));
  }

  // 3D Rain Particles
  const rainCount = 260;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 34;
    const ry = Math.random() * 16;
    const rz = -Math.random() * 65 + 10;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.15;
    rainPositions[i * 6 + 4] = ry - 1.2;
    rainPositions[i * 6 + 5] = rz;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  scene.add(rainLines);

  // --- 3D Mesh Builders ---
  function buildCarMesh({ color, accent, w = 1.9, h = 1.0, l = 3.9, kind = 'sports', isPlayer = false }) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshPhongMaterial({ color, shininess: 80 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111827 });

    if (kind === 'truck') {
      // Cargo trailer
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.85, l * 0.68), bodyMat);
      cargo.position.set(0, h * 0.55, l * 0.14);
      group.add(cargo);
      // Cab
      const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.65, l * 0.28), new THREE.MeshPhongMaterial({ color: 0xe2e8f0 }));
      cab.position.set(0, h * 0.45, -l * 0.34);
      group.add(cab);
      // Windshield
      const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, h * 0.26, 0.1), darkMat);
      win.position.set(0, h * 0.58, -l * 0.48);
      group.add(win);
    } else {
      // Lower chassis
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.48, l), bodyMat);
      chassis.position.y = h * 0.36;
      group.add(chassis);

      // Cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h * 0.44, l * 0.46), darkMat);
      cabin.position.set(0, h * 0.75, 0.1);
      group.add(cabin);

      // Racing stripe
      if (accent !== null && accent !== undefined) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.2, h * 0.5, l * 0.99),
          new THREE.MeshBasicMaterial({ color: accent })
        );
        stripe.position.y = h * 0.37;
        group.add(stripe);
      }

      // Spoiler for sports / player
      if (kind === 'sports' || isPlayer) {
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, 0.1, 0.35), bodyMat);
        spoiler.position.set(0, h * 0.78, l * 0.44);
        group.add(spoiler);
      }
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wx = w * 0.48;
    const wz = l * 0.32;
    [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].forEach(([x, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(x, 0.36, z);
      group.add(wheel);
    });

    // Headlights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-w * 0.32, w * 0.32].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
      hl.position.set(hx, h * 0.38, -l / 2 - 0.02);
      group.add(hl);
    });

    // Taillights
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const taillights = [];
    [-w * 0.32, w * 0.32].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), tlMat);
      tl.position.set(tx, h * 0.4, l / 2 + 0.02);
      group.add(tl);
      taillights.push(tl);
    });

    // Player extras: Nitro flames & shield bubble
    let flames = null;
    let shieldBubble = null;
    let magnetRing = null;
    if (isPlayer) {
      const flameGeo = new THREE.ConeGeometry(0.22, 1.1, 8);
      flameGeo.rotateX(Math.PI / 2);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85 });
      const f1 = new THREE.Mesh(flameGeo, flameMat);
      f1.position.set(-0.42, 0.3, l / 2 + 0.5);
      const f2 = new THREE.Mesh(flameGeo, flameMat);
      f2.position.set(0.42, 0.3, l / 2 + 0.5);
      flames = new THREE.Group();
      flames.add(f1, f2);
      flames.visible = false;
      group.add(flames);

      shieldBubble = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0x2ee59d, wireframe: true, transparent: true, opacity: 0.35 })
      );
      shieldBubble.position.y = 0.8;
      shieldBubble.visible = false;
      group.add(shieldBubble);

      magnetRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.07, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.75 })
      );
      magnetRing.rotation.x = Math.PI / 2;
      magnetRing.position.y = 0.35;
      magnetRing.visible = false;
      group.add(magnetRing);
    }

    return { group, taillights, tlMat, flames, shieldBubble, magnetRing };
  }

  function buildPickupMesh(type) {
    const group = new THREE.Group();
    if (type === 'coin') {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.22, 16),
        new THREE.MeshPhongMaterial({ color: 0xffb800, emissive: 0x78350f, shininess: 90 })
      );
      coin.rotation.x = Math.PI / 2;
      group.add(coin);
    } else if (type === 'nitro') {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 1.3, 12),
        new THREE.MeshPhongMaterial({ color: 0x00e5ff, emissive: 0x0369a1 })
      );
      group.add(can);
    } else if (type === 'shield') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.16, 10, 20),
        new THREE.MeshPhongMaterial({ color: 0x2ee59d, emissive: 0x065f46 })
      );
      group.add(ring);
    } else if (type === 'repair') {
      const mat = new THREE.MeshPhongMaterial({ color: 0x2ee59d, emissive: 0x065f46 });
      group.add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.3, 0.35), mat));
      group.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.35), mat));
    } else {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.75),
        new THREE.MeshPhongMaterial({ color: 0xc084fc, emissive: 0x581c87 })
      );
      group.add(orb);
    }
    group.position.y = 1.0;
    scene.add(group);
    return group;
  }

  // --- Game State ---
  let selectedCarKey = 'viper';
  let selectedDiffKey = 'normal';
  let selectedThemeKey = 'night';
  let showOnScreenControls = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;
  let autoAccelerate = true;
  if (chkShowControls) chkShowControls.checked = showOnScreenControls;

  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  startBest.textContent = bestScore.toLocaleString();

  const keys = { left: false, right: false, up: false, down: false, nitro: false };
  let pointerSteer = 0;

  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let lastTime = 0;
  let toastTimer = 0;

  let playerObj = buildCarMesh({ ...CARS[selectedCarKey], isPlayer: true });
  scene.add(playerObj.group);

  const game = {
    score: 0,
    distance: 0,
    speed: 360,
    topSpeedKmh: 0,
    nearMisses: 0,
    combo: 1,
    comboTimer: 0,
    spawnTimer: 0.6,
    pickupTimer: 1.8,
    shakeTime: 0,
    shakePower: 0,
    level: 1,
    nextMilestoneKm: 1,
    player: {
      x: 0,
      vx: 0,
      w: 1.9,
      l: 3.9,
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
  };

  // --- Resize ---
  function resizeCanvas() {
    const rect = canvasWrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function updateTouchVisibility() {
    touchControls.classList.toggle('hidden', !showOnScreenControls || state !== 'playing');
  }

  function applyTheme(key) {
    const t = THEMES[key];
    scene.background.setHex(t.sky);
    scene.fog.color.setHex(t.fog);
    groundMat.color.setHex(t.grass);
    roadMat.color.setHex(t.road);
    curbMat.color.setHex(t.curb);
    lampBulbMat.color.setHex(t.lamp);
    rainLines.visible = t.rain;
  }

  function rebuildPlayerMesh() {
    scene.remove(playerObj.group);
    playerObj = buildCarMesh({ ...CARS[selectedCarKey], isPlayer: true });
    scene.add(playerObj.group);
  }

  // --- Helpers ---
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function laneX(laneIndex) {
    return -ROAD_HALF + LANE_W * (laneIndex + 0.5);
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

  function clearEntities() {
    for (const t of game.traffic) scene.remove(t.meshObj.group);
    for (const pk of game.pickups) scene.remove(pk.mesh);
    for (const pt of game.particles) scene.remove(pt.mesh);
    game.traffic = [];
    game.pickups = [];
    game.particles = [];
  }

  function resetGame() {
    clearEntities();
    rebuildPlayerMesh();
    applyTheme(selectedThemeKey);

    const spec = CARS[selectedCarKey];
    const diff = DIFFICULTIES[selectedDiffKey];
    game.score = 0;
    game.distance = 0;
    game.speed = 360;
    game.topSpeedKmh = 0;
    game.nearMisses = 0;
    game.combo = 1;
    game.comboTimer = 0;
    game.spawnTimer = 0.5;
    game.pickupTimer = 1.6;
    game.shakeTime = 0;
    game.shakePower = 0;
    game.level = 1;
    game.nextMilestoneKm = 1;

    game.player.x = 0;
    game.player.vx = 0;
    game.player.nitro = 100;
    game.player.usingNitro = false;
    game.player.hp = spec.armor + diff.bonusArmor;
    game.player.maxHp = spec.armor + diff.bonusArmor;
    game.player.shield = false;
    game.player.magnetTimer = 0;
    game.player.invuln = 0;

    playerObj.group.position.set(0, 0, 0);
    playerObj.group.rotation.set(0, 0, 0);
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
    showToast('GO! DODGE 3D TRAFFIC!');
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
      const x = laneX(lane);
      const blocked = game.traffic.some((t) => Math.abs(t.x - x) < 2.2 && t.z < -145);
      if (blocked) continue;

      const tpl = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
      const color = tpl.colors[Math.floor(Math.random() * tpl.colors.length)];
      const baseSpeed = (rand(tpl.speedMin, tpl.speedMax) + progress * 90) * diff.trafficSpeedMult;
      const z = -195 - rand(0, 22);

      const meshObj = buildCarMesh({ color, accent: null, w: tpl.w, h: tpl.h, l: tpl.l, kind: tpl.kind });
      meshObj.group.position.set(x, 0, z);
      scene.add(meshObj.group);

      game.traffic.push({
        kind: tpl.kind,
        lane,
        targetLane: lane,
        x,
        z,
        w: tpl.w,
        l: tpl.l,
        speed: baseSpeed,
        meshObj,
        nearMissed: false,
        canSwitch: Math.random() < diff.switchBonus + progress * 0.2,
        switchChecked: false,
      });
      spawned++;
    }
  }

  function spawnPickup() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = laneX(lane);
    const blocked = game.traffic.some((t) => Math.abs(t.x - x) < 2.0 && t.z < -150);
    if (blocked) return;

    const r = Math.random();
    let type = 'coin';
    if (r < 0.2) type = 'nitro';
    else if (r < 0.3 && !game.player.shield) type = 'shield';
    else if (r < 0.38 && game.player.hp < game.player.maxHp) type = 'repair';
    else if (r < 0.45 && game.player.magnetTimer <= 0) type = 'magnet';

    const z = -185;
    const mesh = buildPickupMesh(type);
    mesh.position.set(x, 1.0, z);

    game.pickups.push({ type, x, z, mesh });
  }

  const particleGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  function emitParticles(x, y, z, color, count = 10) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      game.particles.push({
        mesh,
        vx: rand(-7, 7),
        vy: rand(2, 9),
        vz: rand(-7, 7),
        life: rand(0.25, 0.55),
      });
    }
  }

  // --- Update Loop ---
  function update(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastBanner.classList.add('hidden');
    }

    // Idle background scroll on menu
    if (state !== 'playing') {
      const idleMove = 24 * dt;
      for (const d of laneDashes) {
        d.position.z += idleMove;
        if (d.position.z > 22) d.position.z -= 220;
      }
      for (const s of sceneryItems) {
        s.mesh.position.z += idleMove;
        if (s.mesh.position.z > 22) s.mesh.position.z -= 216;
      }
      return;
    }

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

    // Steering
    let steerDir = 0;
    if (keys.left) steerDir -= 1;
    if (keys.right) steerDir += 1;
    if (steerDir === 0 && pointerSteer !== 0) steerDir = pointerSteer;

    const targetVx = steerDir * spec.handling * theme.grip;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * (14 * theme.grip));
    p.x += p.vx * dt;

    const bound = ROAD_HALF - p.w * 0.55;
    if (p.x < -bound) {
      p.x = -bound;
      p.vx = 0;
    } else if (p.x > bound) {
      p.x = bound;
      p.vx = 0;
    }

    playerObj.group.position.x = p.x;
    playerObj.group.rotation.y = -p.vx * 0.018;
    playerObj.group.rotation.z = -p.vx * 0.009;
    playerObj.tlMat.color.setHex(keys.down ? 0xff1e42 : 0xef4444);

    if (playerObj.flames) {
      playerObj.flames.visible = wantsNitro;
      if (wantsNitro) {
        const s = rand(0.85, 1.35);
        playerObj.flames.scale.set(1, 1, s);
      }
    }
    if (playerObj.shieldBubble) {
      playerObj.shieldBubble.visible = p.shield;
      if (p.shield) playerObj.shieldBubble.rotation.y += dt * 1.8;
    }
    if (playerObj.magnetRing) {
      playerObj.magnetRing.visible = p.magnetTimer > 0;
      if (p.magnetTimer > 0) playerObj.magnetRing.rotation.z += dt * 3;
    }

    if (p.invuln > 0) {
      p.invuln -= dt;
      playerObj.group.visible = Math.floor(p.invuln * 14) % 2 === 0;
    } else {
      playerObj.group.visible = true;
    }

    if (p.magnetTimer > 0) p.magnetTimer -= dt;
    if (game.shakeTime > 0) game.shakeTime -= dt;

    // Camera follow & FOV kick
    const targetFov = wantsNitro ? 74 : 62 + Math.min(6, (game.speed - 360) / 140);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    let camX = p.x * 0.48;
    let camY = 5.1;
    if (game.shakeTime > 0) {
      const mag = game.shakePower * (game.shakeTime / 0.28);
      camX += rand(-mag, mag);
      camY += rand(-mag * 0.6, mag * 0.6);
    }
    camera.position.set(camX, camY, 10.8);
    camera.lookAt(p.x * 0.62, 1.3, -18);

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

    // Scroll world
    const worldDz = game.speed * WORLD_SPEED_SCALE * dt;
    for (const d of laneDashes) {
      d.position.z += worldDz;
      if (d.position.z > 22) d.position.z -= 220;
    }
    for (const s of sceneryItems) {
      s.mesh.position.z += worldDz;
      if (s.mesh.position.z > 22) s.mesh.position.z -= 216;
    }

    // Rain update
    if (theme.rain) {
      const pos = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        pos[i * 6 + 1] -= 32 * dt;
        pos[i * 6 + 4] -= 32 * dt;
        pos[i * 6 + 2] += worldDz * 0.6;
        pos[i * 6 + 5] += worldDz * 0.6;
        if (pos[i * 6 + 1] < 0 || pos[i * 6 + 2] > 14) {
          const rx = (Math.random() - 0.5) * 34;
          const ry = rand(10, 18);
          const rz = -Math.random() * 65 + 10;
          pos[i * 6] = rx;
          pos[i * 6 + 1] = ry;
          pos[i * 6 + 2] = rz;
          pos[i * 6 + 3] = rx - 0.15;
          pos[i * 6 + 4] = ry - 1.2;
          pos[i * 6 + 5] = rz;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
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
      game.pickupTimer = rand(1.5, 2.8);
    }

    // Traffic update & collisions
    for (let i = game.traffic.length - 1; i >= 0; i--) {
      const t = game.traffic[i];
      t.z += (game.speed - t.speed) * WORLD_SPEED_SCALE * dt;

      if (t.canSwitch && !t.switchChecked && t.z > -120 && t.z < -40) {
        t.switchChecked = true;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const nextLane = t.lane + dir;
        if (nextLane >= 0 && nextLane < LANE_COUNT) {
          const nextX = laneX(nextLane);
          const clear = !game.traffic.some(
            (other) => other !== t && Math.abs(other.x - nextX) < 2.2 && Math.abs(other.z - t.z) < 10
          );
          if (clear) t.targetLane = nextLane;
        }
      }

      const targetX = laneX(t.targetLane);
      t.x += (targetX - t.x) * Math.min(1, dt * 5);
      t.meshObj.group.position.set(t.x, 0, t.z);

      const hitW = (p.w + t.w) * 0.44;
      const hitL = (p.l + t.l) * 0.44;
      const dx = Math.abs(p.x - t.x);
      const dz = Math.abs(t.z);

      if (dx < hitW && dz < hitL) {
        if (p.invuln <= 0) {
          sfx.crash();
          emitParticles((p.x + t.x) / 2, 1.0, t.z / 2, 0xff3b5c, 14);
          game.shakeTime = 0.28;
          game.shakePower = 0.45;
          game.combo = 1;

          if (p.shield) {
            p.shield = false;
            p.invuln = 1.4;
            showToast('SHIELD ABSORBED HIT!');
          } else {
            p.hp -= 1;
            p.invuln = 1.4;
            game.speed = Math.max(240, game.speed * 0.55);
            if (p.hp <= 0) {
              renderHealthPips();
              scene.remove(t.meshObj.group);
              game.traffic.splice(i, 1);
              endRace();
              return;
            }
          }
          renderHealthPips();
        }
        scene.remove(t.meshObj.group);
        game.traffic.splice(i, 1);
        continue;
      }

      // Near miss
      if (!t.nearMissed && dz < hitL + 1.5 && dx < hitW + 1.4 && t.z > -1.0) {
        t.nearMissed = true;
        game.nearMisses += 1;
        game.combo = Math.min(5, game.combo + 1);
        game.comboTimer = 3.2;
        const bonus = 120 * game.combo;
        game.score += bonus;
        p.nitro = Math.min(100, p.nitro + 10);
        sfx.nearMiss();
        showToast(`NEAR MISS x${game.combo}! +${bonus}`);
      }

      if (t.z > 20 || t.z < -240) {
        scene.remove(t.meshObj.group);
        game.traffic.splice(i, 1);
      }
    }

    // Pickups update
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.z += worldDz;
      pk.mesh.rotation.y += dt * 3.2;

      if (pk.type === 'coin' && p.magnetTimer > 0) {
        const mdx = p.x - pk.x;
        const mdz = -pk.z;
        const mdist = Math.hypot(mdx, mdz);
        if (mdist < 18 && mdist > 0.1) {
          pk.x += (mdx / mdist) * 24 * dt;
          pk.z += (mdz / mdist) * 24 * dt;
        }
      }

      pk.mesh.position.set(pk.x, 1.0 + Math.sin(pk.z * 0.25) * 0.18, pk.z);

      if (Math.hypot(p.x - pk.x, pk.z) < 2.2) {
        if (pk.type === 'coin') {
          const pts = 100 * game.combo;
          game.score += pts;
          sfx.coin();
          emitParticles(pk.x, 1.0, pk.z, 0xffb800, 8);
        } else if (pk.type === 'nitro') {
          p.nitro = Math.min(100, p.nitro + 35);
          sfx.nitroPickup();
          emitParticles(pk.x, 1.0, pk.z, 0x00e5ff, 10);
          showToast('NITRO +35%');
        } else if (pk.type === 'shield') {
          p.shield = true;
          renderHealthPips();
          sfx.shieldPickup();
          emitParticles(pk.x, 1.0, pk.z, 0x2ee59d, 10);
          showToast('SHIELD ACTIVATED!');
        } else if (pk.type === 'repair') {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          renderHealthPips();
          sfx.shieldPickup();
          emitParticles(pk.x, 1.0, pk.z, 0x2ee59d, 10);
          showToast('ARMOR +1');
        } else if (pk.type === 'magnet') {
          p.magnetTimer = 7;
          sfx.nitroPickup();
          emitParticles(pk.x, 1.0, pk.z, 0xc084fc, 10);
          showToast('COIN MAGNET (7s)!');
        }
        scene.remove(pk.mesh);
        game.pickups.splice(i, 1);
        continue;
      }

      if (pk.z > 16) {
        scene.remove(pk.mesh);
        game.pickups.splice(i, 1);
      }
    }

    // 3D Particles
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 18 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        scene.remove(pt.mesh);
        game.particles.splice(i, 1);
      }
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

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    renderer.render(scene, camera);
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

  // Canvas pointer/touch steering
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
  window.addEventListener('pointerup', () => { pointerSteer = 0; });
  window.addEventListener('pointercancel', () => { pointerSteer = 0; });

  // UI Buttons
  carOptions.addEventListener('click', (e) => {
    const card = e.target.closest('.car-card');
    if (!card) return;
    selectedCarKey = card.dataset.car;
    carOptions.querySelectorAll('.car-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    rebuildPlayerMesh();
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
    applyTheme(selectedThemeKey);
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

  requestAnimationFrame(loop);
})();
