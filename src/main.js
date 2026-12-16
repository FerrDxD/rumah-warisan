import * as THREE from 'three';
import { buildWorld } from './world.js';
import { AudioManager } from './audio.js';
import { createGhost } from './ghost.js';
import { createGhostDressTexture, createGhostFaceTexture } from './textures.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
// Mode ringan untuk perangkat lemah atau pengujian tanpa GPU: ?lite=1
const LITE_MODE = new URLSearchParams(window.location.search).has('lite');
// Bayangan dimatikan secara default: point-light shadow merender 6 sisi per lampu
// per frame — biaya terbesar di GPU lemah (terukur: 5.9 -> 56 fps di Intel UHD 600).
// Opt-in untuk perangkat kuat: ?shadows=1
const SHADOWS = new URLSearchParams(window.location.search).has('shadows');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  showFatalError();
}

if (renderer) {
  run(renderer);
}

function showFatalError() {
  const content = document.querySelector('.start-content');
  if (!content) return;
  content.innerHTML =
    '<p class="eyebrow">RUMAH WARISAN</p><h1 class="title"><span class="title-big">GAGAL<span class="title-dot">.</span></span></h1>' +
    '<p class="story">Browser ini tidak dapat menjalankan WebGL. Coba gunakan browser terbaru seperti Chrome, Edge, atau Firefox, lalu muat ulang halaman.</p>';
}

