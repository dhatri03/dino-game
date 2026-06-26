/* ================================================================
   CHROME DINO GAME — script.js
   Pure Vanilla JavaScript — no external libraries
   ================================================================ */

'use strict';

/* ================================================================
   SECTION 1 — CONSTANTS & CONFIGURATION
   ================================================================ */
const CONFIG = {
  // Physics
  GRAVITY:           0.6,
  JUMP_FORCE:       -12.5,
  TERMINAL_VELOCITY: 12,
  DUCK_GRAVITY_MOD:  1.6,    // faster fall when ducking

  // Speed
  INITIAL_SPEED:     5,
  MAX_SPEED:         18,
  SPEED_INCREMENT:   0.0008, // per frame

  // Obstacle timing (ms)
  SPAWN_MIN:         700,
  SPAWN_MAX:         2000,

  // Ground / layout
  GROUND_HEIGHT:     24,      // px
  DINO_LEFT:         60,      // px from left
  DINO_NORMAL_HEIGHT:47,
  DINO_DUCK_HEIGHT:  30,
  DINO_NORMAL_WIDTH: 44,
  DINO_DUCK_WIDTH:   58,

  // Scoring
  SCORE_PER_FRAME:   0.15,
  SCORE_MILESTONE:   100,     // flash / sound every N points
  NIGHT_CYCLE:       700,     // switch every N points

  // Difficulty thresholds
  DIFFICULTIES: [
    { score: 0,    label: 'Easy',    spawnMin: 700,  spawnMax: 2000, birdRate: 0 },
    { score: 300,  label: 'Normal',  spawnMin: 600,  spawnMax: 1600, birdRate: 0.15 },
    { score: 800,  label: 'Hard',    spawnMin: 500,  spawnMax: 1200, birdRate: 0.30 },
    { score: 1500, label: 'Extreme', spawnMin: 400,  spawnMax: 900,  birdRate: 0.45 },
  ],

  // Birds start appearing at:
  BIRD_SCORE_THRESHOLD: 400,

  // Bird heights (px from ground)
  BIRD_HEIGHTS: [80, 130, 175],

  // Cloud generation
  CLOUD_INTERVAL_MIN: 2000,
  CLOUD_INTERVAL_MAX: 5000,

  // Animation
  DINO_FPS:          8,       // run animation frames per second
  RUN_FRAME_INTERVAL:125,     // ms per run frame (1000/8)
};

/* ================================================================
   SECTION 2 — GAME STATE
   ================================================================ */
const state = {
  // Mode flags
  running:      false,
  paused:       false,
  gameOver:     false,
  nightMode:    false,
  muted:        false,
  slowMo:       false,

  // Physics
  dinoY:        0,         // pixels above ground
  velocityY:    0,
  jumping:      false,
  ducking:      false,
  onGround:     true,

  // Scoring
  score:        0,
  highScore:    0,
  lastMilestone:0,
  nightCycleCount: 0,

  // Counters
  jumpCount:    0,
  gamesPlayed:  0,
  bestScore:    0,
  currentCombo: 0,
  nearMissCombo:0,

  // Speed
  currentSpeed: CONFIG.INITIAL_SPEED,

  // Timing
  lastTime:     0,
  deltaTime:    0,
  frameCount:   0,
  fps:          60,
  fpsTimer:     0,
  fpsFrames:    0,

  // Run animation
  runFrame:     0,
  runTimer:     0,

  // Spawn timers
  obstacleTimer:  0,
  obstacleDelay:  1200,
  cloudTimer:     0,
  cloudDelay:     3000,

  // Obstacle pool
  obstacles:    [],
  clouds:       [],
  birds:        [],

  // Ground scroll
  groundX:      0,

  // Stars
  stars:        [],

  // Moon
  moonX:        0,

  // Achievements
  achievements: {},

  // Animation frame id
  rafId:        null,

  // Hitbox hitbox reduction (px on each side for fair collision)
  HIT_SHRINK:   4,
};

/* ================================================================
   SECTION 3 — DOM REFERENCES
   ================================================================ */
const dom = {
  loadingScreen:    document.getElementById('loading-screen'),
  loadingBar:       document.getElementById('loading-bar'),
  gameContainer:    document.getElementById('game-container'),
  nightOverlay:     document.getElementById('night-overlay'),
  starsLayer:       document.getElementById('stars-layer'),
  moon:             document.getElementById('moon'),
  cloudsLayer:      document.getElementById('clouds-layer'),
  groundStrip1:     document.getElementById('ground-strip-1'),
  groundStrip2:     document.getElementById('ground-strip-2'),
  obstaclesLayer:   document.getElementById('obstacles-layer'),
  dino:             document.getElementById('dino'),
  dinoSprite:       document.getElementById('dino-sprite'),
  dustContainer:    document.getElementById('dust-container'),
  birdsLayer:       document.getElementById('birds-layer'),
  particlesLayer:   document.getElementById('particles-layer'),

  // Overlays
  startScreen:      document.getElementById('start-screen'),
  countdownScreen:  document.getElementById('countdown-screen'),
  countdownNumber:  document.getElementById('countdown-number'),
  pauseScreen:      document.getElementById('pause-screen'),
  gameoverScreen:   document.getElementById('gameover-screen'),

  // Score
  currentScore:     document.getElementById('current-score-value'),
  highScoreVal:     document.getElementById('high-score-value'),
  startHi:          document.getElementById('start-hi'),
  scoreFlash:       document.getElementById('score-flash'),
  gameoverScore:    document.getElementById('gameover-score-val'),
  gameoverBest:     document.getElementById('gameover-best-val'),

  // HUD buttons
  btnPause:         document.getElementById('btn-pause'),
  btnRestart:       document.getElementById('btn-restart'),
  btnMute:          document.getElementById('btn-mute'),
  btnFullscreen:    document.getElementById('btn-fullscreen'),
  restartBtn:       document.getElementById('restart-btn'),

  // Stats
  statFps:          document.getElementById('stat-fps'),
  statSpeed:        document.getElementById('stat-speed'),
  statDiff:         document.getElementById('stat-diff'),
  statJumps:        document.getElementById('stat-jumps'),
  statGames:        document.getElementById('stat-games'),
  statBest:         document.getElementById('stat-best'),
  statsPanel:       document.getElementById('stats-panel'),
  achievementsPanel:document.getElementById('achievements-panel'),
  achievementsList: document.getElementById('achievements-list'),
  achievementToast: document.getElementById('achievement-toast'),

  // Combo
  comboDisplay:     document.getElementById('combo-display'),
};

