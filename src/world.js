import * as THREE from 'three';
import * as T from './textures.js';

/**
 * Rumah warisan tipe 60 dua lantai.
 * Lantai dasar: ruang keluarga, dapur, gudang, foyer, tangga.
 * Lantai atas: kamar Sari, kamar orang tua, kamar mandi, ruang kosong, lorong.
 * Semua koordinat dalam meter. +Z adalah depan rumah (teras).
 */
export function buildWorld(scene, renderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const FL = 3.05; // tinggi satu lantai
  const WALL_H = 2.95;
  const world = new THREE.Group();
  world.name = 'RumahWarisan';
  scene.add(world);

  const hitMeshes = [];
  const colliders = [];
  const hideSpots = {};
  const lampMats = {};

  /* ------------------------------------------------------------------ */
  /*  Helper                                                             */
  /* ------------------------------------------------------------------ */

  const box = (parent, w, h, d, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    parent.add(mesh);
    return mesh;
  };

  const cyl = (parent, rt, rb, h, seg, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    mesh.position.set(x, y, z);
    if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    parent.add(mesh);
    return mesh;
  };

  const sphere = (parent, r, mat, x, y, z, opts = {}) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, opts.seg || 14, opts.seg || 10), mat);
    mesh.position.set(x, y, z);
    if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };

  const addHitbox = (w, h, d, x, y, z, id, opts = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    mesh.position.set(x, y, z);
    if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    mesh.userData.interactId = id;
    world.add(mesh);
    hitMeshes.push(mesh);
    return mesh;
  };

  const addCollider = (minX, maxX, minZ, maxZ, level = null, opts = {}) => {
    const c = { minX, maxX, minZ, maxZ, level, active: true, blocksSight: !!opts.blocksSight };
    colliders.push(c);
    return c;
  };

  /* ------------------------------------------------------------------ */
  /*  Tekstur & material                                                 */
  /* ------------------------------------------------------------------ */

  const texFloor = T.createFloorTexture(maxAniso);
  texFloor.wrapS = texFloor.wrapT = THREE.RepeatWrapping;
  const texWall = T.createWallTexture(maxAniso);
  const texWoodDark = T.createWoodTexture(maxAniso, [20, 36, 17]);
  const texWoodMid = T.createWoodTexture(maxAniso, [25, 40, 25]);
  const texWoodLight = T.createWoodTexture(maxAniso, [28, 34, 32]);
  const texDoor = T.createDoorTexture(maxAniso);
  const texRug = T.createRugTexture(maxAniso);
  const texPhoto = T.createPhotoTexture(maxAniso);
  const texCalendar = T.createCalendarTexture(maxAniso);
  const texWayang = T.createWayangTexture(maxAniso);
  const texMask = T.createMaskTexture(maxAniso);
  const texClock = T.createClockFaceTexture(maxAniso);
  const texNight = T.createNightWindowTexture(maxAniso);
  const texRain = T.createRainTexture();
  const texGhostFace = T.createGhostFaceTexture();
  const texSoft = T.createSoftParticleTexture();
  const texKeypad = T.createKeypadTexture(maxAniso);
  const texNumber = T.createNumberTexture(maxAniso);
  const texNote = T.createTornNoteTexture(maxAniso);

  const matFloor = new THREE.MeshStandardMaterial({ map: texFloor, color: 0xd6c2aa, roughness: 0.8, metalness: 0.03 });
  const matWoodDark = new THREE.MeshStandardMaterial({ map: texWoodDark, color: 0xd8c4b0, roughness: 0.72 });
  const matWoodMid = new THREE.MeshStandardMaterial({ map: texWoodMid, color: 0xead6c2, roughness: 0.68 });
  const matWoodLight = new THREE.MeshStandardMaterial({ map: texWoodLight, color: 0xe4d2c0, roughness: 0.72 });
  const matDoor = new THREE.MeshStandardMaterial({ map: texDoor, color: 0xe2d0be, roughness: 0.75 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0x8a6a35, roughness: 0.42, metalness: 0.78 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x2c2d2f, roughness: 0.58, metalness: 0.65 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.75 });
  const matBlack = new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 0.9 });
  const matSofa = new THREE.MeshStandardMaterial({ color: 0x4a2621, roughness: 1 });
  const matSofaCushion = new THREE.MeshStandardMaterial({ color: 0x5a2e27, roughness: 1 });
  const matLinen = new THREE.MeshStandardMaterial({ color: 0x8a8069, roughness: 1 });
  const matPaper = new THREE.MeshStandardMaterial({ color: 0xd3c6a8, roughness: 0.95, side: THREE.DoubleSide });
  const matDarkGlass = new THREE.MeshStandardMaterial({ color: 0x0a1118, roughness: 0.15, metalness: 0.2 });
  const matWoven = new THREE.MeshStandardMaterial({ color: 0x8a6b3e, roughness: 0.95 });
  const matBrassDark = new THREE.MeshStandardMaterial({ color: 0x4f3b1e, roughness: 0.55, metalness: 0.7 });
  const matBeam = new THREE.MeshStandardMaterial({ map: texWoodDark, color: 0x40342c, roughness: 0.92 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x565b60, roughness: 0.5, metalness: 0.6 });
  const matTile = new THREE.MeshStandardMaterial({ color: 0x8f9a98, roughness: 0.55 });
  const matPorcelain = new THREE.MeshStandardMaterial({ color: 0xd9d6c8, roughness: 0.35 });

  const wallMatCache = new Map();
  const wallMat = (w, h, tint = 0xc4bba2) => {
    const key = `${Math.round(w * 2) / 2}|${Math.round(h * 2) / 2}|${tint}`;
    if (!wallMatCache.has(key)) {
      const t = texWall.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(Math.max(0.35, w / 2.5), Math.max(0.35, h / 2.0));
      wallMatCache.set(key, new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.97 }));
    }
    return wallMatCache.get(key);
  };

  /* ------------------------------------------------------------------ */
  /*  Dinding dengan bukaan pintu                                        */
  /* ------------------------------------------------------------------ */

  function wallRun(axis, fixed, from, to, level, opts = {}) {
    const y0 = level * FL;
    const h = opts.height ?? WALL_H;
    const t = opts.thickness ?? 0.16;
    const tint = opts.tint ?? 0xc4bba2;
    const openings = (opts.openings || [])
      .map((o) => ({ from: o.from, to: o.to, top: o.top ?? 2.28, bottom: o.bottom ?? 0 }))
      .sort((a, b) => a.from - b.from);
    const parts = [];
    let cur = from;
    for (const o of openings) {
      if (o.from > cur) parts.push([cur, o.from, 0, h, true]);
      if (o.top < h) parts.push([o.from, o.to, o.top, h, false]);
      if (o.bottom > 0) parts.push([o.from, o.to, 0, o.bottom, false]);
      cur = o.to;
    }
    if (cur < to) parts.push([cur, to, 0, h, true]);
    for (const [a, b, yb, yt, solid] of parts) {
      const len = b - a;
      const ch = yt - yb;
      const mid = (a + b) / 2;
      const cy = y0 + (yb + yt) / 2;
      const m = wallMat(len, ch, tint);
      if (axis === 'x') box(world, len, ch, t, m, mid, cy, fixed);
      else box(world, t, ch, len, m, fixed, cy, mid);
      if (solid && len > 0.01) {
        if (axis === 'x') addCollider(a, b, fixed - t / 2, fixed + t / 2, level, { blocksSight: true });
        else addCollider(fixed - t / 2, fixed + t / 2, a, b, level, { blocksSight: true });
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Lantai, dinding luar, pelat lantai atas, atap                       */
  /* ------------------------------------------------------------------ */

  // Lantai dasar
  const groundFloor = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 6.3), matFloor);
  groundFloor.rotation.x = -Math.PI / 2;
  groundFloor.position.set(0, 0.002, 0);
  groundFloor.receiveShadow = true;
  world.add(groundFloor);

  // Tanah malam di luar rumah
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0b0f0e, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.04, 1.5);
  world.add(ground);

  // Dinding luar lantai dasar
  wallRun('x', -3.15, -5.15, 5.15, 0, { thickness: 0.3, tint: 0xb7ad96 });
  wallRun('x', 3.15, -5.15, 5.15, 0, {
    thickness: 0.3,
    tint: 0xb7ad96,
    openings: [{ from: -0.62, to: 0.62, top: 2.3 }],
  });
  wallRun('z', -5.15, -3.15, 3.15, 0, { thickness: 0.3, tint: 0xb7ad96 });
  wallRun('z', 5.15, -3.15, 3.15, 0, { thickness: 0.3, tint: 0xb7ad96 });

  // Dinding dalam lantai dasar
  // Kiri: dapur (belakang) & ruang tamu (depan)
  wallRun('z', -1.55, -3.0, 3.0, 0, {
    openings: [
      { from: -2.4, to: -1.5 },
      { from: 1.5, to: 2.4 },
    ],
  });
  wallRun('x', 0.45, -5.0, -1.55, 0, { openings: [{ from: -3.0, to: -2.1 }] });
  // Kanan: gudang (belakang) & ruang keluarga (depan)
  // Gudang diakses lewat ruang keluarga (bukaan di dinding z = 0.45).
  wallRun('z', 1.55, -3.0, 3.0, 0, {
    openings: [{ from: 1.3, to: 2.4 }],
  });
  wallRun('x', 0.45, 1.55, 5.0, 0, { openings: [{ from: 3.0, to: 4.15 }] });

  // Pelat lantai atas, dengan lubang tangga x 0.25..1.30, z -2.55..0.50
  const slabMat = new THREE.MeshStandardMaterial({ map: texFloor, color: 0xb9a894, roughness: 0.82 });
  const slab = (w, d, x, z) => {
    const m = box(world, w, 0.2, d, slabMat, x, FL - 0.1, z);
    m.receiveShadow = true;
    return m;
  };
  slab(5.4, 6.3, -2.45, 0); // kiri
  slab(3.85, 6.3, 3.225, 0); // kanan
  slab(1.05, 2.65, 0.775, 1.825); // depan lubang tangga
  slab(1.05, 1.0, 0.775, -2.65); // belakang lubang tangga

  // Dinding luar lantai atas
  const Y1 = FL;
  wallRun('x', -3.15, -5.15, 5.15, 1, { thickness: 0.3, tint: 0xb2a892 });
  wallRun('x', 3.15, -5.15, 5.15, 1, { thickness: 0.3, tint: 0xb2a892 });
  wallRun('z', -5.15, -3.15, 3.15, 1, { thickness: 0.3, tint: 0xb2a892 });
  wallRun('z', 5.15, -3.15, 3.15, 1, { thickness: 0.3, tint: 0xb2a892 });

  // Dinding dalam lantai atas
  wallRun('z', -1.55, -3.0, 3.0, 1, {
    openings: [
      { from: -2.45, to: -1.6 },
      { from: 1.0, to: 1.9 },
    ],
  });
  wallRun('z', 1.55, -3.0, 3.0, 1, {
    openings: [
      { from: -2.8, to: -1.95 },
      { from: 1.0, to: 1.9 },
    ],
  });
  wallRun('x', -0.3, -5.0, -1.55, 1, {});
  wallRun('x', -0.3, 1.55, 5.0, 1, {});

  // Pintu kamar orang tua (terkunci sampai kunci dari kotak musik didapat)
  box(world, 0.12, 2.4, 0.1, matWoodDark, 1.55, Y1 + 1.2, 0.96);
  box(world, 0.12, 2.4, 0.1, matWoodDark, 1.55, Y1 + 1.2, 1.94);
  box(world, 0.12, 0.14, 1.06, matWoodDark, 1.55, Y1 + 2.36, 1.45);
  const parentsDoorPivot = new THREE.Group();
  parentsDoorPivot.position.set(1.55, Y1, 1.0);
  world.add(parentsDoorPivot);
  box(parentsDoorPivot, 0.07, 2.24, 0.9, matDoor, 0, 1.12, 0.45);
  box(parentsDoorPivot, 0.1, 0.2, 0.07, matBrass, 0, 1.04, 0.8);
  addHitbox(0.24, 2.3, 0.9, 1.55, Y1 + 1.15, 1.45, 'parentsdoor');
  const parentsDoorCollider = addCollider(1.45, 1.65, 0.98, 1.92, 1, { blocksSight: true });

  // Langit-lantai dasar dan langit-langit atas
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x1d1611, roughness: 1 });
  const ceiling1 = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 6.3), ceilingMat);
  ceiling1.rotation.x = Math.PI / 2;
  ceiling1.position.set(0, FL - 0.21, 0);
  world.add(ceiling1);
  const ceiling2 = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 6.3), ceilingMat);
  ceiling2.rotation.x = Math.PI / 2;
  ceiling2.position.set(0, FL + WALL_H, 0);
  world.add(ceiling2);
  box(world, 10.8, 0.22, 6.8, new THREE.MeshStandardMaterial({ color: 0x211a14, roughness: 1 }), 0, FL + WALL_H + 0.13, 0, {
    castShadow: false,
  });

  // Balok langit-langit lantai atas
  [-2.4, -0.8, 0.8, 2.4].forEach((z) => {
    box(world, 10.0, 0.15, 0.18, matBeam, 0, FL + WALL_H - 0.09, z, { castShadow: false });
  });

  // Plint bawah (beberapa ruas utama)
  for (const sx of [-4.955, 4.955]) box(world, 0.07, 0.17, 6.1, matWoodDark, sx, 0.085, 0, { castShadow: false });

  /* ------------------------------------------------------------------ */
  /*  Tangga kayu ke lantai atas                                         */
  /* ------------------------------------------------------------------ */

  const STAIR = { xMin: 0.36, xMax: 1.19, zTop: -2.15, zBottom: 0.45, height: FL, cx: 0.775 };
  const STEPS = 14;
  const rise = FL / STEPS;
  const run = (STAIR.zBottom - STAIR.zTop) / STEPS;
  const stairAngle = Math.atan2(FL, STAIR.zBottom - STAIR.zTop);
  for (let i = 0; i < STEPS; i++) {
    const topY = (i + 1) * rise;
    const zc = STAIR.zBottom - (i + 0.5) * run;
    const stepMat = i % 2 ? matWoodMid : matWoodDark;
    box(world, 0.86, topY, run + 0.02, stepMat, STAIR.cx, topY / 2, zc);
  }
  // papan tangga miring
  const stringerLen = Math.hypot(FL, STAIR.zBottom - STAIR.zTop);
  const stringerL = box(world, 0.06, 0.26, stringerLen, matWoodDark, 0.315, 1.5, -0.85);
  stringerL.rotation.x = stairAngle;
  const stringerR = box(world, 0.06, 0.26, stringerLen, matWoodDark, 1.235, 1.5, -0.85);
  stringerR.rotation.x = stairAngle;
  // railing tangga di sisi kanan
  for (let i = 0; i <= 6; i++) {
    const z = 0.3 - i * 0.4;
    const y = ((STAIR.zBottom - z) / (STAIR.zBottom - STAIR.zTop)) * FL;
    box(world, 0.055, 0.95, 0.055, matWoodDark, 1.22, y + 0.48, z, { castShadow: false });
  }
  const rail = box(world, 0.07, 0.07, stringerLen, matWoodDark, 1.22, 2.42, -0.85, { castShadow: false });
  rail.rotation.x = stairAngle;
  // railing pelindung lantai atas di sisi kiri lubang tangga
  for (let i = 0; i < 7; i++) {
    box(world, 0.055, 0.9, 0.055, matWoodDark, 0.24, FL + 0.45, 0.33 - i * 0.41, { castShadow: false });
  }
  box(world, 0.075, 0.075, 2.86, matWoodDark, 0.24, FL + 0.9, -0.9, { castShadow: false });
  // pagar pendek di tepi depan lubang (sisi foyer atas)
  box(world, 0.92, 0.07, 0.07, matWoodDark, 0.775, FL + 0.9, 0.52, { castShadow: false });
  for (const px of [0.34, 0.775, 1.22]) {
    box(world, 0.055, 0.9, 0.055, matWoodDark, px, FL + 0.45, 0.52, { castShadow: false });
  }
  // Collider railing sisi kanan tangga (lantai dasar) agar tidak menembus
  addCollider(1.19, 1.3, STAIR.zTop, 0.5, 0, { blocksSight: false });

  /* ------------------------------------------------------------------ */
  /*  Lampu gantung & lampu ruangan                                      */
  /* ------------------------------------------------------------------ */

  const hemi = new THREE.HemisphereLight(0x5b6c8c, 0x1d130c, 0.62);
  scene.add(hemi);

  function makeCeilingLamp(name, x, z, level, color, baseIntensity, opts = {}) {
    const g = new THREE.Group();
    g.position.set(x, level * FL + WALL_H, z);
    world.add(g);
    cyl(g, 0.012, 0.012, 0.55, 6, matBlack, 0, -0.275, 0, { castShadow: false });
    cyl(g, 0.04, 0.055, 0.1, 10, matBrassDark, 0, -0.57, 0, { castShadow: false });
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe2b8,
      emissive: color,
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    sphere(g, 0.085, mat, 0, -0.66, 0, { scale: [1, 1.16, 1], castShadow: false });
    const light = new THREE.PointLight(color, 0, opts.range || 11, 1.8);
    light.position.set(0, -0.7, 0);
    if (opts.shadow) {
      light.castShadow = true;
      light.shadow.mapSize.set(512, 512);
      light.shadow.camera.near = 0.2;
      light.shadow.camera.far = opts.range || 11;
      light.shadow.bias = -0.0025;
      light.shadow.normalBias = 0.02;
    }
    g.add(light);
    lampMats[name] = mat;
    return { group: g, mat, light, base: baseIntensity };
  }

  const lampFoyer = makeCeilingLamp('foyer', 0.1, 1.85, 0, 0xffb066, 24, { shadow: true, range: 9.5 });
  const lampKitchen = makeCeilingLamp('kitchen', -3.2, -1.35, 0, 0xffc078, 15, { range: 8.5 });
  const lampStair = makeCeilingLamp('stair', -0.5, -1.0, 1, 0xffb066, 20, { shadow: true, range: 10.5 });
  const lampSari = makeCeilingLamp('sari', -3.0, 1.5, 1, 0xffc58a, 14, { range: 8.5 });
  const lampParents = makeCeilingLamp('parents', 3.0, 1.6, 1, 0xffb878, 15, { range: 8.5 });

  // Cahaya bulan dari jendela
  const coolWindowLight = new THREE.SpotLight(0x7f9fd0, 22, 13, 0.95, 1, 1.7);
  coolWindowLight.position.set(1.7, 2.35, 2.2);
  coolWindowLight.target.position.set(3.6, 0.2, 1.2);
  world.add(coolWindowLight, coolWindowLight.target);

  /* ------------------------------------------------------------------ */
  /*  Pintu depan, kunci angka, teras                                    */
  /* ------------------------------------------------------------------ */

  // kusen
  box(world, 0.12, 2.4, 0.34, matWoodDark, -0.68, 1.2, 3.14);
  box(world, 0.12, 2.4, 0.34, matWoodDark, 0.68, 1.2, 3.14);
  box(world, 1.48, 0.15, 0.34, matWoodDark, 0, 2.37, 3.14);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.62, 0, 3.17);
  world.add(doorPivot);
  const doorMesh = box(doorPivot, 1.24, 2.26, 0.08, matDoor, 0.62, 1.13, 0);
  doorMesh.receiveShadow = true;
  const numberPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshBasicMaterial({ map: texNumber, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 })
  );
  numberPlane.position.set(0.62, 1.78, -0.046);
  numberPlane.rotation.y = Math.PI;
  doorPivot.add(numberPlane);
  // pegangan pintu (sisi dalam)
  box(doorPivot, 0.07, 0.22, 0.02, matBrass, 1.08, 1.04, -0.048);
  const knobNeck = cyl(doorPivot, 0.018, 0.018, 0.08, 8, matBrass, 1.08, 1.04, -0.085, { rot: [Math.PI / 2, 0, 0] });
  knobNeck.castShadow = false;
  sphere(doorPivot, 0.045, matBrass, 1.08, 1.04, -0.13);

  // panel kunci angka di dinding kanan pintu (menghadap ke dalam foyer)
  box(world, 0.3, 0.42, 0.075, matDark, 1.08, 1.42, 2.985);
  const keypadPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.29),
    new THREE.MeshBasicMaterial({ map: texKeypad, toneMapped: false })
  );
  keypadPlane.position.set(1.08, 1.43, 2.944);
  keypadPlane.rotation.y = Math.PI;
  world.add(keypadPlane);
  const keypadLedMat = new THREE.MeshBasicMaterial({ color: 0x3a0a06, toneMapped: false });
  sphere(world, 0.016, keypadLedMat, 1.08, 1.67, 2.942, { castShadow: false, seg: 8 });
  addHitbox(1.36, 2.3, 0.24, 0, 1.15, 2.94, 'door');
  addHitbox(0.38, 0.52, 0.22, 1.08, 1.43, 2.9, 'door');
  const doorCollider = addCollider(-0.64, 0.64, 2.99, 3.32, null, { blocksSight: true });

  // Lantai teras & pagar
  const porchFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.8), matWoodDark);
  porchFloor.rotation.x = -Math.PI / 2;
  porchFloor.position.set(0, 0.006, 5.02);
  porchFloor.receiveShadow = true;
  world.add(porchFloor);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      box(world, 0.055, 0.92, 0.055, matWoodDark, sx * 2.05, 0.46, 3.45 + i * 0.24, { castShadow: false });
    }
    box(world, 0.09, 0.09, 3.3, matWoodDark, sx * 2.05, 0.95, 5.0);
    box(world, 0.07, 0.07, 3.3, matWoodDark, sx * 2.05, 0.48, 5.0);
    for (const pz of [3.5, 5.0, 6.62]) {
      box(world, 0.15, 2.9, 0.15, matWoodDark, sx * 2.12, 1.45, pz);
    }
  }
  // atap teras
  box(world, 4.8, 0.14, 3.9, matWoodDark, 0, 2.9, 5.0);
  box(world, 4.9, 0.1, 0.16, matWoodDark, 0, 2.82, 3.2);
  // gerbang pagar depan
  for (let i = 0; i < 11; i++) {
    const px = -1.95 + i * 0.39;
    const h = i === 5 ? 1.08 : 1.66;
    box(world, 0.13, h, 0.08, matWoodDark, px, h / 2, 6.72);
  }
  box(world, 4.2, 0.1, 0.07, matWoodDark, 0, 0.64, 6.68);
  box(world, 4.2, 0.1, 0.07, matWoodDark, 0, 1.24, 6.68);

  // Collider pagar teras (hanya di luar)
  addCollider(-2.3, -1.9, 3.3, 6.9, null);
  addCollider(1.9, 2.3, 3.3, 6.9, null);
  addCollider(-2.4, -0.85, 6.55, 6.9, null);
  addCollider(0.85, 2.4, 6.55, 6.9, null);

  // pohon mati di halaman
  for (const [tx, tz, sc] of [
    [-4.8, 7.4, 1.2],
    [4.9, 8.0, 1.05],
    [-6.4, 4.2, 0.9],
  ]) {
    const trunk = cyl(world, 0.12 * sc, 0.26 * sc, 4.6 * sc, 6, matBlack, tx, 2.3 * sc, tz, { castShadow: false });
    trunk.rotation.z = tx < 0 ? 0.1 : -0.12;
    for (let b = 0; b < 4; b++) {
      const br = cyl(world, 0.035 * sc, 0.09 * sc, 1.7 * sc, 5, matBlack, tx + (b % 2 ? 0.5 : -0.5) * sc, (2.8 + b * 0.4) * sc, tz, { castShadow: false });
      br.rotation.z = (b % 2 ? 1 : -1) * (0.7 + b * 0.08);
    }
  }
  const nightBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 14),
    new THREE.MeshBasicMaterial({ color: 0x0d1a28, fog: false, toneMapped: false })
  );
  nightBackdrop.position.set(0, 4.2, 12.5);
  world.add(nightBackdrop);

  // lentera teras
  const porchLanternMat = new THREE.MeshStandardMaterial({ color: 0x2a1008, emissive: 0xff5a26, emissiveIntensity: 0, roughness: 0.5 });
  const porchLantern = new THREE.Group();
  porchLantern.position.set(1.55, 2.4, 4.6);
  world.add(porchLantern);
  cyl(porchLantern, 0.01, 0.01, 0.36, 6, matBlack, 0, -0.18, 0, { castShadow: false });
  box(porchLantern, 0.2, 0.05, 0.2, matBlack, 0, -0.38, 0, { castShadow: false });
  box(porchLantern, 0.14, 0.24, 0.14, porchLanternMat, 0, -0.52, 0, { castShadow: false });
  box(porchLantern, 0.2, 0.05, 0.2, matBlack, 0, -0.66, 0, { castShadow: false });
  const porchLight = new THREE.PointLight(0xff6a3a, 0, 11, 1.7);
  porchLight.position.set(1.45, 2.0, 4.6);
  world.add(porchLight);
  const porchFill = new THREE.PointLight(0x557fc0, 0, 15, 1.7);
  porchFill.position.set(0, 2.7, 6.0);
  world.add(porchFill);

  /* ------------------------------------------------------------------ */
  /*  Jendela malam (fungsi bantu)                                       */
  /* ------------------------------------------------------------------ */

  const rainMat = new THREE.MeshBasicMaterial({
    map: texRain,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const makeWindow = (x, y, z, rotY) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    world.add(g);
    const night = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.08),
      new THREE.MeshBasicMaterial({ map: texNight, color: 0x93a3ba, toneMapped: false })
    );
    night.position.z = 0.012;
    g.add(night);
    const rain = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.04), rainMat);
    rain.position.z = 0.03;
    g.add(rain);
    box(g, 1.44, 0.09, 0.14, matWoodDark, 0, 0.56, 0.07, { castShadow: false });
    box(g, 1.44, 0.09, 0.14, matWoodDark, 0, -0.56, 0.07, { castShadow: false });
    box(g, 0.09, 1.2, 0.14, matWoodDark, -0.68, 0, 0.07, { castShadow: false });
    box(g, 0.09, 1.2, 0.14, matWoodDark, 0.68, 0, 0.07, { castShadow: false });
    box(g, 0.04, 1.08, 0.07, matWoodDark, 0, 0, 0.06, { castShadow: false });
    box(g, 1.24, 0.04, 0.07, matWoodDark, 0, 0, 0.06, { castShadow: false });
    box(g, 1.5, 0.08, 0.2, matWoodDark, 0, -0.6, 0.09, { castShadow: false });
    return g;
  };
  // Jendela kamar Sari & kamar orang tua (menghadap ke dalam, di dinding selatan)
  makeWindow(-3.3, Y1 + 1.65, 2.985, Math.PI);
  makeWindow(3.55, Y1 + 1.65, 2.985, Math.PI);
  // Jendela dapur (di dinding utara, menghadap ke dalam)
  makeWindow(-3.55, 1.75, -2.985, 0);

  /* ------------------------------------------------------------------ */
  /*  RUANG KELUARGA (kanan depan, lantai dasar)                         */
  /* ------------------------------------------------------------------ */

  // TV & rak
  const tvUnit = new THREE.Group();
  tvUnit.position.set(2.4, 0, 0.8);
  world.add(tvUnit);
  box(tvUnit, 1.5, 0.075, 0.46, matWoodDark, 0, 0.6, 0);
  box(tvUnit, 1.46, 0.075, 0.4, matWoodDark, 0, 0.075, 0);
  for (const sx of [-0.71, 0.71]) box(tvUnit, 0.06, 0.5, 0.4, matWoodDark, sx, 0.33, 0);
  box(tvUnit, 1.42, 0.5, 0.035, matWoodDark, 0, 0.33, -0.19);
  const tvBodyMat = new THREE.MeshStandardMaterial({ color: 0x1a1917, roughness: 0.55, metalness: 0.15 });
  box(tvUnit, 0.72, 0.54, 0.44, tvBodyMat, 0, 0.9, 0);
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 160;
  tvCanvas.height = 120;
  const tvCtx = tvCanvas.getContext('2d');
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvImg = tvCtx.createImageData(160, 120);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.4), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }));
  tvScreen.position.set(0, 0.92, 0.226);
  tvUnit.add(tvScreen);
  for (const kx of [0.28, 0.31]) {
    cyl(tvUnit, 0.018, 0.018, 0.03, 10, matBrassDark, kx, 0.76, 0.225, { rot: [Math.PI / 2, 0, 0], castShadow: false });
  }
  const tvLight = new THREE.PointLight(0x6fa4ff, 2.2, 5.2, 2);
  tvLight.position.set(2.4, 1.05, 1.35);
  world.add(tvLight);
  addCollider(1.63, 3.17, 0.5, 1.06, 0);
  addHitbox(0.55, 0.5, 0.2, 1.82, 0.92, 1.08, 'tv');

  // Sofa (menghadap TV)
  const sofa = new THREE.Group();
  sofa.position.set(2.75, 0, 2.58);
  sofa.rotation.y = Math.PI;
  world.add(sofa);
  box(sofa, 1.9, 0.3, 0.78, matSofa, 0, 0.24, 0);
  box(sofa, 1.9, 0.64, 0.2, matSofa, 0, 0.66, -0.33);
  box(sofa, 0.2, 0.56, 0.8, matSofa, -0.88, 0.5, 0);
  box(sofa, 0.2, 0.56, 0.8, matSofa, 0.88, 0.5, 0);
  for (const sx of [-0.45, 0.45]) {
    box(sofa, 0.82, 0.16, 0.6, matSofaCushion, sx, 0.46, 0.05);
    box(sofa, 0.82, 0.44, 0.15, matSofaCushion, sx, 0.72, -0.19, { rot: [-0.12, 0, 0] });
  }
  box(sofa, 0.34, 0.3, 0.12, new THREE.MeshStandardMaterial({ color: 0x7c5a2e, roughness: 1 }), -0.5, 0.66, -0.02, {
    rot: [0.1, 0.2, 0.22],
  });
  addCollider(1.78, 3.72, 2.2, 3.0, 0);

  // Koran lama tergeletak di lantai dekat sofa (lorong tengah dibiarkan lega).
  const koran = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ color: 0xbfb294, roughness: 1, side: THREE.DoubleSide }));
  koran.rotation.x = -Math.PI / 2;
  koran.rotation.z = 0.28;
  koran.position.set(3.55, 0.012, 1.55);
  koran.receiveShadow = true;
  world.add(koran);

  // Foto keluarga di dinding barat ruang keluarga (menghadap +x)
  const photoGroup = new THREE.Group();
  photoGroup.position.set(1.64, 1.86, 0.86);
  photoGroup.rotation.y = Math.PI / 2;
  world.add(photoGroup);
  const py = -0.61;
  sphere(photoGroup, 0.03, matBrassDark, 0, 0.64, 0.045, { castShadow: false, seg: 8 });
  box(photoGroup, 0.012, 0.3, 0.012, matIron, 0, 0.86, 0.02, { castShadow: false });
  const photoSwing = new THREE.Group();
  photoSwing.position.set(0, 0.61, 0.02);
  photoGroup.add(photoSwing);
  box(photoSwing, 0.98, 1.2, 0.055, matWoodDark, 0, py, 0.02);
  const photoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 1.075),
    new THREE.MeshStandardMaterial({ map: texPhoto, roughness: 0.6, metalness: 0.05, color: 0xe6d6c2 })
  );
  photoPlane.position.set(0, py, 0.052);
  photoSwing.add(photoPlane);
  box(photoSwing, 1.0, 0.075, 0.09, matWoodDark, 0, py + 0.6, 0.045);
  box(photoSwing, 1.0, 0.075, 0.09, matWoodDark, 0, py - 0.6, 0.045);
  box(photoSwing, 0.075, 1.2, 0.09, matWoodDark, -0.48, py, 0.045);
  box(photoSwing, 0.075, 1.2, 0.09, matWoodDark, 0.48, py, 0.045);
  const photoHit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.22, 0.16), new THREE.MeshBasicMaterial({ visible: false }));
  photoHit.position.set(0, py, 0.04);
  photoHit.userData.interactId = 'photo';
  photoSwing.add(photoHit);
  hitMeshes.push(photoHit);

  // Lemari kayu di dinding timur ruang keluarga (menghadap -x)
  const cabinet = new THREE.Group();
  cabinet.position.set(4.68, 0, 2.12);
  cabinet.rotation.y = -Math.PI / 2;
  world.add(cabinet);
  box(cabinet, 1.55, 0.1, 0.6, matWoodDark, 0, 2.21, 0);
  box(cabinet, 1.64, 0.09, 0.66, matWoodDark, 0, 2.29, 0);
  box(cabinet, 1.56, 0.06, 0.62, matWoodMid, 0, 2.36, 0);
  box(cabinet, 1.5, 0.1, 0.58, matWoodDark, 0, 0.13, 0);
  box(cabinet, 0.06, 2.0, 0.54, matWoodDark, -0.74, 1.16, 0);
  box(cabinet, 0.06, 2.0, 0.54, matWoodDark, 0.74, 1.16, 0);
  box(cabinet, 1.5, 2.0, 0.04, matWoodMid, 0, 1.16, -0.27);
  box(cabinet, 1.44, 0.045, 0.5, matWoodMid, 0, 1.33, -0.02);
  const cabinetLeft = new THREE.Group();
  cabinetLeft.position.set(-0.74, 0, 0.3);
  cabinet.add(cabinetLeft);
  box(cabinetLeft, 0.72, 1.94, 0.045, matDoor, 0.36, 1.16, 0);
  box(cabinetLeft, 0.56, 0.9, 0.022, matWoodDark, 0.36, 1.62, 0.032);
  box(cabinetLeft, 0.56, 0.48, 0.022, matWoodDark, 0.36, 0.62, 0.032);
  sphere(cabinetLeft, 0.035, matBrass, 0.65, 1.12, 0.055, { seg: 10 });
  const cabinetRight = new THREE.Group();
  cabinetRight.position.set(0.74, 0, 0.3);
  cabinet.add(cabinetRight);
  box(cabinetRight, 0.72, 1.94, 0.045, matDoor, -0.36, 1.16, 0);
  box(cabinetRight, 0.56, 1.28, 0.022, matWoodDark, -0.36, 1.55, 0.032);
  box(cabinetRight, 0.56, 0.36, 0.022, matWoodDark, -0.36, 0.52, 0.032);
  sphere(cabinetRight, 0.035, matBrass, -0.65, 1.12, 0.055, { seg: 10 });
  const cabHit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.96, 0.14), new THREE.MeshBasicMaterial({ visible: false }));
  cabHit.position.set(0, 1.15, 0.37);
  cabHit.userData.interactId = 'cabinet';
  cabinet.add(cabHit);
  hitMeshes.push(cabHit);

  const cabinetLight = new THREE.PointLight(0xffc27a, 0, 2.6, 2);
  cabinetLight.position.set(0, 1.95, 0.18);
  cabinet.add(cabinetLight);

  // Senter di rak lemari
  const flashlightPickup = new THREE.Group();
  flashlightPickup.position.set(-0.32, 1.4, 0.08);
  flashlightPickup.rotation.y = 0.28;
  cabinet.add(flashlightPickup);
  cyl(flashlightPickup, 0.035, 0.042, 0.22, 12, matIron, 0, 0, 0, { rot: [Math.PI / 2, 0, 0], castShadow: false });
  cyl(flashlightPickup, 0.058, 0.045, 0.07, 12, matDark, 0, 0, 0.145, { rot: [Math.PI / 2, 0, 0], castShadow: false });
  const torchLensMat = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: 1.6, roughness: 0.25 });
  cyl(flashlightPickup, 0.05, 0.05, 0.012, 14, torchLensMat, 0, 0, 0.184, { rot: [Math.PI / 2, 0, 0], castShadow: false });
  const flHit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.38), new THREE.MeshBasicMaterial({ visible: false }));
  flHit.position.set(0, 0.02, 0.07);
  flHit.userData.interactId = 'flashlight';
  flashlightPickup.add(flHit);
  hitMeshes.push(flHit);

  // Catatan robek di dalam lemari
  const noteMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.37),
    new THREE.MeshStandardMaterial({ map: texNote, transparent: true, roughness: 0.95, side: THREE.DoubleSide, color: 0xe0d4bc })
  );
  noteMesh.position.set(0.3, 1.56, 0.2);
  noteMesh.rotation.z = -0.07;
  cabinet.add(noteMesh);
  const noteHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.1), new THREE.MeshBasicMaterial({ visible: false }));
  noteHit.position.set(0.3, 1.56, 0.26);
  noteHit.userData.interactId = 'note';
  cabinet.add(noteHit);
  hitMeshes.push(noteHit);
  addCollider(4.28, 5.03, 1.3, 2.95, 0);

  // Jam bandul di sudut barat-laut ruang keluarga
  const clockGroup = new THREE.Group();
  clockGroup.position.set(1.86, 0, 0.72);
  world.add(clockGroup);
  box(clockGroup, 0.46, 2.02, 0.3, matWoodDark, 0, 1.01, 0);
  box(clockGroup, 0.56, 0.1, 0.38, matWoodDark, 0, 2.06, 0);
  box(clockGroup, 0.4, 0.34, 0.03, matWoodMid, 0, 1.72, 0.16);
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshStandardMaterial({ map: texClock, transparent: true, roughness: 0.8, emissive: 0x2a2218, emissiveIntensity: 0.35 })
  );
  clockFace.position.set(0, 1.72, 0.18);
  clockGroup.add(clockFace);
  const clockPendulum = new THREE.Group();
  clockPendulum.position.set(0, 1.02, 0.19);
  clockGroup.add(clockPendulum);
  box(clockPendulum, 0.022, 0.46, 0.018, matBrass, 0, -0.23, 0, { castShadow: false });
  sphere(clockPendulum, 0.065, matBrass, 0, -0.48, 0, { seg: 14 });
  box(clockGroup, 0.52, 0.08, 0.36, matWoodMid, 0, 0.04, 0);
  addCollider(1.62, 2.1, 0.56, 0.9, 0);

  /* ------------------------------------------------------------------ */
  /*  DAPUR (kiri belakang, lantai dasar)                                */
  /* ------------------------------------------------------------------ */

  // Meja dapur L di dinding barat dan utara
  const counterW = new THREE.Group();
  counterW.position.set(-4.68, 0, -1.25);
  world.add(counterW);
  box(counterW, 0.6, 0.86, 3.2, matWoodDark, 0, 0.43, 0);
  box(counterW, 0.66, 0.06, 3.26, matWoodLight, 0, 0.89, 0);
  // pintu kabinet & laci
  for (let i = 0; i < 4; i++) {
    box(counterW, 0.035, 0.62, 0.66, matWoodMid, 0.315, 0.46, -1.14 + i * 0.76);
    sphere(counterW, 0.022, matBrass, 0.35, 0.5, -0.82 + i * 0.76, { castShadow: false, seg: 8 });
  }
  // bak cuci piring
  box(counterW, 0.46, 0.035, 0.6, matDarkGlass, 0.02, 0.925, -0.8);
  cyl(counterW, 0.02, 0.02, 0.32, 8, matBrass, 0.22, 1.08, -0.8, { castShadow: false });

  // Laci dapur tempat sekring (di ujung utara dinding barat)
  const fuseDrawer = new THREE.Group();
  fuseDrawer.position.set(-4.36, 0.72, 0.02);
  world.add(fuseDrawer);
  box(fuseDrawer, 0.05, 0.2, 0.56, matWoodMid, 0, 0, 0);
  sphere(fuseDrawer, 0.03, matBrass, 0.045, 0, 0, { castShadow: false, seg: 10 });
  const fusePickup = new THREE.Group();
  fusePickup.position.set(-4.3, 0.8, 0.02);
  world.add(fusePickup);
  cyl(fusePickup, 0.04, 0.04, 0.17, 12, matPorcelain, 0, 0, 0, { rot: [0, 0, Math.PI / 2], castShadow: false });
  cyl(fusePickup, 0.045, 0.045, 0.04, 12, matBrass, -0.06, 0, 0, { rot: [0, 0, Math.PI / 2], castShadow: false });
  cyl(fusePickup, 0.045, 0.045, 0.04, 12, matBrass, 0.06, 0, 0, { rot: [0, 0, Math.PI / 2], castShadow: false });
  addHitbox(0.24, 0.36, 0.7, -4.25, 0.8, 0.02, 'fuse');
  addCollider(-5.03, -4.3, -2.9, 0.3, 0);

  const counterN = new THREE.Group();
  counterN.position.set(-3.35, 0, -2.64);
  world.add(counterN);
  box(counterN, 2.0, 0.86, 0.6, matWoodDark, 0, 0.43, 0);
  box(counterN, 2.05, 0.06, 0.66, matWoodLight, 0, 0.89, 0);
  // kompor
  box(counterN, 0.68, 0.07, 0.5, matSteel, -0.45, 0.955, 0.02);
  for (const [bx, bz] of [
    [-0.62, -0.08],
    [-0.28, -0.08],
    [-0.62, 0.12],
    [-0.28, 0.12],
  ]) {
    cyl(counterN, 0.075, 0.075, 0.025, 12, matDark, bx, 1.0, bz, { castShadow: false });
  }
  // panci
  cyl(counterN, 0.15, 0.13, 0.16, 16, matSteel, -0.45, 1.09, -0.02);
  cyl(counterN, 0.16, 0.16, 0.025, 16, matSteel, -0.45, 1.18, -0.02);
  // rak bumbu
  box(counterN, 0.9, 0.05, 0.16, matWoodMid, 0.55, 1.5, -0.18);
  for (let i = 0; i < 5; i++) {
    cyl(counterN, 0.04, 0.045, 0.12, 8, i % 2 ? matPorcelain : matBrassDark, 0.22 + i * 0.16, 1.59, -0.16, { castShadow: false });
  }
  addCollider(-4.4, -2.3, -3.0, -2.3, 0);

  // Meja makan dengan taplak panjang (bisa dipakai bersembunyi)
  const dining = new THREE.Group();
  dining.position.set(-3.0, 0, -1.3);
  world.add(dining);
  box(dining, 0.94, 0.07, 1.16, matWoodMid, 0, 0.79, 0);
  for (const [lx, lz] of [
    [-0.41, -0.5],
    [0.41, -0.5],
    [-0.41, 0.5],
    [0.41, 0.5],
  ]) {
    box(dining, 0.08, 0.78, 0.08, matWoodDark, lx, 0.39, lz);
  }
  // taplak menjuntai sampai hampir menyentuh lantai
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x5b2620, roughness: 1, side: THREE.DoubleSide });
  box(dining, 0.98, 0.02, 1.2, clothMat, 0, 0.836, 0, { castShadow: false });
  box(dining, 0.98, 0.68, 0.02, clothMat, 0, 0.49, 0.6, { castShadow: false });
  box(dining, 0.98, 0.68, 0.02, clothMat, 0, 0.49, -0.6, { castShadow: false });
  box(dining, 0.02, 0.68, 1.2, clothMat, 0.49, 0.49, 0, { castShadow: false });
  box(dining, 0.02, 0.68, 1.2, clothMat, -0.49, 0.49, 0, { castShadow: false });
  // piring
  for (const [px, pz] of [
    [-0.22, -0.3],
    [0.22, -0.3],
    [-0.22, 0.3],
    [0.22, 0.3],
  ]) {
    cyl(dining, 0.11, 0.09, 0.018, 16, matPorcelain, px, 0.855, pz, { castShadow: false });
  }
  addCollider(-3.47, -2.53, -1.88, -0.72, 0);
  addHitbox(0.98, 1.0, 1.2, -3.0, 0.56, -1.3, 'table');
  hideSpots.table = {
    label: 'Kolong Meja Dapur',
    x: -3.0,
    z: -1.3,
    level: 0,
    camX: -3.0,
    camY: 0.92,
    camZ: -1.3,
    yaw: Math.PI, // menghadap ke +z (keluar dari kolong)
    exitX: -2.9,
    exitZ: -0.15,
  };

  // Kursi dapur
  const makeChair = (x, z, rotY, level = 0) => {
    const g = new THREE.Group();
    g.position.set(x, level * FL, z);
    g.rotation.y = rotY;
    world.add(g);
    box(g, 0.44, 0.05, 0.42, matWoodMid, 0, 0.45, 0);
    box(g, 0.38, 0.035, 0.36, matSofaCushion, 0, 0.49, 0.01);
    for (const [lx, lz] of [
      [-0.18, -0.17],
      [0.18, -0.17],
      [-0.18, 0.17],
      [0.18, 0.17],
    ]) {
      box(g, 0.05, 0.45, 0.05, matWoodDark, lx, 0.225, lz);
    }
    box(g, 0.05, 0.62, 0.05, matWoodDark, -0.19, 0.76, -0.19);
    box(g, 0.05, 0.62, 0.05, matWoodDark, 0.19, 0.76, -0.19);
    box(g, 0.44, 0.09, 0.055, matWoodDark, 0, 1.04, -0.19);
    for (const sy of [0.86, 0.7]) box(g, 0.4, 0.07, 0.035, matWoodDark, 0, sy, -0.19);
    return g;
  };
  // Kursi di sisi utara & selatan meja, tanpa collider agar lorong dapur tetap lapang.
  makeChair(-3.0, -2.14, 0, 0);
  makeChair(-3.0, -0.44, Math.PI, 0);

  /* ------------------------------------------------------------------ */
  /*  GUDANG & KOTAK SEKERING (kanan belakang, lantai dasar)             */
  /* ------------------------------------------------------------------ */

  // Meja kerja
  const workbench = new THREE.Group();
  workbench.position.set(2.55, 0, -2.55);
  world.add(workbench);
  box(workbench, 1.7, 0.08, 0.62, matWoodMid, 0, 0.86, 0);
  for (const [lx, lz] of [
    [-0.76, -0.24],
    [0.76, -0.24],
    [-0.76, 0.24],
    [0.76, 0.24],
  ]) {
    box(workbench, 0.08, 0.84, 0.08, matWoodDark, lx, 0.42, lz);
  }
  box(workbench, 1.6, 0.05, 0.5, matWoodDark, 0, 0.25, 0);
  // ragum & perkakas
  box(workbench, 0.26, 0.18, 0.2, matIron, -0.55, 0.99, 0);
  box(workbench, 0.2, 0.05, 0.08, matSteel, -0.55, 1.08, 0.12);
  box(workbench, 0.5, 0.06, 0.12, matSteel, 0.25, 0.93, -0.12, { rot: [0, 0.3, 0] });
  cyl(workbench, 0.035, 0.035, 0.24, 10, matIron, 0.5, 1.02, 0.1);
  addCollider(1.62, 3.48, -2.94, -2.18, 0);

  // Rak besi di dinding barat gudang
  const shelf = new THREE.Group();
  shelf.position.set(1.75, 0, -1.0);
  world.add(shelf);
  for (const sy of [0.45, 1.0, 1.55, 2.1]) box(shelf, 0.42, 0.045, 1.5, matWoodDark, 0, sy, 0);
  for (const sz of [-0.72, 0.72]) box(shelf, 0.05, 2.2, 0.05, matIron, 0.17, 1.1, sz);
  for (let i = 0; i < 3; i++) box(shelf, 0.32, 0.26, 0.34, i % 2 ? matWoven : matWoodMid, 0, 0.6 + i * 0.55, -0.42 + i * 0.4);
  addCollider(1.6, 2.02, -1.78, -0.22, 0);

  // Kotak sekring di dinding utara gudang
  const fuseBox = new THREE.Group();
  fuseBox.position.set(4.05, 1.52, -2.98);
  world.add(fuseBox);
  box(fuseBox, 0.56, 0.72, 0.16, matSteel, 0, 0, 0);
  box(fuseBox, 0.48, 0.64, 0.03, matDark, 0, 0, 0.09);
  const fuseSlotMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6, metalness: 0.4 });
  for (const sx of [-0.12, 0.02]) box(fuseBox, 0.09, 0.2, 0.04, fuseSlotMat, sx, 0.14, 0.115);
  const fuseLever = new THREE.Group();
  fuseLever.position.set(0.14, -0.12, 0.11);
  fuseBox.add(fuseLever);
  box(fuseLever, 0.05, 0.22, 0.05, matBrass, 0, 0, 0.03);
  sphere(fuseLever, 0.04, matPorcelain, 0, 0.1, 0.07, { seg: 10 });
  fuseLever.rotation.z = 0.9;
  const fuseLedMat = new THREE.MeshBasicMaterial({ color: 0x5a0d08, toneMapped: false });
  for (const sx of [-0.16, 0.16]) sphere(fuseBox, 0.025, fuseLedMat, sx, -0.25, 0.11, { castShadow: false, seg: 8 });
  addHitbox(0.72, 0.86, 0.34, 4.05, 1.52, -2.86, 'fusebox');
  addCollider(3.68, 4.42, -3.0, -2.86, 0);

  // drum & peti di sudut gudang
  cyl(world, 0.32, 0.32, 0.86, 16, matSteel, 4.55, 0.43, -1.25);
  addCollider(4.2, 4.9, -1.6, -0.9, 0);
  box(world, 0.7, 0.55, 0.55, matWoodDark, 4.35, 0.275, -0.25);
  addCollider(3.98, 4.72, -0.55, 0.05, 0);

  /* ------------------------------------------------------------------ */
  /*  FOYER: lampu kecil, meja konsol, telepon                           */
  /* ------------------------------------------------------------------ */

  // Meja konsol kecil di sudut foyer, cukup jauh dari pintu ruang tamu.
  const consoleG = new THREE.Group();
  consoleG.position.set(-1.34, 0, 2.64);
  world.add(consoleG);
  box(consoleG, 0.34, 0.055, 0.68, matWoodMid, 0, 0.8, 0);
  for (const [lx, lz] of [
    [-0.12, -0.28],
    [0.12, -0.28],
    [-0.12, 0.28],
    [0.12, 0.28],
  ]) {
    box(consoleG, 0.06, 0.77, 0.06, matWoodMid, lx, 0.385, lz);
  }
  box(consoleG, 0.2, 0.075, 0.27, matDark, 0.01, 0.87, 0.02);
  box(consoleG, 0.065, 0.055, 0.31, matDark, 0.01, 0.945, 0.02);
  addCollider(-1.56, -1.12, 2.26, 3.0, 0);
  addHitbox(0.5, 0.34, 0.36, -1.25, 0.9, 2.66, 'radio');

  // Topeng & wayang di dinding foyer
  box(world, 0.58, 0.74, 0.035, matWoodDark, 1.29, 1.9, 0.78, { rot: [0, Math.PI / 2, 0] });
  const maskPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.6),
    new THREE.MeshStandardMaterial({ map: texMask, transparent: true, roughness: 0.7, color: 0xe6d6c6, emissive: 0x2a1408, emissiveIntensity: 0.25 })
  );
  maskPlane.position.set(1.275, 1.9, 0.78);
  maskPlane.rotation.y = -Math.PI / 2;
  world.add(maskPlane);

  /* ------------------------------------------------------------------ */
  /*  PERABOT LUBANG & KAMAR (fungsi bantu)                              */
  /* ------------------------------------------------------------------ */

  const makeBed = (x, z, rotY, level, blanketColor) => {
    const g = new THREE.Group();
    g.position.set(x, level * FL, z);
    g.rotation.y = rotY;
    world.add(g);
    box(g, 1.16, 0.26, 2.04, matWoodDark, 0, 0.18, 0);
    box(g, 1.08, 0.2, 1.96, matLinen, 0, 0.39, 0);
    box(g, 1.1, 0.08, 1.5, new THREE.MeshStandardMaterial({ color: blanketColor, roughness: 1 }), 0, 0.52, 0.22);
    box(g, 0.8, 0.13, 0.4, matPaper, 0, 0.55, -0.72, { rot: [-0.08, 0, 0] });
    box(g, 1.16, 0.62, 0.08, matWoodDark, 0, 0.5, -1.0);
    return g;
  };

  const makeWardrobe = (id, label, x, z, rotY, level, opts = {}) => {
    const g = new THREE.Group();
    g.position.set(x, level * FL, z);
    g.rotation.y = rotY;
    world.add(g);
    const w = opts.width || 0.98;
    const h = opts.height || 2.05;
    const d = 0.58;
    box(g, w + 0.08, 0.08, d + 0.05, matWoodDark, 0, h + 0.02, 0);
    box(g, w, 0.1, d, matWoodDark, 0, 0.08, 0);
    box(g, 0.06, h, d, matWoodDark, -w / 2 + 0.03, h / 2, 0);
    box(g, 0.06, h, d, matWoodDark, w / 2 - 0.03, h / 2, 0);
    box(g, w, h, 0.04, matWoodMid, 0, h / 2, -d / 2 + 0.02);
    // pintu sedikit terbuka sebagai celah mengintip
    for (const side of [-1, 1]) {
      const door = new THREE.Group();
      door.position.set(side * (w / 2 - 0.03), 0, d / 2);
      g.add(door);
      const dw = w / 2 - 0.04;
      box(door, dw, h - 0.12, 0.04, matDoor, -side * dw / 2, h / 2, 0);
      box(door, dw - 0.14, h * 0.42, 0.022, matWoodDark, -side * dw / 2, h * 0.68, side * -0.032);
      box(door, dw - 0.14, h * 0.24, 0.022, matWoodDark, -side * dw / 2, h * 0.28, side * -0.032);
      sphere(door, 0.03, matBrass, -side * (dw - 0.08), h * 0.52, side * -0.05, { seg: 8, castShadow: false });
      door.rotation.y = side * 0.16;
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, h / 2, d / 2 + 0.02);
    hit.userData.interactId = id;
    g.add(hit);
    hitMeshes.push(hit);
    const dirX = Math.sin(rotY);
    const dirZ = Math.cos(rotY);
    hideSpots[id] = {
      label,
      x,
      z,
      level,
      camX: x + dirX * 0.02,
      camY: level * FL + 1.52,
      camZ: z + dirZ * 0.02,
      yaw: rotY + Math.PI,
      exitX: x + dirX * 0.95,
      exitZ: z + dirZ * 0.95,
    };
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  RUANG KELUARGA: lemari persembunyian tambahan                      */
  /* ------------------------------------------------------------------ */
  makeWardrobe('hide_family', 'Lemari Ruang Keluarga', 4.66, 0.86, -Math.PI / 2, 0, { width: 0.86, height: 2.0 });
  addCollider(4.3, 5.03, 0.38, 1.34, 0);

  /* ------------------------------------------------------------------ */
  /*  KAMAR SARI (kiri depan, lantai atas)                               */
  /* ------------------------------------------------------------------ */

  makeBed(-4.15, 1.9, 0, 1, 0x6b3a3d);
  addCollider(-4.78, -3.52, 0.84, 2.98, 1);

  // Meja belajar di dinding selatan
  const desk = new THREE.Group();
  desk.position.set(-2.5, Y1, 2.7);
  world.add(desk);
  box(desk, 1.15, 0.06, 0.54, matWoodMid, 0, 0.78, 0);
  for (const [lx, lz] of [
    [-0.5, -0.2],
    [0.5, -0.2],
    [-0.5, 0.2],
    [0.5, 0.2],
  ]) {
    box(desk, 0.06, 0.76, 0.06, matWoodDark, lx, 0.38, lz);
  }
  box(desk, 0.44, 0.18, 0.44, matWoodDark, 0.28, 0.62, 0);
  addCollider(-3.1, -1.9, 2.4, 3.0, 1);
  makeChair(-2.5, 2.05, 0, 1);
  addCollider(-2.76, -2.24, 1.8, 2.3, 1);

  // Buku harian Sari
  const diary = new THREE.Group();
  diary.position.set(-2.75, Y1 + 0.82, 2.68);
  world.add(diary);
  box(diary, 0.26, 0.055, 0.34, new THREE.MeshStandardMaterial({ color: 0x6e2c2c, roughness: 0.85 }), 0, 0.02, 0, { rot: [0, 0.2, 0] });
  box(diary, 0.22, 0.04, 0.3, matPaper, 0.02, 0.035, 0.02, { rot: [0, 0.2, 0] });
  addHitbox(0.36, 0.26, 0.44, -2.75, Y1 + 0.9, 2.64, 'diary');

  // Kotak musik di meja
  const musicBox = new THREE.Group();
  musicBox.position.set(-2.15, Y1 + 0.81, 2.68);
  world.add(musicBox);
  box(musicBox, 0.38, 0.16, 0.28, matWoodDark, 0, 0.08, 0);
  box(musicBox, 0.34, 0.035, 0.25, matWoodMid, 0, 0.165, 0);
  box(musicBox, 0.3, 0.025, 0.2, new THREE.MeshStandardMaterial({ color: 0x6d1e1a, roughness: 0.7 }), 0, 0.19, 0);
  const musicLid = new THREE.Group();
  musicLid.position.set(0, 0.17, -0.14);
  musicBox.add(musicLid);
  box(musicLid, 0.38, 0.045, 0.28, matWoodDark, 0, 0, 0.14);
  cyl(musicBox, 0.02, 0.02, 0.12, 8, matBrass, 0.22, 0.1, 0, { rot: [0, 0, Math.PI / 2], castShadow: false });
  addHitbox(0.46, 0.34, 0.36, -2.15, Y1 + 0.94, 2.66, 'musicbox');
  let musicLidTarget = 0;

  // Lemari persembunyian kamar Sari (dinding barat)
  makeWardrobe('hide_sari', 'Lemari Kamar Sari', -4.68, 0.42, Math.PI / 2, 1, { width: 0.86, height: 2.02 });
  addCollider(-5.03, -4.32, 0.02, 0.86, 1);

  // Karpet kecil
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ map: texRug, roughness: 1, color: 0xb59d96 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-2.45, Y1 + 0.008, 1.25);
  rug.receiveShadow = true;
  world.add(rug);

  /* ------------------------------------------------------------------ */
  /*  KAMAR ORANG TUA (kanan depan, lantai atas)                         */
  /* ------------------------------------------------------------------ */

  makeBed(4.15, 1.75, 0, 1, 0x4a3a2e);
  addCollider(3.52, 4.78, 0.68, 2.82, 1);

  // Meja rias di dinding timur
  const vanity = new THREE.Group();
  vanity.position.set(4.66, Y1, 0.3);
  world.add(vanity);
  box(vanity, 0.5, 0.06, 0.9, matWoodMid, 0, 0.78, 0);
  box(vanity, 0.44, 0.74, 0.84, matWoodDark, 0.02, 0.39, 0);
  box(vanity, 0.03, 0.2, 0.26, matBrass, -0.25, 0.58, -0.2);
  box(vanity, 0.03, 0.2, 0.26, matBrass, -0.25, 0.58, 0.2);
  box(vanity, 0.36, 0.56, 0.03, matDarkGlass, -0.2, 1.25, 0);
  // foto kecil & sisir
  box(vanity, 0.2, 0.26, 0.03, matWoodDark, 0.05, 0.95, -0.18, { rot: [0, 0.4, 0] });
  addCollider(4.28, 5.0, -0.18, 0.78, 1);

  // Kalender di dinding barat kamar orang tua
  const calendarGroup = new THREE.Group();
  calendarGroup.position.set(1.64, Y1 + 1.68, 2.5);
  calendarGroup.rotation.y = Math.PI / 2;
  world.add(calendarGroup);
  box(calendarGroup, 0.76, 0.96, 0.025, matWoodDark, 0, 0, 0);
  const calendarPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.88),
    new THREE.MeshStandardMaterial({ map: texCalendar, roughness: 0.95, color: 0xe2d6bd, emissive: 0x2a2317, emissiveIntensity: 0.25 })
  );
  calendarPlane.position.set(0, 0, 0.018);
  calendarGroup.add(calendarPlane);
  sphere(calendarGroup, 0.024, new THREE.MeshStandardMaterial({ color: 0x8a1410, roughness: 0.5 }), 0, 0.45, 0.04, { castShadow: false, seg: 8 });
  addHitbox(0.2, 1.0, 0.92, 1.7, Y1 + 1.68, 2.5, 'calendar');

  // Lemari persembunyian kamar orang tua (dinding utara)
  makeWardrobe('hide_parents', 'Lemari Kamar Orang Tua', 2.95, 0.02, 0, 1, { width: 1.02, height: 2.08 });
  addCollider(2.38, 3.52, -0.3, 0.36, 1);

  /* ------------------------------------------------------------------ */
  /*  KAMAR MANDI (kiri belakang, lantai atas)                           */
  /* ------------------------------------------------------------------ */

  // bak mandi
  const tub = new THREE.Group();
  tub.position.set(-4.2, Y1, -2.35);
  world.add(tub);
  box(tub, 1.25, 0.58, 0.72, matPorcelain, 0, 0.29, 0);
  box(tub, 1.08, 0.04, 0.55, new THREE.MeshStandardMaterial({ color: 0x17262a, roughness: 0.2, metalness: 0.3 }), 0, 0.55, 0);
  box(tub, 1.1, 0.45, 0.06, matPorcelain, 0, 0.8, -0.33);
  cyl(tub, 0.025, 0.025, 0.35, 8, matBrass, -0.5, 0.7, -0.33, { castShadow: false });
  addCollider(-4.85, -3.55, -2.74, -1.96, 1);
  addHitbox(1.1, 0.5, 0.4, -4.2, Y1 + 0.6, -2.3, 'tub');

  // wastafel & cermin
  const sink = new THREE.Group();
  sink.position.set(-2.1, Y1, -2.72);
  world.add(sink);
  box(sink, 0.62, 0.12, 0.44, matPorcelain, 0, 0.82, 0);
  cyl(sink, 0.14, 0.11, 0.1, 14, matPorcelain, 0, 0.72, 0.02, { castShadow: false });
  cyl(sink, 0.02, 0.02, 0.22, 8, matBrass, 0, 0.96, -0.16, { castShadow: false });
  box(sink, 0.56, 0.78, 0.035, matWoodDark, 0, 1.58, -0.22);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), new THREE.MeshStandardMaterial({ color: 0x8fa4a8, roughness: 0.12, metalness: 0.85 }));
  mirror.position.set(0, 1.58, -0.198);
  sink.add(mirror);
  addCollider(-2.42, -1.78, -2.99, -2.48, 1);
  addHitbox(0.66, 0.9, 0.2, -2.1, Y1 + 1.45, -2.86, 'mirror');

  // ember & tumpukan kain
  cyl(world, 0.19, 0.15, 0.32, 14, matSteel, -3.95, Y1 + 0.16, -0.9);
  addCollider(-4.18, -3.72, -1.12, -0.68, 1);

  /* ------------------------------------------------------------------ */
  /*  RUANG KOSONG (kanan belakang, lantai atas)                         */
  /* ------------------------------------------------------------------ */

  // peti & tumpukan kardus
  box(world, 0.95, 0.62, 0.62, matWoodDark, 4.35, Y1 + 0.31, -2.5);
  box(world, 0.95, 0.3, 0.62, matWoodMid, 2.6, Y1 + 0.15, -2.55);
  box(world, 0.8, 0.5, 0.56, matWoven, 2.7, Y1 + 0.55, -2.52);
  addCollider(3.84, 4.86, -2.84, -2.16, 1);
  addCollider(2.16, 3.12, -2.86, -2.22, 1);

  // ayunan bayi tua
  const crib = new THREE.Group();
  crib.position.set(3.95, Y1, -1.25);
  world.add(crib);
  for (const sx of [-0.42, 0.42]) {
    box(crib, 0.06, 1.0, 0.06, matWoodDark, sx, 0.5, -0.52);
    box(crib, 0.06, 1.0, 0.06, matWoodDark, sx, 0.5, 0.52);
    box(crib, 0.07, 0.07, 1.15, matWoodDark, sx, 1.0, 0);
    box(crib, 0.07, 0.07, 1.15, matWoodDark, sx, 0.3, 0);
    for (let i = 0; i < 6; i++) box(crib, 0.035, 0.7, 0.035, matWoodMid, sx, 0.65, -0.45 + i * 0.18);
  }
  box(crib, 0.88, 0.04, 1.08, matLinen, 0, 0.33, 0);
  // kain putih tergantung
  box(crib, 0.82, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0xcfc7b6, roughness: 1, side: THREE.DoubleSide }), 0, 0.68, 0.54, { rot: [0.08, 0, 0], castShadow: false });
  addCollider(3.45, 4.45, -1.86, -0.64, 1);
  addHitbox(0.94, 1.0, 1.2, 3.95, Y1 + 0.6, -1.25, 'crib');
  // Collider pintu kamar ini dibuat lebih sempit oleh peti, jadi jaga jalur masuk tetap lega.

  /* ------------------------------------------------------------------ */
  /*  DEBU, ASAP, DAN EFEK KECIL                                         */
  /* ------------------------------------------------------------------ */

  const dustCount = 220;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBase = [];
  for (let i = 0; i < dustCount; i++) {
    const x = -4.8 + Math.random() * 9.6;
    const y = 0.3 + Math.random() * 5.4;
    const z = -2.9 + Math.random() * 5.8;
    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
    dustBase.push({ x, y, z, ph: Math.random() * Math.PI * 2, sp: 0.2 + Math.random() * 0.4 });
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.032,
    map: texSoft,
    color: 0xffe2bc,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  world.add(dust);

  /* ------------------------------------------------------------------ */
  /*  Status animasi                                                     */
  /* ------------------------------------------------------------------ */

  let doorTarget = 0;
  let cabinetTargetL = 0;
  let cabinetTargetR = 0;
  let photoTiltTarget = 0;
  let tvAccumulator = 0;
  let tvGlitch = 0;
  let fuseDrawerTarget = 0;
  let fuseLeverTarget = 0.9;
  let parentsDoorTarget = 0;
  const fusePickupHome = { x: fusePickup.position.x, y: fusePickup.position.y, visible: true };

  function drawTV(t, glitch) {
    const d = tvImg.data;
    const w = 160;
    const h = 120;
    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
      const v = Math.random() * 255;
      const dim = glitch ? 1 : 0.7;
      d[p] = v * 0.82 * dim;
      d[p + 1] = v * 0.9 * dim;
      d[p + 2] = v * 1.0 * dim;
      d[p + 3] = 255;
    }
    tvImg.data.set(d);
    tvCtx.putImageData(tvImg, 0, 0);
    const bandY = (t * 70) % 150 - 15;
    tvCtx.fillStyle = 'rgba(10,14,20,0.5)';
    tvCtx.fillRect(0, bandY, w, 14);
    tvCtx.fillStyle = 'rgba(220,235,255,0.18)';
    tvCtx.fillRect(0, bandY + 14, w, 3);
    if (glitch) {
      const face = texGhostFace.image;
      tvCtx.globalAlpha = 0.55;
      tvCtx.drawImage(face, 30 + Math.sin(t * 11) * 6, 8, 100, 112);
      tvCtx.globalAlpha = 1;
    }
    tvCtx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < h; y += 3) tvCtx.fillRect(0, y, w, 1);
    tvTex.needsUpdate = true;
  }
  drawTV(0.4, false);

  /* ------------------------------------------------------------------ */
  /*  API dunia                                                          */
  /* ------------------------------------------------------------------ */

  const api = {
    world,
    hitMeshes,
    colliders,
    FL,
    STAIR,
    doorPivot,
    doorCollider,
    parentsDoorPivot,
    parentsDoorCollider,
    keypadPlane,
    keypadLedMat,
    photoSwing,
    photoGroup,
    calendarGroup,
    calendarPlane,
    cabinet,
    cabinetLeft,
    cabinetRight,
    cabinetLight,
    flashlightPickup,
    noteMesh,
    clockPendulum,
    fuseDrawer,
    fusePickup,
    fuseLever,
    fuseLedMat,
    fuseBox,
    hideSpots,
    tvScreen,
    tvLight,
    tvTex,
    porchLight,
    porchFill,
    porchLanternMat,
    rainMatrix: rainMat,
    dust,
    lights: {
      hemi,
      foyer: lampFoyer.light,
      kitchen: lampKitchen.light,
      stair: lampStair.light,
      sari: lampSari.light,
      parents: lampParents.light,
      tv: tvLight,
      window: coolWindowLight,
      cabinet: cabinetLight,
      porch: porchLight,
      porchFill,
    },
    base: {
      foyer: lampFoyer.base,
      kitchen: lampKitchen.base,
      stair: lampStair.base,
      sari: lampSari.base,
      parents: lampParents.base,
      tv: 2.2,
      window: 22,
      cabinet: 3.0,
      porch: 26,
      porchFill: 8,
    },
    lampMats,
    openCabinet() {
      cabinetTargetL = -1.92;
      cabinetTargetR = 1.92;
    },
    openDoor() {
      doorTarget = 1.92;
    },
    tiltPhoto() {
      photoTiltTarget = 0.21;
    },
    hideFlashlight() {
      flashlightPickup.visible = false;
    },
    openFuseDrawer() {
      fuseDrawerTarget = 0.28;
    },
    takeFuse() {
      fusePickup.visible = false;
    },
    installFuse() {
      fuseLeverTarget = -0.9;
    },
    unlockParentsDoor() {
      parentsDoorTarget = 1.72;
    },
    openMusicBox() {
      musicLidTarget = -1.15;
    },
    triggerTvGlitch(seconds = 1.2) {
      tvGlitch = Math.max(tvGlitch, seconds);
    },
    update(dt, t) {
      doorPivot.rotation.y += (doorTarget - doorPivot.rotation.y) * Math.min(1, dt * 2.2);
      cabinetLeft.rotation.y += (cabinetTargetL - cabinetLeft.rotation.y) * Math.min(1, dt * 2.8);
      cabinetRight.rotation.y += (cabinetTargetR - cabinetRight.rotation.y) * Math.min(1, dt * 2.8);
      photoSwing.rotation.z += (photoTiltTarget - photoSwing.rotation.z) * Math.min(1, dt * 4.5);
      musicLid.rotation.x += (musicLidTarget - musicLid.rotation.x) * Math.min(1, dt * 4);
      fuseDrawer.position.x += (-4.36 + fuseDrawerTarget - fuseDrawer.position.x) * Math.min(1, dt * 6);
      fuseLever.rotation.z += (fuseLeverTarget - fuseLever.rotation.z) * Math.min(1, dt * 5);
      parentsDoorPivot.rotation.y += (parentsDoorTarget - parentsDoorPivot.rotation.y) * Math.min(1, dt * 3);
      lampFoyer.group.rotation.z = Math.sin(t * 0.8) * 0.014;
      lampFoyer.group.rotation.x = Math.cos(t * 0.62) * 0.009;
      lampStair.group.rotation.z = Math.sin(t * 0.7 + 1) * 0.012;
      texRain.offset.y -= dt * 1.5;
      texRain.offset.x = Math.sin(t * 0.3) * 0.01;
      clockPendulum.rotation.z = Math.sin(t * 3.6) * 0.16;
      const pos = dust.geometry.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        const b = dustBase[i];
        pos.array[i * 3] = b.x + Math.sin(t * 0.17 * b.sp * 2 + b.ph) * 0.28;
        pos.array[i * 3 + 1] = b.y + Math.sin(t * 0.23 * b.sp * 2 + b.ph * 1.7) * 0.22;
        pos.array[i * 3 + 2] = b.z + Math.cos(t * 0.13 * b.sp * 2 + b.ph) * 0.22;
      }
      pos.needsUpdate = true;
      tvAccumulator += dt;
      tvGlitch = Math.max(0, tvGlitch - dt);
      if (tvAccumulator >= 0.075) {
        tvAccumulator = 0;
        drawTV(t, tvGlitch > 0);
      }
    },
  };

  void fusePickupHome;
  return api;
}