function run(renderer) {
  /* ------------------------------------------------------------------ */
  /*  Renderer & scene                                                   */
  /* ------------------------------------------------------------------ */

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = SHADOWS;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040608);
  scene.fog = new THREE.Fog(0x05080b, 7.0, 22.0);

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 70);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const world = buildWorld(scene, renderer);
  const FL = world.FL;
  const STAIR = world.STAIR;

  /* ------------------------------------------------------------------ */
  /*  Kuntilanak                                                         */
  /* ------------------------------------------------------------------ */

  const ghostFaceTex = createGhostFaceTexture();
  const ghostDressTex = createGhostDressTexture();
  const ghost = createGhost(ghostFaceTex, ghostDressTex);
  scene.add(ghost);

  /* ------------------------------------------------------------------ */
  /*  Senter                                                             */
  /* ------------------------------------------------------------------ */

  const flashlight = new THREE.SpotLight(0xffe2b5, 0, 24, 0.5, 0.68, 1.6);
  flashlight.position.set(0.18, -0.14, 0.04);
  camera.add(flashlight);
  const flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, -0.02, -3);
  camera.add(flashTarget);
  flashlight.target = flashTarget;

  const flashFill = new THREE.PointLight(0xffe2b5, 0, 4.5, 2);
  flashFill.position.set(0.12, -0.1, 0.05);
  camera.add(flashFill);

  // Model senter orang pertama.
  const torchView = new THREE.Group();
  torchView.position.set(0.3, -0.27, -0.62);
  torchView.rotation.set(0.04, -0.08, 0.22);
  camera.add(torchView);
  const torchMat = new THREE.MeshBasicMaterial({ color: 0x25221f });
  const torchRingMat = new THREE.MeshBasicMaterial({ color: 0x8f7040 });
  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.24, 12), torchMat);
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.z = 0.04;
  torchView.add(torchBody);
  const torchHead = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.026, 0.08, 14), torchMat);
  torchHead.rotation.x = Math.PI / 2;
  torchHead.position.z = -0.115;
  torchView.add(torchHead);
  const torchRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 18), torchRingMat);
  torchRing.position.z = -0.156;
  torchView.add(torchRing);
  torchView.visible = false;

  /* ------------------------------------------------------------------ */
  /*  DOM                                                                */
  /* ------------------------------------------------------------------ */

  const hud = $('hud');
  const startScreen = $('start-screen');
  const startBtn = $('start-btn');
  const pauseScreen = $('pause-screen');
  const pauseTitle = $('pause-title');
  const pauseText = $('pause-text');
  const resumeBtn = $('resume-btn');
  const muteBtn = $('mute-btn');
  const restartBtn = $('restart-btn');
  const objectiveText = $('objective-text');
  const inventoryEl = $('inventory');
  const promptEl = $('prompt');
  const promptTextEl = $('prompt-text');
  const crosshairEl = $('crosshair');
  const subtitleEl = $('subtitle');
  const toastsEl = $('toasts');
  const flashStateEl = $('flashlight-state');
  const flashTextEl = $('flashlight-text');
  const keypadModal = $('keypad-modal');
  const keypadCard = $('keypad-card');
  const keypadHint = $('keypad-hint');
  const keypadDisplay = $('keypad-display');
  const keypadMsgEl = $('keypad-msg');
  const musicboxModal = $('musicbox-modal');
  const musicboxCard = $('musicbox-card');
  const musicboxHint = $('musicbox-hint');
  const musicboxDisplay = $('musicbox-display');
  const musicboxMsgEl = $('musicbox-msg');
  const readModal = $('read-modal');
  const readKicker = $('read-kicker');
  const readTitle = $('read-title');
  const readBody = $('read-body');
  const readCloseBtn = $('read-close-btn');
  const cutsceneOverlay = $('cutscene-overlay');
  const cutsceneTitle = $('cutscene-title');
  const cutsceneSub = $('cutscene-sub');
  const runPrompt = $('run-prompt');
  const runBtn = $('run-btn');
  const winScreen = $('win-screen');
  const winTime = $('win-time');
  const winWrong = $('win-wrong');
  const winCaught = $('win-caught');
  const winItems = $('win-items');
  const winRestart = $('win-restart');
  const flashEl = $('fx-flash');
  const hudHint = $('hud-hint');
  const pauseControls = $('pause-controls');
  const startWarning = $('start-warning');
  const keypadFootEl = $('keypad-foot');
  const hideOverlay = $('hide-overlay');
  const hideHint = $('hide-hint');
  const touchJoystick = $('touch-joystick');
  const touchKnob = $('touch-knob');
  const touchUseBtn = $('touch-use');
  const touchUseLabel = touchUseBtn.querySelector('.touch-btn-label');
  const touchFlashBtn = $('touch-flash');
  const touchPauseBtn = $('touch-pause');
  const touchRunBtn = $('touch-run');

  const audio = new AudioManager();

  /* ------------------------------------------------------------------ */
  /*  Status permainan                                                   */
  /* ------------------------------------------------------------------ */

  let state = 'menu'; // menu | paused | playing | modal | cutscene | won
  let started = false;
  let usingFallback = false;
  let pointerLockUnavailable = !('requestPointerLock' in canvas);
  let lockTimer = 0;
  let fallbackToastShown = false;
  let dragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let touchMode = false;
  let touchLookId = null;
  let touchLookX = 0;
  let touchLookY = 0;
  let joyPointerId = null;
  let touchRunning = false;
  const touchMove = { x: 0, y: 0 };
  let interactCooldown = 0;
  let currentTarget = null;
  let currentTargetId = null;
  let lookLock = null;
  let subToken = 0;
  let worldTime = 0;
  let nextThunder = 0;
  let nextTvEvent = 0;
  let clockTickAcc = 0;
  let lastFrame = performance.now();

  const MOUSE_SENS = 0.0021;
  const FALLBACK_SENS = 0.0044;
  const TOUCH_LOOK_SENS = 0.0052;
  const JOY_DEADZONE = 0.12;
  const EYE_HEIGHT = 1.62;
  const WALK_SPEED = 2.5;
  const RUN_SPEED = 3.85;
  const ITEM_TOTAL = 7;

  const player = {
    pos: new THREE.Vector3(0.15, 0, 2.25),
    y: 0,
    level: 0,
    onStairs: false,
    yaw: 0,
    pitch: -0.015,
    radius: 0.27,
    eye: EYE_HEIGHT,
    bob: 0,
    bobAmp: 0,
    stepAcc: 0,
  };

  const game = {
    started: false,
    elapsed: 0,
    hasKey: false,
    cabinetUnlocked: false,
    hasFlashlight: false,
    hasNote: false,
    hasFuse: false,
    powerOn: false,
    powerLevel: 0,
    readDiary: false,
    hasParentsKey: false,
    parentsUnlocked: false,
    readCalendar: false,
    doorUnlocked: false,
    finaleStarted: false,
    finaleRun: false,
    wrongAttempts: 0,
    keypadEntry: '',
    musicEntry: '',
    modalType: null,
    flashlightOn: false,
    inventory: [],
    flickerUntil: 0,
    blackoutUntil: 0,
    shakeUntil: 0,
    shakeAmp: 0,
    porchOn: false,
    radioUsed: false,
    tubSeen: false,
    runReady: false,
    cameraTarget: null,
    hiding: null,
    hideCooldown: 0,
    caught: 0,
    catchCooldown: 0,
    lastHuntHint: 0,
  };

  const hunt = {
    active: false,
    mode: 'patrol', // patrol | investigate | chase | search | rest
    x: 0,
    z: 0,
    y: 0,
    yaw: 0,
    scanBase: 0,
    speed: 1.1,
    path: [],
    goal: -1,
    arrivedAt: 0,
    waitUntil: 0,
    repathAt: 0,
    lastSeen: null,
    lastHeard: null,
    lostAt: 0,
    sawHide: null,
    whisperAt: 0,
    restUntil: 0,
    lastChaseAnnounce: -99,
  };

  const scare = {
    active: false,
    start: 0,
    duration: 0,
    mode: 'flicker',
    nextToggle: 0,
    ghostOn: true,
    x: 0,
    y: 0,
    z: 0,
  };

  /* ------------------------------------------------------------------ */
  /*  Navigasi hantu (graf titik antar ruang & tangga)                  */
  /* ------------------------------------------------------------------ */

  const navNodes = [
    { name: 'g_foyer', x: 0.1, z: 1.95, level: 0 },
    { name: 'g_hallFront', x: -0.58, z: 0.9, level: 0 },
    { name: 'g_hallN', x: -0.72, z: -1.05, level: 0 },
    { name: 'g_hallBack', x: -0.72, z: -2.6, level: 0 },
    { name: 'g_stairBottom', x: 0.775, z: 0.74, level: 0 },
    { name: 'g_stairMid', x: 0.775, z: -0.85, level: -1 },
    { name: 'u_top', x: 0.775, z: -2.58, level: 1 },
    { name: 'u_landingL', x: -0.55, z: -2.55, level: 1 },
    { name: 'u_hallMid', x: -0.6, z: -0.9, level: 1 },
    { name: 'u_hallFront', x: -0.6, z: 0.95, level: 1 },
    { name: 'u_hallS', x: -0.6, z: 2.35, level: 1 },
    { name: 'g_kitDoor', x: -1.02, z: -1.95, level: 0 },
    { name: 'g_kitchen', x: -3.85, z: -0.2, level: 0 },
    { name: 'g_kitS', x: -2.55, z: -0.15, level: 0 },
    { name: 'g_livN', x: -2.55, z: 1.15, level: 0 },
    { name: 'g_living', x: -3.3, z: 1.95, level: 0 },
    { name: 'g_livDoor', x: -1.02, z: 1.95, level: 0 },
    { name: 'g_famDoor', x: 1.02, z: 1.85, level: 0 },
    { name: 'g_family', x: 3.35, z: 1.95, level: 0 },
    { name: 'g_famN', x: 3.55, z: 1.15, level: 0 },
    { name: 'g_garS', x: 3.55, z: -0.15, level: 0 },
    { name: 'g_garage', x: 3.2, z: -1.65, level: 0 },
    { name: 'g_fuseBox', x: 4.05, z: -2.1, level: 0 },
    { name: 'u_sariDoor', x: -1.02, z: 1.45, level: 1 },
    { name: 'u_sari', x: -2.95, z: 1.3, level: 1 },
    { name: 'u_bathDoor', x: -1.02, z: -2.02, level: 1 },
    { name: 'u_bath', x: -2.95, z: -1.6, level: 1 },
    { name: 'u_parentsDoor', x: 1.02, z: 1.45, level: 1 },
    { name: 'u_parents', x: 3.0, z: 1.35, level: 1 },
    { name: 'u_empDoor', x: 1.92, z: -2.36, level: 1 },
    { name: 'u_empty', x: 2.95, z: -1.25, level: 1 },
    // Titik depan tempat persembunyian: hantu berhenti dan memeriksa di sini.
    { name: 'h_family', x: 3.95, z: 0.86, level: 0, hide: true },
    { name: 'h_table', x: -2.9, z: -0.15, level: 0, hide: true },
    { name: 'h_sari', x: -3.85, z: 0.42, level: 1, hide: true },
    { name: 'h_parents', x: 2.95, z: 0.98, level: 1, hide: true },
  ];
  const hideNavName = { hide_family: 'h_family', table: 'h_table', hide_sari: 'h_sari', hide_parents: 'h_parents' };
  for (const n of navNodes) {
    if (n.level === -1) n.y = FL * ((STAIR.zBottom - n.z) / (STAIR.zBottom - STAIR.zTop));
    else n.y = n.level * FL;
  }
  const navByName = {};
  navNodes.forEach((n, i) => (navByName[n.name] = i));
  let navGraph = [];
  let sightBlockers = [];

  function refreshBlockers() {
    sightBlockers = world.colliders.filter((c) => c.blocksSight);
  }

  function navSegmentBlocked(ax, az, bx, bz, level) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.ceil(dist / 0.08));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      for (const c of sightBlockers) {
        if (!c.active) continue;
        if (c.level !== null && c.level !== level) continue;
        if (x > c.minX - 0.05 && x < c.maxX + 0.05 && z > c.minZ - 0.05 && z < c.maxZ + 0.05) return true;
      }
      if (level === 0 && x > STAIR.xMin - 0.05 && x < STAIR.xMax + 0.05 && z > STAIR.zTop - 0.05 && z < STAIR.zBottom + 0.05) return true;
      if (level === 1 && x > 0.22 && x < 1.33 && z > STAIR.zTop - 0.05 && z < 0.55) return true;
    }
    return false;
  }

  function buildNavGraph() {
    refreshBlockers();
    navGraph = navNodes.map(() => []);
    const link = (a, b) => {
      if (!navGraph[a].includes(b)) navGraph[a].push(b);
      if (!navGraph[b].includes(a)) navGraph[b].push(a);
    };
    for (let i = 0; i < navNodes.length; i++) {
      for (let j = i + 1; j < navNodes.length; j++) {
        const a = navNodes[i];
        const b = navNodes[j];
        if (a.level === -1 || b.level === -1) continue;
        if (a.hide || b.hide) continue;
        if (a.level !== b.level) continue;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > 5.4 || d < 0.25) continue;
        if (!navSegmentBlocked(a.x, a.z, b.x, b.z, a.level)) link(i, j);
      }
    }
    // Tangga: ujung bawah - tengah - ujung atas
    const sb = navByName.g_stairBottom;
    const sm = navByName.g_stairMid;
    const ut = navByName.u_top;
    link(sb, sm);
    link(sm, ut);
    // Tempat persembunyian terhubung ke ruangnya masing-masing.
    link(navByName.h_family, navByName.g_family);
    link(navByName.h_family, navByName.g_famN);
    link(navByName.h_table, navByName.g_kitS);
    link(navByName.h_table, navByName.g_kitchen);
    link(navByName.h_sari, navByName.u_sari);
    link(navByName.h_sari, navByName.u_hallS);
    link(navByName.h_parents, navByName.u_parents);
  }

  function hideNodeFor(id) {
    return navByName[hideNavName[id]] ?? 0;
  }

  function nearestNode(x, z, y) {
    let best = 0;
    let bestScore = Infinity;
    for (let i = 0; i < navNodes.length; i++) {
      const n = navNodes[i];
      const dx = n.x - x;
      const dz = n.z - z;
      const dy = (n.y - y) * 2.0;
      const sc = dx * dx + dz * dz + dy * dy;
      if (sc < bestScore) {
        bestScore = sc;
        best = i;
      }
    }
    return best;
  }

  function findPath(from, to) {
    if (from === to) return [from];
    const prev = new Array(navNodes.length).fill(-1);
    const seen = new Array(navNodes.length).fill(false);
    const q = [from];
    seen[from] = true;
    while (q.length) {
      const cur = q.shift();
      for (const nb of navGraph[cur]) {
        if (seen[nb]) continue;
        seen[nb] = true;
        prev[nb] = cur;
        if (nb === to) {
          const path = [to];
          let p = cur;
          while (p !== -1) {
            path.unshift(p);
            p = prev[p];
          }
          return path;
        }
        q.push(nb);
      }
    }
    return null;
  }

  function hasLOS(ax, az, bx, bz, level) {
    const dist = Math.hypot(bx - ax, bz - az);
    if (dist < 0.2) return true;
    const steps = Math.max(1, Math.ceil(dist / 0.14));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      for (const c of sightBlockers) {
        if (!c.active) continue;
        if (c.level !== null && c.level !== level) continue;
        if (x > c.minX - 0.02 && x < c.maxX + 0.02 && z > c.minZ - 0.02 && z < c.maxZ + 0.02) return false;
      }
    }
    return true;
  }

  buildNavGraph();

  /* ------------------------------------------------------------------ */
  /*  Timer & tombol                                                    */
  /* ------------------------------------------------------------------ */

  const timers = [];
  function after(delay, fn) {
    timers.push({ at: game.elapsed + delay, fn });
  }
  function clearTimers() {
    timers.length = 0;
  }
  function runTimers() {
    for (let i = timers.length - 1; i >= 0; i--) {
      if (game.elapsed >= timers[i].at) {
        const tm = timers.splice(i, 1)[0];
        try {
          tm.fn();
        } catch (err) {
          console.error('Timer error:', err);
        }
      }
    }
  }

  const keys = { forward: false, back: false, left: false, right: false, sprint: false };
  const keyMap = {
    KeyW: 'forward',
    ArrowUp: 'forward',
    KeyS: 'back',
    ArrowDown: 'back',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
  };

  function clearKeys() {
    keys.forward = keys.back = keys.left = keys.right = keys.sprint = false;
    touchRunning = false;
    touchRunBtn.classList.remove('active');
    resetJoystick();
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function angleLerp(a, b, t) {
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + d * t;
  }

  /* ------------------------------------------------------------------ */
  /*  UI                                                                 */
  /* ------------------------------------------------------------------ */

  const ICONS = {
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="4"/><path d="M11 11l8 8M15 17l2-2M17 19l2-2"/></svg>',
    flashlight:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M9 3h6l1 5H8z"/><path d="M8 8h8v3l-2 2v8h-4v-8l-2-2z"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l3 3v15H6z"/><path d="M15 3v4h4M9 11h6M9 15h6"/></svg>',
    calendar:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="16" rx="1"/><path d="M4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M16 14h1M8 17h2M12 17h2"/></svg>',
    fuse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="9" width="14" height="6" rx="2"/><path d="M8 9V6M16 9V6M8 18v-3M16 18v-3M9 12h6"/></svg>',
    diary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>',
    parentsKey:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="8" r="3.4"/><path d="M9.5 10.5L19 20M15 16l2-2M17.5 18.5l2-2"/></svg>',
  };

  function updateHudForState() {
    const showHud = started && state !== 'won';
    hud.classList.toggle('hidden', !showHud);
    const cinematic = state === 'cutscene' || state === 'modal';
    hud.classList.toggle('cinematic', cinematic);
    if (cinematic) {
      promptEl.classList.add('hidden');
      crosshairEl.classList.remove('active');
    }
  }

  function setState(next) {
    state = next;
    if (next !== 'playing') {
      releaseTouchLook();
      resetJoystick();
    }
    document.body.dataset.state = next;
    updateHudForState();
  }

  function renderInventory() {
    if (!game.inventory.length) {
      inventoryEl.innerHTML = '';
      return;
    }
    inventoryEl.innerHTML =
      '<span class="inv-label">BARANG</span>' +
      game.inventory
        .map((it) => `<div class="inv-item"><span class="inv-icon">${ICONS[it.id] || ''}</span><span>${it.name}</span></div>`)
        .join('');
  }

  function addItem(id, name) {
    if (game.inventory.some((i) => i.id === id)) return;
    game.inventory.push({ id, name });
    renderInventory();
    inventoryEl.classList.remove('bump');
    void inventoryEl.offsetWidth;
    inventoryEl.classList.add('bump');
  }

  function updateObjective() {
    let text;
    if (game.doorUnlocked) {
      text = 'Pintu terbuka! Lari keluar dari rumah.';
    } else if (!game.hasKey) {
      text = 'Cari cara keluar. Periksa foto keluarga di ruang keluarga (lantai dasar, kanan depan).';
    } else if (!game.cabinetUnlocked) {
      text = 'Buka lemari kayu di ruang keluarga dengan kunci.';
    } else if (!game.hasFlashlight) {
      text = 'Ambil senter di dalam lemari.';
    } else if (!game.hasNote) {
      text = 'Baca catatan Ibu di dalam lemari.';
    } else if (!game.powerOn && !game.hasFuse) {
      text = 'Cari sekring cadangan di laci dapur (kiri belakang), lalu pasang di kotak sekring gudang.';
    } else if (!game.powerOn) {
      text = 'Pasang sekring di kotak sekring gudang (kanan belakang, lantai dasar).';
    } else if (!game.readDiary) {
      text = 'Cari buku harian Sari di kamarnya (lantai atas, kiri depan).';
    } else if (!game.hasParentsKey) {
      text = 'Mainkan kotak musik di kamar Sari sesuai urutan nada di buku harian.';
    } else if (!game.parentsUnlocked) {
      text = 'Buka kamar orang tua (lantai atas, kanan depan) dengan kunci dari kotak musik.';
    } else if (!game.readCalendar) {
      text = 'Periksa kalender di kamar orang tua.';
    } else {
      text = 'Masukkan kode 4 angka pada panel kunci di pintu depan (foyer).';
    }
    objectiveText.textContent = text;
  }

  function showToast(text, duration = 4000) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    toastsEl.appendChild(el);
    while (toastsEl.children.length > 3) {
      toastsEl.firstChild.remove();
    }
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 400);
    }, duration);
  }

  function showSubtitle(text, ms = 3000) {
    const token = ++subToken;
    subtitleEl.textContent = text;
    subtitleEl.classList.remove('hidden');
    subtitleEl.classList.remove('show');
    void subtitleEl.offsetWidth;
    subtitleEl.classList.add('show');
    setTimeout(() => {
      if (token !== subToken) return;
      subtitleEl.classList.remove('show');
      setTimeout(() => {
        if (token === subToken) subtitleEl.classList.add('hidden');
      }, 320);
    }, ms);
  }

  function screenFlash(color, duration = 400) {
    flashEl.style.background = color;
    if (typeof flashEl.animate === 'function') {
      if (typeof flashEl.getAnimations === 'function') {
        flashEl.getAnimations().forEach((a) => a.cancel());
      }
      flashEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-out' });
    }
  }

  function flickerFor(seconds) {
    game.flickerUntil = Math.max(game.flickerUntil, game.elapsed + seconds);
  }

  /* ------------------------------------------------------------------ */
  /*  Mode sentuh                                                        */
  /* ------------------------------------------------------------------ */

  function applyRendererSize() {
    const cap = LITE_MODE ? 0.6 : touchMode ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function syncTouchButtons() {
    const ready = !!currentTarget && state === 'playing' && !lookLock;
    touchUseBtn.classList.toggle('ready', ready);
    touchUseBtn.setAttribute('aria-label', currentTarget ? currentTarget.label() : 'Interaksi');
    touchUseLabel.textContent = game.hiding ? 'KELUAR' : 'PAKAI';
    const torchOn = game.hasFlashlight && game.flashlightOn;
    touchFlashBtn.classList.toggle('has-torch', game.hasFlashlight);
    touchFlashBtn.classList.toggle('on', torchOn);
    touchFlashBtn.setAttribute('aria-pressed', torchOn ? 'true' : 'false');
  }

  function setTouchMode(on) {
    touchMode = !!on;
    document.body.classList.toggle('touch-ui', touchMode);
    if (touchMode) {
      startWarning.textContent =
        'Mengandung kejutan suara keras dan suasana menyeramkan. Mainkan dengan suara atau headphone. Saat Kuntilanak mengejarmu, bersembunyilah di lemari atau kolong meja.';
      hudHint.textContent = 'Joystick: gerak · Geser layar: lihat · PAKAI: aksi/sembunyi · LARI: lari';
      pauseControls.textContent = 'Joystick: gerak · Geser layar: lihat · PAKAI: interaksi & sembunyi · SENTER: senter · LARI: tahan untuk lari';
      keypadFootEl.textContent = 'Ketuk angka untuk memasukkan kode.';
    } else {
      startWarning.textContent =
        'Mengandung kejutan suara keras dan suasana menyeramkan. Gunakan keyboard dan mouse. Saat Kuntilanak mengejarmu, bersembunyilah di lemari atau kolong meja.';
      hudHint.textContent = 'WASD bergerak · Shift lari · E interaksi · F senter · Esc jeda';
      pauseControls.textContent = 'WASD bergerak · Shift lari · Mouse melihat · E interaksi · F senter';
      keypadFootEl.textContent = 'Ketik dengan keyboard atau klik angka.';
    }
    applyRendererSize();
    syncTouchButtons();
  }

  function continuePlaying(message) {
    if (touchMode) {
      hidePause();
      setState('playing');
      return;
    }
    setState('paused');
    showPause('Jeda', message);
    requestLock();
  }

  function pausedHint() {
    return touchMode
      ? 'Rumah masih menunggumu. Ketuk Lanjutkan untuk kembali.'
      : 'Rumah masih menunggumu. Klik Lanjutkan untuk kembali.';
  }

  function showPause(title, text) {
    pauseTitle.textContent = title || 'Jeda';
    pauseText.textContent = text || 'Klik Lanjutkan untuk kembali ke dalam rumah.';
    pauseScreen.classList.remove('hidden');
    audio.setPaused(true);
  }

  function hidePause() {
    pauseScreen.classList.add('hidden');
    audio.setPaused(false);
  }

  // Lanjut bermain tanpa memaksa jeda bila pointer lock masih aktif atau mode sentuh.
  function resumePlayingOrLock(title, text) {
    if (touchMode || usingFallback || pointerLockUnavailable || document.pointerLockElement === canvas) {
      hidePause();
      setState('playing');
      requestLock();
    } else {
      setState('paused');
      showPause(title, text);
      requestLock();
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  /* ------------------------------------------------------------------ */
  /*  Pointer lock & fallback                                            */
  /* ------------------------------------------------------------------ */

  function requestLock() {
    if (!started || state === 'won') return;
    if (touchMode) {
      clearTimeout(lockTimer);
      if (state === 'paused') {
        hidePause();
        setState('playing');
      }
      return;
    }
    if (usingFallback || pointerLockUnavailable) {
      useFallback();
      return;
    }
    clearTimeout(lockTimer);
    let result;
    try {
      result = canvas.requestPointerLock();
    } catch (err) {
      useFallback();
      return;
    }
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        if (state === 'paused' && started) useFallback();
      });
    }
    lockTimer = setTimeout(() => {
      if (document.pointerLockElement !== canvas && state === 'paused' && started) {
        useFallback();
      }
    }, 1200);
  }

  function useFallback() {
    if (state !== 'paused' || !started) return;
    usingFallback = true;
    clearTimeout(lockTimer);
    hidePause();
    setState('playing');
    if (!fallbackToastShown) {
      fallbackToastShown = true;
      showToast('Kontrol tanpa kunci mouse: tahan klik kiri, lalu geser mouse untuk melihat.', 6500);
    }
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (locked) {
      usingFallback = false;
      clearTimeout(lockTimer);
      if (state === 'paused' && started) {
        hidePause();
        setState('playing');
      }
    } else if (state === 'playing' && started && !usingFallback && !touchMode) {
      clearKeys();
      dragging = false;
      setState('paused');
      showPause('Jeda', pausedHint());
    }
  });

  document.addEventListener('pointerlockerror', () => {
    if (state === 'paused' && started) useFallback();
  });

  function pauseGame() {
    if (state !== 'playing') return;
    clearKeys();
    dragging = false;
    setState('paused');
    showPause('Jeda', pausedHint());
  }

  function resumeGame() {
    if (state !== 'paused' || !started) return;
    audio.playUi();
    if (touchMode) {
      hidePause();
      setState('playing');
      return;
    }
    if (usingFallback || pointerLockUnavailable) {
      hidePause();
      setState('playing');
    } else {
      requestLock();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Interaksi: teks & aksi                                             */
  /* ------------------------------------------------------------------ */

  const raycaster = new THREE.Raycaster();
  const centerNDC = new THREE.Vector2(0, 0);

  const CALENDAR_HTML = `
    <p>Kalender tua itu tergantung miring di kamar orang tua. Debu menutupi sebagian besar halamannya.</p>
    <div class="clue-cal" aria-label="Kalender November 1998, tanggal 13 dilingkari">
      <div class="clue-cal-head">NOVEMBER 1998</div>
      <div class="clue-cal-days"><span>M</span><span>S</span><span>S</span><span>R</span><span>K</span><span>J</span><span>S</span></div>
      <div class="clue-cal-grid">
        <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span>
        <span>8</span><span>9</span><span>10</span><span>11</span><span>12</span><span class="marked">13</span><span>14</span>
        <span>15</span><span>16</span><span>17</span><span>18</span><span>19</span><span>20</span><span>21</span>
        <span>22</span><span>23</span><span>24</span><span>25</span><span>26</span><span>27</span><span>28</span>
        <span>29</span><span>30</span><span class="blank">0</span><span class="blank">0</span><span class="blank">0</span><span class="blank">0</span><span class="blank">0</span>
      </div>
    </div>
    <p>Tanggal <strong>13 November 1998</strong> dilingkari tinta merah. Di bawahnya ada tulisan tangan yang tergesa-gesa:</p>
    <p class="hand">"13 November — malam itu dia kembali. Tahun itu aku tidak akan lupa."</p>
    <p class="clue-note">Dua angka terakhir tahun wafat Ibu: <strong>98</strong>. Tahun kelahiran Sari ada di buku hariannya.</p>
  `;

  const NOTE_HTML = `
    <p class="hand">"Kalau kau membaca ini, berarti aku sudah pergi.</p>
    <p class="hand">Listrik rumah ini mati. Sekring cadangannya kusimpan di laci dapur, dekat bak cuci piring. Pasang di kotak sekring gudang.</p>
    <p class="hand">Kode pintu depan terdiri dari empat angka: dua angka terakhir tahun kelahiran Sari, lalu dua angka terakhir tahun wafatku. Buku harian Sari ada di kamarnya di lantai atas. Kalender ada di kamar kami.</p>
    <p class="hand">Kamar kami kukunci. Kunci cadangannya ada di dalam kotak musik Sari. Maafkan aku. — Ibu"</p>
    <p class="clue-note">Catatan robek ini terselip di dalam lemari kayu ruang keluarga.</p>
  `;

  const DIARY_HTML = `
    <p class="hand">"12 Mei 1998. Aku sudah tujuh tahun. Ibu bilang aku lahir di tahun 1991, tahun yang katanya banyak hujan."</p>
    <p class="hand">"Ibu selalu menidurkan adikku dengan kotak musik tua. Sekarang adikku sudah tidak ada, tapi kotak musik itu masih ada di mejaku."</p>
    <p class="hand">"Kotak musik itu hanya mau memutar lagu tidur kalau nadanya ditekan dengan urutan seperti ini:"</p>
    <div class="clue-code"><span>3</span><span>1</span><span>4</span><span>2</span></div>
    <p class="hand">"Katanya itu lagu tidur terakhir sebelum aku sakit. Aku tidak berani memutarnya sendirian."</p>
    <p class="clue-note">Dua angka terakhir tahun kelahiran Sari: <strong>91</strong>. Urutan nada kotak musik: <strong>3 - 1 - 4 - 2</strong>.</p>
  `;

  const MUSIC_HINT_LOCKED = 'Tekan empat nada pengantar tidur. Urutannya ada di buku harian Sari.';
  const NOTE_FREQS = { 1: 392, 2: 440, 3: 523.25, 4: 587.33, 5: 659.25 };

  /* ---------- Efek suara bising untuk hantu ---------- */

  function emitNoise(x, z, y, radius, force = false) {
    if (!hunt.active || state !== 'playing') return;
    if (hunt.mode === 'rest' || hunt.mode === 'chase') return;
    if (hunt.sawHide) return;
    if (game.hiding && !force) return;
    const d = Math.hypot(hunt.x - x, hunt.z - z, (hunt.y - y) * 1.15);
    if (!force && d > radius) return;
    const node = nearestNode(x, z, y);
    hunt.mode = 'investigate';
    hunt.lastHeard = { x, z, y, node };
    hunt.sawHide = null;
    ghostGoTo(node);
    if (game.elapsed - game.lastHuntHint > 8 && d < radius) {
      game.lastHuntHint = game.elapsed;
      showSubtitle('Langkah di lantai atas... dia mendengar suaramu.', 2600);
    }
  }

  /* ---------- Persembunyian ---------- */

  function enterHide(id) {
    const spot = world.hideSpots[id];
    if (!spot || game.hiding || state !== 'playing') return;
    const hd = Math.hypot(hunt.x - player.pos.x, hunt.z - player.pos.z);
    const seen =
      hunt.active &&
      hunt.mode !== 'rest' &&
      Math.abs(hunt.y - player.y) < 1.4 &&
      (hunt.mode === 'chase' || hd < 4.2) &&
      hasLOS(hunt.x, hunt.z, player.pos.x, player.pos.z, player.level);
    hunt.sawHide = seen ? id : null;

    clearKeys();
    releaseTouchLook();
    game.hiding = { id, spot };
    player.onStairs = false;
    player.pos.set(spot.x, 0, spot.z);
    player.y = spot.level * FL;
    player.level = spot.level;
    player.yaw = spot.yaw;
    player.pitch = 0;
    player.bobAmp = 0;
    document.body.classList.add('hiding');
    hideOverlay.classList.remove('hidden');
    hideOverlay.classList.remove('watching');
    hideHint.textContent = 'Tahan napas. Dia tidak bisa melihatmu.';
    hideHint.textContent = seen ? 'Dia melihatmu masuk... semoga dia salah ingat.' : 'Tahan napas. Dia tidak bisa melihatmu.';
    audio.playCreak(0.04);
    if (hunt.sawHide) {
      hunt.mode = 'search';
      hunt.arrivedAt = 0;
      hunt.waitUntil = 0;
      ghostGoTo(hideNodeFor(id));
    }
  }

  function exitHide(silent = false) {
    if (!game.hiding) return;
    const { id, spot } = game.hiding;
    const saw = hunt.sawHide === id;
    game.hiding = null;
    hideOverlay.classList.add('hidden');
    hideOverlay.classList.remove('watching');
    document.body.classList.remove('hiding');
    if (!silent) {
      player.pos.set(spot.exitX, 0, spot.exitZ);
      player.y = spot.level * FL;
      player.level = spot.level;
      player.onStairs = false;
      player.yaw = spot.yaw;
      player.pitch = 0;
      game.hideCooldown = game.elapsed + 0.45;
      audio.playCreak(0.03);
    }
    hunt.sawHide = null;
    if (saw && hunt.active && hunt.mode === 'search' && !silent) {
      hunt.lastSeen = { x: spot.x, z: spot.z, y: spot.level * FL, node: hideNodeFor(id) };
      ghostGoTo(hunt.lastSeen.node);
    }
  }

  /* ---------- Aksi objek ---------- */

  function interactPhoto() {
    if (!game.hasKey) {
      game.hasKey = true;
      addItem('key', 'Kunci Lemari');
      audio.playPickup();
      audio.playCreak(0.12);
      world.tiltPhoto();
      flickerFor(0.7);
      world.triggerTvGlitch(0.8);
      showToast('Kunci Lemari ditemukan di balik foto keluarga.');
      showSubtitle('"Jangan biarkan dia keluar..."', 3600);
      updateObjective();
    } else {
      showSubtitle('Wajah mereka tergores. Terutama wajah anak perempuan itu.', 3200);
    }
  }

  function interactCabinet() {
    if (!game.hasKey) {
      audio.playRattle();
      showSubtitle('Terkunci. Kuncinya mungkin ada di suatu tempat di ruang keluarga ini.', 3000);
      return;
    }
    if (!game.cabinetUnlocked) {
      game.cabinetUnlocked = true;
      audio.playUnlock();
      world.openCabinet();
      flickerFor(1.0);
      world.triggerTvGlitch(1.0);
      showToast('Lemari terbuka. Ada senter dan selembar catatan di dalamnya.');
      after(0.8, () => showSubtitle('Ada senter dan selembar catatan di dalam lemari.', 3300));
      emitNoise(player.pos.x, player.pos.z, player.y, 3.2);
      updateObjective();
    }
  }

  function wakeGhost() {
    if (hunt.active) return;
    const start = navNodes[navByName.g_kitchen];
    hunt.active = true;
    hunt.mode = 'patrol';
    hunt.x = start.x;
    hunt.z = start.z;
    hunt.y = start.y;
    hunt.yaw = 0;
    hunt.path = [];
    hunt.goal = -1;
    hunt.arrivedAt = 0;
    hunt.waitUntil = 0;
    hunt.sawHide = null;
    hunt.restUntil = 0;
    hunt.lastSeen = null;
    hunt.lastHeard = null;
    hunt.whisperAt = game.elapsed + 2;
    audio.playWhisper(1.8, 0.9);
    flickerFor(1.4);
    world.triggerTvGlitch(1.2);
    showToast('Dia terbangun! Bersembunyilah di lemari atau kolong meja. Lari hanya jika terpaksa.', 7000);
    showSubtitle('"Kau pulang juga akhirnya..."', 3200);
    after(1.1, () => {
      if (hunt.active && state === 'playing') {
        hunt.mode = 'investigate';
        hunt.lastHeard = { x: player.pos.x, z: player.pos.z, y: player.y, node: nearestNode(player.pos.x, player.pos.z, player.y) };
        ghostGoTo(hunt.lastHeard.node);
      }
    });
  }

  function pickFlashlight() {
    if (!game.cabinetUnlocked || game.hasFlashlight) return;
    game.hasFlashlight = true;
    game.flashlightOn = true;
    world.hideFlashlight();
    audio.playPickup();
    addItem('flashlight', 'Senter');
    applyFlashlight();
    showToast('Senter didapat. Tekan F untuk menyalakan atau mematikan. Cahayanya membuatmu lebih mudah terlihat.', 5200);
    wakeGhost();
    updateObjective();
  }

  function readNote() {
    if (!game.cabinetUnlocked) return;
    game.hasNote = true;
    addItem('note', 'Catatan Ibu');
    updateObjective();
    openRead('CATATAN ROBEK', 'Pesan dari Ibu', NOTE_HTML);
  }

  function pickFuse() {
    if (game.hasFuse) return;
    game.hasFuse = true;
    world.openFuseDrawer();
    addItem('fuse', 'Sekring');
    audio.playPickup();
    after(0.55, () => world.takeFuse());
    emitNoise(player.pos.x, player.pos.z, player.y, 4.5);
    showToast('Sekring ditemukan. Pasang di kotak sekring gudang (kanan belakang, lantai dasar).', 5200);
    updateObjective();
  }

  function installFuse() {
    if (game.powerOn) return;
    if (!game.hasFuse) {
      audio.playRattle();
      showSubtitle('Kotak sekring kosong. Butuh sekring cadangan.', 3000);
      return;
    }
    game.powerOn = true;
    world.installFuse();
    audio.playClank();
    audio.playUnlock();
    flickerFor(1.8);
    world.triggerTvGlitch(1.4);
    emitNoise(player.pos.x, player.pos.z, player.y, 11);
    showToast('Listrik menyala. Lampu lantai atas dan panel kunci angka kini aktif.', 5200);
    showSubtitle('Lampu menyala di seluruh rumah... dan dia ikut terbangun.', 3600);
    updateObjective();
  }

  function readDiary() {
    if (!game.readDiary) {
      game.readDiary = true;
      addItem('diary', 'Buku Harian Sari');
    }
    updateObjective();
    openRead('BUKU HARIAN', 'Buku Harian Sari', DIARY_HTML);
  }

  function readCalendar() {
    if (!game.readCalendar) {
      game.readCalendar = true;
      addItem('calendar', 'Kalender 1998');
    }
    updateObjective();
    openRead('PETUNJUK', 'Kalender Dinding', CALENDAR_HTML);
  }

  function grantParentsKey() {
    if (!game.hasParentsKey) {
      game.hasParentsKey = true;
      addItem('parentsKey', 'Kunci Kamar Orang Tua');
      audio.playSuccess();
      audio.playPickup();
    }
    updateObjective();
    showToast('Kunci Kamar Orang Tua jatuh dari kotak musik.', 4800);
  }

  function interactMusicBox() {
    if (game.hasParentsKey) {
      showSubtitle('Kotak musik itu sudah terbuka. Nadanya masih terputar pelan di kepalamu.', 3200);
      return;
    }
    openMusicbox();
  }

  function interactParentsDoor() {
    if (game.parentsUnlocked) return;
    if (!game.hasParentsKey) {
      audio.playRattle();
      emitNoise(player.pos.x, player.pos.z, player.y, 2.6);
      showSubtitle('Terkunci. Kunci cadangannya ada di dalam kotak musik Sari.', 3200);
      return;
    }
    game.parentsUnlocked = true;
    world.unlockParentsDoor();
    world.parentsDoorCollider.active = false;
    buildNavGraph();
    audio.playUnlock();
    flickerFor(0.9);
    world.triggerTvGlitch(0.9);
    emitNoise(player.pos.x, player.pos.z, player.y, 4.8);
    showToast('Kamar orang tua terbuka.');
    updateObjective();
  }

  function useRadio() {
    game.radioUsed = true;
    audio.init();
    audio.setRadio(true);
    world.triggerTvGlitch(0.8);
    flickerFor(0.6);
    emitNoise(player.pos.x, player.pos.z, player.y, 3.2);
    after(0.25, () => audio.playWhisper(2.0, 1.25));
    showSubtitle('"...pergi... sebelum dia menemukanmu..."', 3800);
    after(5.6, () => audio.setRadio(false));
  }

  function useTub() {
    audio.playCreak(0.05);
    emitNoise(player.pos.x, player.pos.z, player.y, 2.4);
    showSubtitle(
      game.tubSeen ? 'Air di bak masih hangat. Kau tidak ingin tahu siapa yang baru keluar.' : 'Air di bak masih hangat. Seseorang baru saja keluar dari sini...',
      3200
    );
    game.tubSeen = true;
  }

  const interactables = {
    door: {
      isActive: () => !game.doorUnlocked,
      label: () => (game.powerOn ? 'Gunakan kunci angka' : 'Panel kunci angka mati'),
      interact: () => openKeypad(),
    },
    photo: {
      isActive: () => true,
      label: () => (game.hasKey ? 'Lihat foto keluarga' : 'Ambil kunci di balik foto'),
      interact: () => interactPhoto(),
    },
    cabinet: {
      isActive: () => !game.cabinetUnlocked,
      label: () => (game.hasKey ? 'Buka lemari dengan kunci' : 'Lemari kayu terkunci'),
      interact: () => interactCabinet(),
    },
    flashlight: {
      isActive: () => game.cabinetUnlocked && !game.hasFlashlight,
      label: () => 'Ambil senter',
      interact: () => pickFlashlight(),
    },
    note: {
      isActive: () => game.cabinetUnlocked,
      label: () => (game.hasNote ? 'Baca lagi catatan Ibu' : 'Baca catatan Ibu'),
      interact: () => readNote(),
    },
    fuse: {
      isActive: () => !game.hasFuse,
      label: () => 'Ambil sekring dari laci',
      interact: () => pickFuse(),
    },
    fusebox: {
      isActive: () => !game.powerOn,
      label: () => (game.hasFuse ? 'Pasang sekring' : 'Kotak sekring kosong'),
      interact: () => installFuse(),
    },
    diary: {
      isActive: () => true,
      label: () => (game.readDiary ? 'Baca lagi buku harian Sari' : 'Baca buku harian Sari'),
      interact: () => readDiary(),
    },
    musicbox: {
      isActive: () => true,
      label: () => (game.hasParentsKey ? 'Lihat kotak musik' : 'Mainkan kotak musik'),
      interact: () => interactMusicBox(),
    },
    parentsdoor: {
      isActive: () => !game.parentsUnlocked,
      label: () => (game.hasParentsKey ? 'Buka dengan kunci' : 'Kamar orang tua terkunci'),
      interact: () => interactParentsDoor(),
    },
    calendar: {
      isActive: () => true,
      label: () => (game.readCalendar ? 'Lihat kalender lagi' : 'Periksa kalender'),
      interact: () => readCalendar(),
    },
    radio: {
      isActive: () => true,
      label: () => (game.radioUsed ? 'Coba nyalakan radio lagi' : 'Nyalakan radio tua'),
      interact: () => useRadio(),
    },
    tv: {
      isActive: () => true,
      label: () => 'Periksa TV tabung',
      interact: () => {
        world.triggerTvGlitch(1.6);
        flickerFor(0.4);
        emitNoise(player.pos.x, player.pos.z, player.y, 2.8);
        showSubtitle('TV tabung itu hanya menampilkan salju... dan sesekali wajahnya.', 3000);
      },
    },
    tub: {
      isActive: () => true,
      label: () => 'Periksa bak mandi',
      interact: () => useTub(),
    },
    mirror: {
      isActive: () => true,
      label: () => 'Lihat cermin',
      interact: () => showSubtitle('Di uap cermin tertulis: "DIA MASIH DI RUMAH INI."', 3400),
    },
    crib: {
      isActive: () => true,
      label: () => 'Periksa ayunan bayi',
      interact: () => {
        audio.playCreak(0.05);
        emitNoise(player.pos.x, player.pos.z, player.y, 4.4);
        showSubtitle('Ayunan itu bergoyang sendiri, padahal tidak ada angin.', 3200);
      },
    },
  };

  const hideIds = Object.keys(world.hideSpots);
  for (const id of hideIds) {
    const spot = world.hideSpots[id];
    interactables[id] = {
      isActive: () => !game.hiding && !game.doorUnlocked && game.elapsed >= game.hideCooldown,
      label: () => `Bersembunyi di ${spot.label.replace(/^Lemari /, 'lemari ').replace(/^Kolong /, 'kolong ')}`,
      interact: () => enterHide(id),
    };
  }

  const hideExitTarget = {
    isActive: () => true,
    label: () => 'Keluar dari persembunyian',
    interact: () => exitHide(),
  };

  function updateInteraction() {
    if (state !== 'playing' || lookLock) {
      currentTarget = null;
      currentTargetId = null;
      promptEl.classList.add('hidden');
      crosshairEl.classList.remove('active');
      return;
    }
    if (game.hiding) {
      currentTarget = hideExitTarget;
      currentTargetId = '_hide_exit';
      promptTextEl.textContent = currentTarget.label();
      promptEl.classList.remove('hidden');
      crosshairEl.classList.remove('active');
      return;
    }
    camera.updateMatrixWorld();
    raycaster.setFromCamera(centerNDC, camera);
    raycaster.far = 2.9;
    const hits = raycaster.intersectObjects(world.hitMeshes, false);
    currentTarget = null;
    currentTargetId = null;
    for (const hit of hits) {
      const id = hit.object.userData.interactId;
      const it = interactables[id];
      if (it && it.isActive()) {
        currentTarget = it;
        currentTargetId = id;
        break;
      }
    }
    if (currentTarget) {
      promptTextEl.textContent = currentTarget.label();
      promptEl.classList.remove('hidden');
      crosshairEl.classList.add('active');
    } else {
      promptEl.classList.add('hidden');
      crosshairEl.classList.remove('active');
    }
  }

  function tryInteract() {
    if (state !== 'playing' || lookLock || !currentTarget) return;
    if (game.elapsed < interactCooldown) return;
    interactCooldown = game.elapsed + 0.28;
    const target = currentTarget;
    currentTarget = null;
    target.interact();
  }

  /* ------------------------------------------------------------------ */
  /*  Kunci angka                                                        */
  /* ------------------------------------------------------------------ */

  function renderKeypad() {
    const spans = keypadDisplay.querySelectorAll('span');
    spans.forEach((sp, i) => {
      const ch = game.keypadEntry[i] || '';
      sp.textContent = ch;
      sp.classList.toggle('filled', !!ch);
    });
  }

  function setKeypadMessage(text) {
    keypadMsgEl.innerHTML = text ? text : '&nbsp;';
  }

  function openKeypad() {
    if (state !== 'playing') return;
    if (!game.powerOn) {
      audio.playError();
      emitNoise(player.pos.x, player.pos.z, player.y, 2.6);
      showSubtitle('Panel kunci angka mati. Nyalakan listrik lewat kotak sekring di gudang.', 4200);
      return;
    }
    clearKeys();
    dragging = false;
    game.keypadEntry = '';
    renderKeypad();
    setKeypadMessage('');
    keypadCard.classList.remove('shake');
    keypadHint.textContent =
      game.readDiary && game.readCalendar
        ? 'Petunjuk: 2 angka tahun kelahiran Sari + 2 angka tahun wafat Ibu.'
        : 'Masukkan 4 angka. Petunjuknya ada di buku harian Sari dan kalender kamar orang tua.';
    setState('modal');
    game.modalType = 'keypad';
    clearTimeout(lockTimer);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    keypadModal.classList.remove('hidden');
    audio.playUi();
  }

  function keypadPress(key) {
    if (state !== 'modal' || game.modalType !== 'keypad') return;
    if (key === 'clear') {
      game.keypadEntry = '';
      setKeypadMessage('');
      audio.playBeep(300, 0.05, 0.045, 'square');
    } else if (key === 'enter') {
      if (game.keypadEntry.length === 4) {
        submitKeypad();
        return;
      }
      setKeypadMessage('Masukkan 4 angka terlebih dahulu.');
      audio.playBeep(240, 0.09, 0.05, 'square');
    } else if (/^[0-9]$/.test(key)) {
      if (game.keypadEntry.length < 4) {
        game.keypadEntry += key;
        setKeypadMessage('');
        audio.playBeep(520 + Number(key) * 24, 0.055, 0.045, 'square');
      }
    }
    renderKeypad();
  }

  function submitKeypad() {
    if (game.keypadEntry === '9198') {
      audio.playBeep(880, 0.12, 0.055, 'sine');
      audio.playBeep(1174, 0.2, 0.045, 'sine');
      keypadModal.classList.add('hidden');
      game.modalType = null;
      solveKeypad();
      return;
    }
    game.wrongAttempts += 1;
    game.keypadEntry = '';
    renderKeypad();
    if (game.wrongAttempts >= 3) {
      setKeypadMessage('Kode salah. Dua angka tahun lahir Sari, lalu dua angka tahun wafat Ibu.');
    } else if (game.wrongAttempts === 2) {
      setKeypadMessage('Kode salah. Ingat: tahun lahir dulu, lalu tahun wafat.');
    } else {
      setKeypadMessage('Kode salah...');
    }
    keypadCard.classList.remove('shake');
    void keypadCard.offsetWidth;
    keypadCard.classList.add('shake');
    audio.playError();
    world.triggerTvGlitch(1.4);
    after(0.25, () => emitNoise(player.pos.x, player.pos.z, player.y, 3.4));
  }

  function closeKeypad() {
    if (state !== 'modal' || game.modalType !== 'keypad') return;
    keypadModal.classList.add('hidden');
    game.modalType = null;
    audio.playUi();
    continuePlaying('Klik Lanjutkan untuk kembali ke pintu depan.');
  }

  /* ------------------------------------------------------------------ */
  /*  Kotak musik                                                        */
  /* ------------------------------------------------------------------ */

  function renderMusicbox() {
    const spans = musicboxDisplay.querySelectorAll('span');
    spans.forEach((sp, i) => {
      const ch = game.musicEntry[i] || '';
      sp.textContent = ch;
      sp.classList.toggle('filled', !!ch);
    });
  }

  function setMusicboxMessage(text) {
    musicboxMsgEl.innerHTML = text ? text : '&nbsp;';
  }

  function openMusicbox() {
    if (state !== 'playing' || game.hasParentsKey) return;
    clearKeys();
    dragging = false;
    game.musicEntry = '';
    renderMusicbox();
    setMusicboxMessage('');
    musicboxHint.textContent = MUSIC_HINT_LOCKED;
    musicboxCard.classList.remove('shake');
    setState('modal');
    game.modalType = 'musicbox';
    clearTimeout(lockTimer);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    musicboxModal.classList.remove('hidden');
    audio.playUi();
  }

  function musicboxPress(key) {
    if (state !== 'modal' || game.modalType !== 'musicbox') return;
    if (key === 'clear') {
      game.musicEntry = '';
      setMusicboxMessage('');
      audio.playBeep(260, 0.05, 0.04, 'square');
    } else if (key === 'play') {
      if (game.musicEntry.length === 4) {
        submitMusicbox();
        return;
      }
      setMusicboxMessage('Tekan empat nada terlebih dahulu.');
      audio.playBeep(240, 0.09, 0.05, 'square');
    } else if (/^[1-5]$/.test(key)) {
      if (game.musicEntry.length < 4) {
        game.musicEntry += key;
        setMusicboxMessage('');
        audio.playBeep(NOTE_FREQS[key], 0.32, 0.065, 'sine');
      }
    }
    renderMusicbox();
  }

  function submitMusicbox() {
    if (game.musicEntry === '3142') {
      [523.25, 392, 587.33, 440].forEach((f, i) => setTimeout(() => audio.playBeep(f, 0.3, 0.055, 'sine'), i * 130));
      musicboxModal.classList.add('hidden');
      game.modalType = null;
      world.openMusicBox();
      grantParentsKey();
      after(0.2, () => emitNoise(player.pos.x, player.pos.z, player.y, 6.4));
      continuePlaying('Klik Lanjutkan untuk kembali ke kamar Sari.');
      return;
    }
    game.musicEntry = '';
    renderMusicbox();
    setMusicboxMessage('Nada melengking. Urutannya belum tepat.');
    musicboxCard.classList.remove('shake');
    void musicboxCard.offsetWidth;
    musicboxCard.classList.add('shake');
    audio.playError();
    after(0.2, () => emitNoise(player.pos.x, player.pos.z, player.y, 5.2));
  }

  function closeMusicbox() {
    if (state !== 'modal' || game.modalType !== 'musicbox') return;
    musicboxModal.classList.add('hidden');
    game.modalType = null;
    audio.playUi();
    continuePlaying('Klik Lanjutkan untuk kembali ke kamar Sari.');
  }

  /* ------------------------------------------------------------------ */
  /*  Modal bacaan                                                       */
  /* ------------------------------------------------------------------ */

  function openRead(kicker, title, html) {
    if (state !== 'playing') return;
    clearKeys();
    dragging = false;
    readKicker.textContent = kicker;
    readTitle.textContent = title;
    readBody.innerHTML = html;
    setState('modal');
    game.modalType = 'read';
    clearTimeout(lockTimer);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    readModal.classList.remove('hidden');
    readModal.querySelector('.modal-card').scrollTop = 0;
    audio.playUi();
  }

  function closeRead() {
    if (state !== 'modal' || game.modalType !== 'read') return;
    readModal.classList.add('hidden');
    game.modalType = null;
    audio.playUi();
    continuePlaying('Klik Lanjutkan untuk kembali ke dalam rumah.');
  }

  /* ------------------------------------------------------------------ */
  /*  Senter helper                                                      */
  /* ------------------------------------------------------------------ */

  function applyFlashlight() {
    const on = game.hasFlashlight && game.flashlightOn;
    flashlight.intensity = on ? 74 : 0;
    flashFill.intensity = on ? 0.6 : 0;
    torchView.visible = on;
    flashStateEl.classList.toggle('hidden', !game.hasFlashlight);
    flashStateEl.classList.toggle('off', !on);
    flashTextEl.textContent = on ? 'SENTER MENYALA' : 'SENTER MATI';
  }

  function toggleFlashlight() {
    if (state !== 'playing') return;
    if (!game.hasFlashlight) {
      showSubtitle('Belum ada senter di tanganmu.', 1800);
      return;
    }
    game.flashlightOn = !game.flashlightOn;
    applyFlashlight();
    audio.playBeep(game.flashlightOn ? 720 : 400, 0.045, 0.035, 'square');
  }

  /* ------------------------------------------------------------------ */
  /*  Kuntilanak: petak umpet                                            */
  /* ------------------------------------------------------------------ */

  function ghostGoTo(nodeIdx) {
    if (nodeIdx < 0) return;
    const start = nearestNode(hunt.x, hunt.z, hunt.y);
    const p = findPath(start, nodeIdx);
    hunt.path = p ? p.slice(1) : [];
    hunt.goal = nodeIdx;
    hunt.arrivedAt = 0;
    hunt.waitUntil = 0;
  }

  function pickPatrolGoal() {
    const cur = nearestNode(hunt.x, hunt.z, hunt.y);
    const options = [];
    for (let i = 0; i < navNodes.length; i++) {
      if (i === cur) continue;
      const n = navNodes[i];
      const d = Math.hypot(n.x - hunt.x, n.z - hunt.z);
      if (d > 3.0) options.push(i);
    }
    if (!options.length) options.push((cur + 1) % navNodes.length);
    // Sedikit condong ke lantai yang sama agar tidak selalu naik-turun tangga.
    const sameFloor = options.filter((i) => navNodes[i].level === player.level || Math.abs(navNodes[i].y - hunt.y) < 1.8);
    const pool = sameFloor.length && Math.random() < 0.72 ? sameFloor : options;
    ghostGoTo(pool[Math.floor(Math.random() * pool.length)]);
  }

  function moveGhost(dt) {
    let remaining = hunt.speed * dt;
    let guard = 0;
    while (remaining > 0 && hunt.path.length && guard++ < 6) {
      const target = navNodes[hunt.path[0]];
      const dx = target.x - hunt.x;
      const dz = target.z - hunt.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.045) {
        hunt.x = target.x;
        hunt.z = target.z;
        hunt.y = target.y;
        hunt.path.shift();
        continue;
      }
      const step = Math.min(remaining, d);
      hunt.x += (dx / d) * step;
      hunt.z += (dz / d) * step;
      hunt.y += (target.y - hunt.y) * (step / d);
      hunt.yaw = Math.atan2(dx, dz);
      remaining -= step;
    }
  }

  function ghostSeesPlayer() {
    if (game.hiding) return false;
    if (Math.abs(hunt.y - player.y) > 1.35) return false;
    const dx = player.pos.x - hunt.x;
    const dz = player.pos.z - hunt.z;
    const d = Math.hypot(dx, dz);
    const range = (game.flashlightOn ? 8.2 : 6.2) + (touchRunning || keys.sprint ? 0.5 : 0);
    if (d > range) return false;
    const lvl = clamp(Math.round((hunt.y + player.y) / 2 / FL), 0, 1);
    if (!hasLOS(hunt.x, hunt.z, player.pos.x, player.pos.z, lvl)) return false;
    if (d < 1.5) return true;
    const fx = Math.sin(hunt.yaw);
    const fz = Math.cos(hunt.yaw);
    const dot = (fx * dx + fz * dz) / d;
    return dot > 0.22;
  }

  function enterChase(now) {
    hunt.mode = 'chase';
    hunt.sawHide = null;
    hunt.lostAt = now;
    hunt.repathAt = 0;
    hunt.path = [];
    hunt.arrivedAt = 0;
    hunt.waitUntil = 0;
    if (now - hunt.lastChaseAnnounce > 6) {
      hunt.lastChaseAnnounce = now;
      showSubtitle('Dia melihatmu! Lari, atau sembunyi di lemari!', 2800);
      audio.playWhisper(1.6, 1.0);
      audio.playHeartbeat(2);
      flickerFor(0.9);
    }
  }

  function animateHuntGhost(aggressive, now) {
    const ud = ghost.userData;
    const bob = Math.sin(worldTime * (aggressive ? 7.5 : 4.2)) * 0.03;
    ghost.position.y = hunt.y + 0.03 + bob;
    ud.head.rotation.z = Math.sin(worldTime * (aggressive ? 15 : 5.1)) * 0.06;
    ud.head.rotation.x = Math.sin(worldTime * 6.7) * 0.025;
    ud.armL.rotation.x = aggressive ? -1.05 + Math.sin(worldTime * 8.1) * 0.16 : -0.16 + Math.sin(worldTime * 3.1) * 0.05;
    ud.armR.rotation.x = aggressive ? -1.05 + Math.sin(worldTime * 8.1 + 1.4) * 0.16 : -0.16 + Math.sin(worldTime * 3.1 + 1.4) * 0.05;
    ud.bodyGlow.intensity = (aggressive ? 0.9 : 0.5) * (0.82 + Math.sin(worldTime * 19 + now) * 0.18);
    ud.eyeGlow.intensity = aggressive ? 0.5 + Math.sin(worldTime * 13) * 0.2 : 0.18;
  }

  function updateHunt(dt) {
    // Adegan lari terakhir: Kuntilanak mengejar di belakang, tetapi tidak bisa menangkap.
    if (game.finaleRun && state === 'playing' && !scare.active) {
      const gz = Math.min(2.55, player.pos.z - 1.35);
      const gx = player.pos.x + Math.sin(worldTime * 6.3) * 0.09;
      ghost.visible = true;
      ghost.position.set(gx, 0.03 + Math.sin(worldTime * 7.4) * 0.03, gz);
      ghost.rotation.y = Math.atan2(player.pos.x - gx, player.pos.z - gz);
      const ud = ghost.userData;
      ud.head.rotation.z = Math.sin(worldTime * 17) * 0.07;
      ud.armL.rotation.x = -1.05 + Math.sin(worldTime * 8.5) * 0.2;
      ud.armR.rotation.x = -1.05 + Math.sin(worldTime * 8.5 + 1.5) * 0.2;
      ud.bodyGlow.intensity = 0.8 + Math.sin(worldTime * 21) * 0.2;
      ud.eyeGlow.intensity = 0.55;
      return;
    }
    if (!hunt.active) {
      if (!scare.active && ghost.visible) ghost.visible = false;
      return;
    }
    if (state !== 'playing' || scare.active) return;
    const now = game.elapsed;

    if (hunt.mode === 'rest') {
      ghost.visible = false;
      if (now >= hunt.restUntil) {
        hunt.mode = 'patrol';
        hunt.path = [];
        hunt.arrivedAt = 0;
        hunt.waitUntil = now + 0.6;
        hunt.sawHide = null;
      }
      return;
    }

    // 1. Lihat pemain?
    const sees = ghostSeesPlayer();
    if (sees) {
      if (hunt.mode !== 'chase') enterChase(now);
      hunt.lastSeen = {
        x: player.pos.x,
        z: player.pos.z,
        y: player.y,
        node: nearestNode(player.pos.x, player.pos.z, player.y),
      };
      hunt.lostAt = now;
    }

    // 2. Bila melihat pemain masuk tempat sembunyi, periksa tempat itu.
    if (hunt.sawHide && hunt.mode !== 'chase' && hunt.mode !== 'rest') {
      const targetNode = hideNodeFor(hunt.sawHide);
      hunt.mode = 'search';
      if (hunt.goal !== targetNode) ghostGoTo(targetNode);
    }

    // 3. Logika per mode
    if (hunt.mode === 'chase') {
      hunt.speed = game.powerOn ? 2.28 : 2.1;
      let targetNode;
      if (game.hiding && hunt.sawHide) {
        targetNode = hideNodeFor(hunt.sawHide);
      } else {
        const ls = hunt.lastSeen || { x: player.pos.x, z: player.pos.z, y: player.y };
        targetNode = nearestNode(ls.x, ls.z, ls.y);
      }
      if (now >= hunt.repathAt) {
        hunt.repathAt = now + 0.28;
        ghostGoTo(targetNode);
      }
      if (!sees && now - hunt.lostAt > (game.hiding ? 1.3 : 2.1)) {
        hunt.mode = 'search';
        hunt.arrivedAt = 0;
        hunt.path = [];
        hunt.waitUntil = 0;
        if (hunt.sawHide) {
          ghostGoTo(hideNodeFor(hunt.sawHide));
        } else {
          hunt.sawHide = null;
          const ls = hunt.lastSeen || { x: player.pos.x, z: player.pos.z, y: player.y };
          ghostGoTo(nearestNode(ls.x, ls.z, ls.y));
        }
      }
    } else if (hunt.mode === 'patrol') {
      hunt.speed = game.powerOn ? 1.3 : 1.08;
      if (!hunt.path.length) {
        if (!hunt.arrivedAt) {
          hunt.arrivedAt = now;
          hunt.waitUntil = now + 0.7 + Math.random() * 1.3;
          hunt.scanBase = hunt.yaw;
        }
        hunt.yaw = hunt.scanBase + Math.sin(now * 1.5) * 0.95;
        if (now >= hunt.waitUntil) pickPatrolGoal();
      }
    } else if (hunt.mode === 'investigate') {
      hunt.speed = 1.45;
      if (!hunt.path.length) {
        if (!hunt.arrivedAt) {
          hunt.arrivedAt = now;
          hunt.waitUntil = now + 3.3;
          hunt.scanBase = hunt.yaw;
        }
        hunt.yaw = hunt.scanBase + Math.sin(now * 2.0) * 0.85;
        if (now >= hunt.waitUntil) {
          hunt.mode = 'patrol';
          hunt.arrivedAt = 0;
          hunt.path = [];
          hunt.waitUntil = now + 0.5;
          hunt.sawHide = null;
        }
      }
    } else if (hunt.mode === 'search') {
      hunt.speed = 1.55;
      if (!hunt.path.length) {
        if (!hunt.arrivedAt) {
          hunt.arrivedAt = now;
          hunt.waitUntil = now + (hunt.sawHide ? 1.0 : 4.0);
          hunt.scanBase = hunt.yaw;
        }
        hunt.yaw = hunt.scanBase + Math.sin(now * 2.5) * 1.05;
        if (now >= hunt.waitUntil) {
          hunt.mode = 'patrol';
          hunt.arrivedAt = 0;
          hunt.path = [];
          hunt.waitUntil = now + 0.5;
          hunt.sawHide = null;
        }
      }
    }

    // 4. Gerak
    moveGhost(dt);

    // 5. Tangkap?
    if (hunt.mode === 'chase' || hunt.mode === 'search') {
      if (game.hiding) {
        if (hunt.sawHide) {
          const s = world.hideSpots[hunt.sawHide];
          if (Math.hypot(hunt.x - s.x, hunt.z - s.z) < 1.25 && Math.abs(hunt.y - s.level * FL) < 1.35) caughtByGhost();
        }
      } else if (Math.hypot(hunt.x - player.pos.x, hunt.z - player.pos.z) < 0.92 && Math.abs(hunt.y - player.y) < 1.35) {
        caughtByGhost();
      }
    }
    if (hunt.mode === 'rest' || state !== 'playing') return;

    // 6. Tampilkan & animasikan
    const aggressive = hunt.mode === 'chase';
    ghost.visible = true;
    ghost.position.set(hunt.x, hunt.y + 0.03, hunt.z);
    ghost.rotation.y = hunt.yaw;
    animateHuntGhost(aggressive, now);

    // 7. Suara kedekatan & indikator persembunyian
    const gd = Math.hypot(hunt.x - player.pos.x, hunt.z - player.pos.z, (hunt.y - player.y) * 0.9);
    if (game.hiding) {
      const watching = !!hunt.sawHide && gd < 7.5;
      hideOverlay.classList.toggle('watching', watching);
      hideHint.textContent = watching
        ? 'Dia mendekat... tahan napas, jangan keluar!'
        : gd < 4.5
          ? 'Langkahnya dekat. Jangan bergerak.'
          : 'Tahan napas. Dia tidak bisa melihatmu.';
    }
    if (gd < 6.2 && now >= hunt.whisperAt) {
      hunt.whisperAt = now + 4.5 + Math.random() * 4.5;
      audio.playWhisper(aggressive ? 1.0 : 1.4, clamp(1.05 - gd / 8.5, 0.25, 0.92));
      if (aggressive) audio.playHeartbeat(2);
    } else if (aggressive && now >= hunt.whisperAt) {
      hunt.whisperAt = now + 4.5;
      audio.playHeartbeat(2);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Jumpscare, tertangkap, finale                                      */
  /* ------------------------------------------------------------------ */

  function triggerGhostScare({ x, z, y = 0, duration = 1.3, intensity = 1, mode = 'flicker' }) {
    scare.active = true;
    scare.start = game.elapsed;
    scare.duration = duration;
    scare.mode = mode;
    scare.nextToggle = game.elapsed;
    scare.ghostOn = true;
    scare.x = x;
    scare.y = y;
    scare.z = z;
    ghost.position.set(x, y + 0.03, z);
    ghost.rotation.y = Math.atan2(player.pos.x - x, player.pos.z - z);
    ghost.visible = true;
    audio.playStinger(intensity);
    flickerFor(Math.max(1.0, duration + 0.25));
    game.shakeUntil = Math.max(game.shakeUntil, game.elapsed + Math.min(0.85, duration * 0.5));
    game.shakeAmp = 0.011 * intensity;
    screenFlash('rgba(150, 10, 10, 0.4)', 440);
    world.triggerTvGlitch(Math.max(1.0, duration));
  }

  function updateScareGhost() {
    if (!scare.active) return;
    const el = game.elapsed - scare.start;
    if (el < 0) return;
    if (el >= scare.duration) {
      scare.active = false;
      ghost.visible = false;
      return;
    }
    if (game.elapsed >= scare.nextToggle) {
      const chance = scare.mode === 'finale' ? 0.82 : 0.74;
      scare.ghostOn = Math.random() < chance || el < 0.06;
      scare.nextToggle = game.elapsed + 0.055 + Math.random() * 0.07;
    }
    ghost.visible = scare.ghostOn;
    ghost.position.y = scare.y + 0.03 + Math.sin(worldTime * 6.2) * 0.03;
    ghost.rotation.y = Math.atan2(player.pos.x - scare.x, player.pos.z - scare.z);
    const ud = ghost.userData;
    ud.head.rotation.z = Math.sin(worldTime * 19) * 0.06 + Math.sin(worldTime * 5.1) * 0.035;
    ud.head.rotation.x = Math.sin(worldTime * 7.7) * 0.025;
    ud.armL.rotation.x = -0.75 + Math.sin(worldTime * 3.1) * 0.1;
    ud.armR.rotation.x = -0.75 + Math.sin(worldTime * 3.1 + 1.4) * 0.1;
    ud.bodyGlow.intensity = 0.8 * (0.8 + Math.sin(worldTime * 23) * 0.18);
    ud.eyeGlow.intensity = 0.5;
  }

  function caughtByGhost() {
    if (state !== 'playing' || game.doorUnlocked) return;
    if (game.elapsed < game.catchCooldown) return;
    game.caught += 1;
    game.catchCooldown = game.elapsed + 9;
    if (game.hiding) exitHide(true);
    clearKeys();
    dragging = false;
    lookLock = null;
    hunt.active = false;
    hunt.sawHide = null;
    game.cameraTarget = null;
    game.finaleRun = false;

    // Wajah Kuntilanak tepat di depan kamera.
    const gx = player.pos.x - Math.sin(player.yaw) * 0.95;
    const gz = player.pos.z - Math.cos(player.yaw) * 0.95;
    game.cameraTarget = { yaw: player.yaw, pitch: -0.05 };
    setState('cutscene');
    cutsceneTitle.textContent = 'DIA MENANGKAPMU';
    cutsceneSub.textContent = 'Kau tersadar di foyer. Dia masih menunggumu.';
    cutsceneTitle.classList.remove('show');
    cutsceneSub.classList.remove('show');
    cutsceneOverlay.classList.remove('hidden');
    audio.playHeartbeat(3);
    triggerGhostScare({ x: gx, z: gz, y: player.y, duration: 1.45, intensity: 1.25 });
    after(0.12, () => cutsceneTitle.classList.add('show'));
    after(0.55, () => cutsceneSub.classList.add('show'));

    after(1.75, () => {
      scare.active = false;
      ghost.visible = false;
      cutsceneTitle.classList.remove('show');
      cutsceneSub.classList.remove('show');
      cutsceneOverlay.classList.add('hidden');
      player.pos.set(0.1, 0, 2.15);
      player.y = 0;
      player.level = 0;
      player.onStairs = false;
      player.yaw = 0;
      player.pitch = -0.01;
      player.bobAmp = 0;
      game.cameraTarget = null;
      // Hantu pindah jauh dan beristirahat; pemain punya waktu untuk bernapas.
      const far = navNodes[navByName.g_kitchen];
      hunt.active = true;
      hunt.mode = 'rest';
      hunt.x = far.x;
      hunt.z = far.z;
      hunt.y = far.y;
      hunt.path = [];
      hunt.goal = -1;
      hunt.arrivedAt = 0;
      hunt.restUntil = game.elapsed + 9;
      hunt.sawHide = null;
      hunt.lastSeen = null;
      hunt.whisperAt = game.elapsed + 3;
      game.catchCooldown = game.elapsed + 10;
      resumePlayingOrLock('Tersadar di Foyer', 'Klik Lanjutkan untuk mencoba lagi. Teka-tekimu tidak hilang.');
      showToast('Kau tertangkap. Teka-tekimu tetap tersimpan. Dia pergi untuk sementara.', 5200);
    });
  }

  function solveKeypad() {
    if (game.doorUnlocked) return;
    game.doorUnlocked = true;
    world.doorCollider.active = false;
    updateObjective();
    startFinale();
  }

  function startFinale() {
    if (game.finaleStarted) return;
    game.finaleStarted = true;
    hunt.active = false;
    hunt.sawHide = null;
    game.finaleRun = false;
    if (game.hiding) exitHide(true);
    clearTimers();
    clearKeys();
    dragging = false;
    lookLock = null;
    setState('cutscene');
    audio.playUi();

    const gx = clamp(player.pos.x + 0.35, -0.5, 0.5);
    const gz = Math.max(1.9, player.pos.z - 1.35);
    const dx = gx - player.pos.x;
    const dz = gz - player.pos.z;
    game.cameraTarget = {
      yaw: Math.atan2(-dx, -dz),
      pitch: clamp(Math.atan2(1.5 - (player.y + player.eye), Math.max(0.45, Math.hypot(dx, dz))), -0.25, 0.35),
    };

    cutsceneTitle.textContent = 'DIA DATANG';
    cutsceneSub.textContent = 'JANGAN MENOLEH. LARI!';
    cutsceneTitle.classList.remove('show');
    cutsceneSub.classList.remove('show');
    cutsceneOverlay.classList.remove('hidden');
    game.flickerUntil = game.elapsed + 4.2;
    game.blackoutUntil = game.elapsed + 0.42;

    after(0.06, () => audio.playClank());
    after(0.1, () => audio.playSuccess());
    after(0.45, () => {
      cutsceneTitle.classList.add('show');
      triggerGhostScare({ x: gx, z: gz, y: player.y, duration: 2.55, intensity: 1.25, mode: 'finale' });
      audio.playHeartbeat(4);
    });
    after(1.2, () => {
      world.openDoor();
      audio.playClank();
      audio.playDoorCreak();
      game.porchOn = true;
    });
    after(1.8, () => {
      cutsceneSub.textContent = 'JANGAN MENOLEH. LARI!';
      cutsceneSub.classList.add('show');
    });
    after(3.35, () => {
      scare.active = false;
      ghost.visible = false;
      cutsceneTitle.classList.remove('show');
      cutsceneSub.classList.remove('show');
      game.runReady = true;
      runPrompt.classList.remove('hidden');
    });
  }

  function startRunning() {
    if (!game.runReady) return;
    game.runReady = false;
    runPrompt.classList.add('hidden');
    cutsceneOverlay.classList.add('hidden');
    audio.playUi();
    game.finaleRun = true;
    resumePlayingOrLock('LARI!', 'Klik Lanjutkan, lalu lari keluar menembus pintu depan.');
    showToast(touchMode ? 'Lari! Dorong joystick ke depan menembus pintu.' : 'Lari! Tahan W atau Shift + W menembus pintu depan.', 4200);
  }

  function triggerWin() {
    if (state === 'won') return;
    scare.active = false;
    ghost.visible = false;
    game.finaleRun = false;
    hunt.active = false;
    if (game.hiding) exitHide(true);
    clearKeys();
    dragging = false;
    lookLock = null;
    game.cameraTarget = null;
    clearTimers();
    setState('won');
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    keypadModal.classList.add('hidden');
    musicboxModal.classList.add('hidden');
    readModal.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    cutsceneOverlay.classList.add('hidden');
    runPrompt.classList.add('hidden');
    hideOverlay.classList.add('hidden');
    winTime.textContent = formatTime(game.elapsed);
    winWrong.textContent = String(game.wrongAttempts);
    winCaught.textContent = String(game.caught);
    winItems.textContent = `${game.inventory.length}/${ITEM_TOTAL}`;
    winScreen.classList.remove('hidden');
    audio.playWin();
  }

  /* ------------------------------------------------------------------ */
  /*  Gerakan & kamera                                                   */
  /* ------------------------------------------------------------------ */

  function collides(x, z, level) {
    const r = player.radius;
    for (const c of world.colliders) {
      if (c.active === false) continue;
      if (c.level !== null && c.level !== level) continue;
      const nx = Math.max(c.minX, Math.min(x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - nx;
      const dz = z - nz;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  function stairZoneBlocked(x, z, level) {
    if (level === 0) {
      return x > STAIR.xMin - 0.02 && x < STAIR.xMax + 0.02 && z > STAIR.zTop - 0.02 && z < STAIR.zBottom + 0.02;
    }
    return x > 0.22 && x < 1.33 && z > STAIR.zTop - 0.01 && z < 0.56;
  }

  function canEnterStairs(x, z, prevZ, level) {
    if (x < STAIR.xMin + 0.14 || x > STAIR.xMax - 0.14) return false;
    if (level === 0 && z < STAIR.zBottom && prevZ >= STAIR.zBottom) return true;
    if (level === 1 && z > STAIR.zTop && prevZ <= STAIR.zTop) return true;
    return false;
  }

  function stairHeightAt(z) {
    return clamp((STAIR.zBottom - z) / (STAIR.zBottom - STAIR.zTop), 0, 1) * FL;
  }

  function updateCameraFocus(dt) {
    if (state === 'playing' && lookLock) {
      const f = 1 - Math.exp(-3.8 * dt);
      player.yaw = angleLerp(player.yaw, lookLock.targetYaw, f);
      player.pitch += (lookLock.targetPitch - player.pitch) * f;
      if (game.elapsed >= lookLock.until) lookLock = null;
    } else if (state === 'cutscene' && game.cameraTarget) {
      const f = 1 - Math.exp(-4.6 * dt);
      player.yaw = angleLerp(player.yaw, game.cameraTarget.yaw, f);
      player.pitch += (game.cameraTarget.pitch - player.pitch) * f;
    }
  }

  function updatePlayer(dt) {
    if (state !== 'playing') return;
    let moving = false;
    if (!lookLock && !game.hiding) {
      const mf = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0) - touchMove.y;
      const ms = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + touchMove.x;
      const len = Math.hypot(mf, ms);
      if (len > 0.001) {
        let nf = mf;
        let ns = ms;
        if (len > 1) {
          nf /= len;
          ns /= len;
        }
        const fx = -Math.sin(player.yaw);
        const fz = -Math.cos(player.yaw);
        const rx = Math.cos(player.yaw);
        const rz = -Math.sin(player.yaw);
        const running = (keys.sprint || touchRunning) && player.onStairs === false;
        const speed = (running ? RUN_SPEED : WALK_SPEED) * (player.onStairs ? 0.84 : 1);
        const vx = (fx * nf + rx * ns) * speed * dt;
        const vz = (fz * nf + rz * ns) * speed * dt;

        if (player.onStairs) {
          const nx = clamp(player.pos.x + vx, STAIR.xMin + 0.28, STAIR.xMax - 0.28);
          const nz = clamp(player.pos.z + vz, STAIR.zTop, STAIR.zBottom);
          player.pos.x = nx;
          player.pos.z = nz;
          player.y = stairHeightAt(nz);
          if (nz <= STAIR.zTop + 0.001) {
            player.onStairs = false;
            player.level = 1;
            player.y = FL;
            player.pos.z = STAIR.zTop - 0.3;
            player.pos.x = nx;
          } else if (nz >= STAIR.zBottom - 0.001) {
            player.onStairs = false;
            player.level = 0;
            player.y = 0;
            player.pos.z = STAIR.zBottom + 0.02;
          }
        } else {
          const level = player.level;
          const prevZ = player.pos.z;
          // Sumbu X
          const nx = player.pos.x + vx;
          if (!collides(nx, prevZ, level) && !stairZoneBlocked(nx, prevZ, level)) player.pos.x = nx;
          // Sumbu Z
          const nz = prevZ + vz;
          if (canEnterStairs(player.pos.x, nz, prevZ, level)) {
            player.onStairs = true;
            player.pos.z = nz;
            player.pos.x = clamp(player.pos.x, STAIR.xMin + 0.28, STAIR.xMax - 0.28);
            player.y = stairHeightAt(nz);
          } else if (!collides(player.pos.x, nz, level) && !stairZoneBlocked(player.pos.x, nz, level)) {
            player.pos.z = nz;
          }
        }

        const moved = Math.hypot(vx, vz);
        player.bob += moved * (running ? 6.6 : 5.6);
        player.stepAcc += moved;
        const stride = running ? 0.58 : 0.72;
        if (player.stepAcc > stride) {
          player.stepAcc = 0;
          audio.playFootstep();
          if (hunt.active) emitNoise(player.pos.x, player.pos.z, player.y, running ? 6.2 : 1.9);
        }
        moving = true;
      }
    }
    player.bobAmp += ((moving ? 1 : 0) - player.bobAmp) * Math.min(1, dt * 8);
    if (game.doorUnlocked && !game.hiding && player.pos.z > 6.3) {
      triggerWin();
    }
  }

  function clampHideLook() {
    if (!game.hiding) return;
    const base = world.hideSpots[game.hiding.id].yaw;
    const rel = clamp(Math.atan2(Math.sin(player.yaw - base), Math.cos(player.yaw - base)), -0.6, 0.6);
    player.yaw = base + rel;
    player.pitch = clamp(player.pitch, -0.28, 0.24);
  }

  function adjustLook(dYaw, dPitch) {
    player.yaw += dYaw;
    player.pitch = clamp(player.pitch + dPitch, -1.2, 1.2);
    clampHideLook();
  }

  function applyCamera() {
    if (state === 'menu') {
      camera.position.set(0.15 + Math.sin(worldTime * 0.1) * 0.06, 1.64, 2.35);
      camera.rotation.set(-0.018 + Math.sin(worldTime * 0.13) * 0.008, Math.sin(worldTime * 0.11) * 0.06, 0);
      camera.updateMatrixWorld();
      return;
    }
    if (game.hiding) {
      const s = world.hideSpots[game.hiding.id];
      camera.position.set(s.camX, s.camY + Math.sin(worldTime * 1.6) * 0.004, s.camZ);
      camera.rotation.set(clamp(player.pitch, -0.28, 0.24), player.yaw, 0);
      camera.updateMatrixWorld();
      return;
    }
    const bobY = Math.sin(player.bob) * 0.03 * player.bobAmp;
    const roll = Math.sin(player.bob * 0.5) * 0.0045 * player.bobAmp;
    let yaw = player.yaw;
    let pitch = player.pitch;
    let rollShake = 0;
    if (game.elapsed < game.shakeUntil) {
      const amp = game.shakeAmp;
      yaw += Math.sin(worldTime * 61) * amp;
      pitch += Math.sin(worldTime * 73 + 1.3) * amp * 0.8;
      rollShake = Math.sin(worldTime * 47 + 0.5) * amp * 1.6;
    }
    camera.position.set(player.pos.x, player.y + player.eye + bobY, player.pos.z);
    camera.rotation.set(pitch, yaw, roll + rollShake);
    camera.updateMatrixWorld();
  }

  /* ------------------------------------------------------------------ */
  /*  Lampu & efek atmosfer                                              */
  /* ------------------------------------------------------------------ */

  function updateLights(dt) {
    const activeMood = state === 'playing' || state === 'cutscene';
    const flicking = activeMood && game.flickerUntil > game.elapsed;
    const blackout = activeMood && game.elapsed < game.blackoutUntil;
    const powerTarget = game.powerOn ? 1 : 0;
    game.powerLevel += (powerTarget - game.powerLevel) * Math.min(1, dt * 3.2);

    // Lampu darurat bawah tanah sebelum listrik menyala, setelah itu terang normal.
    let foyerMult = 0.3 + 0.7 * game.powerLevel;
    let kitchenMult = 0.18 + 0.82 * game.powerLevel;
    let stairMult = 0.14 + 0.86 * game.powerLevel;
    let sariMult = 0.13 + 0.87 * game.powerLevel;
    let parentsMult = 0.13 + 0.87 * game.powerLevel;
    if (game.powerOn && game.powerLevel < 0.92) {
      const r = Math.random();
      const startFlick = r < 0.3 ? 0.2 : r < 0.5 ? 0.55 : 1.25;
      foyerMult *= startFlick;
      kitchenMult *= startFlick;
      stairMult *= startFlick;
      sariMult *= startFlick;
      parentsMult *= startFlick;
    }
    let globalFlick = 1;
    if (flicking) {
      const r = Math.random();
      globalFlick = r < 0.24 ? 0.06 : r < 0.42 ? 0.4 : r < 0.52 ? 0.02 : 1.15;
    }
    if (blackout) globalFlick = 0.012;

    world.lights.foyer.intensity = world.base.foyer * foyerMult * globalFlick * (0.96 + Math.sin(worldTime * 41) * 0.02);
    world.lights.kitchen.intensity = world.base.kitchen * kitchenMult * globalFlick * (0.95 + Math.sin(worldTime * 33 + 1) * 0.03);
    world.lights.stair.intensity = world.base.stair * stairMult * globalFlick * (0.95 + Math.sin(worldTime * 37 + 2) * 0.03);
    world.lights.sari.intensity = world.base.sari * sariMult * globalFlick * (0.94 + Math.sin(worldTime * 12) * 0.04);
    world.lights.parents.intensity = world.base.parents * parentsMult * globalFlick * (0.94 + Math.sin(worldTime * 14 + 1) * 0.04);
    const glow = (v) => 2.3 * Math.max(0.015, Math.min(1.3, v));
    world.lampMats.foyer.emissiveIntensity = glow(foyerMult * globalFlick);
    world.lampMats.kitchen.emissiveIntensity = glow(kitchenMult * globalFlick);
    world.lampMats.stair.emissiveIntensity = glow(stairMult * globalFlick);
    world.lampMats.sari.emissiveIntensity = glow(sariMult * globalFlick);
    world.lampMats.parents.emissiveIntensity = glow(parentsMult * globalFlick);

    world.lights.hemi.intensity = blackout ? 0.12 : flicking ? 0.34 + Math.random() * 0.32 : 0.6 + game.powerLevel * 0.16;

    let tvMult = 0.62 + Math.random() * 0.62;
    if (blackout) tvMult *= 0.22;
    world.lights.tv.intensity = world.base.tv * tvMult;
    world.lights.window.intensity = world.base.window * (blackout ? 0.22 : flicking ? 0.35 + Math.random() * 0.9 : 1);

    const cabTarget = game.cabinetUnlocked ? world.base.cabinet * (blackout ? 0.12 : flicking ? 0.4 + Math.random() * 0.6 : 0.95) : 0;
    world.lights.cabinet.intensity += (cabTarget - world.lights.cabinet.intensity) * Math.min(1, dt * 3.5);

    const porchMult = 0.86 + Math.sin(worldTime * 17) * 0.06 + Math.random() * 0.08;
    const porchTarget = game.porchOn ? world.base.porch * porchMult : 0;
    world.lights.porch.intensity += (porchTarget - world.lights.porch.intensity) * Math.min(1, dt * 2.4);
    const fillTarget = game.porchOn ? world.base.porchFill * porchMult : 0;
    world.lights.porchFill.intensity += (fillTarget - world.lights.porchFill.intensity) * Math.min(1, dt * 2.0);
    const lanternTarget = game.porchOn ? 2.6 * porchMult : 0;
    world.porchLanternMat.emissiveIntensity += (lanternTarget - world.porchLanternMat.emissiveIntensity) * Math.min(1, dt * 3.0);

    if (game.powerOn) {
      const ledOn = Math.sin(worldTime * 3.8) > 0;
      world.keypadLedMat.color.setHex(ledOn ? 0x39ff88 : 0x0d5a2c);
    } else {
      world.keypadLedMat.color.setHex(0x3a0a06);
    }
    world.fuseLedMat.color.setHex(game.powerOn ? 0x39ff88 : 0x7a120c);
  }

  function updateAmbient(dt) {
    if (!started || state === 'won') return;
    if (state === 'playing' || state === 'cutscene') {
      clockTickAcc += dt;
      if (clockTickAcc >= 0.84) {
        clockTickAcc -= 0.84;
        audio.playClockTick();
      }
    }
    if (state !== 'playing') return;
    if (worldTime >= nextThunder) {
      nextThunder = worldTime + 24 + Math.random() * 22;
      audio.playThunder(0.4, 0.55 + Math.random() * 0.35);
      flickerFor(0.35);
      world.triggerTvGlitch(0.6);
    }
    if (worldTime >= nextTvEvent) {
      nextTvEvent = worldTime + 21 + Math.random() * 20;
      world.triggerTvGlitch(1.1);
      flickerFor(0.5);
      audio.playCreak();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Input                                                              */
  /* ------------------------------------------------------------------ */

  function resetWorldStateForStart() {
    player.pos.set(0.15, 0, 2.25);
    player.y = 0;
    player.level = 0;
    player.onStairs = false;
    player.yaw = 0;
    player.pitch = -0.015;
    game.elapsed = 0;
    game.flickerUntil = 0;
    game.blackoutUntil = 0;
  }

  startBtn.addEventListener('click', () => {
    if (started) return;
    audio.init();
    audio.startAmbience();
    audio.playUi();
    resetWorldStateForStart();
    started = true;
    game.started = true;
    startScreen.classList.add('hidden');
    nextThunder = worldTime + 18 + Math.random() * 10;
    nextTvEvent = worldTime + 26 + Math.random() * 14;
    setState('paused');
    updateObjective();
    renderInventory();
    applyFlashlight();
    hideOverlay.classList.add('hidden');
    document.body.classList.remove('hiding');
    if (touchMode) {
      hidePause();
      setState('playing');
      syncTouchButtons();
      showToast('Joystick kiri: gerak. Geser layar: lihat. PAKAI untuk aksi & sembunyi. Tahan LARI untuk lari.', 6500);
    } else {
      showPause('Memasuki rumah...', 'Klik Lanjutkan untuk mengunci mouse dan mulai bergerak.');
      requestLock();
    }
    audio.playThunder(2.2, 0.65);
  });

  resumeBtn.addEventListener('click', resumeGame);

  muteBtn.addEventListener('click', () => {
    const nextMuted = !audio.muted;
    audio.init();
    audio.setMuted(nextMuted);
    muteBtn.textContent = nextMuted ? 'SUARA: MATI' : 'SUARA: NYALA';
  });

  function reloadGame() {
    window.location.reload();
  }
  restartBtn.addEventListener('click', reloadGame);
  winRestart.addEventListener('click', reloadGame);

  keypadModal.querySelectorAll('.key-btn').forEach((btn) => {
    btn.addEventListener('click', () => keypadPress(btn.dataset.key));
  });
  keypadModal.querySelectorAll('[data-close="keypad"]').forEach((btn) => {
    btn.addEventListener('click', closeKeypad);
  });
  musicboxModal.querySelectorAll('.key-btn').forEach((btn) => {
    btn.addEventListener('click', () => musicboxPress(btn.dataset.note));
  });
  musicboxModal.querySelectorAll('[data-close="musicbox"]').forEach((btn) => {
    btn.addEventListener('click', closeMusicbox);
  });
  readCloseBtn.addEventListener('click', closeRead);
  readModal.querySelectorAll('[data-close="read"]').forEach((btn) => {
    btn.addEventListener('click', closeRead);
  });
  runBtn.addEventListener('click', startRunning);

  /* ------------------------------------------------------------------ */
  /*  Kontrol sentuh: joystick, geser layar, tombol aksi                 */
  /* ------------------------------------------------------------------ */

  function resetJoystick() {
    joyPointerId = null;
    touchMove.x = 0;
    touchMove.y = 0;
    touchJoystick.classList.remove('active');
    touchKnob.style.transform = 'translate3d(0px, 0px, 0)';
  }

  function updateJoystickFromEvent(e) {
    const rect = touchJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.28;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    touchKnob.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    let nx = dx / maxR;
    let ny = dy / maxR;
    if (Math.hypot(nx, ny) < JOY_DEADZONE) {
      nx = 0;
      ny = 0;
    }
    touchMove.x = nx;
    touchMove.y = ny;
  }

  touchJoystick.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || joyPointerId !== null || game.hiding) return;
    joyPointerId = e.pointerId;
    touchJoystick.classList.add('active');
    try {
      touchJoystick.setPointerCapture(e.pointerId);
    } catch (err) {
      /* pointer capture tidak selalu tersedia */
    }
    updateJoystickFromEvent(e);
    e.preventDefault();
  });

  touchJoystick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystickFromEvent(e);
    e.preventDefault();
  });

  function endJoystick(e) {
    if (e.pointerId !== joyPointerId) return;
    resetJoystick();
  }

  touchJoystick.addEventListener('pointerup', endJoystick);
  touchJoystick.addEventListener('pointercancel', endJoystick);
  touchJoystick.addEventListener('lostpointercapture', endJoystick);

  function setTouchRun(on, e) {
    if (e) e.preventDefault();
    touchRunning = !!on && state === 'playing' && !game.hiding;
    touchRunBtn.classList.toggle('active', touchRunning);
  }
  touchRunBtn.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || game.hiding) return;
    try {
      touchRunBtn.setPointerCapture(e.pointerId);
    } catch (err) {
      /* abaikan */
    }
    setTouchRun(true, e);
  });
  touchRunBtn.addEventListener('pointerup', (e) => setTouchRun(false, e));
  touchRunBtn.addEventListener('pointercancel', (e) => setTouchRun(false, e));
  touchRunBtn.addEventListener('lostpointercapture', () => setTouchRun(false));
  touchRunBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  function releaseTouchLook() {
    if (touchLookId === null) return;
    const id = touchLookId;
    touchLookId = null;
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    } catch (err) {
      /* abaikan */
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    if (state !== 'playing' || lookLock || touchLookId !== null) return;
    touchLookId = e.pointerId;
    touchLookX = e.clientX;
    touchLookY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* pointer capture tidak selalu tersedia */
    }
    e.preventDefault();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== touchLookId) return;
    if (state !== 'playing' || lookLock) {
      touchLookId = null;
      return;
    }
    const dx = e.clientX - touchLookX;
    const dy = e.clientY - touchLookY;
    touchLookX = e.clientX;
    touchLookY = e.clientY;
    if (dx !== 0 || dy !== 0) {
      adjustLook(-dx * TOUCH_LOOK_SENS, -dy * TOUCH_LOOK_SENS);
    }
    e.preventDefault();
  });

  function endTouchLook(e) {
    if (e.pointerId === touchLookId) touchLookId = null;
  }

  canvas.addEventListener('pointerup', endTouchLook);
  canvas.addEventListener('pointercancel', endTouchLook);
  canvas.addEventListener('lostpointercapture', endTouchLook);

  touchUseBtn.addEventListener('click', () => {
    if (state === 'playing') tryInteract();
  });
  touchFlashBtn.addEventListener('click', () => {
    if (state === 'playing') toggleFlashlight();
  });
  touchPauseBtn.addEventListener('click', () => {
    if (state === 'playing') pauseGame();
  });

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const touchWithoutHover = navigator.maxTouchPoints > 0 && window.matchMedia('(hover: none)').matches;
  const forcedTouch = new URLSearchParams(window.location.search).has('touch');
  setTouchMode(coarsePointer || touchWithoutHover || forcedTouch);
  window.addEventListener(
    'touchstart',
    () => {
      if (!touchMode) setTouchMode(true);
    },
    { passive: true, capture: true }
  );

  window.addEventListener('mousemove', (e) => {
    if (state !== 'playing' || lookLock) return;
    if (document.pointerLockElement === canvas) {
      const mx = e.movementX || 0;
      const my = e.movementY || 0;
      adjustLook(-mx * MOUSE_SENS, -my * MOUSE_SENS);
    } else if (usingFallback && dragging) {
      const mx = e.clientX - lastMouseX;
      const my = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      adjustLook(-mx * FALLBACK_SENS, -my * FALLBACK_SENS);
    }
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || touchMode) return;
    if (usingFallback && state === 'playing') {
      dragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      e.preventDefault();
    }
  });
  window.addEventListener('mouseup', () => {
    dragging = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (state === 'modal' && game.modalType === 'keypad') {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        keypadPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        keypadPress('clear');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        keypadPress('enter');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeKeypad();
      }
      return;
    }
    if (state === 'modal' && game.modalType === 'musicbox') {
      if (/^[1-5]$/.test(e.key)) {
        e.preventDefault();
        musicboxPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        musicboxPress('clear');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        musicboxPress('play');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeMusicbox();
      }
      return;
    }
    if (state === 'modal' && game.modalType === 'read') {
      if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'KeyE' || e.key === ' ') {
        e.preventDefault();
        closeRead();
      }
      return;
    }
    if (state === 'paused') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        resumeGame();
      }
      return;
    }
    if (state === 'menu' || state === 'won') return;

    const mapped = keyMap[e.code];
    if (mapped && state === 'playing') {
      keys[mapped] = true;
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && state === 'playing') {
      keys.sprint = true;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' && state === 'playing') {
      e.preventDefault();
      tryInteract();
    } else if (e.code === 'KeyF' && state === 'playing') {
      e.preventDefault();
      toggleFlashlight();
    } else if (e.code === 'Escape' && (usingFallback || touchMode) && state === 'playing') {
      pauseGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    const mapped = keyMap[e.code];
    if (mapped) keys[mapped] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.sprint = false;
  });

  window.addEventListener('blur', () => {
    clearKeys();
    dragging = false;
    releaseTouchLook();
    if ((usingFallback || touchMode) && state === 'playing') pauseGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') {
      clearKeys();
      releaseTouchLook();
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock();
      } else {
        pauseGame();
      }
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyRendererSize();
  });

  /* ------------------------------------------------------------------ */
  /*  Loop utama                                                         */
  /* ------------------------------------------------------------------ */

  function frame(now) {
    requestAnimationFrame(frame);
    const rawDt = (now - lastFrame) / 1000;
    lastFrame = now;
    const realDt = Number.isFinite(rawDt) ? Math.min(Math.max(rawDt, 0), 0.1) : 0.016;
    const dt = Math.min(realDt, 0.05);
    worldTime += realDt;

    if (state === 'playing' || state === 'cutscene') {
      game.elapsed += dt;
      runTimers();
    }

    updateCameraFocus(dt);
    updatePlayer(dt);
    applyCamera();
    updateScareGhost();
    updateHunt(dt);
    updateInteraction();
    syncTouchButtons();
    world.update(dt, worldTime);
    updateLights(dt);
    updateAmbient(dt);

    renderer.render(scene, camera);
  }

  document.body.dataset.state = state;
  applyCamera();
  requestAnimationFrame(frame);

  /* ------------------------------------------------------------------ */
  /*  API debug (untuk pengujian otomatis)                               */
  /* ------------------------------------------------------------------ */

  window.__rumah = {
    get state() {
      return state;
    },
    get target() {
      return currentTargetId;
    },
    get usingFallback() {
      return usingFallback;
    },
    get lookLocked() {
      return !!lookLock;
    },
    get touchMode() {
      return touchMode;
    },
    game,
    player,
    world,
    ghost,
    ghostX: () => hunt.x,
    ghostZ: () => hunt.z,
    ghostY: () => hunt.y,
    hunt,
    scare,
    navNodes,
    navGraph: () => navGraph,
    scene,
    camera,
    renderer,
    audio,
    teleport(x, z, yaw = player.yaw, pitch = 0, level = 0) {
      player.pos.set(x, 0, z);
      player.level = level;
      player.y = level * FL;
      player.onStairs = false;
      player.yaw = yaw;
      player.pitch = pitch;
    },
    teleportStairs(z) {
      player.pos.set(STAIR.cx, 0, clamp(z, STAIR.zTop, STAIR.zBottom));
      player.onStairs = true;
      player.y = stairHeightAt(player.pos.z);
      player.level = player.y > FL / 2 ? 1 : 0;
    },
    lookAt(x, y, z) {
      const dx = x - player.pos.x;
      const dz = z - player.pos.z;
      player.yaw = Math.atan2(-dx, -dz);
      player.pitch = Math.atan2(y - (player.y + player.eye), Math.max(0.1, Math.hypot(dx, dz)));
    },
    forceInteract() {
      interactCooldown = 0;
      tryInteract();
    },
    keypadPress(key) {
      keypadPress(key);
    },
    musicboxPress(key) {
      musicboxPress(key);
    },
    closeRead() {
      closeRead();
    },
    closeKeypad() {
      closeKeypad();
    },
    closeMusicbox() {
      closeMusicbox();
    },
    goSkippedPause() {
      if (started && state === 'paused') {
        usingFallback = true;
        clearTimeout(lockTimer);
        hidePause();
        setState('playing');
      }
    },
    enableTouch() {
      setTouchMode(true);
    },
    wakeGhost() {
      wakeGhost();
    },
    advance(sec) {
      game.elapsed += sec;
      runTimers();
    },
    placeGhost(x, z, level = 0) {
      hunt.active = true;
      hunt.x = x;
      hunt.z = z;
      hunt.y = level * FL;
      hunt.yaw = Math.atan2(player.pos.x - x, player.pos.z - z);
      hunt.path = [];
      hunt.goal = -1;
      hunt.arrivedAt = 0;
      hunt.waitUntil = 0;
      hunt.repathAt = 0;
      hunt.lostAt = game.elapsed;
      hunt.mode = 'patrol';
      hunt.sawHide = null;
      hunt.restUntil = 0;
    },
    enterHide(id) {
      interactCooldown = 0;
      enterHide(id);
    },
    exitHide() {
      exitHide();
    },
  };
}
