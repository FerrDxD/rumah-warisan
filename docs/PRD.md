# PRD: Rumah Warisan — V1

| | |
|---|---|
| **Status** | Draft — menunggu persetujuan |
| **Versi** | 1.0 (menggambarkan produk yang sudah ada) |
| **Tanggal** | 16 Desember 2026 |
| **Pemilik** | Hype GLK |
| **Jenis dokumen** | Product Requirements Document (brownfield — diturunkan dari kode yang sudah jalan) |

---

## 1. Ringkasan

**Rumah Warisan** adalah game escape-horror 3D orang pertama (first-person) bertema Indonesia, berlangsung di rumah tipe 60 dua lantai. Pemain kembali ke rumah masa kecilnya, menyusuri tujuh ruang, memecahkan rangkaian teka-teki, bersembunyi dari Kuntilanak, dan lari keluar saat pintu depan terbuka.

- **Platform:** browser (desktop + mobile via kontrol sentuh), tidak ada instalasi.
- **Runtime:** Vanilla JavaScript (ES modules) + three.js 0.170.0, di-build dengan Vite 6.
- **Aset:** 100% prosedural — semua tekstur digambar via canvas, semua suara disintesis via Web Audio API. Tidak ada file aset eksternal.

**Masalah utama yang memicu dokumen ini:** game terasa **sangat berat saat dijalankan di browser** pada perangkat pengguna. PRD ini memformalkan masalah tersebut menjadi persyaratan non-fungsional yang terukur (Bagian 7) agar pekerjaan optimisasi memiliki target yang objektif.

---

## 2. Latar Belakang & Tujuan

### Latar belakang
Game sudah selesai dibangun secara fungsional: rangkaian teka-teki, AI hantu, audio, kontrol sentuh, dan alur menang semua ada. Namun pengalaman bermain terganggu oleh performa rendering yang rendah di browser.

### Tujuan V1
1. **Permainan dapat diselesaikan akhir-ke-akhir** (start → 7 petunjuk → kode → lari → menang) tanpa bug blocking — *sudah tercapai, harus dipertahankan*.
2. **Performansi layak** di perangkat target — *belum tercapai; lihat NFR-1*.
3. **Dokumen spesifikasi ada** sebagai sumber kebenaran bersama sebelum optimifikasi dan fitur baru — *dokumen ini*.

### Non-tujuan (eksplisit)
- Bukan tujuan V1: multiplayer, leaderboard, save/checkpoint antar-sesi, aset grafis eksternal, engine swap (mis. ke Unity/Godot/WebGPU).

---

## 3. Pengguna & Persona

| Persona | Perangkat | Kebutuhan |
|---|---|---|
| **Pemain desktop utama** | Laptop/PC, Chrome/Edge/Firefox, keyboard + mouse | 60 fps stabil, kontrol pointer-lock yang responsif, suaana menyeramkan dengan headphone |
| **Pemain mobile/tablet** | Android/iOS, sentuh | Kontrol joystick + tombol aksi, fps playable, tidak overheat |
| **Pemain perangkat lemah** | Laptop entry-level / iGPU lemah | Mode ringan (`?lite=1` atau auto-detect) tetap bisa menyelesaikan game |
| **Pengembang (kamu)** | Dev machine | Build cepat, iterasi mudah, regresi terdeteksi otomatis |

---

## 4. Ruang Lingkup (Scope)

### Dalam lingkup V1 (sudah ada)
- Rumah tipe 60 dua lantai: foyer, ruang keluarga, dapur, gudang, kamar Sari, kamar orang tua, kamar mandi, ruang kosong, tangga, teras.
- Rangkaian 7 petunjuk + 2 kunci (angka & kotak musik) hingga jalan keluar.
- AI Kuntilanak: patroli, investigasi suara, pengejaran, pencarian, istirahat; 4 tempat persembunyian; jumpscare & cutscene.
- HUD: objektif, inventaris, status senter, prompt interaksi, subtitle, toast.
- Audio prosedural: ambience hujan/guruh, langkah, detak jam, bisikan, dentangan, heartbeat.
- Kontrol: keyboard+mouse (pointer lock + fallback drag), dan touch (joystick, geser-layar, tombol AKSI/SENTER/LARI).
- Mode ringan `?lite=1` (pixel ratio turun, shadow mati).
- Layar: start, jeda, menang (statistik), modal bacaan, keypad, kotak musik.

