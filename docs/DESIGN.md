# DESIGN.md — Rumah Warisan (Design Bible)

| | |
|---|---|
| **Status** | V1 — *as-built*: sistem desain yang **sudah berjalan**, didokumentasikan + register celah |
| **Tanggal** | 16 Desember 2026 |
| **Bukti** | Semua angka di dokumen ini **diukur dari sumber** (`src/style.css`, `index.html`, `src/main.js`) pada 16 Des 2026. Verifikasi *rendered* (screenshot + bounds read dari instance berjalan) masih **PENDING** —lihat Bagian 12 |

---

## 1. Thesis Visual

> **Rumah Warisan terasa seperti rumah yang kau tinggalkan bertahun-tahun lalu: pusterus, gelap, dan tidak ramah. Setiap permukaan UI adalah benda di dalam cerita — tombol adalah cap di atas kertas, HUD adalah peralatan di tangan pemain — bukan lapisan software yang menempel di atas game.**

Hierarki fokus (urutan perhatian pemain):

1. **Dunia 3D & arah pemain** — cahaya senter, gerakan hantu, frameshake. Mekanisme: nilai (value) + gerakan.
2. **Prompt interaksi & objektif** — crosshair aktif, prompt `[E]`, teks objektif. Mekanisme: posisi tengah-bawah + warna emas (`--gold`).
3. **Narasi & teka-teki** — subtitle, modal bacaan, keypad. Mekanisme: panel gelap + serif (nada "dokumen").
4. **Chrome utilitas** — toast, hint kontrol. Mekanisme: ukuran kecil, opacity rendah, boleh diabaikan.

Aturan turunan: **tidak ada elemen UI yang terasa seperti aplikasi web modern** (kartu putih, bayangan lembut berwarna, sudut membulat besar). Semua panel gelap, bingkai emas/merah, tipografi serif untuk benda "di dalam cerita".

---

## 2. Assumption Register

| ID | Asumsi | Owner | Kondisi resolusi |
|---|---|---|---|
| A-01 | Resolusi referensi: **1920×1080** desktop; ukuran layar sentuh acuan 390×844 (ponsel) | Hype GLK | Ukuran diukur ulang saat ganti perangkat acuan |
| A-02 | Platform: **PC browser + mobile browser**. Konsol/pad **di luar lingkup** V1 | Hype GLK | Kalau pad masuk scope, isi peta input (Bagian 10) |
| A-03 | Bahasa: Indonesia saja (V1) | Hype GLK | Lokalisasi → PRD Backlog V2 |
| A-04 | Toleransi horor: kilatan/jumpscare dibatasi durasi; tanpa stroboscope penuh | Hype GLK | Audit photosensitivity sebelum rilis publik |
| A-05 | Angka kontras diukur dari token sumber, bukan dari piksel yang dirender | Hype GLK | Verifikasi rendered → Bagian 12 |

---

## 3. Sistem Warna — Peran & Scope

Token ada di `src/style.css` `:root`. **Setiap warna punya peran; warna baru di luar tabel ini harus didaftarkan di sini dulu.**

| Token | Hex | Peran | Scope (elemen/state) |
|---|---|---|---|
| `--ink` | `#ece2cc` | Teks utama (kertas tua) | Body text, judul, isi modal, tombol ghost |
| `--ink-dim` | `#b7ab96` | Metadata sekunder | Tagline, deskripsi, teks pendukung |
| `--ink-faint` | `#7f7668` | Metadata redup | Hint kontrol, keypad-foot, win-note — **lihat FAIL di Bagian 4** |
| `--gold` | `#c6a15d` | **Aksen fokus** (perunggu/kuno) | Border tombol, eyebrow, label, crosshair aktif, border toast/prompt, ikon inventaris, status senter |
| `--red` | `#a51e17` | Merah lamaran (mark merek) | Favicon/mark; **tidak dipakai di CSS** |
| `--red-bright` | `#d1352b` | **Bahaya/tegang** | Titik judul, border objektif, "MASIH HIDUP.", denyut `pulseDanger` — **hanya teks besar/non-teks** |
| `--panel` | `rgba(8,8,8,.86)` | Permukaan modal (≈ `#080808` efektif di atas bg) | Pause card, modal card, run card |
| bg | `#030405` | Void dasar | html/body/canvas |

