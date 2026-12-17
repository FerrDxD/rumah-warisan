/**
 * Navigasi Kuntilanak: graf titik antar ruang & tangga, pathfinding (BFS),
 * dan pemeriksaan garis pandang (line-of-sight) terhadap penghalang di dunia.
 *
 * Dipanggil sekali saat dunia dibangun; `buildNavGraph()` dipanggil ulang
 * ketika collider berubah (mis. pintu kamar orang tua terbuka).
 */
export function createNav(world, { STAIR, FL }) {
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

  return {
    navNodes,
    navByName,
    getNavGraph: () => navGraph,
    buildNavGraph,
    hideNodeFor,
    nearestNode,
    findPath,
    hasLOS,
  };
}