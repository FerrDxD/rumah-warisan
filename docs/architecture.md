# Architecture: Rumah Warisan — V1

| | |
|---|---|
| **Status** | Draft V1 — mengikuti `docs/PRD.md` |
| **Tanggal** | 16 Desember 2026 |
| **Lingkup** | Arsitektur produk yang **sudah ada** (brownfield), ditulis agar pekerjaan perbaikan/optimisasi punya peta yang jelas |

---

## 1. Gambaran Umum

Rumah Warisan adalah game escape-horror 3D first-person yang berjalan **100% di browser**, tanpa backend, tanpa file aset eksternal:

- **Semua geometri** dibangun secara prosedural dengan primitif three.js (`Box`, `Cylinder`, `Sphere`, `Lathe`, `Plane`, `Points`).
- **Semua tekstur** digambar runtime ke elemen `<canvas>` lalu dibungkus `THREE.CanvasTexture` (`src/textures.js`).
- **Semua suara** disintesis runtime dengan Web Audio API (`src/audio.js`) — tidak ada file audio di repo.

Konsekuensi arsitektur: repo kecil, tidak ada pipeline aset, tetapi **beban runtime ada di CPU/GPU browser** (pembangunan scene + rendering). Inilah akar dari masalah performa yang didokumentasikan di `docs/PRD.md` (NFR-1).

---

## 2. Framework & Stack

| Lapisan | Pilihan | Versi | Alasan |
|---|---|---|---|
| Bahasa | Vanilla JavaScript (ES modules) | ES2020 target | Tanpa framework; game loop + DOM langsung |
| Build tool | **Vite** | 6.0.3 | Dev server cepat, build rollup-based, konfig minimal |
| 3D engine | **three.js** | 0.170.0 | WebGLRenderer; scene graph, PCFSoftShadowMap, ACES tone mapping |
| Audio | Web Audio API (native browser) | — | Sintesis SFX & ambience tanpa aset |
| Tekstur | Canvas 2D API (native) | — | Semua tekstur prosedural |
| UI (DOM) | HTML + CSS polos | — | HUD, modal, overlay di atas canvas |
| Hosting | Cloudflare Worker (static SPA) | — | Bundle statis + `env.ASSETS.fetch` (lihat `freebuff-sites-build/`) |

**Yang TIDAK dipakai (sengaja):** TypeScript, framework UI (React/Vue), state management library, CSS framework, router, testing framework, backend, database, file aset eksternal (gambar/audio/model).

---

## 3. Struktur Repo

```
warisan/
├─ index.html               # Seluruh layar UI: start, HUD, modal, jeda, menang
├─ vite.confing.js          # Konfig Vite (nama file sengaja typo "confing" — jangan direname tanpa alasan)
├─ package.json             # Manifest + scripts
├─ package-lock.json        # Lockfile (WAJIB di-commit)
├─ .gitignore
├─ docs/
│  ├─ PRD.md                # Product requirements (NFR-1 performa, dll.)
│  └─ architecture.md       # Dokumen ini
├─ src/
│  ├─ main.js               # Inti permainan (~2.841 baris):
│  │                        #   state machine, input, interaksi, teka-teki, AI hantu (glue), render loop
│  ├─ world.js              # Pembangun rumah (~1.358 baris):
│  │                        #   dinding/ruang/furnitur/collider/lampu + API animasi (pintu, lemari, TV…)
│  ├─ ghost.js              # Fabrik mesh Kuntilanak (gaun, rambut, lengan, wajah, cahaya)
│  ├─ textures.js           # Semua tekstur kanvas prosedural (lantai, dinding, kayu, foto, wajah hantu…)
│  ├─ audio.js              # Sintesis suara: ambience, langkah, detak jam, bisikan, dentangan, heartbeat
│  └─ style.css             # Styling UI + efek vignette/grain/flash
├─ freebuff-sites-build/    # ARTEFAK GENERATE untuk deploy Cloudflare Worker (SPA)
│  ├─ worker.js             # Entry: `env.ASSETS.fetch(request)`
│  ├─ manifest.json         # Manifest Cloudflare (spa: true)
│  ├─ assets/               # Hasil build statis (index.html, css, js ber-hash)
│  └─ build.log             # Log build terakhir
└─ node_modules/            # TIDAK di-commit (lihat .gitignore)
```

Aturan praktis: **kode baru sebanyak mungkin di modul `src/`**; `index.html` hanya untuk struktur UI, bukan logika. `freebuff-sites-build/` jangan diedit manual — itu output tooling.

---

## 4. Package Manager

**npm** (dipakai sejak awal; `package-lock.json` jadi sumber versi terpin).