Warna non-token yang ada di luar `:root` (gradien tombol `#8f1a15→#5d100d`, `#b5261c→#7a130e`, tombol sentuh) dianggap **varian state tombol**, bukan peran warna baru.

**Aturan:** warna tidak boleh menjadi satu-satunya pembawa state. State selalu punya pembawa kedua: ikon, label teks, atau bentuk (mis. senter: warna **dan** label "SENTER MENYALA/MATI").

---

## 4. Ledger Kontras (terukur dari sumber)

Standar: **WCAG 2.2 SC 1.4.3** (teks normal ≥ 4.5:1, teks besar ≥ 3:1 — besar = ≥24px regular / ≥18.66px bold) dan **SC 1.4.11** (non-teks ≥ 3:1). Rasio dihitung WCAG relative-luminance dari hex token.

| # | Permukaan/state | Pasangan (fg di atas bg) | Kelas | Terukur | Floor | Hasil |
|---|---|---|---|---|---|---|
| 1 | Teks utama | `--ink` #ece2cc di atas bg #030405 | primary | **15.9:1** | 4.5 | PASS |
| 2 | Teks di modal | `--ink` di atas panel efektif #080808 | primary | **15.6:1** | 4.5 | PASS |
| 3 | Metadata | `--ink-dim` #b7ab96 di atas #030405 | metadata | **9.1:1** | 4.5 | PASS |
| 4 | Metadata redup | `--ink-faint` #7f7668 di atas #030405 | metadata | **4.6:1** | 4.5 | PASS (margin tipis, 0.1) |
| 5 | Metadata redup **di modal** | `--ink-faint` di atas panel #080808 | metadata | **4.48:1** | 4.5 | **FAIL** |
| 6 | Aksen emas | `--gold` #c6a15d di atas #030405 | accent | **8.5:1** | 4.5 | PASS |
| 7 | Bahaya | `--red-bright` #d1352b di atas #030405 | large/non-teks | **3.9:1** | 3.0 | PASS (hanya untuk teks besar & non-teks — penggunaan as-built sudah sesuai) |
| 8 | Tombol utama | teks #f4e9d6 di atas gradien #8f1a15→#5d100d | primary | **11.3:1** (ujung gelap) / **7.6:1** (ujung terang) | 4.5 | PASS |
| 9 | Tombol bahaya | teks #fff4e4 di atas gradien #b5261c→#7a130e | primary | **10.1:1** / **6.2:1** | 4.5 | PASS |

**Perbaikan untuk #5 (lokal, bukan meratakan palet):** naikkan `--ink-faint` ke **`#8a8175`** → terukur ulang **5.2:1** di atas panel (PASS), 5.3:1 di atas bg. Perubahan satu baris di `:root`; tidak ada peran lain yang perlu disetel. **Status: OPEN** — menunggu dieksekusi + diverifikasi rendered (owner: Hype GLK).

Dunia boleh gelap; **permukaan membaca tidak boleh**. Semua pasangan di atas diukur pada permukaan baca sebenarnya (bg penuh atau panel modal), bukan diwarisi dari baris palet.

---

## 5. Tipografi

**Pasangan (by design, bukan unduhan):**

| Peran | Keluarga | Dipakai untuk |
|---|---|---|
| Display/naratif | `--serif`: Georgia, 'Palatino Linotype', 'Times New Roman', serif | Judul, tombol (caps, letter-spacing 0.22em), cerita, catatan tangan, kalender |
| Metadata/HUD | `--sans`: 'Segoe UI', Tahoma, system-ui, sans-serif | Eyebrow (caps 0.36em), label HUD, toast, tombol sentuh |
| "Tulisan tangan" | 'Courier New', monospace | Kode petunjuk (`clue-code`), display keypad |