### Di luar lingkup V1 (Backlog V2 — dicatat, tidak hilang)
- **Inisiatif optimisasi performa (lihat Bagian 7 & 10)** — pekerjaan utama berikutnya; akan dibuatkan spec tersendiri.
- Save/resume antar-sesi (kini hanya restart dari awal via reload).
- Pengaturan grafis dalam UI (kualitas/volume/sensitivitas) — kini hanya `?lite=1` via URL.
- Lokalisasi penuh (saat ini UI Bahasa Indonesia saja).
- Sertifikasi aksesibilitas WCAG (ada dasar aria di HTML, belum diaudit).

---

## 5. Kapabilitas Produk (peta modul)

| Modul | Tanggung jawab | Bergantung pada |
|---|---|---|
| `world` | Bangun rumah, furnitur, collider, lampu, animasi properti (pintu, lemari, TV, dll.) | `textures` |
| `textures` | Semua tekstur kanvas prosedural (lantai, dinding, kayu, foto, wajah hantu, hujan) | — |
| `ghost` | Mesh Kuntilanak (gaun, rambut, lengan, wajah, cahaya) | `textures` |
| `audio` | Sintesis suara & ambience via Web Audio | — |
| `game` (main.js) | State machine, input, interaksi, teka-teki, AI glue, render loop | semua di atas |

Urutan pembangunan sudah selesai; urutan ini berlaku untuk pekerjaan perbaikan: `audio` → `textures` → `ghost` → `world` → `game`.

---

## 6. Alur Permainan (V1)

### Rantai tujuan (objektif linear)
1. **Foto keluarga** (ruang keluarga, depan-kanan lantai dasar) → dapat **Kunci Lemari** (hantu bangun sesudah senter diambil — lihat 8).
2. **Lemari kayu** → berisi **Senter** + **Catatan Ibu** (petunjuk kode pintu).
3. **Laci dapur** (dapur) → **Sekring** → pasang di **kotak sekring gudang** (belakang-kanan) → listrik menyala.
4. **Buku harian Sari** (kamar Sari, atas-kiri) → tahun lahir Sari: **91** + urutan kotak musik **3-1-4-2**.
5. **Kotak musik** → **Kunci Kamar Orang Tua** → buka kamar orang tua.
6. **Kalender** (kamar orang tua) → tahun wafat Ibu: **98**.
7. **Panel kunci angka** pintu depan (foyer) → kode **9198** → pintu terbuka → cutscene → **LARI** keluar → menang.

### Perilaku Kuntilanak
- **Bangun** saat pemain mengambil senter; berbasis mode: `patrol → investigate → chase → search → rest`.
- **Mendengar**: langkah (jalan 1.9 m, lari 6.2 m), interaksi bising (lemari, sekring, kotak musik, keypad salah, TV).
- **Melihat**: jarak ±6.2 m (8.2 m saat senter menyala), terhalang dinding (`hasLOS`), sudut pandang.
- **Bersembunyi**: 4 lokasi (lemari ruang keluarga, kolong meja dapur, lemari kamar Sari, lemari kamar orang tua); jika terlihat masuk → diperiksa.
- **Tertangkap**: jumpscare + cutscene → pemain tersadar di foyer, hantu beristirahat ±9 detik, teka-teki tetap tersimpan. Statistik "tertangkap" naik.

### Kondisi menang
Pemain mencapai z > 6.3 setelah pintu terbuka. Layar menang menampilkan: waktu, jumlah kode salah, jumlah tertangkap, petunjuk ditemukan (x/7).

---

## 7. Persyaratan Non-Fungsional (NFR)

### NFR-1 Performa (prioritas tertinggi)
Definisi "berat" yang terukur:

| Metrik | Target Desktop (1080p, GPU menengah) | Target Ringan / Mobile |
|---|---|---|
| Frame rate saat bermain | **60 fps stabil** | **30 fps minimum** |
| Frame time p99 | ≤ 16.7 ms | ≤ 33 ms |
| Waktu sampai bisa bermain (dari klik "MASUK KE RUMAH") | < 3 detik | < 3 detik |
| Ukuran bundle JS | ≤ 300 KB (gzip) *(kini 156 KB gzip / 592 KB raw — lihat Bagian 10)* | sama |
| Waktu muat pertama di 4G | < 5 detik | < 5 detik |
| Memori | tidak tumbuh monotonic selama 10 menit bermain (tidak ada leak) | sama |
| Suhu/perilaku mobile | tidak ada throttle termal berarti dalam 10 menit | sama |

Cara verifikasi: pengukuran fps via timestamp `requestAnimationFrame` di Chrome DevTools (Performance panel), plus profil render/CPU/GPU.

