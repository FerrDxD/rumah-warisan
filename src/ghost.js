import * as THREE from 'three';

/**
 * Kuntilanak low-poly yang dibuat dari geometri dasar.
 * Wajah menghadap ke sumbu +Z lokal.
 */
export function createGhost(faceTex, dressTex) {
  const ghost = new THREE.Group();
  ghost.name = 'Kuntilanak';

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc2ced2,
    roughness: 0.93,
    metalness: 0,
    emissive: 0x3a4a55,
    emissiveIntensity: 0.8,
  });
  // rambut memakai material tanpa pencahayaan agar selalu tampak hitam pekat
  const hairMat = new THREE.MeshBasicMaterial({ color: 0x030304 });

  /* ---------- gaun putih panjang ---------- */
  const profile = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.33, 0.1),
    new THREE.Vector2(0.26, 0.38),
    new THREE.Vector2(0.215, 0.8),
    new THREE.Vector2(0.185, 1.12),
    new THREE.Vector2(0.17, 1.3),
    new THREE.Vector2(0.245, 1.44),
    new THREE.Vector2(0.13, 1.55),
    new THREE.Vector2(0.07, 1.62),
  ];
  const dressMat = new THREE.MeshStandardMaterial({
    map: dressTex,
    color: 0xb4babe,
    roughness: 0.96,
    metalness: 0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
    emissive: 0x27343d,
    emissiveIntensity: 0.65,
  });
  const dress = new THREE.Mesh(new THREE.LatheGeometry(profile, 26), dressMat);
  ghost.add(dress);

  /* ---------- robekan kain di ujung gaun ---------- */
  const ragMat = new THREE.MeshStandardMaterial({
    color: 0x666a6c,
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    emissive: 0x141b20,
    emissiveIntensity: 0.5,
  });
  const ragGeo = new THREE.PlaneGeometry(0.11, 0.46);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + (i % 3) * 0.08;
    const rag = new THREE.Mesh(ragGeo, ragMat);
    rag.position.set(Math.sin(a) * 0.33, 0.1 + (i % 4) * 0.025, Math.cos(a) * 0.33);
    rag.rotation.y = a;
    rag.rotation.x = 0.08;
    rag.rotation.z = Math.sin(i * 2.3) * 0.16;
    rag.scale.y = 0.7 + (i % 5) * 0.11;
    ghost.add(rag);
  }

  /* ---------- lengan panjang ---------- */
  const makeArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.215, 1.43, 0.015);
    arm.rotation.z = -side * 0.12;
    arm.rotation.x = -0.16;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.5, 4, 8), skinMat);
    upper.position.y = -0.29;
    arm.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), skinMat);
    hand.scale.set(0.8, 1.7, 0.5);
    hand.position.set(0, -0.66, 0.025);
    arm.add(hand);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.13, 2, 5), skinMat);
      finger.position.set((f - 1.5) * 0.022, -0.78, 0.025);
      finger.rotation.z = (f - 1.5) * 0.05;
      arm.add(finger);
    }
    ghost.add(arm);
    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  /* ---------- kepala ---------- */
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  head.scale.setScalar(1.06);
  ghost.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 22, 18), skinMat);
  skull.scale.set(0.94, 1.16, 0.9);
  head.add(skull);

  // wajah menatap ke depan, sedikit di depan tengkorak
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.29, 0.365),
    new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      color: 0xc4cbc0,
    })
  );
  face.position.set(0, -0.012, 0.186);
  face.renderOrder = 2;
  head.add(face);

  /* ---------- rambut hitam panjang ---------- */
  // rambut belakang yang menjuntai sampai pinggang
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 14), hairMat);
  backHair.scale.set(1.0, 2.3, 0.82);
  backHair.position.set(0, -0.28, -0.085);
  head.add(backHair);

  // rambut atas (hanya menutup ubun-ubun, tidak menutupi wajah)
  const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.212, 18, 14), hairMat);
  topHair.scale.set(1.03, 0.86, 1.0);
  topHair.position.set(0, 0.075, -0.06);
  head.add(topHair);

  // Ujung atas helai ditanam ke dalam rambut atas, ujung bawah menjuntai ke luar.
  const makeStrand = (x, z, len, topR, botR, topY, rz, tiltX = 0) => {
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, len, 6, 1, false), hairMat);
    strand.position.set(x, topY - len / 2, z);
    strand.rotation.z = rz;
    strand.rotation.x = tiltX;
    head.add(strand);
  };

  // tirai rambut di kedua sisi wajah
  for (const side of [-1, 1]) {
    makeStrand(side * 0.2, 0.015, 0.86, 0.036, 0.004, 0.045, side * 0.08, -0.1);
    makeStrand(side * 0.22, 0.07, 0.72, 0.032, 0.004, 0.045, side * 0.13, -0.18);
    makeStrand(side * 0.165, 0.12, 0.62, 0.027, 0.003, 0.055, side * 0.035, -0.16);
    makeStrand(side * 0.245, -0.025, 1.02, 0.04, 0.004, 0.04, side * 0.17, 0.02);
    makeStrand(side * 0.12, 0.14, 0.5, 0.021, 0.003, 0.06, side * 0.02, -0.2);
    makeStrand(side * 0.06, 0.15, 0.32, 0.015, 0.002, 0.075, side * 0.01, -0.18);
  }
  // helai tipis yang menutupi sebagian dahi dan satu mata
  makeStrand(-0.035, 0.186, 0.36, 0.014, 0.002, 0.095, 0.04, -0.05);
  makeStrand(0.075, 0.18, 0.24, 0.011, 0.002, 0.105, -0.06, -0.05);
  makeStrand(-0.1, 0.18, 0.44, 0.016, 0.002, 0.08, 0.05, -0.08);

  /* ---------- cahaya dingin tipis di depan tubuh ---------- */
  const bodyGlow = new THREE.PointLight(0x86abdb, 0.55, 2.8, 2);
  bodyGlow.position.set(0, 1.25, 0.85);
  ghost.add(bodyGlow);

  const eyeGlow = new THREE.PointLight(0xff2a18, 0.18, 1.5, 2);
  eyeGlow.position.set(0, 1.72, 0.65);
  ghost.add(eyeGlow);

  ghost.visible = false;
  ghost.userData = { head, armL, armR, dress, face, bodyGlow, eyeGlow };
  return ghost;
}