/* ================================================================
   SECTION 4 — AUDIO ENGINE
   ================================================================ */
const Audio = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function playTone(frequency, type, duration, gainVal = 0.15) {
    if (state.muted) return;
    try {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ac.currentTime);
      gain.gain.setValueAtTime(gainVal, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + duration);
    } catch (e) { /* ignore audio errors */ }
  }

  return {
    jump() {
      playTone(320, 'square', 0.12, 0.12);
      setTimeout(() => playTone(480, 'square', 0.08, 0.08), 60);
    },
    point() {
      playTone(880, 'sine', 0.06, 0.1);
      setTimeout(() => playTone(1100, 'sine', 0.08, 0.1), 60);
    },
    collision() {
      playTone(100, 'sawtooth', 0.3, 0.3);
      setTimeout(() => playTone(80, 'sawtooth', 0.25, 0.25), 100);
    },
    gameOver() {
      playTone(160, 'square', 0.15, 0.2);
      setTimeout(() => playTone(120, 'sawtooth', 0.2,  0.3),  80);
      setTimeout(() => playTone(80,  'sawtooth', 0.25, 0.35), 200);
    },
    achievement() {
      [440, 550, 660, 880].forEach((f, i) => {
        setTimeout(() => playTone(f, 'sine', 0.1, 0.12), i * 80);
      });
    },
  };
})();

/* ================================================================
   SECTION 5 — STORAGE
   ================================================================ */
const Storage = (() => {
  const KEY = 'dinogame_data';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function save(data) {
    try {
      const existing = load();
      localStorage.setItem(KEY, JSON.stringify({ ...existing, ...data }));
    } catch { /* ignore quota errors */ }
  }

  return { load, save };
})();

/* ================================================================
   SECTION 6 — ACHIEVEMENTS
   ================================================================ */
const ACHIEVEMENT_DEFS = [
  { id: 'first_jump',   icon: '🦘', label: 'First Jump',       check: (s) => s.jumpCount >= 1 },
  { id: 'score_100',    icon: '💯', label: '100 Points',        check: (s) => s.score >= 100 },
  { id: 'score_500',    icon: '⭐', label: '500 Points',        check: (s) => s.score >= 500 },
  { id: 'score_1000',   icon: '🏆', label: '1000 Points',       check: (s) => s.score >= 1000 },
  { id: 'night_surv',   icon: '🌙', label: 'Night Survivor',    check: (s) => s.nightMode && s.score >= 50 },
  { id: 'bird_dodger',  icon: '🐦', label: 'Bird Dodger',       check: (s) => s.score >= CONFIG.BIRD_SCORE_THRESHOLD + 200 },
  { id: 'marathon',     icon: '🏃', label: 'Marathon Runner',   check: (s) => s.score >= 5000 },
  { id: 'perfect_10',   icon: '✨', label: 'Perfect 10 Jumps',  check: (s) => s.jumpCount >= 10 },
];

function initAchievements() {
  const data = Storage.load();
  state.achievements = data.achievements || {};
  renderAchievementsList();
}

function checkAchievements() {
  ACHIEVEMENT_DEFS.forEach(def => {
    if (!state.achievements[def.id] && def.check(state)) {
      state.achievements[def.id] = true;
      Storage.save({ achievements: state.achievements });
      showAchievementToast(`${def.icon} ${def.label}`);
      Audio.achievement();
      updateAchievementItem(def.id, true);
    }
  });
}

function renderAchievementsList() {
  dom.achievementsList.innerHTML = '';
  ACHIEVEMENT_DEFS.forEach(def => {
    const el = document.createElement('div');
    el.className = 'achievement-item' + (state.achievements[def.id] ? ' unlocked' : '');
    el.id = `ach-${def.id}`;
    el.innerHTML = `<span class="achievement-icon">${def.icon}</span><span>${def.label}</span>`;
    dom.achievementsList.appendChild(el);
  });
}

function updateAchievementItem(id, unlocked) {
  const el = document.getElementById(`ach-${id}`);
  if (el) el.classList.toggle('unlocked', unlocked);
}

function showAchievementToast(text) {
  dom.achievementToast.textContent = text;
  dom.achievementToast.classList.remove('visible');
  void dom.achievementToast.offsetWidth; // reflow
  dom.achievementToast.classList.add('visible');
  setTimeout(() => dom.achievementToast.classList.remove('visible'), 2600);
}

/* ================================================================
   SECTION 7 — CHROME T-REX SVG SPRITE SYSTEM
   Pixel-accurate SVG matching the real Chromium offline dino.
   ViewBox is 88×94 (2x original) for crisp sub-pixel edges.
   fill="currentColor" inherits from CSS `color` on #dino.
   Eye uses fill="var(--background,#fff)" for day/night support.
   ================================================================ */

// Shared SVG namespace
const NS = 'http://www.w3.org/2000/svg';

// ---- Chrome T-Rex pixel data (88×94 @ 2x = 44×47 @ 1x) ----
// Each rectangle: [x, y, width, height]
// Coordinates derived from the actual Chromium sprite sheet.

// Body parts shared by all standing/running/jump frames
const TREX_BODY = `
  <!-- ===== HEAD ===== -->
  <!-- Head main block -->
  <rect x="34" y="0"  width="54" height="4"/>
  <rect x="30" y="4"  width="58" height="4"/>
  <rect x="28" y="8"  width="60" height="4"/>
  <rect x="26" y="12" width="62" height="4"/>
  <rect x="24" y="16" width="64" height="4"/>
  <rect x="22" y="20" width="66" height="4"/>
  <rect x="22" y="24" width="66" height="4"/>
  <rect x="22" y="28" width="64" height="4"/>
  <!-- Eye (white) -->
  <rect x="60" y="4"  width="10" height="10" fill="var(--background,#fff)"/>
  <!-- Lower jaw / chin area -->
  <rect x="56" y="28" width="32" height="4"/>
  <rect x="56" y="32" width="28" height="4"/>
  <rect x="56" y="36" width="22" height="4"/>

  <!-- ===== NECK ===== -->
  <rect x="22" y="32" width="36" height="4"/>
  <rect x="20" y="36" width="38" height="4"/>
  <rect x="18" y="40" width="38" height="4"/>

  <!-- ===== BODY ===== -->
  <rect x="8"  y="44" width="50" height="4"/>
  <rect x="6"  y="48" width="52" height="4"/>
  <rect x="4"  y="52" width="54" height="4"/>
  <rect x="4"  y="56" width="52" height="4"/>
  <rect x="4"  y="60" width="50" height="4"/>
  <rect x="4"  y="64" width="48" height="4"/>
  <rect x="6"  y="68" width="46" height="4"/>

  <!-- ===== ARM (small stub, right side) ===== -->
  <rect x="44" y="44" width="18" height="4"/>
  <rect x="44" y="48" width="14" height="4"/>
  <rect x="46" y="52" width="10" height="4"/>

  <!-- ===== TAIL (tapers lower-left) ===== -->
  <rect x="0"  y="64" width="8"  height="4"/>
  <rect x="0"  y="60" width="6"  height="4"/>
  <rect x="2"  y="56" width="4"  height="4"/>
  <rect x="2"  y="52" width="4"  height="4"/>
  <rect x="4"  y="48" width="4"  height="4"/>
  <rect x="4"  y="44" width="2"  height="4"/>
`;

