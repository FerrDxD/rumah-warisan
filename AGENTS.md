# AGENTS.md — Rumah Warisan

Game escape-horror 3D first-person (three.js + Vite, vanilla JS) yang berjalan 100% di browser. Tahap pengembangan aktif: **optimisasi performa** (lihat `docs/PRD.md` NFR-1).

## Dokumen — baca sesuai pencarianmu

| Saat kamu… | Baca |
|---|---|
| menambah fitur, mengubah scope, atau menyentuh performa | `docs/PRD.md` — NFR-1 (target fps terukur), temuan performa, boundaries |
| mengubah build, dependensi, deploy, atau butuh peta modul | `docs/architecture.md` — stack, struktur repo, flowchart, catatan "tanpa database" |
| mengubah UI/HUD/visual/animasi | `docs/DESIGN.md` — token warna, ledger kontras terukur, input map, timing, register a11y |

Dokumen-dokumen itu adalah **sumber kebenaran**; file ini hanya pointer + kontrak. Kalau isinya bertentangan, PRD menang soal *apa* yang dibangun.

## Perintah

```bash
npm run dev       # dev server → :3000
npm run build     # produksi → dist/
npm run preview   # preview build → :4173
```

Smoke test cepat: `npm run dev`, buka `http://localhost:3000/?lite=1` (mode ringan; `?touch=1` memaksa mode sentuh). Alur teka-teki bisa diuji otomatis lewat debug API `window.__rumah` (teleport, forceInteract, keypadPress, musicboxPress, advance, dll.).

## Kontrak keras

1. **Aset prosedural.** Jangan menambah file gambar/audio/model eksternal. Tekstur baru → `src/textures.js` (kanvas), suara baru → `src/audio.js` (Web Audio). Ini keputusan desain, bukan kelalaian.
2. **`window.__rumah` tetap ada.** Debug API dipakai untuk pengujian otomatis; jangan dihapus saat refactor.
3. **Konfig Vite aktif.** `vite.config.js` dimuat Vite (sebelumnya typo `vite.confing.js` membuat konfig tidak pernah terbaca — port asli 5173). Perubahan konfig build (port, base, target) butuh persetujuan.
4. **Optimisasi tidak boleh menurunkan fitur.** `?lite=1`, mode sentuh, pointer-lock + fallback, dan seluruh alur teka-teki harus tetap berfungsi sesudah setiap perubahan performa.
5. **Performa diukur, tidak diklaim.** Alur kerja wajib: profil di DevTools → catat angka sebelum → satu perubahan → angka sesudah → smoke test. Target ada di `docs/PRD.md` NFR-1.
6. **Copy UI tetap Bahasa Indonesia**, gaya komentar Indonesia.
7. **Tidak ada database & tidak ada persistensi.** Jangan menambah save/leaderboard sebelum ada Spec Delta yang disetujui.
8. **Jangan commit** `node_modules/` (sudah di-ignore), `.codegraph/` (index lokal, punya `.gitignore` sendiri), atau rahasia/API key. `freebuff-sites-build/` adalah artefak generate tooling — jangan diedit manual.

## Fakta arsitektur yang mudah terlewat

- **Struktur modul**: `main.js` = bootstrap, state machine, interaksi, AI hantu, input, render loop, debug API. Modul terekstrak: `nav.js` (graf navigasi + LOS hantu), `hud.js` (feedback UI), `modals.js` (keypad/kotak musik/bacaan), `world.js` (pembangun rumah — masih satu file besar), `ghost.js`, `textures.js`, `audio.js`.
- **Render loop** (`frame()` di `src/main.js`): input/update → `world.update()` → `updateLights()` → `renderer.render()`; `dt` di-clamp 0.05 s. Logika permainan terikat `game.elapsed` (timer `after(delay, fn)`), bukan waktu nyata.
- **State machine**: `menu → paused → playing ⇄ modal/cutscene → won`. Pointer lock yang hilang otomatis menjeda game di desktop.
- **AI Kuntilanak** tinggal di `main.js` (`updateHunt`, graf `navNodes`/`navGraph`); `ghost.js` hanya fabrik mesh.
- **Pixel ratio** di-cap: 1.75 desktop / 1.5 sentuh / 0.6 `?lite=1`; shadow dimatikan di lite mode.
- **Audio** hanya di-init setelah gesture pengguna (klik "MASUK KE RUMAH").
- **Interaksi** pakai raycaster dari tengah layar (`updateInteraction`) ke `world.hitMeshes` — objek baru yang bisa diinteraksi butuh `userData.interactId` + entri di objek `interactables`.

## Konvensi commit

Conventional Commits, boleh Bahasa Indonesia: `docs:`, `feat:`, `fix:`, `perf:`, `chore:`. Untuk perubahan performa, sertakan angka sebelum/sesudah di badan commit.