```bash
npm install          # install semua dependensi (butuh internet, sekali saja)
npm run dev          # dev server → http://localhost:3000  (host 0.0.0.0)
npm run build        # build produksi → dist/
npm run preview      # preview build → http://localhost:4173
```

Requirement lingkungan: **Node.js ≥ 20** (dev environment saat ini: Node v24.22.1, npm 12.2.2; Vite 6 mendukung Node 18+/20+/22+).

Aturan: **jangan** commit `node_modules/`; kalau menambah dependensi, commit juga `package-lock.json` yang ter-update.

---

## 5. Dependensi

### Runtime (`dependencies`) — satu-satunya
| Paket | Versi | Dipakai untuk |
|---|---|---|
| `three` | 0.170.0 | Seluruh rendering 3D (WebGLRenderer, geometri, material, lampu, shadow) |

### Dev (`devDependencies`)
| Paket | Versi | Dipakai untuk |
|---|---|---|
| `vite` | 6.0.3 | Dev server + build produksi |

### Transitive (diinstal otomatis oleh npm, tidak dideklarasikan manual)
`esbuild` (+ `@esbuild/win32-x64`), `rollup` (+ `@rollup/rollup-win32-x64-msvc` / `-gnu`), `postcss`, `nanoid`, `picocolors`, `source-map-js`, `@types/estree`.

### Yang harus di-install untuk mulai
```bash
git clone <repo-url>
cd rumah-warisan
npm install
npm run dev
```
Tidak ada dependensi lain yang wajib (tidak ada native add-on selain binary platform esbuild/rollup yang npm ambil otomatis).

---

## 6. Struktur Data & "Database"

### Status saat ini: TIDAK ADA DATABASE
Game ini **client-only**:

- **Tidak ada backend, API, atau database** — tidak ada server, tidak ada persistensi.
- Semua state permainan hidup di memori (`main.js`: objek `game`, `player`, `hunt`, `scare`, `navNodes`).
- **Tidak ada save/checkpoint.** "ULANGI DARI AWAL" = `window.location.reload()`. Menutup tab = kehilangan progres.
- Kartu/statistik hantu (`navNodes`, `navGraph`) dibangun saat runtime dari data hardcoded di `main.js`.

### Skema masa depan (V2, **belum diimplementasikan** — hanya usulan)
Kalau nanti butuh save atau leaderboard, opsi paling ringan tanpa membangun backend:

```sql
-- Opsi A: Cloudflare D1 (SQL, sisi Worker) — usulan
CREATE TABLE player_progress (
  player_id     TEXT PRIMARY KEY,        -- id anonim dari localStorage
  level         INTEGER NOT NULL DEFAULT 0,
  inventory     TEXT NOT NULL DEFAULT '[]',  -- JSON array id item
  flags         TEXT NOT NULL DEFAULT '{}',  -- JSON: { hasKey, powerOn, readDiary, ... }
  elapsed       REAL NOT NULL DEFAULT 0,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE leaderboard (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id     TEXT NOT NULL,
  time_seconds  INTEGER NOT NULL,        -- waktu menyelesaikan
  wrong_attempts INTEGER NOT NULL DEFAULT 0,
  caught        INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);
```
Alternatif tanpa server: `localStorage` untuk save-single-player saja. Keputusan final ada di PRD (Backlog V2) — **jangan implementasikan sebelum spec delta disetujui.**

---

## 7. Alur (Flowchart)

Diagram memakai Mermaid — GitHub merender otomatis saat file ini dilihat di repo.

### 7.1 State machine permainan

```mermaid
stateDiagram-v2
    [*] --> menu
    menu --> paused : klik "MASUK KE RUMAH"
    paused --> playing : pointer lock didapat / resume
    playing --> paused : Esc / pointer unlock / blur
    playing --> modal : buka keypad / kotak musik / bacaan
    modal --> paused : tutup modal
    playing --> cutscene : tertangkap / pintu terbuka (finale)
    cutscene --> playing : adegan selesai
    cutscene --> won : adegan selesai (alternatif menang)
    playing --> won : lari keluar (player.z > 6.3 setelah pintu terbuka)
    won --> menu : "MAIN LAGI" (reload)
```

### 7.2 Render loop utama (satu frame)

```mermaid
flowchart TD
    A[requestAnimationFrame frame] --> B["dt = clamp(now - lastFrame, maks 0.05s)"]
    B --> C{state == playing atau cutscene?}
    C -- ya --> D["game.elapsed += dt; jalankan timer (after)"]
    C -- tidak --> E
    D --> E["updateCameraFocus / updatePlayer / applyCamera"]
    E --> F["updateScareGhost / updateHunt (AI)"]
    F --> G["updateInteraction (raycast center screen)"]
    G --> H["world.update: pintu, lemari, TV static, debu, lampu"]
    H --> I["updateLights (flicker/blackout) + updateAmbient (guruh, detak jam)"]
    I --> J["renderer.render(scene, camera)"]
    J --> A
```