### NFR-2 Dukungan browser
- Chrome, Edge, Firefox terbaru; WebGL wajib (ada fallback pesan ramah jika WebGL gagal).
- Target build `es2020` — sudah di-set di `vite.confing.js`.
- Mode sentuh terpisah dari mode desktop; deteksi otomatis + override via `?touch=1`.

### NFR-3 Audio
- Semua suara prosedural (tanpa file). AudioContext hanya dibuat setelah gesture pengguna (klik start).
- Ada kontrol mute; headphone direkomendasikan.

### NFR-4 Aksesibilitas (partial, sementara)
- Kontras teks UI, label aria pada tombol & dialog, `aria-live` pada layar keypad, peringatan konten horor di layar start. Audit WCAG penuh: V2.

---

## 8. Arsitektur Teknis

### Tech stack
- **Runtime:** Vanilla JS ES modules, tanpa framework UI.
- **3D:** three.js 0.170.0 (WebGLRenderer, PCFSoftShadowMap, ACES tone mapping).
- **Build:** Vite 6.0.3 (`base: './'`, target es2020).
- **Audio:** Web Audio API murni.
- **Deploy:** bundle statis + Cloudflare Worker (SPA, `freebuff-sites-build/`).

### Perintah (command lengkap)
```bash
npm install          # sekali di awal
npm run dev          # dev server, port 3000, host 0.0.0.0
npm run build        # produksi → dist/
npm run preview      # preview hasil build, port 4173
# Uji cepat mode ringan: buka http://localhost:3000/?lite=1
# Uji paksa mode sentuh: http://localhost:3000/?touch=1
```
Belum ada framework test/lint — lihat Bagian 9.

### Struktur direktori
```
warisan/
├─ index.html            # Semua layar UI: start, HUD, modal, jeda, menang
├─ vite.confing.js       # Konfig Vite (nama file sengaja typo "confing" — jangan diubah tanpa alasan)
├─ package.json
├─ src/
│  ├─ main.js            # ~2841 baris: state machine, input, interaksi, teka-teki, AI glue, render loop
│  ├─ world.js           # ~1358 baris: bangun rumah (dinding/furnitur/collider/lampu) + API animasi
│  ├─ ghost.js           # Fabrik mesh Kuntilanak
│  ├─ textures.js        # Semua tekstur kanvas prosedural
│  ├─ audio.js           # Sintesis suara & ambience
│  └─ style.css          # UI + efek vignette/grain/flash
├─ freebuff-sites-build/ # Artefak deploy Cloudflare Worker (SPA)
└─ docs/                 # Dokumentasi (PRD ini)
```

### Gaya kode (ringkas)
- Vanilla ES modules, `import * as THREE from 'three'`, tanpa TypeScript.
- Indentasi 2 spasi, kutip tunggal, komentar & copy UI berbahasa Indonesia.
- Banner seksi `/* --- Nama --- */` memisahkan blok logika besar di file panjang.
- Helper global: `$ = (id) => document.getElementById(id)`, `clamp`, `after(delay, fn)` (timer berbasis `game.elapsed`).
- Debug API: `window.__rumah` (teleport, forceInteract, keypadPress, dll.) — **jangan dihapus**, dipakai untuk pengujian otomatis.

---

## 9. Strategi Pengujian & Verifikasi

**Status saat ini:** belum ada pengujian otomatis; verifikasi manual (jalanin dev server, klik-klik alur). 

Rencana minimum yang diusulkan (sebagian sebagai syarat optimisasi performa):

| Level | Cakupan | Cara |
|---|---|---|
| Smoke | Halaman muat tanpa error konsol; WebGL tersedia; layar start muncul | Manual/Playwright |
| Fungsional | Alur teka-teki penuh dengan `window.__rumah` (teleport + forceInteract + keypadPress/musicboxPress) | Playwright |
| Performa | Sampling fps/frame time sesuai target NFR-1 di jalur: foyer → tangga → kamar Sari | Playwright + Performance API |
| Regressi visual | Tidak ada jalan tembus, interaksi tetap responsif setelah refactor | Manual + API debug |

Definisi "selesai" untuk optimisasi performa ( acceptance ): target NFR-1 tercapai **dan** seluruh alur teka-teki tetap bisa diselesaikan tanpa bug baru.

---

## 10. Temuan Awal Performa (belum diverifikasi — perlu profiling)

Observasi dari pembacaan kode mengapa game terasa berat. **Ini hipotesis berpangkal, bukan root cause terbukti** — harus dikonfirmasi via profil browser sebelum menetapkan tindakan:

