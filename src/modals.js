/**
 * Modal teka-teki: kunci angka, kotak musik, dan modal bacaan.
 * Semua aksi kulakukan melalui `ctx` (state, audio, dunia, HUD) —
 * tidak ada logika permainan lain di file ini.
 */
export function createModals(ctx) {
  const { game, player, audio, world, setState, continuePlaying, emitNoise, after, solveKeypad, grantParentsKey, clearLockTimer, exitPointerLock, getState, clearKeys, setDragging } = ctx;
  const { addItem, updateObjective, showToast, showSubtitle, flickerFor } = ctx.hud;

  const $ = (id) => document.getElementById(id);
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

  const MUSIC_HINT_LOCKED = 'Tekan empat nada pengantar tidur. Urutannya ada di buku harian Sari.';
  const NOTE_FREQS = { 1: 392, 2: 440, 3: 523.25, 4: 587.33, 5: 659.25 };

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
    if (getState() !== 'playing') return;
    if (!game.powerOn) {
      audio.playError();
      emitNoise(player.pos.x, player.pos.z, player.y, 2.6);
      showSubtitle('Panel kunci angka mati. Nyalakan listrik lewat kotak sekring di gudang.', 4200);
      return;
    }
    clearKeys();
    setDragging(false);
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
    clearLockTimer();
    exitPointerLock();
    keypadModal.classList.remove('hidden');
    audio.playUi();
  }

  function keypadPress(key) {
    if (getState() !== 'modal' || game.modalType !== 'keypad') return;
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
    if (getState() !== 'modal' || game.modalType !== 'keypad') return;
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
    if (getState() !== 'playing' || game.hasParentsKey) return;
    clearKeys();
    setDragging(false);
    game.musicEntry = '';
    renderMusicbox();
    setMusicboxMessage('');
    musicboxHint.textContent = MUSIC_HINT_LOCKED;
    musicboxCard.classList.remove('shake');
    setState('modal');
    game.modalType = 'musicbox';
    clearLockTimer();
    exitPointerLock();
    musicboxModal.classList.remove('hidden');
    audio.playUi();
  }

  function musicboxPress(key) {
    if (getState() !== 'modal' || game.modalType !== 'musicbox') return;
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
    if (getState() !== 'modal' || game.modalType !== 'musicbox') return;
    musicboxModal.classList.add('hidden');
    game.modalType = null;
    audio.playUi();
    continuePlaying('Klik Lanjutkan untuk kembali ke kamar Sari.');
  }

  /* ------------------------------------------------------------------ */
  /*  Modal bacaan                                                       */
  /* ------------------------------------------------------------------ */

  function openRead(kicker, title, html) {
    if (getState() !== 'playing') return;
    clearKeys();
    setDragging(false);
    readKicker.textContent = kicker;
    readTitle.textContent = title;
    readBody.innerHTML = html;
    setState('modal');
    game.modalType = 'read';
    clearLockTimer();
    exitPointerLock();
    readModal.classList.remove('hidden');
    readModal.querySelector('.modal-card').scrollTop = 0;
    audio.playUi();
  }

  function closeRead() {
    if (getState() !== 'modal' || game.modalType !== 'read') return;
    readModal.classList.add('hidden');
    game.modalType = null;
    audio.playUi();
    continuePlaying('Klik Lanjutkan untuk kembali ke dalam rumah.');
  }

  return { openKeypad, keypadPress, closeKeypad, openMusicbox, musicboxPress, closeMusicbox, openRead, closeRead };
}