Tidak ada webfont → nol biaya muat, tampilan mengikuti font sistem (Georgia/Segoe UI tersedia luas; Linux mengakses fallback serif/sans — diterima sebagai trade-off).

**Skala as-built (desktop, px absolut):** display 26–34 · judul layar 26–31 · naratif 14–17 · HUD 10–16 · metadata 9–12.5 · caption sentuh 9 · minimum absolut **8px** (hanya di `@media (max-height: 520px)` — ponsel mendatar).

**Celah terukur (perbaikan wajib sebelum klaim "design selesai"):**

1. Ukuran **px absolut** tanpa skala relatif — tidak mengikuti preferensi zoom/teks browser. Tiga breakpoint saja (900px, 640px, 380/520px).
2. Beberapa teks di bawah floor keterbacaan PC (body ≥ 18px): objective 16px, read-body 14px, story 15px.
3. Caption sentuh 8–9px: di bawah floor walaupun hanya di ponsel mendatar.
4. Ekspansi lokalisasi (+40% teks) belum diuji — layout absolut berisiko pecah saat teks memanjang.

---

## 6. Permukaan (ringkas; "sembilan baris" per permukaan)

| Permukaan | Material & sizing | Input | Umpan balik | Momen ditulis |
|---|---|---|---|---|
| **Start** | Kertas tua di void; judul serif berskala besar | Mouse/ketuk: tombol · PC + tombol sentuh | Hover: angkat 1px + shadow 180ms | Judul "RUMAH WARISAN" dengan flicker ambient 9s |
| **HUD** | Benda di tangan pemain: crosshair, prompt `[E]`, label emas | Keyboard (WASD/E/F/Shift/Esc) · joystick + tombol sentuh | Crosshair aktif memerah; prompt animasi masuk | Objektif dengan border merah berdenyut saat prioritas |
| **Sembunyi** | Overlay bar + label "BERSEMBUNYI" | PAKAI/E keluar-masuk | Warna berubah saat "Dia mendekat..." | Denyut 800ms saat hantu mendekat |
| **Jeda** | Panel `--panel` + bingkai emas | Tombol LANJUTKAN/SUARA/ULANGI | fadeIn 200ms | — |
| **Keypad** | Panel logam-metalik; display mono besar | Keyboard 0-9/Backspace/Enter · klik/ketuk angka | Shake 400ms + pesan merah saat kode salah | Digit terisi menyala emas |
| **Kotak musik** | Sama, nada bernomor DO-RE-MI… | Keyboard 1-5 · ketuk nada | Nada terbakar (Web Audio) + pesan | Tutup kotak membuka saat tepat |
| **Bacaan** | "Dokumen": serif, catatan `hand`, kode mono | Esc/Enter/E/spasi atau TUTUP | cardIn 250ms | Kalender 1998 dengan tanggal 13 dilingkari |
| **Cutscene** | Void + tipografi besar | Tidak (otomatis) | Jitter 140ms steps(2), flash merah | "JANGAN MENOLEH. LARI!" |
| **Lari** | Tombol bahaya denyut | Tombol LARI KELUAR | pulseDanger 1.1s | Denyut adalah sinyal "cepat" |
| **Menang** | Statistik grid; judul + titik merah | Tombol MAIN LAGI | fadeIn 800ms | "MASIH HIDUP." |
| **Touch HUD** | Perunggu/kayu: joystick 136px, knob 56, tombol bulat | Joystick, geser-layar, PAKAI/SENTER/LARI/Jeda | `:active` scale 0.93 @100ms; ready pulse 1.25s | PAKAI menyala emas saat ada target |

Safe-area: semua kontrol sentuh memakai `env(safe-area-inset-*)` — notch/home-indicator aman.