// Leg sets per animation frame
const LEGS = {
  // Standing still — both legs parallel
  stand: `
    <rect x="16" y="72" width="14" height="4"/>
    <rect x="16" y="76" width="14" height="4"/>
    <rect x="16" y="80" width="14" height="4"/>
    <rect x="34" y="72" width="14" height="4"/>
    <rect x="34" y="76" width="14" height="4"/>
    <rect x="34" y="80" width="14" height="4"/>
    <!-- Feet -->
    <rect x="14" y="84" width="16" height="4"/>
    <rect x="14" y="88" width="16" height="4"/>
    <rect x="32" y="84" width="16" height="4"/>
    <rect x="32" y="88" width="16" height="4"/>
  `,

  // Run frame 1: left leg forward/down, right leg back/raised
  run1: `
    <!-- Left leg forward (full stride) -->
    <rect x="14" y="72" width="14" height="4"/>
    <rect x="14" y="76" width="14" height="4"/>
    <rect x="12" y="80" width="14" height="4"/>
    <rect x="12" y="84" width="18" height="4"/>
    <rect x="10" y="88" width="18" height="4"/>
    <!-- Right leg raised/back -->
    <rect x="34" y="72" width="12" height="4"/>
    <rect x="36" y="76" width="14" height="4"/>
    <rect x="36" y="80" width="12" height="4"/>
    <rect x="34" y="84" width="8"  height="4"/>
  `,

  // Run frame 2: right leg forward/down, left leg back/raised
  run2: `
    <!-- Left leg raised/back -->
    <rect x="16" y="72" width="12" height="4"/>
    <rect x="14" y="76" width="14" height="4"/>
    <rect x="14" y="80" width="12" height="4"/>
    <rect x="16" y="84" width="8"  height="4"/>
    <!-- Right leg forward (full stride) -->
    <rect x="34" y="72" width="14" height="4"/>
    <rect x="34" y="76" width="14" height="4"/>
    <rect x="36" y="80" width="14" height="4"/>
    <rect x="36" y="84" width="18" height="4"/>
    <rect x="38" y="88" width="18" height="4"/>
  `,

  // Jump — legs together and slightly extended
  jump: `
    <rect x="16" y="72" width="14" height="4"/>
    <rect x="34" y="72" width="14" height="4"/>
    <rect x="16" y="76" width="14" height="4"/>
    <rect x="34" y="76" width="14" height="4"/>
    <rect x="16" y="80" width="14" height="4"/>
    <rect x="34" y="80" width="14" height="4"/>
    <rect x="14" y="84" width="18" height="4"/>
    <rect x="32" y="84" width="18" height="4"/>
  `,
};

// Dead: same body but with X eyes instead of white eye
const TREX_DEAD_BODY = TREX_BODY.replace(
  '<rect x="60" y="4"  width="10" height="10" fill="var(--background,#fff)"/>',
  `<!-- X eyes (dead) -->
   <rect x="60" y="4"  width="10" height="10" fill="var(--background,#fff)"/>
   <rect x="60" y="4"  width="4" height="4"   fill="currentColor"/>
   <rect x="66" y="10" width="4" height="4"   fill="currentColor"/>
   <rect x="60" y="10" width="4" height="4"   fill="currentColor"/>
   <rect x="66" y="4"  width="4" height="4"   fill="currentColor"/>
  `
);

// Duck body: different viewBox (116×60 = 58×30 at 1x)
const TREX_DUCK_BODY = `
  <!-- ===== HEAD (horizontal, low) ===== -->
  <rect x="60" y="0"  width="54" height="4"/>
  <rect x="56" y="4"  width="58" height="4"/>
  <rect x="54" y="8"  width="60" height="4"/>
  <rect x="52" y="12" width="62" height="4"/>
  <rect x="52" y="16" width="60" height="4"/>
  <rect x="52" y="20" width="56" height="4"/>
  <!-- Eye (white) -->
  <rect x="88" y="4"  width="10" height="10" fill="var(--background,#fff)"/>
  <!-- Jaw -->
  <rect x="86" y="24" width="30" height="4"/>
  <rect x="86" y="28" width="26" height="4"/>

  <!-- ===== NECK (angled forward) ===== -->
  <rect x="44" y="8"  width="16" height="4"/>
  <rect x="40" y="12" width="18" height="4"/>
  <rect x="36" y="16" width="20" height="4"/>
  <rect x="32" y="20" width="24" height="4"/>

  <!-- ===== BODY (squashed) ===== -->
  <rect x="8"  y="20" width="52" height="4"/>
  <rect x="6"  y="24" width="54" height="4"/>
  <rect x="4"  y="28" width="56" height="4"/>
  <rect x="4"  y="32" width="56" height="4"/>
  <rect x="4"  y="36" width="54" height="4"/>
  <rect x="6"  y="40" width="52" height="4"/>

  <!-- ===== ARM ===== -->
  <rect x="52" y="20" width="16" height="4"/>
  <rect x="52" y="24" width="12" height="4"/>

  <!-- ===== TAIL ===== -->
  <rect x="0"  y="36" width="8"  height="4"/>
  <rect x="0"  y="32" width="6"  height="4"/>
  <rect x="2"  y="28" width="4"  height="4"/>
  <rect x="2"  y="24" width="4"  height="4"/>
  <rect x="4"  y="20" width="4"  height="4"/>
`;