### 7.3 Rantai teka-teki (urutan paksa)

```mermaid
flowchart LR
    S[Mulai di foyer] --> P1[Foto keluarga<br/>→ Kunci Lemari]
    P1 --> P2[Lemari kayu<br/>→ Senter + Catatan Ibu]
    P2 --> P3[Laci dapur<br/>→ Sekring]
    P3 --> P4[Kotak sekring gudang<br/>→ Listrik menyala]
    P4 --> P5[Buku harian Sari<br/>→ 91 + nada 3-1-4-2]
    P5 --> P6[Kotak musik<br/>→ Kunci kamar orang tua]
    P6 --> P7[Kalender<br/>→ 98]
    P7 --> P8[Keypad pintu depan<br/>kode 9198]
    P8 --> F[Cutscene finale<br/>LARI keluar] --> W[MENANG]
```

### 7.4 AI Kuntilanak

```mermaid
stateDiagram-v2
    [*] --> rest : tertangkap / reset
    rest --> patrol : habis waktu istirahat
    patrol --> investigate : mendengar langkah/interaksi bising
    patrol --> chase : melihat pemain
    investigate --> patrol : target diperiksa / timeout
    investigate --> chase : melihat pemain
    chase --> search : kehilangan pandangan 1.3–2.1s
    chase --> patrol : (lewat search)
    search --> patrol : tempat sembunyi diperiksa / timeout
    chase --> rest : pemain tertangkap (cutscene)
```

Detail perilaku (jarak pandang 6.2 m / 8.2 m dengan senter, radius suara lari 6.2 m, 4 titik persembunyian, `hasLOS` terhadap penghalang pandang) didokumentasikan di `docs/PRD.md` Bagian 6.

---

## 8. Arsitektur Modul & Aliran Data

```
textures.js ──(CanvasTexture)──► world.js ──(scene graph)──► three.js renderer
                                    ▲                              ▲
ghost.js ──(mesh Kuntilanak)────────┤                              │
audio.js ──(Web Audio nodes)────────┼── main.js (game loop) ───────┘
                                    │
index.html (DOM: HUD, modal, overlay)◄── main.js (query + class toggle)
```

- **`world.js`** dieksekusi sekali saat start (`buildWorld`), mengembalikan API: `hitMeshes` (raycast), `colliders` (fisika + penglihatan), `hideSpots`, `lights`/`base` (intensitas dasar), `lampMats`, dan `update(dt, t)` untuk animasi.
- **`main.js`** memegang state machine dan memanggil `world.update()` + `renderer.render()` setiap frame; input (keyboard/mouse/touch) hanya mengubah flag/state, tidak langsung menyentuh three.js.
- **`audio.js`** instance tunggal (`AudioManager`), di-`init()` setelah gesture pengguna; semua trigger suara pemanggilan fungsi atomik (`playFootstep`, `playWhisper`, …).
- **`ghost.js`** murni fabrik mesh; logika AI-nya tinggal di `main.js` (`updateHunt`) dan membaca data navigasi dari graf titik (`navNodes`/`navGraph`).

---

## 9. Deployment

- `npm run build` → `dist/` (static SPA, `base: './'`).
- `freebuff-sites-build/` adalah artefak bundle statis + `worker.js` (entry Cloudflare Worker) yang melayani aset SPA — pipeline deploy dijalankan di luar repo ini.
- Bundle terakhir (lihat `freebuff-sites-build/build.log`): `index.html` 8,7 KB · CSS 19,1 KB · **JS 591,7 KB (gzip 155,6 KB)** — angka ini jadi baseline untuk NFR-1.

---

## 10. Catatan Performa (rangkuman, detail di PRD)

Titik-titik berat yang sudah teridentifikasi dari kode (perlu profiling untuk konfirmasi): ±13 lampu aktif forward-rendered, 2 point-light shadow 512², ratusan draw call tanpa merging, duplikasi tekstur via `texWall.clone()`, `MeshStandardMaterial` untuk semua objek, TV static CPU per-frame, dan tidak ada auto-quality (hanya `?lite=1` manual). Rencana perbaikannya akan dibuat sebagai **Spec Delta** tersendiri setelah PRD disetujui.

---

*Dokumen ini mengikuti `docs/PRD.md`. Kalau keduanya bertentangan, PRD menang soal apa yang dibangun; dokumen ini menang soal bagaimana sistem tersusun.*