---

## 7. Lapisan FX & Peta Z

| Z | Lapisan | Peran |
|---|---|---|
| 0 | `#game-canvas` | Dunia 3D |
| 4 | `#fx-vignette` | Vignette radial (hitam 0→0.62) — framing horor |
| 5 | `#fx-grain` | Grain SVG turbulence, opacity 0.06, `mix-blend-mode: overlay`, animasi 600ms steps(3) |
| 18 | `#hide-overlay` | Bar sembunyi |
| 20 | `#hud` | HUD |
| 30 | `#fx-flash` | Kilatan layar (`mix-blend-mode: screen`) |
| 55 | `#cutscene-overlay` | Cutscene |
| 60 | `.modal-layer` | Keypad/kotak musik/bacaan |
| 65 | `#pause-screen` | Jeda |
| 75 | `#run-prompt` | Perintah lari |
| 80 | `#win-screen` | Menang |

Vignette + grain **selama aktif** di semua state (kecuali saat tidak ada interaksi) — itu bahasa visual game ini.

---

## 8. Ledger Gerak & Timing

| Peristiwa | Durasi | Kurva/catatan |
|---|---|---|
| Umpan balik tombol (`:active`) | 100ms | scale 0.93 |
| Hover/fokus tombol | 180ms | ease, translateY(-1px) |
| Modal masuk (fadeIn/cardIn) | 200–250ms | ease |
| Toast masuk | 300ms | ease, tampil 4.000ms default, keluar 400ms |
| Shake kode salah | 400ms | ease |
| Inventaris bump | 450ms | ease |
| Grain idle | 600ms × steps(3) | infinite, halus (tidak mengganggu) |
| Pulse bahaya | 1.100ms (800ms saat hantu dekat) | infinite |
| Ready sentuh | 1.250ms | ease-in-out infinite |
| Judul flicker (ambient) | 9.000ms | infinite, jarang |
| Transisi state game | 180–300ms | konsisten dengan CSS di atas |

**Gerak di dalam kanvas** (`src/main.js`): head-bob sinusoidal, camera shake (sin 61/73/47 Hz), flicker lampu acak, TV static 75ms/redraw. **Motion safety:** CSS `@media (prefers-reduced-motion: reduce)` mematikan animasi daftar (judul, grain, pulse, ready). **Celah:** gerak di kanvas (shake, bob, flicker) **belum** di-gate reduced-motion → register di Bagian 11. Ambang photosensitivity: kilatan jumpscare dibatasi durasi adegan (≤2,55s cutscene finale, flicker 55–125ms per toggle) — perlu audit frame-diff sebelum rilis publik (A-04).

---

## 9. Peta Input (paritas)

| Afordan | PC | Sentuh |
|---|---|---|
| Bergerak | WASD / panah | Joystick kiri (136px, deadzone 12%) |
| Melihat | Mouse (pointer lock; fallback tahan-klik + geser) | Geser layar |
| Interaksi | E | PAKAI (84×84) |
| Senter | F | SENTER (60×60) |
| Lari | Shift (tahan) | LARI (74×42) |
| Jeda | Esc | Tombol jeda (46×46) |
| Modal | 0-9/1-5/Backspace/Enter/Esc | Klik/ketuk tombol |

**Gamepad: tidak ada** (A-02). Target size sentuh vs floor (WCAG 2.2 SC 2.5.8 minimum 24×24 CSS px; panduan platform 44×44): PAKAI 84 ✓ · SENTER 60 ✓ · Joystick 136 ✓ · Jeda 46 ✓ · **LARI 74×42 — tinggi 42px di bawah panduan 44px** (watch item, bukan kegagalan AA).

---

## 10. Register Aksesibilitas & Conformance