const DUCK_LEGS = {
  duck1: `
    <rect x="18" y="44" width="14" height="4"/>
    <rect x="18" y="48" width="14" height="4"/>
    <rect x="16" y="52" width="16" height="4"/>
    <rect x="38" y="44" width="14" height="4"/>
    <rect x="38" y="48" width="14" height="4"/>
    <rect x="36" y="52" width="16" height="4"/>
  `,
  duck2: `
    <rect x="18" y="46" width="14" height="4"/>
    <rect x="16" y="50" width="16" height="4"/>
    <rect x="14" y="54" width="14" height="4"/>
    <rect x="38" y="44" width="14" height="4"/>
    <rect x="38" y="48" width="14" height="4"/>
    <rect x="36" y="52" width="16" height="4"/>
  `,
};

/** Build an SVG string for a given dino state */
function makeDinoSVG(frameKey) {
  const isDuck = frameKey === 'duck1' || frameKey === 'duck2';
  const isDead = frameKey === 'dead';

  if (isDuck) {
    return `<svg viewBox="0 0 116 60" xmlns="${NS}" fill="currentColor" shape-rendering="crispEdges">
      ${TREX_DUCK_BODY}
      ${DUCK_LEGS[frameKey]}
    </svg>`;
  }

  const body = isDead ? TREX_DEAD_BODY : TREX_BODY;
  const legKey = isDead ? 'stand' : (frameKey || 'stand');
  const legSVG = LEGS[legKey] || LEGS.stand;

  return `<svg viewBox="0 0 88 94" xmlns="${NS}" fill="currentColor" shape-rendering="crispEdges">
    ${body}
    ${legSVG}
  </svg>`;
}

// ---- Public API ----
let currentDinoFrame = 'stand';

function buildDinoSprite() {
  dom.dinoSprite.innerHTML = makeDinoSVG('stand');
  currentDinoFrame = 'stand';
}

function setRunFrame(frame) {
  // frame: 0 = stand, 1 = run1, 2 = run2
  const key = frame === 0 ? 'stand' : (frame === 1 ? 'run1' : 'run2');
  if (key === currentDinoFrame) return; // no-op if unchanged
  currentDinoFrame = key;

  // Size should be normal (not duck)
  dom.dino.style.width  = '44px';
  dom.dino.style.height = '47px';
  dom.dinoSprite.innerHTML = makeDinoSVG(key);
}

function setDinoJump() {
  if (currentDinoFrame === 'jump') return;
  currentDinoFrame = 'jump';
  dom.dino.style.width  = '44px';
  dom.dino.style.height = '47px';
  dom.dinoSprite.innerHTML = makeDinoSVG('jump');
}

function setDinoDuck(frame = 'duck1') {
  if (currentDinoFrame === frame) return;
  currentDinoFrame = frame;
  dom.dino.style.width  = '58px';
  dom.dino.style.height = '30px';
  dom.dinoSprite.innerHTML = makeDinoSVG(frame);
}

function setDinoDead() {
  currentDinoFrame = 'dead';
  dom.dino.style.width  = '44px';
  dom.dino.style.height = '47px';
  dom.dinoSprite.innerHTML = makeDinoSVG('dead');
}

/* ================================================================
   SECTION 8 — PHYSICS
   ================================================================ */
function jump() {
  if (!state.running || state.paused || state.gameOver) return;
  if (!state.onGround) return; // no double jump

  state.velocityY = CONFIG.JUMP_FORCE;
  state.jumping = true;
  state.onGround = false;
  state.ducking = false;
  state.jumpCount++;

  // Switch to jump sprite immediately
  setDinoJump();

  Audio.jump();
  spawnDust('jump');
  checkAchievements();
}

function startDuck() {
  if (!state.running || state.paused || state.gameOver) return;
  if (!state.onGround) {
    // fast fall when ducking in air
    state.velocityY = Math.abs(state.velocityY) + 4;
    return;
  }
  state.ducking = true;
  // Alternate between duck1 / duck2 for duck animation
  setDinoDuck(state.runFrame === 2 ? 'duck2' : 'duck1');
}

function stopDuck() {
  state.ducking = false;
  // Switch back to standing sprite until run animation resumes
  setRunFrame(0);
}

function updatePhysics(dt) {
  if (!state.running || state.paused || state.gameOver) return;

  // Gravity — faster when ducking in air
  const gravMod = (state.ducking && !state.onGround) ? CONFIG.DUCK_GRAVITY_MOD : 1;
  state.velocityY += CONFIG.GRAVITY * gravMod;
  state.velocityY = Math.min(state.velocityY, CONFIG.TERMINAL_VELOCITY);

  state.dinoY -= state.velocityY;

  // Ground collision
  if (state.dinoY <= 0) {
    state.dinoY = 0;
    state.velocityY = 0;
    if (state.jumping) {
      state.jumping = false;
      state.onGround = true;
      spawnDust('land');
    }
  }

  // Apply to DOM
  dom.dino.style.bottom = `calc(var(--ground-height) + 2px + ${state.dinoY}px)`;
}

/* ================================================================
   SECTION 9 — GROUND SCROLLING
   ================================================================ */
function updateGround(dt) {
  if (!state.running || state.paused || state.gameOver) return;

  state.groundX -= state.currentSpeed;

  // Each strip is 1800px wide; together 3600px
  const totalW = 1800;
  if (state.groundX <= -totalW) {
    state.groundX += totalW;
  }

  const x = state.groundX;
  dom.groundStrip1.style.transform = `translateX(${x}px)`;
  dom.groundStrip2.style.transform = `translateX(${x}px)`;
}

/* ================================================================
   SECTION 10 — CLOUDS
   ================================================================ */
function spawnCloud() {
  const gameW = dom.gameContainer.offsetWidth;
  const cloud = document.createElement('div');
  cloud.className = 'cloud';
  const w = 60 + Math.random() * 60;
  const h = 20 + Math.random() * 16;
  const top = 10 + Math.random() * 80;
  cloud.style.cssText = `
    width: ${w}px;
    height: ${h}px;
    top: ${top}px;
    left: ${gameW + 10}px;
  `;
  dom.cloudsLayer.appendChild(cloud);
  state.clouds.push({ el: cloud, x: gameW + 10, speed: 1 + Math.random() * 0.5 });
}

function updateClouds(dt) {
  const toRemove = [];
  state.clouds.forEach((c, i) => {
    if (state.paused || state.gameOver) return;
    c.x -= c.speed * (state.currentSpeed / CONFIG.INITIAL_SPEED) * 0.3;
    c.el.style.left = c.x + 'px';
    if (c.x < -200) toRemove.push(i);
  });
  toRemove.reverse().forEach(i => {
    state.clouds[i].el.remove();
    state.clouds.splice(i, 1);
  });

  // Spawn timer
  if (!state.paused && !state.gameOver && state.running) {
    state.cloudTimer += dt;
    if (state.cloudTimer >= state.cloudDelay) {
      state.cloudTimer = 0;
      state.cloudDelay = CONFIG.CLOUD_INTERVAL_MIN +
        Math.random() * (CONFIG.CLOUD_INTERVAL_MAX - CONFIG.CLOUD_INTERVAL_MIN);
      spawnCloud();
    }
  }
}