1. **Banyak lampu aktif sekaligus.** ±13 sumber cahaya (5 lampu langit-langit, spotlight jendela, TV, lemari, teras, flashlight spot + fill, 2 lampu hantu). Forward renderer mengevaluasi semua lampu per fragmen; biaya naik linear.
2. **Shadow mahal.** `PCFSoftShadowMap` + 2 point light pembangkit bayangan (foyer & tangga) — point-light shadow merender **6 sisi kubus** masing-masing.
3. **Draw call tinggi.** Ratusan mesh individual (tidak ada merging/instancing) untuk dinding, tangga, pagar, furnitur.
4. **Duplikasi tekstur GPU.** `wallMat()` melakukan `texWall.clone()` per ukuran dinding unik → banyak upload tekstur yang sama.
5. **Material PBR di semua objek.** `MeshStandardMaterial` untuk ribuan objek kecil — shader mahal di GPU lemah.
6. **Peringatan ukuran chunk.** Build menghasilkan JS 592 KB (single chunk); Vite default warning 500 KB.
7. **Beban CPU per-frame kecil tapi terukur.** TV static: loop per-piksel 160×120 (~19.200 px) + `putImageData` setiap 75 ms; debu 220 titik diupdate via JS tiap frame; raycaster interaksi per frame.
8. **Tidak ada auto-quality.** Hanya `?lite=1` manual (pixel ratio 0.6, shadow mati); tidak ada penyesuaian dinamis saat fps turun.

**Rencana penanganan:** akan dibuatkan **Spec Delta tersendiri** ("Optimisasi Performa") berisi langkah terukur + verifikasi sebelum/sesudah (profil → ubah → ukur). Tidak dicampur ke dalam PRD ini.

---

## 11. Kendala & Batasan (Boundaries)

- **Selalu lakukan:**
  - Verifikasi manual/otomatis sesudah setiap perubahan (build + smoke + alur teka-teki).
  - Pertahankan mode ringan `?lite=1` dan kontrol sentuh — jangan dihapus saat optimisasi.
  - Jaga copy UI tetap Bahasa Indonesia.
  - Ukur sebelum & sesudah optimisasi (fps/frame time) — jangan klaim "sudah cepat" tanpa angka.
- **Tanya dulu:**
  - Menambah dependensi baru (termasuk modul `three/examples/...`).
  - Mengubah konfig build (nama file `vite.confing.js`, base, chunking, target).
  - Mengubah alur teka-teki, kode jawaban (9198 / 3142), atau jumlah petunjuk.
  - Perubahan yang menyentuh deploy Cloudflare (`freebuff-sites-build/`).
- **Jangan pernah:**
  - Commit secret/API key ke repo.
  - Mengganti audio prosedural dengan aset eksternal (keputusan desain: tanpa file aset).
  - Menghapus debug API `window.__rumah`.
  - Menghapus tes/verifikasi yang ada supaya build "hijau".

---

## 12. Pertanyaan Terbuka (perlu keputusanmu)

1. **Target perangkat utama:** desktop-only fokus, atau mobile setara penting? *(Asumsiku: desktop primer, mobile sekunder.)*
2. **Angka "berat":** di perangkat/browser apa? Berapa kira-kira fps sekarang? Ada pesan error/DevTools? *(Ini menentukan NFR-1 realistis.)*
3. **Target fps:** setuju 60 fps desktop / 30 fps ringan-mobile, atau ada angka lain?
4. **Git:** repo ini belum di-git-init. Ingin mulai version control sebelum optimisasi besar?
5. **Deploy:** `freebuff-sites-build/` mengindikasikan Cloudflare Worker — konfirmasi target deploy final sebelum menambah langkah CI.
6. **Auto-quality vs manual:** cukup optimisasi sekali + tetap `?lite=1` manual, atau mau penyesuaian kualitas otomatis saat fps turun?

---

## 13. Definisi Selesai (checklist)

- [x] Semua kapabilitas V1 (Bagian 4–6) ada dan berfungsi.
- [ ] NFR-1 (performa) terukur & target tercapai di perangkat target.
- [ ] Alur teka-teki penuh bisa diselesaikan tanpa bug blocking.
- [ ] Build produksi sukses (`npm run build`) tanpa error.
- [ ] Tidak ada regresi kontrol (keyboard/mouse/touch).
- [ ] Angka performa sebelum/sesudah tercatat (bukti, bukan klaim).

---

*Dokumen ini adalah spesifikasi hidup. Keputusan baru dicatat di sini lebih dulu, lalu kode. Perubahan besar setelah V1 → Spec Delta tersendiri, bukan sunting dokumen ini.*