| # | Persyaratan | Standar/scope | Terukur | Status | Owner |
|---|---|---|---|---|---|
| C-01 | Kontras teks utilis | WCAG 2.2 SC 1.4.3 | 8/9 PASS, 1 FAIL (Bagian 4 #5) | **OPEN** (fix: `--ink-faint`→`#8a8175`) | Hype GLK |
| C-02 | Target size sentuh | WCAG 2.2 SC 2.5.8 (24×24 min) | Semua ≥42px tinggi; LARI 42px | PASS (AA) / WATCH (44px panduan) | Hype GLK |
| C-03 | Reduced motion (CSS) | prefers-reduced-motion | Animasi daftar dimatikan | PASS | — |
| C-04 | Reduced motion (kanvas) | prefers-reduced-motion | Shake/bob/flicker belum digate | **OPEN** | Hype GLK |
| C-05 | Warna bukan satu-satunya sinyal state | WCAG 2.2 SC 1.4.1 | State punya label/ikon pembawa kedua | PASS | — |
| C-06 | Semantik ARIA | index.html | role=dialog, aria-modal, aria-label, aria-live (keypad) | PASS (dasar) | — |
| C-07 | Skala teks/preferensi zoom | — | px absolut; belum diuji | **OPEN** | Hype GLK |
| C-08 | Photosensitivity jumpscare | Audit frame-diff | Kilasan dibatasi; belum di audit | **OPEN** (A-04) | Hype GLK |
| C-09 | Peta input pad | Paritas input | Tidak ada pad | **OPEN** (A-02) | Hype GLK |
| C-10 | Verifikasi rendered | Metode Mortheva | Angka dari sumber, bukan render | **OPEN** (Bagian 12) | Hype GLK |

Standar disebut dengan nama + scope tertuang; ID/nomor diverifikasi saat penulisan dokumen ini, bukan dikutip dari ingatan.

---

## 11. Anti-pola yang Ditolak (default kategori)

- Kartu putih / panel terang / bayangan berwarna lembut ala SaaS — **semua panel gelap, bingkai emas/merah**.
- HUD "produktivitas" (metric card, chart, progress bar generik) — HUD adalah benda di tangan pemain.
- Aksen dekoratif tanpa peran — setiap warna punya baris di Bagian 3.
- Warna sebagai satu-satunya pembawa state.
- Klaim kontras tanpa angka.
- Mengetok "sudah selesai" tanpa screenshot + bounds read (Bagian 12).

---

## 12. Protokol Verifikasi (sebelum mengklaim desain selesai)

1. **Lihat**: screenshot tiap permukaan dari instance berjalan (`npm run dev`) — start, HUD, sembunyi (watching), keypad, bacaan, menang, mode sentuh.
2. **Baca angka**: `getBoundingClientRect()` untuk ukuran sentuh; font-size efektif; z-order.
3. **Audit**: periksa hierarki fokus Bagian 1 pada urutan 1→4; pastikan tidak ada tabrakan aksen (mis. toast menutupi prompt saat hantu dekat).
4. **Register**: semua baris Bagian 10 punya status + owner; tidak ada OPEN tanpa rencana.
5. **Remeasure**: setiap perbaikan kontras diukur ulang pada permukaan sebenarnya.

---

## 13. Risiko Penolakan Teratas (berurutan)

1. **C-01 kontras FAIL** di metadata redup atas panel — fix satu baris tersedia (`#8a8175`), menunggu eksekusi + verifikasi rendered.
2. **Ukuran px absolut** (C-07): teks tidak mengikuti preferensi pengguna; risiko layout pecah saat lokalisasi (+40%).
3. **Gerak kanvas tanpa reduced-motion** (C-04): kewajiban aksesibilitas motion-sensitive yang belum dipenuhi.
4. **Verifikasi rendered tertunda** (C-10): seluruh angka lahir dari sumber; konformasi visual nyata belum dibuktikan.

---

*Dokumen ini mengikuti `docs/PRD.md` dan `AGENTS.md`. Mengubah token warna, ukuran sentuh, atau timing berarti memperbarui dokumen ini di commit yang sama.*