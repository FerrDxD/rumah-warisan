/**
 * Feedback HUD: inventaris, tujuan, toast, subtitle, kilatan layar,
 * dan efek kedipan lampu. Semua fungsi membaca/menulis state `game`
 * serta elemen DOM yang diberikan — tanpa logika permainan lain.
 */
export function createHud(game, els) {
  const { inventoryEl, objectiveText, subtitleEl, toastsEl, flashEl } = els;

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

  let subToken = 0;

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

  return { ICONS, renderInventory, addItem, updateObjective, showToast, showSubtitle, screenFlash, flickerFor };
}