/* ================================================================
   SECTION 11 — STARS & MOON
   ================================================================ */
function createStars() {
  dom.starsLayer.innerHTML = '';
  state.stars = [];
  const count = 40;
  const gameW = dom.gameContainer.offsetWidth;
  const gameH = dom.gameContainer.offsetHeight;

  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = 1 + Math.floor(Math.random() * 3);
    const x = Math.random() * gameW;
    const y = Math.random() * (gameH * 0.6);
    const dur = 1 + Math.random() * 2;
    star.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      --twinkle-dur: ${dur}s;
      animation-delay: ${Math.random() * dur}s;
      opacity: 0;
    `;
    dom.starsLayer.appendChild(star);
    state.stars.push({ el: star, x, speed: 0.2 + Math.random() * 0.3 });
  }
}

function updateMoon(dt) {
  if (!state.nightMode || state.paused || state.gameOver) return;
  state.moonX -= 0.15;
  dom.moon.style.right = (state.moonX) + 'px';
}

/* ================================================================
   SECTION 12 — DAY/NIGHT CYCLE
   ================================================================ */
function enterNightMode() {
  state.nightMode = true;
  dom.nightOverlay.style.opacity = '0.92';
  dom.moon.style.opacity = '1';
  state.moonX = -80;
  dom.moon.style.right = '-80px';
  dom.gameContainer.classList.add('night-active');

  // Show stars
  dom.starsLayer.querySelectorAll('.star').forEach(s => {
    s.style.opacity = '';
  });
}

function enterDayMode() {
  state.nightMode = false;
  dom.nightOverlay.style.opacity = '0';
  dom.moon.style.opacity = '0';
  dom.gameContainer.classList.remove('night-active');

  // Hide stars
  dom.starsLayer.querySelectorAll('.star').forEach(s => {
    s.style.opacity = '0';
  });
}

function checkDayNight() {
  const cycle = Math.floor(state.score / CONFIG.NIGHT_CYCLE);
  if (cycle !== state.nightCycleCount) {
    state.nightCycleCount = cycle;
    if (cycle % 2 === 1) enterNightMode();
    else enterDayMode();
  }
}

/* ================================================================
   SECTION 13 — OBSTACLES
   ================================================================ */
const ObstacleTypes = [
  {
    cls: 'cactus-small',
    w: 34, h: 34,
    weight: 4,
    min_speed: 0,
  },
  {
    cls: 'cactus-large',
    w: 50, h: 50,
    weight: 3,
    min_speed: 0,
  },
  {
    cls: 'cactus-group',
    w: 100, h: 34,
    weight: 2,
    min_speed: 6,
    count: [2, 3],
  },
];

function pickObstacleType() {
  const eligible = ObstacleTypes.filter(t => state.currentSpeed >= t.min_speed);
  const totalWeight = eligible.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * totalWeight;
  for (const t of eligible) {
    r -= t.weight;
    if (r <= 0) return t;
  }
  return eligible[0];
}

function spawnObstacle() {
  const gameW = dom.gameContainer.offsetWidth;
  const type  = pickObstacleType();
  const el    = document.createElement('div');

  if (type.cls === 'cactus-group') {
    el.className = 'obstacle cactus-group';
    const count = type.count[0] + Math.floor(Math.random() * (type.count[1] - type.count[0] + 1));
    for (let i = 0; i < count; i++) {
      const child = document.createElement('div');
      // Children don't need 'obstacle' class — they're just CSS-shaped cacti
      child.className = Math.random() < 0.5 ? 'cactus-small' : 'cactus-large';
      el.appendChild(child);
    }
    // Group is positioned absolutely by JS; bottom comes from .obstacle base class
    el.style.left = `${gameW + 20}px`;
  } else {
    el.className = `obstacle ${type.cls}`;
    // Only set left — bottom is handled by .obstacle CSS class
    el.style.left = `${gameW + 20}px`;
  }

  dom.obstaclesLayer.appendChild(el);

  // Compute hitbox
  const rect = el.getBoundingClientRect();
  const containerRect = dom.gameContainer.getBoundingClientRect();
  const h = type.h;
  const w = type.w;

  state.obstacles.push({
    el,
    type,
    x: gameW + 20,
    w,
    h,
    passed: false,
  });
}

function updateObstacles(dt) {
  const toRemove = [];
  state.obstacles.forEach((obs, i) => {
    if (state.paused || state.gameOver) return;
    obs.x -= state.currentSpeed;
    obs.el.style.left = obs.x + 'px';

    // Near-miss bonus (within 10px of dino right edge, not colliding)
    const dinoRight = CONFIG.DINO_LEFT + (state.ducking ? CONFIG.DINO_DUCK_WIDTH : CONFIG.DINO_NORMAL_WIDTH);
    if (!obs.passed && obs.x < dinoRight + 10 && obs.x + obs.w > dinoRight - 10) {
      if (!checkCollision()) {
        obs.passed = true;
        triggerNearMiss();
      }
    }

    if (obs.x < -200) toRemove.push(i);
  });

  toRemove.reverse().forEach(i => {
    state.obstacles[i].el.remove();
    state.obstacles.splice(i, 1);
  });

  // Spawn timer
  if (!state.paused && !state.gameOver && state.running) {
    state.obstacleTimer += dt;
    if (state.obstacleTimer >= state.obstacleDelay) {
      state.obstacleTimer = 0;
      const diff = getDifficulty();
      state.obstacleDelay = diff.spawnMin + Math.random() * (diff.spawnMax - diff.spawnMin);
      spawnObstacle();
    }
  }
}

function triggerNearMiss() {
  state.nearMissCombo++;
  const pts = state.nearMissCombo * 5;
  showCombo(`NEAR MISS +${pts}`);
}

/* ================================================================
   SECTION 14 — BIRDS
   ================================================================ */
function spawnBird() {
  const gameW  = dom.gameContainer.offsetWidth;
  const gameH  = dom.gameContainer.offsetHeight;
  const diff   = getDifficulty();
  const height = CONFIG.BIRD_HEIGHTS[Math.floor(Math.random() * CONFIG.BIRD_HEIGHTS.length)];

  const birdEl = document.createElement('div');
  birdEl.className = 'bird';

  birdEl.innerHTML = `
    <div class="bird-wings"></div>
    <div class="bird-body"></div>
  `;

  const bottom = CONFIG.GROUND_HEIGHT + height;
  birdEl.style.cssText = `left: ${gameW + 20}px; bottom: ${bottom}px;`;
  dom.birdsLayer.appendChild(birdEl);

  state.birds.push({
    el:   birdEl,
    x:    gameW + 20,
    w:    42,
    h:    16,
    bottom,
  });
}

function updateBirds(dt) {
  const toRemove = [];
  state.birds.forEach((b, i) => {
    if (state.paused || state.gameOver) return;
    b.x -= state.currentSpeed * 1.1;
    b.el.style.left = b.x + 'px';
    if (b.x < -100) toRemove.push(i);
  });

  toRemove.reverse().forEach(i => {
    state.birds[i].el.remove();
    state.birds.splice(i, 1);
  });

  // Bird spawn (interleaved with obstacles after threshold)
  if (!state.paused && !state.gameOver && state.running &&
      state.score >= CONFIG.BIRD_SCORE_THRESHOLD) {
    const diff = getDifficulty();
    if (Math.random() < diff.birdRate * 0.002) {
      spawnBird();
    }
  }
}

/* ================================================================
   SECTION 15 — COLLISION DETECTION
   ================================================================ */
function getDinoBox() {
  const s = state.HIT_SHRINK;
  const w = state.ducking ? CONFIG.DINO_DUCK_WIDTH  : CONFIG.DINO_NORMAL_WIDTH;
  const h = state.ducking ? CONFIG.DINO_DUCK_HEIGHT : CONFIG.DINO_NORMAL_HEIGHT;
  return {
    x:  CONFIG.DINO_LEFT + s,
    y:  state.dinoY + s,
    w:  w - s * 2,
    h:  h - s * 2,
  };
}

function checkCollision() {
  const dino = getDinoBox();

  // Check obstacles
  for (const obs of state.obstacles) {
    const s = state.HIT_SHRINK;
    const ob = {
      x: obs.x + s,
      y: s,
      w: obs.w - s * 2,
      h: obs.h - s * 2,
    };
    if (rectsOverlap(dino, ob)) return true;
  }

  // Check birds
  const gameH = dom.gameContainer.offsetHeight;
  for (const bird of state.birds) {
    const s = state.HIT_SHRINK;
    const birdGroundY = bird.bottom - CONFIG.GROUND_HEIGHT;
    const bb = {
      x: bird.x + s,
      y: birdGroundY + s,
      w: bird.w - s * 2,
      h: bird.h - s * 2,
    };
    if (rectsOverlap(dino, bb)) return true;
  }

  return false;
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/* ================================================================
   SECTION 16 — SCORE & SPEED
   ================================================================ */
function getDifficulty() {
  const diffs = CONFIG.DIFFICULTIES;
  for (let i = diffs.length - 1; i >= 0; i--) {
    if (state.score >= diffs[i].score) return diffs[i];
  }
  return diffs[0];
}

function updateScore(dt) {
  if (!state.running || state.paused || state.gameOver) return;

  state.score += CONFIG.SCORE_PER_FRAME;

  // Milestone flash + sound
  const milestone = Math.floor(state.score / CONFIG.SCORE_MILESTONE);
  if (milestone > state.lastMilestone) {
    state.lastMilestone = milestone;
    Audio.point();
    triggerScoreFlash(milestone * CONFIG.SCORE_MILESTONE);
    state.currentCombo++;
  }

  // Speed
  state.currentSpeed = Math.min(
    CONFIG.INITIAL_SPEED + state.score * CONFIG.SPEED_INCREMENT,
    CONFIG.MAX_SPEED
  );

  // Update display
  dom.currentScore.textContent = formatScore(state.score);
  dom.statFps.textContent   = state.fps.toFixed(0);
  dom.statSpeed.textContent = state.currentSpeed.toFixed(1);
  dom.statDiff.textContent  = getDifficulty().label;
  dom.statJumps.textContent = state.jumpCount;

  // Day/Night
  checkDayNight();

  // Achievements
  checkAchievements();
}

function formatScore(n) {
  const s = Math.floor(n).toString();
  const pad = Math.max(5, s.length);
  return s.padStart(pad, '0');
}

function triggerScoreFlash(pts) {
  dom.scoreFlash.textContent = `+${pts}`;
  dom.scoreFlash.classList.remove('show');
  void dom.scoreFlash.offsetWidth;
  dom.scoreFlash.classList.add('show');

  // Also flash the score display
  dom.currentScore.classList.remove('flash');
  void dom.currentScore.offsetWidth;
  dom.currentScore.classList.add('flash');
}

function showCombo(text) {
  dom.comboDisplay.textContent = text;
  dom.comboDisplay.classList.remove('flash');
  void dom.comboDisplay.offsetWidth;
  dom.comboDisplay.classList.add('flash');
  setTimeout(() => { dom.comboDisplay.textContent = ''; }, 1500);
}

/* ================================================================
   SECTION 17 — RUN ANIMATION
   ================================================================ */
function updateDinoAnimation(dt) {
  if (!state.running || state.paused) return;

  // Airborne — show jump frame
  if (state.jumping || !state.onGround) {
    setDinoJump();
    return;
  }

  // Ducking — alternate duck frames
  if (state.ducking) {
    state.runTimer += dt;
    if (state.runTimer >= CONFIG.RUN_FRAME_INTERVAL) {
      state.runTimer = 0;
      state.runFrame = state.runFrame === 1 ? 2 : 1;
      setDinoDuck(state.runFrame === 1 ? 'duck1' : 'duck2');
    }
    return;
  }

  // Running on ground — alternate run1/run2
  state.runTimer += dt;
  if (state.runTimer >= CONFIG.RUN_FRAME_INTERVAL) {
    state.runTimer = 0;
    state.runFrame = state.runFrame === 1 ? 2 : 1;
    setRunFrame(state.runFrame);
    // Dust puffs while running
    if (Math.random() < 0.3) spawnDust('run');
  }
}

/* ================================================================
   SECTION 18 — DUST PARTICLES
   ================================================================ */
function spawnDust(type) {
  const count = type === 'land' ? 5 : 2;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'dust-particle';
    const dx = (Math.random() - 0.5) * 20 - 5;
    const dy = -(Math.random() * 12 + 4);
    p.style.setProperty('--dx', `${dx}px`);
    p.style.setProperty('--dy', `${dy}px`);
    p.style.left = `${8 + Math.random() * 20}px`;
    dom.dustContainer.appendChild(p);
    setTimeout(() => p.remove(), 600);
  }
}

/* ================================================================
   SECTION 19 — PIXEL EXPLOSION PARTICLES
   ================================================================ */
function spawnExplosion() {
  const count = 20;
  const cx = CONFIG.DINO_LEFT + CONFIG.DINO_NORMAL_WIDTH / 2;
  const cy = dom.gameContainer.offsetHeight - CONFIG.GROUND_HEIGHT - state.dinoY - CONFIG.DINO_NORMAL_HEIGHT / 2;

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const speed = 30 + Math.random() * 60;
    const tx = Math.cos(angle) * speed;
    const ty = Math.sin(angle) * speed;
    const rot = Math.random() * 720 - 360;
    const dur = 0.4 + Math.random() * 0.5;
    p.style.cssText = `
      left: ${cx}px;
      top: ${cy}px;
      --tx: ${tx}px;
      --ty: ${ty}px;
      --rot: ${rot}deg;
      --dur: ${dur}s;
      width: ${3 + Math.floor(Math.random() * 5)}px;
      height: ${3 + Math.floor(Math.random() * 5)}px;
    `;
    dom.particlesLayer.appendChild(p);
    setTimeout(() => p.remove(), dur * 1000 + 100);
  }
}

/* ================================================================
   SECTION 20 — SCREEN SHAKE
   ================================================================ */
function screenShake() {
  dom.gameContainer.classList.remove('shake');
  void dom.gameContainer.offsetWidth;
  dom.gameContainer.classList.add('shake');
  setTimeout(() => dom.gameContainer.classList.remove('shake'), 400);
}

/* ================================================================
   SECTION 21 — GAME OVER
   ================================================================ */
function gameOver() {
  state.gameOver = true;
  state.running  = false;

  Audio.collision();
  setTimeout(() => Audio.gameOver(), 120);

  spawnExplosion();
  screenShake();

  // Update high score
  if (state.score > state.highScore) {
    state.highScore = state.score;
    dom.highScoreVal.textContent = formatScore(state.highScore);
    Storage.save({ highScore: state.highScore });
  }

  // Update best / games count
  state.gamesPlayed++;
  if (state.score > state.bestScore) state.bestScore = state.score;
  Storage.save({
    gamesPlayed: state.gamesPlayed,
    bestScore:   state.bestScore,
  });

  dom.statGames.textContent = state.gamesPlayed;
  dom.statBest.textContent  = Math.floor(state.bestScore);

  // Show game over screen
  dom.gameoverScore.textContent = formatScore(state.score);
  dom.gameoverBest.textContent  = formatScore(state.highScore);
  dom.gameoverScreen.classList.remove('hidden');

  // Switch to dead X-eyes sprite
  setDinoDead();
}

/* ================================================================
   SECTION 22 — RESTART
   ================================================================ */
function restartGame() {
  // Reset state
  state.running       = false;
  state.paused        = false;
  state.gameOver      = false;
  state.dinoY         = 0;
  state.velocityY     = 0;
  state.jumping       = false;
  state.ducking       = false;
  state.onGround      = true;
  state.score         = 0;
  state.lastMilestone = 0;
  state.currentCombo  = 0;
  state.nearMissCombo = 0;
  state.nightCycleCount = 0;
  state.currentSpeed  = CONFIG.INITIAL_SPEED;
  state.groundX       = 0;
  state.obstacleTimer = 0;
  state.obstacleDelay = 1200;
  state.cloudTimer    = 0;
  state.runFrame      = 0;
  state.runTimer      = 0;
  state.slowMo        = false;

  // Reset dino back to standing sprite
  dom.dino.style.bottom = `calc(var(--ground-height) + 2px)`;
  dom.dino.style.width  = '44px';
  dom.dino.style.height = '47px';
  buildDinoSprite(); // re-inject standing SVG

  // Clear obstacles/birds/clouds
  state.obstacles.forEach(o => o.el.remove());
  state.obstacles = [];
  state.birds.forEach(b => b.el.remove());
  state.birds = [];
  state.clouds.forEach(c => c.el.remove());
  state.clouds = [];
  dom.particlesLayer.innerHTML = '';

  // Reset ground
  dom.groundStrip1.style.transform = 'translateX(0)';
  dom.groundStrip2.style.transform = 'translateX(0)';

  // Reset score display
  dom.currentScore.textContent = '00000';

  // Hide overlays
  dom.gameoverScreen.classList.add('hidden');
  dom.pauseScreen.classList.add('hidden');
  dom.startScreen.classList.add('hidden');

  // Reset night
  enterDayMode();

  // Reset combo
  dom.comboDisplay.textContent = '';
  dom.scoreFlash.classList.remove('show');

  // Kick off countdown -> start
  beginCountdown();
}

/* ================================================================
   SECTION 23 — PAUSE
   ================================================================ */
function togglePause() {
  if (state.gameOver || !state.running) return;
  state.paused = !state.paused;

  if (state.paused) {
    dom.pauseScreen.classList.remove('hidden');
    dom.btnPause.textContent = '▶';
  } else {
    dom.pauseScreen.classList.add('hidden');
    dom.btnPause.textContent = '⏸';
    // Re-sync lastTime to avoid huge dt on resume
    state.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  }
}

/* ================================================================
   SECTION 24 — MUTE
   ================================================================ */
function toggleMute() {
  state.muted = !state.muted;
  dom.btnMute.textContent = state.muted ? '🔇' : '🔊';
  Storage.save({ muted: state.muted });
}

/* ================================================================
   SECTION 25 — FULLSCREEN
   ================================================================ */
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

/* ================================================================
   SECTION 26 — COUNTDOWN
   ================================================================ */
function beginCountdown() {
  const counts = ['3', '2', '1', 'GO!'];
  let i = 0;

  dom.countdownScreen.classList.remove('hidden');
  dom.countdownNumber.textContent = counts[i];

  const tick = () => {
    i++;
    if (i >= counts.length) {
      dom.countdownScreen.classList.add('hidden');
      startGame();
      return;
    }
    dom.countdownNumber.textContent = counts[i];
    // Re-trigger animation
    dom.countdownNumber.style.animation = 'none';
    void dom.countdownNumber.offsetWidth;
    dom.countdownNumber.style.animation = '';
    setTimeout(tick, 900);
  };

  setTimeout(tick, 900);
}

/* ================================================================
   SECTION 27 — START GAME
   ================================================================ */
function startGame() {
  state.running = true;
  state.lastTime = performance.now();

  // Spawn first cloud
  spawnCloud();

  // Kick off loop
  requestAnimationFrame(gameLoop);
}

/* ================================================================
   SECTION 28 — MAIN GAME LOOP
   ================================================================ */
function gameLoop(timestamp) {
  if (state.paused) return; // loop halted during pause

  // Delta time (capped at 50ms to avoid spiral of death)
  const dt = Math.min(timestamp - state.lastTime, 50);
  state.lastTime = timestamp;
  state.frameCount++;

  // FPS counter
  state.fpsTimer   += dt;
  state.fpsFrames  += 1;
  if (state.fpsTimer >= 500) {
    state.fps       = (state.fpsFrames * 1000) / state.fpsTimer;
    state.fpsTimer  = 0;
    state.fpsFrames = 0;
  }

  // Update passes
  updatePhysics(dt);
  updateGround(dt);
  updateObstacles(dt);
  updateBirds(dt);
  updateClouds(dt);
  updateMoon(dt);
  updateDinoAnimation(dt);
  updateScore(dt);

  // Collision check (after all updates)
  if (state.running && !state.gameOver && !state.paused) {
    if (checkCollision()) {
      gameOver();
      return; // don't request next frame
    }
  }

  if (!state.gameOver) {
    state.rafId = requestAnimationFrame(gameLoop);
  }
}

/* ================================================================
   SECTION 29 — INPUT HANDLING
   ================================================================ */
const keys = {};

function onKeyDown(e) {
  if (keys[e.code]) return; // prevent repeat
  keys[e.code] = true;

  switch (e.code) {
    case 'Space':
    case 'ArrowUp':
      e.preventDefault();
      if (!state.running && !state.gameOver) {
        dom.startScreen.classList.add('hidden');
        beginCountdown();
      } else if (state.gameOver) {
        restartGame();
      } else {
        jump();
      }
      break;

    case 'ArrowDown':
      e.preventDefault();
      startDuck();
      break;

    case 'KeyR':
      if (state.gameOver || state.running) restartGame();
      break;

    case 'KeyP':
    case 'Escape':
      e.preventDefault();
      togglePause();
      break;

    case 'KeyM':
      toggleMute();
      break;

    case 'KeyS':
      // Toggle stats
      dom.statsPanel.style.display =
        dom.statsPanel.style.display === 'block' ? 'none' : 'block';
      break;

    case 'KeyA':
      // Toggle achievements
      dom.achievementsPanel.style.display =
        dom.achievementsPanel.style.display === 'block' ? 'none' : 'block';
      break;
  }
}

function onKeyUp(e) {
  keys[e.code] = false;
  if (e.code === 'ArrowDown') stopDuck();
}

/* Touch controls */
let touchStartY = 0;
let touchStartTime = 0;

function onTouchStart(e) {
  touchStartY    = e.touches[0].clientY;
  touchStartTime = Date.now();

  if (!state.running && !state.gameOver) {
    dom.startScreen.classList.add('hidden');
    beginCountdown();
  } else if (state.gameOver) {
    restartGame();
  } else if (!state.paused) {
    jump();
  }
}

function onTouchEnd(e) {
  stopDuck();
}

function onTouchMove(e) {
  const dy = e.touches[0].clientY - touchStartY;
  if (dy > 30) startDuck();
}

/* ================================================================
   SECTION 30 — BUTTON HANDLERS
   ================================================================ */
function bindButtons() {
  dom.btnPause.addEventListener('click', togglePause);
  dom.btnRestart.addEventListener('click', () => {
    if (state.running || state.gameOver) restartGame();
  });
  dom.btnMute.addEventListener('click', toggleMute);
  dom.btnFullscreen.addEventListener('click', toggleFullscreen);
  dom.restartBtn.addEventListener('click', restartGame);

  // Game container clicks
  dom.gameContainer.addEventListener('click', (e) => {
    // Don't intercept button clicks inside overlay
    if (e.target.closest('button')) return;
    if (!state.running && !state.gameOver) {
      dom.startScreen.classList.add('hidden');
      beginCountdown();
    } else if (state.gameOver) {
      restartGame();
    } else if (!state.paused) {
      jump();
    }
  });
}

/* ================================================================
   SECTION 31 — INIT
   ================================================================ */
function loadSavedData() {
  const data = Storage.load();
  state.highScore   = data.highScore   || 0;
  state.gamesPlayed = data.gamesPlayed || 0;
  state.bestScore   = data.bestScore   || 0;
  state.muted       = data.muted       || false;

  dom.highScoreVal.textContent = formatScore(state.highScore);
  dom.startHi.textContent      = formatScore(state.highScore);
  dom.statGames.textContent    = state.gamesPlayed;
  dom.statBest.textContent     = Math.floor(state.bestScore);

  if (state.muted) dom.btnMute.textContent = '🔇';
}

function saveHighScore() {
  Storage.save({ highScore: state.highScore });
}

function init() {
  // Build dino CSS sprite
  buildDinoSprite();

  // Create stars
  createStars();

  // Load persistent data
  loadSavedData();
  initAchievements();

  // Bind inputs
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup',   onKeyUp);
  dom.gameContainer.addEventListener('touchstart', onTouchStart, { passive: true });
  dom.gameContainer.addEventListener('touchend',   onTouchEnd,   { passive: true });
  dom.gameContainer.addEventListener('touchmove',  onTouchMove,  { passive: true });

  bindButtons();

  // Focus game container for keyboard accessibility
  dom.gameContainer.focus();
}

/* ================================================================
   SECTION 32 — LOADING SCREEN
   ================================================================ */
function runLoadingScreen() {
  const bar = dom.loadingBar;
  let progress = 0;
  const interval = setInterval(() => {
    progress += 8 + Math.random() * 12;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);

      bar.style.width = '100%';
      setTimeout(() => {
        dom.loadingScreen.classList.add('fade-out');
        setTimeout(() => {
          dom.loadingScreen.style.display = 'none';
          init(); // Start game after loading
        }, 500);
      }, 400);
    }
    bar.style.width = progress + '%';
  }, 80);
}

/* ================================================================
   SECTION 33 — ENTRY POINT
   ================================================================ */
window.addEventListener('DOMContentLoaded', () => {
  runLoadingScreen();
});

/* ================================================================
   SECTION 34 — EXPORTED HELPERS (for browser console debugging)
   ================================================================ */
window.__dinoGame = {
  state,
  CONFIG,
  jump,
  restartGame,
  togglePause,
  toggleMute,
  gameOver,
};
