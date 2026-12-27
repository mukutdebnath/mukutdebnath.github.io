/**
 * US - OUR STORY APPLICATION LOGIC
 * Cozy Room Desk Scene + Upward Flip Tent Calendar + 3D Spiral Scrapbook
 * Full Anniversary Year Rewind Edition:
 *  - Wax-Sealed Envelope Intro & Grand Finale Year Rewind Modal (with petals canvas)
 *  - Synthesized Paper-Turn SFX + Spinning Vinyl Romantic Melody Player
 *  - Candlelit Night Mode + Floating Golden Dust Motes
 *  - Playful Desk Props (Peelable Sticky Notes, Shuffling Polaroids, Heart Coffee Mug)
 *  - Calendar Hover Polaroid Peek + Visited Date Stars + Month Sync
 *  - 8 Scrapbook Page Layouts (incl. Photobooth Strip, Tap-to-Peel Polaroid Stack, Ticket Stub)
 *  - Swipeable Fullscreen Lightbox Gallery + Smart Portrait Framing + Image Preloading
 */

(function () {
  'use strict';

  // --- 1. STATE & DATA INITIALIZATION ---
  const sortedMemories = [...(MEMORIES || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  const memoryMap = new Map();
  sortedMemories.forEach(m => memoryMap.set(m.date, m));

  // Extract calendar sheets for Tent Flip Calendar (supports custom split-month sheets!)
  const customSheets = (typeof STORY_CONFIG !== 'undefined' && Array.isArray(STORY_CONFIG.customCalendarSheets))
    ? STORY_CONFIG.customCalendarSheets
    : [];

  const monthsData = [];
  const sheetMap = new Map();

  sortedMemories.forEach(mem => {
    const matchedCustom = customSheets.find(cs => mem.date >= cs.startDate && mem.date <= cs.endDate);
    if (matchedCustom) {
      if (!sheetMap.has(matchedCustom.id)) {
        sheetMap.set(matchedCustom.id, { isCustomRange: true, config: matchedCustom, memories: [] });
      }
      sheetMap.get(matchedCustom.id).memories.push(mem);
    } else {
      const ym = mem.date.substring(0, 7);
      if (!sheetMap.has(ym)) {
        sheetMap.set(ym, { isCustomRange: false, ym, memories: [] });
      }
      sheetMap.get(ym).memories.push(mem);
    }
  });

  sheetMap.forEach((entry) => {
    if (entry.isCustomRange) {
      const cs = entry.config;
      monthsData.push({
        isCustomRange: true,
        ym: cs.id,
        startDate: cs.startDate,
        endDate: cs.endDate,
        monthName: cs.monthName,
        monthShort: cs.monthShort,
        sortKey: cs.startDate,
        memories: entry.memories
      });
    } else {
      const [yearStr, monthStr] = entry.ym.split('-');
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10) - 1;
      const monthDate = new Date(year, month, 1);
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const monthShort = monthDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const totalDays = new Date(year, month + 1, 0).getDate();
      const firstDayWeekday = new Date(year, month, 1).getDay();

      monthsData.push({
        isCustomRange: false,
        ym: entry.ym, year, month, monthName, monthShort,
        totalDays, firstDayWeekday,
        sortKey: `${entry.ym}-01`,
        memories: entry.memories
      });
    }
  });

  monthsData.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  // Visited dates persistence
  let visitedDates = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem('us_story_visited_dates') || '[]');
    if (Array.isArray(saved)) visitedDates = new Set(saved);
  } catch (_) {}

  function markDateVisited(dateStr) {
    visitedDates.add(dateStr);
    try {
      localStorage.setItem('us_story_visited_dates', JSON.stringify([...visitedDates]));
    } catch (_) {}
  }

  // App State
  let currentMonthIndex = 0;
  let currentMemory = null;
  let isRewindMode = false;
  let pendingEntryEdge = 'start'; // 'start' | 'end' when seamlessly crossing between scrapbooks
  let bookPagesList = [];
  let currentSpreadIndex = 0;
  let currentPageIndex = 0;
  let slideshowTimer = null;
  let toastTimer = null;

  // Lightbox Gallery State
  let currentGallery = [];
  let currentLightboxIndex = 0;

  // Cohesive Warm Archival Paper Palettes (Unified with Light-Oak Studio Aesthetic)
  const SCRAPBOOK_PALETTES = [
    { name: "ivory",     light: "#FBF8F2", medium: "#F2EADF", accent: "#A25C43", grid: "#E6DAC7", tagBg: "#EFE2CF" },
    { name: "parchment", light: "#F8F4EC", medium: "#ECE3D4", accent: "#8E653E", grid: "#DFD2BC", tagBg: "#E9DCC8" },
    { name: "blush",     light: "#FCF5F4", medium: "#F3E3E0", accent: "#B05A60", grid: "#E8D2CE", tagBg: "#EFD9D5" },
    { name: "sage",      light: "#F5F8F4", medium: "#E5EDE3", accent: "#4E7458", grid: "#D3DFD0", tagBg: "#DCE8DA" },
    { name: "sand",      light: "#FAF5EE", medium: "#EFE4D4", accent: "#A3693D", grid: "#E3D4BE", tagBg: "#EADAC4" }
  ];

  const CUTE_STICKERS = [
    { icon: "⭐", text: "Core Memory" },
    { icon: "🌸", text: "So Sweet" },
    { icon: "😊", text: "Best Day" },
    { icon: "🐥", text: "Cutie" },
    { icon: "✨", text: "Magic" },
    { icon: "💖", text: "Love U" },
    { icon: "🏷️", text: "100/10" }
  ];

  // --- DOM REFERENCES ---
  const calendarView = document.getElementById('calendar-view');
  const dateView = document.getElementById('date-view');
  const ambientDust = document.getElementById('ambient-dust');

  // Room Controls & 3D Bedroom Elements
  const btnOpenRewind = document.getElementById('btn-open-rewind');
  const btnReplayEnvelope = document.getElementById('btn-replay-envelope');
  const btnLampToggle = document.getElementById('btn-lamp-toggle');
  const btnSfxToggle = document.getElementById('btn-sfx-toggle');
  const daysTogetherBadge = document.getElementById('days-together-badge');
  const roomWindowBtn = document.getElementById('room-window-btn');
  const windowModeChip = document.getElementById('window-mode-chip');
  const windowSeasonLayer = document.getElementById('window-season-layer');
  const bedsideLampBtn = document.getElementById('bedside-lamp-btn');
  let calendarBgTimer = null;
  let rackPeekTimer = null;

  // Intro Envelope
  const introOverlay = document.getElementById('intro-envelope-overlay');
  const envelopeWrapper = document.getElementById('envelope-wrapper');
  const btnWaxSeal = document.getElementById('btn-wax-seal');
  const btnEnterStory = document.getElementById('btn-enter-story');
  const btnSkipIntro = document.getElementById('btn-skip-intro');

  // Desk Props & Tent Calendar
  const pinnedPolaroidsRow = document.getElementById('pinned-polaroids-row');
  const staticShelfBooks = document.getElementById('static-shelf-books');
  const deskBookLeft = document.getElementById('desk-book-left');
  const deskBookRight = document.getElementById('desk-book-right');
  const deskPinnedPolaroid = document.getElementById('desk-pinned-polaroid');
  const deskPinnedImg = document.getElementById('desk-pinned-img');
  const deskPinnedCaption = document.getElementById('desk-pinned-caption');
  const deskStickyNote = document.getElementById('desk-sticky-note');
  const deskStickyText = document.getElementById('desk-sticky-text');
  const deskCoffeeMug = document.getElementById('desk-coffee-mug');
  const mugHeartsContainer = document.getElementById('mug-hearts-container');
  const deskVinylPlayer = document.getElementById('desk-vinyl-player');
  const vinylStatusTag = document.getElementById('vinyl-status-tag');
  const bgMusicAudio = document.getElementById('bg-music-audio');

  // Mobile Desk Strip Props (Top: Pinned Photo Book, Bottom: 2 Mini Closed Scrapbooks)
  const mobileBookLeft = document.getElementById('mobile-book-left');
  const mobileBookRight = document.getElementById('mobile-book-right');
  const mobilePinnedPolaroid = document.getElementById('mobile-pinned-polaroid');
  const mobilePinnedImg = document.getElementById('mobile-pinned-img');
  const mobilePinnedCaption = document.getElementById('mobile-pinned-caption');
  const mobileStickyNote = document.getElementById('mobile-sticky-note');
  const mobileStickyText = document.getElementById('mobile-sticky-text');
  const mobileVinylBtn = document.getElementById('mobile-vinyl-btn');
  const mobileVinylTxt = document.getElementById('mobile-vinyl-txt');
  let monthReelTimer = null;

  const tentTopSpiral = document.getElementById('tent-top-spiral');
  const tentCalendarCard = document.getElementById('tent-calendar-card');
  const btnMonthPrev = document.getElementById('btn-month-prev');
  const btnMonthNext = document.getElementById('btn-month-next');
  const calendarMiniStrip = document.getElementById('calendar-mini-strip');
  const calendarHoverPeek = document.getElementById('calendar-hover-peek');
  const hoverPeekImg = document.getElementById('hover-peek-img');
  const hoverPeekTitle = document.getElementById('hover-peek-title');

  // Scrapbook Stage
  const btnBackToCalendar = document.getElementById('btn-back-to-calendar');
  const dateQuickBadge = document.getElementById('date-quick-badge');
  const btnPrevMemory = document.getElementById('btn-prev-memory');
  const btnNextMemory = document.getElementById('btn-next-memory');
  const btnSlideshowToggle = document.getElementById('btn-slideshow-toggle');
  const slideshowIconPlay = document.getElementById('slideshow-icon-play');
  const slideshowIconPause = document.getElementById('slideshow-icon-pause');
  const btnScrapbookMusic = document.getElementById('btn-scrapbook-music');
  const btnScrapbookLamp = document.getElementById('btn-scrapbook-lamp');
  const sbEditorialEyebrow = document.getElementById('sb-editorial-eyebrow');
  const sbEditorialTitle = document.getElementById('sb-editorial-title');
  const sbNeighborPrev = document.getElementById('sb-neighbor-prev');
  const sbNeighborNext = document.getElementById('sb-neighbor-next');
  const sbNeighborDot = document.querySelector('#scrapbook-chapter-neighbors .sb-neighbor-dot');
  const scrapbookBook = document.getElementById('scrapbook-book');
  const pageLeft = document.getElementById('page-left');
  const pageRight = document.getElementById('page-right');
  const spiralBinding = document.getElementById('spiral-binding');
  const btnBookPrev = document.getElementById('btn-book-prev');
  const btnBookNext = document.getElementById('btn-book-next');
  const pageCounterBadge = document.getElementById('page-counter-badge');
  const scrapbookMiniFilmstrip = document.getElementById('scrapbook-mini-filmstrip');
  const chapterToast = document.getElementById('chapter-toast');
  const rewindConfettiCanvas = document.getElementById('rewind-confetti-canvas');

  // Lightbox Modal
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxCounter = document.getElementById('lightbox-counter');

  // --- HELPERS ---
  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function focusClass(photo) {
    if (!photo || !photo.focus) return '';
    if (photo.focus === 'top') return 'focus-top';
    if (photo.focus === 'center') return 'focus-center';
    if (photo.focus === 'bottom') return 'focus-bottom';
    return '';
  }

  function getCoverPhotos(cover) {
    if (!cover) return [];
    if (Array.isArray(cover.heroPhotos) && cover.heroPhotos.length) {
      return cover.heroPhotos.filter(ph => ph && ph.src);
    }
    if (cover.heroPhoto && cover.heroPhoto.src) {
      return [cover.heroPhoto];
    }
    return [];
  }

  function collectMemoryPhotos(memory) {
    const list = [];
    const seen = new Set();
    const pushPhoto = (ph) => {
      if (ph && ph.src && !seen.has(ph.src + '|' + (ph.caption || ''))) {
        seen.add(ph.src + '|' + (ph.caption || ''));
        list.push({ src: ph.src, caption: ph.caption || '' });
      }
    };
    getCoverPhotos(memory.cover).forEach(pushPhoto);
    (memory.pages || []).forEach(p => {
      if (p.photo) pushPhoto(p.photo);
      if (p.topPhoto) pushPhoto(p.topPhoto);
      if (p.bottomPhoto) pushPhoto(p.bottomPhoto);
      if (Array.isArray(p.photos)) p.photos.forEach(pushPhoto);
      if (Array.isArray(p.items)) p.items.forEach(it => { if (it.type === 'photo') pushPhoto(it); });
    });
    return list;
  }

  // --- 2. WEB AUDIO ENGINE (SYNTHESIZED SFX + ROMANTIC MUSIC BOX) ---
  let audioCtx = null;
  let sfxEnabled = true;
  let musicPlaying = false;
  let melodyInterval = null;
  let melodyStep = 0;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playPaperFlipSound() {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const dur = 0.16;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.25;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + dur);
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (_) {}
  }

  function playChimeSound(freq = 587.33) {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [freq, freq * 1.25, freq * 1.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.0001, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.48);
      });
    } catch (_) {}
  }

  function playShutterClick() {
    if (!sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch (_) {}
  }

  // Gentle Romantic Music-Box Melody Fallback (when no MP3 URL is set)
  const ROMANTIC_NOTES = [
    523.25, 659.25, 783.99, 987.77, 783.99, 659.25,
    440.00, 523.25, 659.25, 880.00, 659.25, 523.25,
    349.23, 440.00, 523.25, 659.25, 523.25, 440.00,
    392.00, 493.88, 587.33, 783.99, 587.33, 493.88
  ];

  function playMusicBoxNote(freq) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.92);
    } catch (_) {}
  }

  function updateMusicUI() {
    if (deskVinylPlayer) deskVinylPlayer.classList.toggle('is-playing', musicPlaying);
    if (vinylStatusTag) vinylStatusTag.textContent = musicPlaying ? 'Playing ♪' : 'Play ♪';
    if (mobileVinylBtn) mobileVinylBtn.classList.toggle('is-playing', musicPlaying);
    if (mobileVinylTxt) mobileVinylTxt.textContent = musicPlaying ? 'Playing ♪' : 'Play ♪';
    if (btnScrapbookMusic) btnScrapbookMusic.classList.toggle('is-active', musicPlaying);
  }

  function toggleBackgroundMusic() {
    const customUrl = (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.bgMusicUrl) ? STORY_CONFIG.bgMusicUrl.trim() : '';
    if (musicPlaying) {
      musicPlaying = false;
      if (bgMusicAudio) bgMusicAudio.pause();
      if (melodyInterval) {
        clearInterval(melodyInterval);
        melodyInterval = null;
      }
    } else {
      musicPlaying = true;
      ensureAudioCtx();
      if (customUrl && bgMusicAudio) {
        if (!bgMusicAudio.src || !bgMusicAudio.src.endsWith(customUrl)) {
          bgMusicAudio.src = customUrl;
        }
        bgMusicAudio.volume = 0.45;
        bgMusicAudio.play().catch(() => {
          // Fallback to synthesized music-box if MP3 fails
          startSynthesizedMelody();
        });
      } else {
        startSynthesizedMelody();
      }
    }
    updateMusicUI();
  }

  function startSynthesizedMelody() {
    if (melodyInterval) clearInterval(melodyInterval);
    playMusicBoxNote(ROMANTIC_NOTES[melodyStep % ROMANTIC_NOTES.length]);
    melodyStep++;
    melodyInterval = setInterval(() => {
      if (!musicPlaying) return;
      playMusicBoxNote(ROMANTIC_NOTES[melodyStep % ROMANTIC_NOTES.length]);
      melodyStep++;
    }, 520);
  }

  // --- 3. CONFIGURATION, DAYS COUNTER, DUST MOTES & NIGHT LAMP ---
  function applyConfig() {
    if (typeof STORY_CONFIG === 'undefined') return;
    const coupleEl = document.getElementById('config-couple-names');
    const titleEl = document.getElementById('config-page-title');
    const subtitleEl = document.getElementById('config-page-subtitle');

    if (coupleEl && STORY_CONFIG.coupleNames) coupleEl.textContent = STORY_CONFIG.coupleNames;
    if (titleEl && STORY_CONFIG.pageTitle) titleEl.textContent = STORY_CONFIG.pageTitle;
    if (subtitleEl && STORY_CONFIG.pageSubtitle) subtitleEl.textContent = STORY_CONFIG.pageSubtitle;

    // Live Days Together Counter (Compact on Jan 1 Anniversary Day so mobile top bar never wraps!)
    if (daysTogetherBadge && STORY_CONFIG.anniversaryDate) {
      const start = new Date(STORY_CONFIG.anniversaryDate + 'T00:00:00');
      const now = new Date();
      const urlParams = new URLSearchParams(window.location.search);
      const forceJan1 = urlParams.get('test') === 'jan1';
      const diffDays = Math.max(1, Math.floor((now - start) / (1000 * 60 * 60 * 24)) + 1);
      const isAnniversaryDay = forceJan1 || (now.getMonth() === start.getMonth() && now.getDate() === start.getDate());
      if (isAnniversaryDay) {
        const years = Math.max(1, now.getFullYear() - start.getFullYear());
        daysTogetherBadge.textContent = years === 1
          ? '1 Year Together 🎉'
          : `${years} Years Together 🎉`;
      } else {
        daysTogetherBadge.textContent = `Day ${diffDays} Together`;
      }
    }
  }

  function initAmbientDust() {
    // Disabled continuous dust motes so scrolling/tapping stays locked at silky 60fps
    if (ambientDust) ambientDust.innerHTML = '';
  }

  function initNightMode() {
    const syncRoomLighting = (isNight, withSound = false) => {
      document.body.classList.toggle('night-mode', isNight);
      if (btnLampToggle) {
        btnLampToggle.textContent = isNight ? '☀️' : '🌙';
        btnLampToggle.classList.toggle('is-active', isNight);
      }
      if (btnScrapbookLamp) {
        btnScrapbookLamp.textContent = isNight ? '☀️' : '🌙';
        btnScrapbookLamp.classList.toggle('is-active', isNight);
      }
      const themeMeta = document.getElementById('meta-theme-color');
      if (themeMeta) themeMeta.setAttribute('content', isNight ? '#1B1816' : '#F8F5F0');
      if (withSound) playChimeSound(isNight ? 440 : 660);
      try { localStorage.setItem('us_story_night_mode', isNight ? '1' : '0'); } catch (_) {}
    };

    let initialNight = false;
    try {
      initialNight = localStorage.getItem('us_story_night_mode') === '1';
    } catch (_) {}
    syncRoomLighting(initialNight, false);

    const toggleNight = (el) => {
      if (el && el.blur) el.blur();
      const nextNight = !document.body.classList.contains('night-mode');
      syncRoomLighting(nextNight, true);
    };

    if (btnLampToggle) btnLampToggle.addEventListener('click', () => toggleNight(btnLampToggle));
    if (btnScrapbookLamp) btnScrapbookLamp.addEventListener('click', () => toggleNight(btnScrapbookLamp));
    if (roomWindowBtn) roomWindowBtn.addEventListener('click', () => toggleNight(roomWindowBtn));
    if (bedsideLampBtn) bedsideLampBtn.addEventListener('click', () => toggleNight(bedsideLampBtn));

    if (btnSfxToggle) {
      btnSfxToggle.addEventListener('click', () => {
        sfxEnabled = !sfxEnabled;
        btnSfxToggle.textContent = sfxEnabled ? '🔊' : '🔇';
        btnSfxToggle.classList.toggle('is-active', !sfxEnabled);
        if (sfxEnabled) playChimeSound(523.25);
      });
    }
  }

  function renderWindowSeason() {
    // Kept static & lightweight for zero idle GPU repaint lag
    if (windowSeasonLayer) windowSeasonLayer.innerHTML = '';
  }

  // --- 4. WAX-SEALED ANNIVERSARY ENVELOPE INTRO ---
  function populateIntroEnvelope() {
    const intro = (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.introLetter) ? STORY_CONFIG.introLetter : null;
    if (!intro) return;
    const toEl = document.getElementById('intro-letter-to');
    const titleEl = document.getElementById('intro-letter-title');
    const bodyEl = document.getElementById('intro-letter-body');
    const sealEl = document.getElementById('intro-seal-date');
    if (toEl) {
      if (intro.to) {
        toEl.textContent = intro.to;
        toEl.style.display = '';
      } else {
        toEl.style.display = 'none';
      }
    }
    if (titleEl && intro.title) titleEl.textContent = intro.title;
    if (bodyEl && intro.message) {
      bodyEl.innerHTML = intro.message
        .split(/\n\n+/)
        .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
        .join('');
    }
    if (sealEl && intro.sealText) sealEl.textContent = intro.sealText;
    if (btnEnterStory && intro.buttonText) btnEnterStory.textContent = intro.buttonText;
  }

  function openIntroEnvelopeOverlay() {
    if (!introOverlay) return;
    envelopeWrapper.classList.remove('is-open');
    introOverlay.classList.remove('closing');
    introOverlay.classList.add('active');
    introOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeIntroEnvelopeOverlay() {
    if (!introOverlay) return;
    try {
      const yr = String(new Date().getFullYear());
      localStorage.setItem('our_scrapbook_intro_seen', '1');
      localStorage.setItem('our_scrapbook_intro_jan1_year', yr);
    } catch (_) {}
    introOverlay.classList.add('closing');
    setTimeout(() => {
      introOverlay.classList.remove('active', 'closing');
      introOverlay.setAttribute('aria-hidden', 'true');
    }, 450);
  }

  function triggerWaxSealPetalBurst(originEl) {
    if (!originEl) return;
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const palette = ['#D96B73', '#F2B5B9', '#E6BF7A', '#C8524A', '#F7D9A8'];
    const total = 18;
    for (let i = 0; i < total; i++) {
      const el = document.createElement('span');
      const isHeart = i % 4 === 0;
      el.className = isHeart ? 'seal-burst-particle is-heart' : 'seal-burst-particle is-petal';
      if (isHeart) el.textContent = '♥';
      else el.style.background = palette[i % palette.length];
      el.style.color = palette[i % palette.length];
      const angle = (Math.PI * 2 * i) / total + (Math.random() * 0.35 - 0.175);
      const dist = 56 + Math.random() * 92;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 24;
      const rot = Math.round(Math.random() * 320 - 160);
      el.style.left = `${cx}px`;
      el.style.top = `${cy}px`;
      el.style.setProperty('--bx', `${dx.toFixed(1)}px`);
      el.style.setProperty('--by', `${dy.toFixed(1)}px`);
      el.style.setProperty('--br', `${rot}deg`);
      el.style.animationDelay = `${Math.round(Math.random() * 90)}ms`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1350);
    }
  }

  if (btnWaxSeal) {
    btnWaxSeal.addEventListener('click', () => {
      if (introOverlay && introOverlay.classList.contains('is-countdown-locked')) {
        // Playful gentle "not yet!" shake if she taps before midnight
        btnWaxSeal.classList.remove('is-locked-shake');
        void btnWaxSeal.offsetWidth;
        btnWaxSeal.classList.add('is-locked-shake');
        const footerEl = document.getElementById('countdown-footer');
        if (footerEl) {
          footerEl.classList.remove('is-nudge');
          void footerEl.offsetWidth;
          footerEl.classList.add('is-nudge');
        }
        setTimeout(() => btnWaxSeal.classList.remove('is-locked-shake'), 480);
        return;
      }
      ensureAudioCtx();
      playChimeSound(523.25);
      btnWaxSeal.classList.remove('is-midnight-unlocked');
      triggerWaxSealPetalBurst(btnWaxSeal);
      envelopeWrapper.classList.add('is-open');
    });
  }
  if (btnEnterStory) {
    btnEnterStory.addEventListener('click', () => {
      if (!envelopeWrapper.classList.contains('is-open') || (introOverlay && introOverlay.classList.contains('is-countdown-locked'))) {
        return;
      }
      playPaperFlipSound();
      closeIntroEnvelopeOverlay();
    });
  }
  if (btnSkipIntro) {
    btnSkipIntro.addEventListener('click', closeIntroEnvelopeOverlay);
  }
  if (btnReplayEnvelope) {
    btnReplayEnvelope.addEventListener('click', () => {
      playPaperFlipSound();
      openIntroEnvelopeOverlay();
    });
  }

  // --- 5. PLAYFUL DESK PROPS & LOWER RACK ANIMATED PAGE-PEEKING SCRAPBOOKS ---
  function getMemoryInsidePreview(memory, step = 0) {
    if (!memory) return null;
    const allPhotos = collectMemoryPhotos(memory);
    if (!allPhotos.length) return null;
    // Prefer inside page photos (index >= 1) when available so peeking shows inside pages!
    if (allPhotos.length > 1) {
      const insidePool = allPhotos.slice(1);
      return insidePool[Math.abs(step) % insidePool.length];
    }
    return allPhotos[0];
  }

  function renderMiniBookCard(containerEl, memory, animate = false, previewStep = 0) {
    if (!containerEl) return;
    if (!memory) {
      containerEl.style.display = 'none';
      return;
    }
    containerEl.style.display = '';
    const c = memory.cover || {};
    const coverPhotos = getCoverPhotos(c);
    const isDual = coverPhotos.length >= 2;
    const title = c.title || memory.title || 'Our Memory';
    const dObj = new Date(memory.date + 'T00:00:00');
    const shortDate = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const stampTxt = c.stamp || shortDate;
    const insidePeek = getMemoryInsidePreview(memory, previewStep);
    const pageCount = (memory.pages ? memory.pages.length : 0) + 1;

    const buildHTML = () => {
      const photosHtml = coverPhotos.length
        ? `<div class="mini-book-cover-bg ${isDual ? 'is-dual' : ''}">
            ${coverPhotos.slice(0, 2).map(ph => `<img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="" />`).join('')}
          </div>`
        : '';

      const insidePeekHtml = insidePeek
        ? `<div class="mini-book-inside-peek" aria-hidden="true">
            <img src="${escapeAttr(insidePeek.src)}" alt="" loading="lazy" />
            <span class="mini-book-inside-caption">${escapeAttr(title)} • ${pageCount}p</span>
          </div>`
        : '';

      const ringsHtml = `<div class="mini-book-spine" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>`;

      containerEl.innerHTML = `
        ${ringsHtml}
        ${insidePeekHtml}
        <div class="mini-book-cover-face">
          ${photosHtml}
          <div class="mini-book-scrim" aria-hidden="true"></div>
          <div class="mini-book-header">
            <span class="mini-book-stamp">${escapeAttr(stampTxt)}</span>
            <strong class="mini-book-title">${escapeAttr(title)}</strong>
          </div>
          <span class="mini-book-open-chip">Open Book ➔</span>
        </div>
      `;
      containerEl.setAttribute('data-reel-date', memory.date);
      containerEl.setAttribute('title', `Open "${title}" (${shortDate})`);
      containerEl.setAttribute('aria-label', `Open scrapbook ${title}`);
      if (animate) containerEl.classList.remove('is-swapping');
    };

    if (animate) {
      containerEl.classList.remove('is-peeking');
      containerEl.classList.add('is-swapping');
      setTimeout(buildHTML, 220);
    } else {
      buildHTML();
    }
  }

  function startMonthPhotoReel(mItem) {
    if (monthReelTimer) {
      clearInterval(monthReelTimer);
      monthReelTimer = null;
    }
    if (rackPeekTimer) {
      clearInterval(rackPeekTimer);
      rackPeekTimer = null;
    }
    if (!staticShelfBooks || !mItem || !mItem.memories || !mItem.memories.length) return;

    // 100% Static 3:4 Scrapbook Shelf — pure hard-printed covers, zero peeking or auto-swapping!
    staticShelfBooks.innerHTML = '';
    staticShelfBooks.scrollLeft = 0;
    mItem.memories.forEach((memory) => {
      const c = memory.cover || {};
      const coverPhotos = getCoverPhotos(c);
      const isDual = coverPhotos.length >= 2;
      const title = c.title || memory.title || 'Our Memory';
      const dObj = new Date(memory.date + 'T00:00:00');
      const shortDate = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const stampTxt = c.stamp || shortDate;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'static-shelf-book';
      btn.setAttribute('data-date', memory.date);
      btn.setAttribute('title', `${title} (${shortDate})`);
      btn.setAttribute('aria-label', `Open scrapbook ${title}`);

      const photosHtml = coverPhotos.length
        ? `<div class="static-book-bg ${isDual ? 'is-dual' : ''}">
            ${coverPhotos.slice(0, 2).map(ph => `<img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="" loading="lazy" />`).join('')}
          </div>`
        : '';

      btn.innerHTML = `
        <div class="static-book-spiral" aria-hidden="true">
          <span class="mini-coil"></span><span class="mini-coil"></span><span class="mini-coil"></span>
          <span class="mini-coil"></span><span class="mini-coil"></span><span class="mini-coil"></span>
        </div>
        <div class="static-book-cover-clip">
          ${photosHtml}
          <div class="static-book-scrim" aria-hidden="true"></div>
          <div class="static-book-header">
            <span class="static-book-date">${escapeAttr(stampTxt)}</span>
            <strong class="static-book-title">${escapeAttr(title)}</strong>
          </div>
        </div>
      `;

      btn.addEventListener('click', () => {
        btn.blur();
        pendingEntryEdge = 'start';
        playPaperFlipSound();
        navigateToDate(memory.date);
      });

      staticShelfBooks.appendChild(btn);
    });
  }

  function initDeskProps() {
    // 2x4 Upright White Pinned Polaroids Wall (21 pure two-of-us couple selfies — zero solo/group/landscape!)
    const PINNED_POLAROID_PHOTOS = [
      { src: 'images/2026-02-08/PXL_20260208_120538766.jpg', caption: 'First Mela' },
      { src: 'images/2026-02-11/PXL_20260211_101125843.jpg', caption: 'Promise Day' },
      { src: 'images/2026-02-13/PXL_20260213_110125620.jpg', caption: 'First Lunch' },
      { src: 'images/2026-05-28/PXL_20260528_105758423.jpg', caption: 'Baskin Robbins' },
      { src: 'images/2026-05-28/PXL_20260528_120352757.jpg', caption: 'Eco Park' },
      { src: 'images/2026-05-29/PXL_20260529_121128241.jpg', caption: 'Movie Date' },
      { src: 'images/2026-05-31/PXL_20260531_125805996.jpg', caption: 'Shopping' },
      { src: 'images/2026-06-01/PXL_20260601_142431747.jpg', caption: '5 Months' },
      { src: 'images/2026-06-02/PXL_20260602_124000556.jpg', caption: 'Birthday' },
      { src: 'images/2026-06-04/PXL_20260604_132735321.jpg', caption: 'Cheesecake' },
      { src: 'images/2026-06-06/PXL_20260606_143425464.jpg', caption: 'June Finale' },
      { src: 'images/2026-10-14/PXL_20261014_124628342.jpg', caption: 'Dinner Date' },
      { src: 'images/2026-10-14/PXL_20261014_102441610.jpg', caption: 'Mirror' },
      { src: 'images/2026-10-15/PXL_20261015_110145113.jpg', caption: 'Movie & Dinner' },
      { src: 'images/2026-10-16/PXL_20261016_161836777_c.jpg', caption: 'Shosthi' },
      { src: 'images/2026-10-17/PXL_20261017_142653898.jpg', caption: 'Shaptami' },
      { src: 'images/2026-10-17/PXL_20261017_153204372.jpg', caption: 'Pandal Hop' },
      { src: 'images/2026-10-18/PXL_20261018_165614325.jpg', caption: 'Shaptami II' },
      { src: 'images/2026-10-19/PXL_20261019_181805501.jpg', caption: 'Ashtami' },
      { src: 'images/2026-10-20/PXL_20261020_125249880.jpg', caption: 'Navami' },
      { src: 'images/2026-11-03/PXL_20261103_083047170.jpg', caption: 'Airport Tata' }
    ];

    const PUSHPIN_SVG = `
      <svg class="polaroid-pin-svg" viewBox="0 0 28 32" width="18" height="21" aria-hidden="true">
        <g transform="rotate(24 14 16)">
          <ellipse cx="14" cy="28" rx="3" ry="1.4" fill="rgba(0,0,0,0.22)"/>
          <line x1="14" y1="18" x2="14" y2="27" stroke="#A7A7A7" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="14" cy="17" rx="7.2" ry="3.2" fill="#D82E66"/>
          <path d="M9.8 7.5 L18.2 7.5 L16.8 16.5 L11.2 16.5 Z" fill="#EC407A"/>
          <ellipse cx="14" cy="7.5" rx="6.2" ry="2.8" fill="#F46696"/>
          <ellipse cx="12.5" cy="6.8" rx="2.4" ry="1" fill="rgba(255,255,255,0.45)"/>
        </g>
      </svg>
    `;

    if (pinnedPolaroidsRow) {
      const tilts = ['-2.6deg', '1.8deg', '-1.4deg', '2.3deg', '1.9deg', '-2.2deg', '1.5deg', '-2.4deg'];

      refreshPinboardWall = () => {
        // Pick 8 distinct photos for 2 rows x 4 columns on every home visit / PWA resume
        const poolIndices = PINNED_POLAROID_PHOTOS.map((_, i) => i);
        for (let i = poolIndices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [poolIndices[i], poolIndices[j]] = [poolIndices[j], poolIndices[i]];
        }
        const activeIndices = poolIndices.slice(0, 8);

        pinnedPolaroidsRow.innerHTML = '';
        activeIndices.forEach((photoIdx, slotIdx) => {
          const item = PINNED_POLAROID_PHOTOS[photoIdx];
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `studio-polaroid slot-${slotIdx}`;
          card.style.setProperty('--p-tilt', tilts[slotIdx]);
          card.setAttribute('title', 'Tap to swap photo');
          card.innerHTML = `
            ${PUSHPIN_SVG}
            <div class="studio-polaroid-img-wrap">
              <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.caption)}" />
            </div>
            <span class="studio-polaroid-title">${escapeAttr(item.caption)}</span>
          `;

          card.addEventListener('click', () => {
            card.blur();
            playPaperFlipSound();
            card.classList.add('is-swapping');
            setTimeout(() => {
              const candidates = PINNED_POLAROID_PHOTOS
                .map((_, i) => i)
                .filter(i => !activeIndices.includes(i));
              const nextIdx = candidates.length
                ? candidates[Math.floor(Math.random() * candidates.length)]
                : (activeIndices[slotIdx] + 1) % PINNED_POLAROID_PHOTOS.length;
              activeIndices[slotIdx] = nextIdx;
              const nextItem = PINNED_POLAROID_PHOTOS[nextIdx];
              const imgEl = card.querySelector('img');
              const titleEl = card.querySelector('.studio-polaroid-title');
              if (imgEl) {
                imgEl.src = nextItem.src;
                imgEl.alt = nextItem.caption;
              }
              if (titleEl) titleEl.textContent = nextItem.caption;
              card.classList.remove('is-swapping');
            }, 140);
          });

          pinnedPolaroidsRow.appendChild(card);
        });
      };

      refreshPinboardWall();
    }
  }

  // --- 6. PRINTED EDITORIAL PHOTO CALENDAR ENGINE ---
  function renderTentTopSpiral() {
    if (!tentTopSpiral) return;
    tentTopSpiral.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const ring = document.createElement('div');
      ring.className = 'tent-spiral-coil';
      ring.innerHTML = `<span class="tent-coil-wire"></span><span class="tent-coil-shadow"></span>`;
      tentTopSpiral.appendChild(ring);
    }
  }

  function getEditorialMonthMeta(mItem) {
    if (mItem.isCustomRange) {
      const [, sm] = mItem.startDate.split('-');
      const [, em] = mItem.endDate.split('-');
      const startObj = new Date(mItem.startDate + 'T00:00:00');
      const endObj = new Date(mItem.endDate + 'T00:00:00');
      const m1 = startObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      const m2 = endObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      return {
        num: `${sm}–${em}`,
        label: `${m1} – ${m2}`,
        isRange: true
      };
    }
    const mm = String(mItem.month + 1).padStart(2, '0');
    const monthOnly = new Date(mItem.year, mItem.month, 1)
      .toLocaleDateString('en-US', { month: 'long' })
      .toUpperCase();
    return { num: mm, label: monthOnly, isRange: false };
  }

  // 15 Visually Proofed Fixed Collages (5 per calendar sheet — 1-way randomization on reload!)
  // Every photo & crop has been visually verified: couple-only heroes, zero cut faces, zero scenery/food.
  const CURATED_MONTH_COLLAGES = {
    '2026-02': [
      {
        layout: 'hero-left-4',
        hero: { src: 'images/2026-02-13/PXL_20260213_110125620.jpg', focus: 'center' },
        subs: [
          'images/2026-02-07/PXL_20260207_142637746.jpg',
          'images/2026-02-08/PXL_20260208_114423836.jpg',
          'images/2026-02-11/PXL_20260211_101125843.jpg',
          'images/2026-02-13/PXL_20260213_110402946.jpg'
        ]
      },
      {
        layout: 'hero-center-4',
        hero: { src: 'images/2026-02-08/PXL_20260208_120538766.jpg', focus: 'center' },
        subs: [
          'images/2026-02-07/PXL_20260207_142637746.jpg',
          'images/2026-02-11/PXL_20260211_101125843.jpg',
          { src: 'images/2026-02-13/PXL_20260213_110125620.jpg', focus: 'center' },
          'images/2026-02-13/PXL_20260213_110402946.jpg'
        ]
      },
      {
        layout: 'hero-right-4',
        hero: 'images/2026-02-07/PXL_20260207_142637746.jpg',
        subs: [
          'images/2026-02-08/PXL_20260208_114423836.jpg',
          { src: 'images/2026-02-08/PXL_20260208_120538766.jpg', focus: 'center' },
          'images/2026-02-11/PXL_20260211_101125843.jpg',
          'images/2026-02-13/PXL_20260213_110402946.jpg'
        ]
      },
      {
        layout: 'hero-left-2',
        hero: 'images/2026-02-13/PXL_20260213_110402946.jpg',
        subs: [
          { src: 'images/2026-02-11/PXL_20260211_101008627.jpg', focus: 'center' },
          { src: 'images/2026-02-13/PXL_20260213_105609347.jpg', focus: 'center' }
        ]
      },
      {
        layout: 'hero-right-2',
        hero: 'images/2026-02-08/PXL_20260208_114423836.jpg',
        subs: [
          { src: 'images/2026-02-11/PXL_20260211_100946010.jpg', focus: 'center' },
          { src: 'images/2026-02-13/PXL_20260213_105609347.jpg', focus: 'center' }
        ]
      }
    ],

    '2026-05-06': [
      {
        layout: 'hero-left-4',
        hero: 'images/2026-05-28/PXL_20260528_105758423.jpg',
        subs: [
          'images/2026-05-29/PXL_20260529_121128241.jpg',
          'images/2026-06-02/PXL_20260602_124000556.jpg',
          'images/2026-06-04/PXL_20260604_132735321.jpg',
          'images/2026-06-06/PXL_20260606_143425464.jpg'
        ]
      },
      {
        layout: 'hero-center-4',
        hero: 'images/2026-06-02/PXL_20260602_124000556.jpg',
        subs: [
          'images/2026-06-01/PXL_20260601_142431747.jpg',
          'images/2026-06-02/PXL_20260602_123019204.jpg',
          'images/2026-06-04/PXL_20260604_134123923.jpg',
          'images/2026-05-31/PXL_20260531_125805996.jpg'
        ]
      },
      {
        layout: 'hero-right-4',
        hero: 'images/2026-06-06/PXL_20260606_143425464.jpg',
        subs: [
          'images/2026-05-28/PXL_20260528_110102997.jpg',
          'images/2026-05-31/PXL_20260531_125805996.jpg',
          'images/2026-06-02/PXL_20260602_102441256.jpg',
          'images/2026-06-01/PXL_20260601_142513516.jpg'
        ]
      },
      {
        layout: 'hero-left-2',
        hero: 'images/2026-05-29/PXL_20260529_121128241.jpg',
        subs: [
          { src: 'images/2026-06-03/PXL_20260603_121250105.jpg', focus: 'center' },
          { src: 'images/2026-06-06/PXL_20260606_121557320.jpg', focus: 'center' }
        ]
      },
      {
        layout: 'hero-right-2',
        hero: 'images/2026-06-04/PXL_20260604_132735321.jpg',
        subs: [
          { src: 'images/2026-06-02/PXL_20260602_095049512.jpg', focus: 'center' },
          { src: 'images/2026-06-03/PXL_20260603_142951052.jpg', focus: 'center' }
        ]
      }
    ],

    '2026-10-11': [
      {
        layout: 'hero-left-4',
        hero: 'images/2026-10-15/PXL_20261015_110145113.jpg',
        subs: [
          'images/2026-10-17/PXL_20261017_153204372.jpg',
          'images/2026-10-18/PXL_20261018_155210403.jpg',
          'images/2026-10-19/PXL_20261019_181805501.jpg',
          'images/2026-11-03/PXL_20261103_083047170.jpg'
        ]
      },
      {
        layout: 'hero-center-4',
        hero: { src: 'images/2026-10-20/PXL_20261020_125249880.jpg', focus: 'center' },
        subs: [
          { src: 'images/2026-10-16/PXL_20261016_155136688.jpg', focus: 'center' },
          'images/2026-10-17/PXL_20261017_153218079.jpg',
          'images/2026-10-18/PXL_20261018_165614325.jpg',
          'images/2026-10-19/PXL_20261019_164100648.jpg'
        ]
      },
      {
        layout: 'hero-right-4',
        hero: 'images/2026-11-03/PXL_20261103_083047170.jpg',
        subs: [
          'images/2026-10-14/PXL_20261014_124628342.jpg',
          'images/2026-10-15/PXL_20261015_141507944.jpg',
          'images/2026-10-17/PXL_20261017_153204372.jpg',
          'images/2026-10-20/PXL_20261020_125324176.jpg'
        ]
      },
      {
        layout: 'hero-left-2',
        hero: 'images/2026-10-19/PXL_20261019_181805501.jpg',
        subs: [
          { src: 'images/2026-10-20/PXL_20261020_125238519.jpg', focus: 'center' },
          { src: 'images/2026-10-18/PXL_20261018_165648344.jpg', focus: 'center' }
        ]
      },
      {
        layout: 'hero-right-2',
        hero: 'images/2026-10-18/PXL_20261018_155210403.jpg',
        subs: [
          { src: 'images/2026-10-19/PXL_20261019_181515425.jpg', focus: 'center' },
          { src: 'images/2026-10-15/PXL_20261015_110239708.jpg', focus: 'center' }
        ]
      }
    ]
  };

  // Fresh on every month flip & home return — pure 1-way randomization with anti-repeat!
  const lastMonthCollageIdx = {};

  function normalizeCollageItem(item) {
    if (!item) return null;
    if (typeof item === 'string') return { src: item, focus: '' };
    return { src: item.src, focus: item.focus || '' };
  }

  function getOrBuildMonthCollage(mItem) {
    const key = mItem.id || mItem.ym || 'month';

    const curated = CURATED_MONTH_COLLAGES[key];
    if (Array.isArray(curated) && curated.length) {
      const prevIdx = lastMonthCollageIdx[key];
      const candidates = curated.length > 1
        ? curated.map((_, idx) => idx).filter(idx => idx !== prevIdx)
        : [0];
      const nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
      lastMonthCollageIdx[key] = nextIdx;
      const pick = curated[nextIdx];
      return {
        layout: pick.layout,
        hero: normalizeCollageItem(pick.hero),
        subs: (pick.subs || []).map(normalizeCollageItem).filter(Boolean)
      };
    }

    // Fallback for any future unconfigured month sheet
    const all = [];
    const seen = new Set();
    (mItem.memories || []).forEach(mem => {
      collectMemoryPhotos(mem).forEach(ph => {
        if (ph.src && !seen.has(ph.src)) {
          seen.add(ph.src);
          all.push({ src: ph.src, focus: ph.focus || '' });
        }
      });
    });
    return { layout: 'hero-left-2', hero: all[0] || null, subs: all.slice(1, 3) };
  }

  function renderEditorialCollageHTML(mItem) {
    const { layout, hero, subs } = getOrBuildMonthCollage(mItem);
    const cell = (item, cls = '') => {
      if (!item || !item.src) return '';
      const fCls = focusClass(item);
      return `<div class="collage-cell ${cls}"><img src="${escapeAttr(item.src)}" class="${fCls}" alt="" /></div>`;
    };

    if (layout === 'hero-left-4' && subs.length >= 4) {
      return `
        <div class="editorial-collage layout-hero-left-4">
          ${cell(hero, 'is-hero')}
          <div class="collage-subgrid-2x2">
            ${subs.slice(0, 4).map(s => cell(s)).join('')}
          </div>
        </div>
      `;
    }

    if (layout === 'hero-right-4' && subs.length >= 4) {
      return `
        <div class="editorial-collage layout-hero-right-4">
          <div class="collage-subgrid-2x2">
            ${subs.slice(0, 4).map(s => cell(s)).join('')}
          </div>
          ${cell(hero, 'is-hero')}
        </div>
      `;
    }

    if (layout === 'hero-center-4' && subs.length >= 4) {
      return `
        <div class="editorial-collage layout-hero-center-4">
          <div class="collage-stack-2">
            ${cell(subs[0])}
            ${cell(subs[1])}
          </div>
          ${cell(hero, 'is-hero')}
          <div class="collage-stack-2">
            ${cell(subs[2])}
            ${cell(subs[3])}
          </div>
        </div>
      `;
    }

    if (layout === 'hero-right-2' && subs.length >= 2) {
      return `
        <div class="editorial-collage layout-hero-right-2">
          <div class="collage-stack-2 is-horiz-stack">
            ${cell(subs[0])}
            ${cell(subs[1])}
          </div>
          ${cell(hero, 'is-hero')}
        </div>
      `;
    }

    // Default: hero-left-2 (3 photos: hero left + 2 stacked horizontal photos right)
    return `
      <div class="editorial-collage layout-hero-left-2">
        ${cell(hero, 'is-hero')}
        <div class="collage-stack-2 is-horiz-stack">
          ${cell(subs[0] || hero)}
          ${cell(subs[1] || hero)}
        </div>
      </div>
    `;
  }

  function renderTentCalendar(monthIndex, animateDirection = null) {
    if (!monthsData.length || !tentCalendarCard) return;
    monthIndex = Math.max(0, Math.min(monthIndex, monthsData.length - 1));
    currentMonthIndex = monthIndex;

    const mItem = monthsData[monthIndex];
    const meta = getEditorialMonthMeta(mItem);

    const cardHtml = `
      <div class="editorial-photo-slot">
        ${renderEditorialCollageHTML(mItem)}
      </div>

      <div class="editorial-cal-body">
        <div class="editorial-month-meta">
          <span class="editorial-month-num ${meta.isRange ? 'is-range' : ''}">${meta.num}</span>
          <span class="editorial-month-rule" aria-hidden="true"></span>
          <span class="editorial-month-label">${meta.label}</span>
        </div>

        <div class="editorial-cal-grid-wrap">
          <div class="editorial-weekdays">
            <span class="is-sun">SU</span><span>MO</span><span>TU</span><span>WE</span><span>TH</span><span>FR</span><span>SA</span>
          </div>
          <div class="tent-days-grid editorial-days-grid">
            ${renderDaysGridHTML(mItem)}
          </div>
        </div>
      </div>
    `;

    tentCalendarCard.innerHTML = cardHtml;

    if (animateDirection === 'up') {
      playPaperFlipSound();
      tentCalendarCard.classList.remove('anim-flip-up', 'anim-flip-down');
      void tentCalendarCard.offsetWidth;
      tentCalendarCard.classList.add('anim-flip-up');
    } else if (animateDirection === 'down') {
      playPaperFlipSound();
      tentCalendarCard.classList.remove('anim-flip-up', 'anim-flip-down');
      void tentCalendarCard.offsetWidth;
      tentCalendarCard.classList.add('anim-flip-down');
    }

    const activeBtns = tentCalendarCard.querySelectorAll('.tent-day.has-memory');
    activeBtns.forEach(btn => {
      const dateStr = btn.getAttribute('data-date');

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        playPaperFlipSound();
        navigateToDate(dateStr);
      });
    });

    if (btnMonthPrev) btnMonthPrev.disabled = (monthIndex === 0);
    if (btnMonthNext) btnMonthNext.disabled = (monthIndex === monthsData.length - 1);

    updateMiniMonthStripHighlight();
    startMonthPhotoReel(mItem);
  }

  function hideCalendarHoverPeek() {
    if (calendarHoverPeek) calendarHoverPeek.classList.remove('visible');
  }

  function renderDaysGridHTML(mItem) {
    let html = '';

    const buildDayCell = (d, fullDateStr, extraCls = '', monthTag = '', isSunday = false) => {
      const mem = memoryMap.get(fullDateStr);
      const sunCls = isSunday ? 'is-sunday' : '';
      const tagHtml = monthTag ? `<span class="split-month-tag">${monthTag}</span>` : '';
      if (mem) {
        const title = (mem.cover && mem.cover.title) || mem.title || 'Our Date';
        return `
          <button class="tent-day has-memory ${extraCls} ${sunCls}" data-date="${fullDateStr}" title="${escapeAttr(title)} (${fullDateStr})" aria-label="Date on ${fullDateStr}: ${escapeAttr(title)}">
            ${tagHtml}
            <span class="day-num">${d}</span>
            <span class="heart-dot" aria-hidden="true">♥</span>
          </button>
        `;
      }
      return `
        <div class="tent-day plain-day ${extraCls} ${sunCls}" data-day="${d}">
          ${tagHtml}
          <span class="day-num">${d}</span>
        </div>
      `;
    };

    if (mItem.isCustomRange) {
      const [sy, sm, sd] = mItem.startDate.split('-').map(Number);
      const [ey, em, ed] = mItem.endDate.split('-').map(Number);
      const startObj = new Date(sy, sm - 1, sd);
      const endObj = new Date(ey, em - 1, ed);
      const firstMonth = startObj.getMonth();

      for (let i = 0; i < startObj.getDay(); i++) {
        html += `<div class="tent-day blank-day"></div>`;
      }

      const cur = new Date(sy, sm - 1, sd);
      while (cur <= endObj) {
        const y = cur.getFullYear();
        const m = cur.getMonth();
        const d = cur.getDate();
        const fullDateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isSecondMonth = m !== firstMonth;
        const extraCls = isSecondMonth ? 'split-second-month' : 'split-first-month';
        let monthTag = '';
        if (d === 1 || (y === sy && m === sm - 1 && d === sd)) {
          monthTag = cur.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
        }
        html += buildDayCell(d, fullDateStr, extraCls, monthTag, cur.getDay() === 0);
        cur.setDate(cur.getDate() + 1);
      }
      return html;
    }

    for (let i = 0; i < mItem.firstDayWeekday; i++) {
      html += `<div class="tent-day blank-day"></div>`;
    }

    for (let d = 1; d <= mItem.totalDays; d++) {
      const dayFormatted = d.toString().padStart(2, '0');
      const fullDateStr = `${mItem.ym}-${dayFormatted}`;
      const isSun = ((mItem.firstDayWeekday + d - 1) % 7 === 0);
      html += buildDayCell(d, fullDateStr, '', '', isSun);
    }
    return html;
  }

  // --- 7. MINIATURE MONTH FILMSTRIP (DESKTOP ONLY) ---
  function renderMiniMonthStrip() {
    if (!calendarMiniStrip) return;
    calendarMiniStrip.innerHTML = '';

    monthsData.forEach((mItem, idx) => {
      const btn = document.createElement('button');
      btn.className = `mini-month-card ${idx === currentMonthIndex ? 'is-active' : ''}`;
      btn.setAttribute('data-index', idx);
      btn.setAttribute('title', `Go to ${mItem.monthName}`);
      btn.innerHTML = `<span class="mini-month-txt">${mItem.monthShort}</span>`;
      btn.addEventListener('click', () => {
        btn.blur();
        const dir = idx > currentMonthIndex ? 'up' : 'down';
        renderTentCalendar(idx, dir);
      });
      calendarMiniStrip.appendChild(btn);
    });
  }

  function updateMiniMonthStripHighlight() {
    if (!calendarMiniStrip) return;
    const cards = calendarMiniStrip.querySelectorAll('.mini-month-card');
    cards.forEach((c, idx) => {
      c.classList.toggle('is-active', idx === currentMonthIndex);
    });
  }

  function flipMonthUp() {
    if (currentMonthIndex < monthsData.length - 1) {
      renderTentCalendar(currentMonthIndex + 1, 'up');
    }
  }

  function flipMonthDown() {
    if (currentMonthIndex > 0) {
      renderTentCalendar(currentMonthIndex - 1, 'down');
    }
  }

  if (btnMonthNext) btnMonthNext.addEventListener('click', flipMonthUp);
  if (btnMonthPrev) btnMonthPrev.addEventListener('click', flipMonthDown);

  let calTouchStartY = 0;
  if (tentCalendarCard) {
    tentCalendarCard.addEventListener('touchstart', (e) => {
      calTouchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    tentCalendarCard.addEventListener('touchend', (e) => {
      const diffY = e.changedTouches[0].screenY - calTouchStartY;
      if (Math.abs(diffY) > 30) {
        if (diffY < 0) flipMonthUp();
        else flipMonthDown();
      }
    }, { passive: true });
  }

  // --- 8. SPIRAL BINDING FOR SCRAPBOOK ---
  function renderSpiralRings() {
    spiralBinding.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      const ring = document.createElement('div');
      ring.className = 'spiral-ring';
      ring.innerHTML = `
        <span class="ring-hole left-hole"></span>
        <span class="ring-wire"></span>
        <span class="ring-hole right-hole"></span>
      `;
      spiralBinding.appendChild(ring);
    }
  }

  // --- 9. SCRAPBOOK PAGE COMPILER & RENDERERS (ALL 8 LAYOUTS!) ---
  function buildBookPagesList(memory) {
    const pages = [];

    pages.push({
      pageType: 'cover',
      cover: memory.cover || {
        title: memory.title,
        subtitle: memory.subtitle,
        stamp: memory.date,
        vibe: "Special Date ✨",
        heroPhoto: memory.photos && memory.photos[0] ? memory.photos[0] : null
      }
    });

    if (memory.pages && Array.isArray(memory.pages)) {
      memory.pages.forEach((p, idx) => {
        pages.push({
          pageType: 'inside',
          pageIndex: idx,
          ...p
        });
      });
    }

    return pages;
  }

  function buildRewindPagesList() {
    const totalDates = sortedMemories.length;
    let totalPhotos = 0;
    let totalPages = 0;
    const locations = new Set();

    sortedMemories.forEach(mem => {
      totalPhotos += collectMemoryPhotos(mem).length;
      totalPages += (mem.pages ? mem.pages.length : 0) + 1;
      const locList = (mem.cover && Array.isArray(mem.cover.locations))
        ? mem.cover.locations
        : ((mem.cover && mem.cover.location) || mem.location ? [(mem.cover && mem.cover.location) || mem.location] : []);
      locList.forEach(l => { if (l) locations.add(l); });
    });

    const fl = (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.finaleLetter)
      ? STORY_CONFIG.finaleLetter
      : {
          badge: "HAPPY 1ST ANNIVERSARY • 1 JANUARY",
          heading: "Here's to Every Chapter Ahead",
          body: "Thank you for making this first year unforgettable.",
          signOff: "Forever yours, Mukut ❤️"
        };

    const startStr = (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.anniversaryDate) ? STORY_CONFIG.anniversaryDate : '2026-01-01';
    const startObj = new Date(startStr + 'T00:00:00');
    const daysTogether = Math.max(1, Math.floor((new Date() - startObj) / (1000 * 60 * 60 * 24)) + 1);

    return [
      {
        pageType: 'rewind-stats',
        stats: {
          totalDates,
          totalPhotos,
          totalPages,
          daysTogether,
          locations: [...locations]
        }
      },
      {
        pageType: 'rewind-letter',
        letter: fl
      }
    ];
  }

  function getRandomSticker() {
    // Removed generic random stickers ("Core Memory", "Cutie", etc.) in favor of personalized notes!
    return '';
  }

  function formatNoteHtml(text) {
    if (!text) return '';
    return String(text).replace(/\n/g, '<br>');
  }

  function renderSongBadge(song) {
    if (!song || !song.title) return '';
    const inner = `<span class="song-icon">🎵</span><span>${escapeAttr(song.title)}${song.artist ? ' — ' + escapeAttr(song.artist) : ''}</span>`;
    if (song.url) {
      return `<a class="song-cassette-badge" href="${escapeAttr(song.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    }
    return `<div class="song-cassette-badge">${inner}</div>`;
  }

  const PAPER_STOCK_CLASSES = [
    'paper-stock-plain',
    'paper-stock-dotgrid',
    'paper-stock-lined',
    'paper-stock-grid'
  ];

  let currentBookPaperStock = 'paper-stock-dotgrid';
  let currentBookDoodleOffset = 0;
  let lastBookPaletteIdx = -1;
  let lastBookPaperStock = '';
  let refreshPinboardWall = null;

  function getPaperStockClass() {
    return currentBookPaperStock;
  }

  function renderPhotoAttachment(seed = 0, positionHint = 'top') {
    const r = Math.abs(seed + Math.floor(Math.random() * 5)) % 5;
    const posCls = positionHint === 'left' ? 'washi-left' : (positionHint === 'right' ? 'washi-right' : 'washi-top-center');
    if (r === 0) return `<div class="washi-tape ${posCls} washi-pattern-gingham"></div>`;
    if (r === 1) return `<div class="washi-tape ${posCls} washi-pattern-polka"></div>`;
    if (r === 2) return `<div class="washi-tape ${posCls} washi-pattern-stripes"></div>`;
    if (r === 3) return `<div class="washi-tape ${posCls} washi-pattern-kraft"></div>`;
    return `
      <div class="brass-paperclip-pin" aria-hidden="true">
        <svg viewBox="0 0 28 54" width="22" height="42" fill="none">
          <path d="M9 14 L9 38 C9 44, 19 44, 19 38 L19 11 C19 4, 7 4, 7 11 L7 36" stroke="#C59B4E" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M10.5 14 L10.5 37 C10.5 41.5, 17.5 41.5, 17.5 37 L17.5 11.5" stroke="#F6DF9C" stroke-width="1" stroke-linecap="round" opacity="0.8"/>
        </svg>
      </div>
    `;
  }

  function renderPaperCutDoodles(seed = 0, mode = 'diagonal') {
    // 5 playful cartoonistic die-cut paper sticker sets (white paper contour + soft shadow)
    // Tappable! Clicking a doodle triggers a playful wiggle + floating heart/sparkle burst.
    const STICKERS = {
      butterfly: `
        <svg viewBox="0 0 96 86" width="76" height="68" fill="none">
          <path d="M48 36 C36 10, 8 10, 12 34 C14 44, 24 47, 34 46 C20 50, 18 68, 32 72 C41 74, 46 62, 48 54 C50 62, 55 74, 64 72 C78 68, 76 50, 62 46 C72 47, 82 44, 84 34 C88 10, 60 10, 48 36 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10" stroke-linejoin="round"/>
          <path d="M48 38 C36 12, 10 13, 14 34 C16 44, 28 47, 45 44 Z" fill="#F9A8B8" stroke="#6E3B46" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M48 38 C60 12, 86 13, 82 34 C80 44, 68 47, 51 44 Z" fill="#F9A8B8" stroke="#6E3B46" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M46 46 C28 48, 20 65, 33 70 C41 72, 46 60, 47 51 Z" fill="#FFD6A5" stroke="#6E3B46" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M50 46 C68 48, 76 65, 63 70 C55 72, 50 60, 49 51 Z" fill="#FFD6A5" stroke="#6E3B46" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="28" cy="30" r="4.2" fill="#FFFDF8" opacity="0.88"/>
          <circle cx="68" cy="30" r="4.2" fill="#FFFDF8" opacity="0.88"/>
          <circle cx="34" cy="59" r="3" fill="#FFFDF8" opacity="0.85"/>
          <circle cx="62" cy="59" r="3" fill="#FFFDF8" opacity="0.85"/>
          <rect x="45.2" y="30" width="5.6" height="27" rx="2.8" fill="#5A3730"/>
          <path d="M46.5 30 C44 20, 38 16, 35 18" stroke="#5A3730" stroke-width="2" stroke-linecap="round"/>
          <path d="M49.5 30 C52 20, 58 16, 61 18" stroke="#5A3730" stroke-width="2" stroke-linecap="round"/>
          <circle cx="35" cy="18" r="2.2" fill="#5A3730"/>
          <circle cx="61" cy="18" r="2.2" fill="#5A3730"/>
        </svg>
      `,
      rose: `
        <svg viewBox="0 0 92 96" width="72" height="75" fill="none">
          <path d="M46 14 C62 12, 74 26, 70 42 C67 52, 58 58, 50 58 L48 84 L42 84 L44 64 C30 68, 18 62, 20 50 C22 44, 29 44, 34 48 C24 42, 20 28, 30 18 C35 14, 41 14, 46 14 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10" stroke-linejoin="round"/>
          <path d="M47 54 C46 66, 44 75, 42 84" stroke="#4D8B55" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M45 68 C33 68, 22 61, 24 52 C32 51, 41 58, 45 68 Z" fill="#7BC47F" stroke="#3B6E42" stroke-width="2" stroke-linejoin="round"/>
          <path d="M46 72 C57 70, 66 64, 65 56 C57 56, 50 62, 46 72 Z" fill="#7BC47F" stroke="#3B6E42" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="47" cy="36" r="21" fill="#F26A7E" stroke="#7A2433" stroke-width="2.2"/>
          <path d="M35 30 C39 20, 56 20, 59 31 C62 41, 52 50, 41 47 C32 45, 30 34, 38 29 C45 25, 54 30, 52 38 C50 43, 42 44, 40 39 C39 35, 44 32, 47 35" stroke="#7A2433" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <path d="M38 24 C42 21, 47 21, 50 22" stroke="#FFD0D7" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
        </svg>
      `,
      camera: `
        <svg viewBox="0 0 92 78" width="74" height="63" fill="none">
          <rect x="12" y="20" width="68" height="46" rx="12" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10"/>
          <path d="M30 20 L36 11 L56 11 L62 20 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10" stroke-linejoin="round"/>
          <path d="M31 21 L36 12 L56 12 L61 21 Z" fill="#F3C6B8" stroke="#5A3730" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="14" y="21" width="64" height="44" rx="10" fill="#FFE8D6" stroke="#5A3730" stroke-width="2.2"/>
          <rect x="14" y="33" width="64" height="19" fill="#F4A28C" opacity="0.55"/>
          <circle cx="46" cy="43" r="14" fill="#FFFDF8" stroke="#5A3730" stroke-width="2.2"/>
          <circle cx="46" cy="43" r="9" fill="#7D5A50" stroke="#5A3730" stroke-width="1.8"/>
          <circle cx="43" cy="40" r="2.6" fill="#FFFDF8" opacity="0.9"/>
          <circle cx="67" cy="29" r="3.5" fill="#FFD166" stroke="#5A3730" stroke-width="1.6"/>
        </svg>
      `,
      bow: `
        <svg viewBox="0 0 92 74" width="70" height="58" fill="none">
          <path d="M46 32 C34 14, 12 14, 14 34 C15 44, 28 45, 42 40 L26 62 L37 56 L46 42 L55 56 L66 62 L50 40 C64 45, 77 44, 78 34 C80 14, 58 14, 46 32 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10" stroke-linejoin="round"/>
          <path d="M44 38 L27 60 L37 55 L46 42 Z" fill="#F7A1B5" stroke="#7A2D39" stroke-width="2" stroke-linejoin="round"/>
          <path d="M48 38 L65 60 L55 55 L46 42 Z" fill="#F7A1B5" stroke="#7A2D39" stroke-width="2" stroke-linejoin="round"/>
          <path d="M45 35 C34 16, 13 17, 16 34 C18 44, 32 43, 45 38 Z" fill="#FFCAD4" stroke="#7A2D39" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M47 35 C58 16, 79 17, 76 34 C74 44, 60 43, 47 38 Z" fill="#FFCAD4" stroke="#7A2D39" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="46" cy="36" r="7" fill="#F26A7E" stroke="#7A2D39" stroke-width="2.2"/>
        </svg>
      `,
      coffee: `
        <svg viewBox="0 0 92 88" width="70" height="68" fill="none">
          <path d="M20 34 L64 34 L60 66 C58 75, 26 75, 24 66 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="12" stroke-linejoin="round"/>
          <path d="M63 40 C75 40, 75 58, 61 58" stroke="#FFFDF8" stroke-width="12" stroke-linecap="round"/>
          <path d="M32 25 C30 18, 36 16, 34 10" stroke="#C86A58" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
          <path d="M45 24 C43 17, 49 15, 47 9" stroke="#C86A58" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
          <path d="M62 41 C73 41, 73 57, 60 57" stroke="#6E4433" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M21 35 L63 35 L59 66 C57 74, 27 74, 25 66 Z" fill="#FFF5E6" stroke="#6E4433" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M42 60 C35 55, 34 48, 38 46 C40 45, 41.5 47, 42 48.5 C42.5 47, 44 45, 46 46 C50 48, 49 55, 42 60 Z" fill="#E86A7A"/>
        </svg>
      `,
      daisy: `
        <svg viewBox="0 0 88 88" width="68" height="68" fill="none">
          <circle cx="44" cy="44" r="32" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="8"/>
          <ellipse cx="44" cy="21" rx="8" ry="13" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="44" cy="67" rx="8" ry="13" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="21" cy="44" rx="13" ry="8" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="67" cy="44" rx="13" ry="8" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="28" cy="28" rx="8" ry="12" transform="rotate(-45 28 28)" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="60" cy="60" rx="8" ry="12" transform="rotate(-45 60 60)" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="60" cy="28" rx="8" ry="12" transform="rotate(45 60 28)" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <ellipse cx="28" cy="60" rx="8" ry="12" transform="rotate(45 28 60)" fill="#FFFDF8" stroke="#8C6D46" stroke-width="2"/>
          <circle cx="44" cy="44" r="12" fill="#FFD166" stroke="#8C5E14" stroke-width="2.2"/>
          <circle cx="40.5" cy="42.5" r="1.5" fill="#6E4433"/>
          <circle cx="47.5" cy="42.5" r="1.5" fill="#6E4433"/>
          <path d="M41 47 C42.5 49, 45.5 49, 47 47" stroke="#6E4433" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      `,
      letter: `
        <svg viewBox="0 0 90 74" width="70" height="58" fill="none">
          <rect x="12" y="16" width="66" height="44" rx="6" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="10"/>
          <rect x="14" y="18" width="62" height="40" rx="5" fill="#FFF4E0" stroke="#7A5238" stroke-width="2.2"/>
          <path d="M15 20 L45 42 L75 20" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round" fill="none"/>
          <path d="M45 47 C39 42.5, 38 37, 41.5 35 C43.2 34, 44.5 35.5, 45 36.8 C45.5 35.5, 46.8 34, 48.5 35 C52 37, 51 42.5, 45 47 Z" fill="#E86A7A" stroke="#7A2D39" stroke-width="1.5"/>
        </svg>
      `,
      rainbow: `
        <svg viewBox="0 0 96 74" width="76" height="58" fill="none">
          <path d="M16 54 A32 32 0 0 1 80 54 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="14" stroke-linejoin="round"/>
          <path d="M20 54 A28 28 0 0 1 76 54" stroke="#F9A8B8" stroke-width="7" stroke-linecap="round"/>
          <path d="M27 54 A21 21 0 0 1 69 54" stroke="#FFD6A5" stroke-width="7" stroke-linecap="round"/>
          <path d="M34 54 A14 14 0 0 1 62 54" stroke="#A8DADC" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="21" cy="54" r="9" fill="#FFFDF8" stroke="#7A6558" stroke-width="1.8"/>
          <circle cx="29" cy="56" r="7" fill="#FFFDF8" stroke="#7A6558" stroke-width="1.8"/>
          <circle cx="75" cy="54" r="9" fill="#FFFDF8" stroke="#7A6558" stroke-width="1.8"/>
          <circle cx="67" cy="56" r="7" fill="#FFFDF8" stroke="#7A6558" stroke-width="1.8"/>
        </svg>
      `,
      heart: `
        <svg viewBox="0 0 64 56" width="46" height="40" fill="none">
          <path d="M24 44 C10 34, 6 20, 15 14 C21 10, 26 15, 28 20 C30 15, 35 10, 41 14 C50 20, 46 34, 24 44 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="9" stroke-linejoin="round"/>
          <path d="M26 42 C12 33, 9 20, 17 15 C22 12, 26 16, 28 20 C30 16, 34 12, 39 15 C47 20, 44 33, 26 42 Z" fill="#E86A7A" stroke="#7A2D39" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M20 20 C18 22, 18 25, 20 27" stroke="#FFFDF8" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
          <path d="M51 15 L53 20 L58 22 L53 24 L51 29 L49 24 L44 22 L49 20 Z" fill="#FFD166" stroke="#8C5E14" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>
      `,
      sparkle: `
        <svg viewBox="0 0 56 56" width="40" height="40" fill="none">
          <path d="M28 8 L33 23 L48 28 L33 33 L28 48 L23 33 L8 28 L23 23 Z" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="8" stroke-linejoin="round"/>
          <path d="M28 10 L32.5 23.5 L46 28 L32.5 32.5 L28 46 L23.5 32.5 L10 28 L23.5 23.5 Z" fill="#FFD166" stroke="#8C5E14" stroke-width="2" stroke-linejoin="round"/>
        </svg>
      `
    };

    const sets = [
      { tr: 'butterfly', trSub: 'heart', bl: 'rose', blSub: 'sparkle' },
      { tr: 'camera', trSub: 'sparkle', bl: 'bow', blSub: 'heart' },
      { tr: 'coffee', trSub: 'heart', bl: 'daisy', blSub: 'sparkle' },
      { tr: 'letter', trSub: 'sparkle', bl: 'rainbow', blSub: 'heart' },
      { tr: 'daisy', trSub: 'heart', bl: 'butterfly', blSub: 'sparkle' }
    ];

    const pick = sets[Math.abs(seed + currentBookDoodleOffset) % sets.length];

    if (mode === 'single' || mode === 'single-tr') {
      // Single dainty paper-cut doodle on pasted single-photo/video pages
      // Keep top-right whenever a bottom caption or Easter egg is present so stickers never overlap text!
      const isTopRight = mode === 'single-tr' || (Math.abs(seed) % 2 === 0);
      const stickerKey = isTopRight ? pick.tr : pick.bl;
      const cornerCls = isTopRight ? 'doodle-single-tr' : 'doodle-single-bl';
      return `<div class="papercut-doodle ${cornerCls}" title="Tap me! ✨">${STICKERS[stickerKey]}</div>`;
    }

    if (mode === 'diagonal-tr-only') {
      return `
        <div class="papercut-doodle doodle-tr" title="Tap me! ✨">${STICKERS[pick.tr]}</div>
        <div class="papercut-doodle doodle-tr-sub" title="Tap me! ✨">${STICKERS[pick.trSub]}</div>
      `;
    }
    if (mode === 'diagonal-bl-only') {
      return `
        <div class="papercut-doodle doodle-bl" title="Tap me! ✨">${STICKERS[pick.bl]}</div>
        <div class="papercut-doodle doodle-bl-sub" title="Tap me! ✨">${STICKERS[pick.blSub]}</div>
      `;
    }

    return `
      <div class="papercut-doodle doodle-tr" title="Tap me! ✨">${STICKERS[pick.tr]}</div>
      <div class="papercut-doodle doodle-tr-sub" title="Tap me! ✨">${STICKERS[pick.trSub]}</div>
      <div class="papercut-doodle doodle-bl" title="Tap me! ✨">${STICKERS[pick.bl]}</div>
      <div class="papercut-doodle doodle-bl-sub" title="Tap me! ✨">${STICKERS[pick.blSub]}</div>
    `;
  }

  function getRandomPhotoTransform(maxDeg = 3.6, maxShift = 6) {
    const sign = Math.random() < 0.5 ? -1 : 1;
    const deg = (sign * (1.2 + Math.random() * (maxDeg - 1.2))).toFixed(2);
    const tx = ((Math.random() * 2 - 1) * maxShift).toFixed(1);
    const ty = ((Math.random() * 2 - 1) * maxShift).toFixed(1);
    return `translate(${tx}px, ${ty}px) rotate(${deg}deg)`;
  }

  // Preserved Authentic Thermal Receipt Templates (from bills.html archive)
  const THERMAL_BILLS = {
    'horror-house': {
      cls: 'is-faded-ink',
      html: `
        <div class="t-center t-header">SRIYA TRADERS</div>
        <div class="t-center t-normal">POLO CENTRAL MALL</div>
        <div class="t-center t-normal">AGARTALA</div>
        <div class="t-center t-normal">ONLY ONE PERSON</div>
        <div class="t-center t-normal">HORROR HOUSE</div>
        <div class="t-center t-header t-gap-xs">CASH BILL</div>
        <div class="t-row-justify t-normal t-gap-sm">
          <span>NO. 004257</span>
          <span>0</span>
          <span>SLM- 0</span>
          <span>31-05-26</span>
        </div>
        <hr class="t-dot-hr" />
        <div class="t-grid-4 t-normal">
          <span>DESCRIPTION</span>
          <span>QTY</span>
          <span>RATE</span>
          <span>AMOUNT</span>
        </div>
        <hr class="t-dot-hr" />
        <div class="t-grid-4 t-normal">
          <span>HORROR HOUSE</span>
          <span>2.00</span>
          <span>100.00</span>
          <span>200.00</span>
        </div>
        <hr class="t-dot-hr" />
        <div class="t-grid-4 t-normal">
          <span>SUB TOT</span>
          <span>NUM=1</span>
          <span>Q=2.00</span>
          <span>200.00</span>
        </div>
        <hr class="t-dot-hr" />
        <div class="t-row-justify t-header">
          <span>CASH</span>
          <span>200.00</span>
        </div>
        <div class="t-center t-normal t-gap-sm">THANK YOU VISIT AGAIN</div>
        <div class="t-row-justify t-normal t-gap-xs">
          <span>C6</span>
          <span>19:01:55 M/C NO</span>
          <span>1</span>
        </div>
      `
    },
    'bikaner-express': {
      cls: 'is-80mm-wide',
      html: `
        <div class="t-center t-header">BIKANER EXPRESS</div>
        <div class="t-center t-normal">Near Orient Chowmuhani Akhaura</div>
        <div class="t-center t-normal">Road Agartala, Tripura</div>
        <hr class="t-dash-hr" />
        <div class="t-row-justify t-normal">
          <span>Date: 14/10/26</span>
          <span>Dine In: 5</span>
        </div>
        <div class="t-left t-normal">18:13</div>
        <div class="t-row-justify t-normal">
          <span>Cashier: biller</span>
          <span>Bill No.: 82300</span>
        </div>
        <div class="t-left t-normal">Token No.: 222</div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-taipo t-normal">
          <span>Item</span>
          <span>Qty.</span>
          <span>Price</span>
          <span>Amount</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-taipo t-normal">
          <span>Idly Sambar (4 Pcs)</span>
          <span>1.00</span>
          <span>125.00</span>
          <span>125.00</span>
        </div>
        <div class="t-grid-4 is-taipo t-normal">
          <span>Masala Dosa</span>
          <span>1.00</span>
          <span>160.00</span>
          <span>160.00</span>
        </div>
        <div class="t-grid-4 is-taipo t-normal">
          <span>Mineral Water (on MRP)</span>
          <span>1.00</span>
          <span>20.00</span>
          <span>20.00</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-subtot t-normal">
          <span>Total Qty:</span>
          <span>3</span>
          <span>Sub Total</span>
          <span>305.00</span>
        </div>
        <div class="t-left t-normal t-gap-xs">Net Total inclusive of GST</div>
        <div class="t-row-justify t-normal">
          <span>285.00@ CGST 2.5%</span>
          <span>7.13</span>
        </div>
        <div class="t-row-justify t-normal">
          <span>285.00@ SGST 2.5%</span>
          <span>7.13</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-row-justify t-header">
          <span>Grand Total</span>
          <span>&#8377;319.00</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-center t-normal t-gap-xs">Thanks Please Visit Again.</div>
      `
    },
    'sippin-stories': {
      cls: 'is-80mm',
      html: `
        <div class="t-center t-header">Sippin' Stories</div>
        <div class="t-center t-normal">Gandhighat, Agartala</div>
        <hr class="t-dash-hr" />
        <div class="t-row-justify t-normal">
          <span>Date: 23/10/26</span>
          <span>Dine In: Table 3</span>
        </div>
        <div class="t-row-justify t-normal">
          <span>Cashier: Biller</span>
          <span>Bill No.: 13382</span>
        </div>
        <div class="t-left t-normal">Token No.: 12</div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-cafe t-normal">
          <span>No. Item</span>
          <span>Qty.</span>
          <span>Price</span>
          <span>Amount</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-cafe t-normal">
          <span>1 Cafe Mocha</span>
          <span>1</span>
          <span>160.00</span>
          <span>160.00</span>
        </div>
        <div class="t-grid-4 is-cafe t-normal">
          <span>2 Veg Loaded</span>
          <span>1</span>
          <span>280.00</span>
          <span>280.00</span>
        </div>
        <div class="t-grid-4 is-cafe t-normal">
          <span>3 Tulsi Ginger Tea</span>
          <span>1</span>
          <span>65.00</span>
          <span>65.00</span>
        </div>
        <div class="t-grid-4 is-cafe t-bill-highlight">
          <span>4 Selfie</span>
          <span>0</span>
          <span>😅</span>
          <span>Forgot</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-grid-4 is-subtot t-normal">
          <span>Total Qty:</span>
          <span>3</span>
          <span>Sub Total</span>
          <span>505.00</span>
        </div>
        <div class="t-left t-normal t-gap-xs">Net Total inclusive of GST</div>
        <div class="t-row-justify t-normal">
          <span>505.00@ CGST 2.5%</span>
          <span>12.63</span>
        </div>
        <div class="t-row-justify t-normal">
          <span>505.00@ SGST 2.5%</span>
          <span>12.63</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-row-justify t-header">
          <span>Grand Total</span>
          <span>&#8377;531.00</span>
        </div>
        <hr class="t-dash-hr" />
        <div class="t-center t-normal t-gap-xs">Thank you for visiting us!</div>
        <div class="t-center t-normal">We were glad to have you.</div>
      `
    }
  };

  function renderPageHTML(pageData, pageNumber) {
    if (!pageData) {
      const chapTitle = (currentMemory && ((currentMemory.cover && currentMemory.cover.title) || currentMemory.title)) || 'Our Story';
      const chapDate = (currentMemory && currentMemory.cover && currentMemory.cover.stamp) || '';
      return `
        <div class="page-inner endpaper-pattern">
          <div class="endpaper-monogram-card">
            <span class="endpaper-ornament-top">✦ ─── ♥ ─── ✦</span>
            <div class="endpaper-monogram">C <span class="endpaper-heart">♥</span> M</div>
            <div class="endpaper-chapter-name">${escapeAttr(chapTitle)}</div>
            ${chapDate ? `<div class="endpaper-chapter-date">${escapeAttr(chapDate)}</div>` : ''}
            <span class="endpaper-ornament-bot">End of Chapter • Flip for next memory ➔</span>
          </div>
        </div>
      `;
    }

    if (pageData.pageType === 'cover') {
      const c = pageData.cover;
      const coverPhotos = getCoverPhotos(c);
      const isDualCover = coverPhotos.length >= 2;

      const bgPhotosHtml = coverPhotos.length
        ? `<div class="cover-fullbleed-bg ${isDualCover ? 'is-dual-rows' : 'is-single'}">
            ${coverPhotos.slice(0, 2).map(ph => `
              <div class="cover-fullbleed-slot" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || c.title || '')}">
                <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Cover Photo" loading="lazy" />
              </div>
            `).join('')}
          </div>`
        : '';

      return `
        <div class="page-inner cover-page-layout cover-hardprint">
          ${bgPhotosHtml}
          <div class="cover-top-scrim" aria-hidden="true"></div>
          <div class="cover-overlay-header">
            <div class="cover-header-decor">
              <div class="rubber-stamp">${c.stamp || 'AUTHENTIC MEMORY'}</div>
              <div class="vibe-sticker">${c.vibe || 'Special Memory ✨'}</div>
            </div>
            <h1 class="cover-title">${c.title || 'Our Memory'}</h1>
            ${c.subtitle ? `<p class="cover-subtitle">"${c.subtitle}"</p>` : ''}
          </div>
          <div class="page-corner-number">${pageNumber}</div>
        </div>
      `;
    }

    if (pageData.pageType === 'rewind-stats') {
      const s = pageData.stats;
      const coupleNames = (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.coupleNames) ? STORY_CONFIG.coupleNames : 'Our Scrapbook';
      return `
        <div class="page-inner rewind-page-layout rewind-stats-page">
          <div class="rewind-editorial-frame">
            <div class="rewind-page-header">
              <span class="rewind-eyebrow">${escapeAttr(coupleNames)} • YEAR ONE</span>
              <h2 class="rewind-page-title">Year in Review</h2>
              <span class="rewind-title-rule" aria-hidden="true"></span>
            </div>

            <div class="rewind-book-stats-grid">
              <div class="rewind-book-stat" data-rewind-stat="scrapbooks">
                <span class="rewind-stat-num">${s.totalDates}</span>
                <span class="rewind-stat-label">Scrapbooks</span>
              </div>
              <div class="rewind-book-stat" data-rewind-stat="photos">
                <span class="rewind-stat-num">${s.totalPhotos}</span>
                <span class="rewind-stat-label">Photos</span>
              </div>
            </div>

            ${s.locations.length ? `
              <div class="rewind-places-wrap">
                <span class="rewind-places-heading">Places We Made Ours</span>
                <div class="rewind-places-strip">
                  ${s.locations.map(loc => `<span class="rewind-place-chip" data-location="${escapeAttr(loc)}">${escapeAttr(loc)}</span>`).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    if (pageData.pageType === 'rewind-letter') {
      const fl = pageData.letter || {};
      return `
        <div class="page-inner rewind-page-layout rewind-letter-page">
          <div class="rewind-letter-stationery">
            <div class="letter-wax-emblem" aria-hidden="true">♥</div>
            <span class="rewind-eyebrow">${escapeAttr(fl.badge || 'HAPPY 1ST ANNIVERSARY • 1 JANUARY 2027')}</span>
            <h2 class="rewind-letter-heading">${escapeAttr(fl.heading || "Here's to Us Ahead")}</h2>
            <span class="rewind-title-rule" aria-hidden="true"></span>
            <div class="rewind-book-letter-body">${fl.body ? '<p>' + fl.body.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>') + '</p>' : ''}</div>
            <p class="rewind-book-letter-signoff">${fl.signOff || 'Forever yours ❤️'}</p>
          </div>
        </div>
      `;
    }

    // Inside Pages by Layout Type
    const layout = pageData.layout || 'single-photo';
    const pageIdx = pageData.pageIndex || pageNumber;
    let contentHtml = '';

    if (layout === 'single-video') {
      const v = pageData.video || {};
      const posterAttr = v.poster ? ` poster="${escapeAttr(v.poster)}"` : '';
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="single-video-box polaroid-print" style="transform: ${getRandomPhotoTransform(2.6, 5)};">
          ${renderPhotoAttachment(pageIdx, 'top')}
          <div class="video-frame-wrap">
            <video class="scrapbook-video" src="${escapeAttr(v.src || '')}"${posterAttr} playsinline webkit-playsinline preload="none"></video>
            <button type="button" class="video-play-overlay" aria-label="Play memory video">
              <span class="video-play-circle">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5z"/>
                </svg>
              </span>
            </button>
            <button type="button" class="video-mute-btn" aria-label="Toggle sound" title="Mute / Unmute">🔊</button>
            <div class="video-progress-track" aria-hidden="true"><div class="video-progress-fill"></div></div>
          </div>
          ${v.caption ? `<p class="polaroid-caption">${v.caption}</p>` : ''}
        </div>
        ${renderPaperCutDoodles(pageIdx, (pageData.note || pageData.easterEgg) ? 'single-tr' : 'single')}
        ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
      `;
    }
    else if (layout === 'thermal-bill') {
      const bill = THERMAL_BILLS[pageData.billId] || { cls: '', html: '' };
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="thermal-bill-stage">
          <div class="scrapbook-bill-holder" style="transform: ${getRandomPhotoTransform(2.2, 4)};">
            ${renderPhotoAttachment(pageIdx, 'top')}
            <article class="scrapbook-thermal-bill ${bill.cls || ''}">
              ${bill.html}
            </article>
          </div>
          ${pageData.caption ? `<p class="bill-handwritten-caption">${pageData.caption}</p>` : ''}
        </div>
        ${renderSongBadge(pageData.song)}
      `;
    }
    else if (layout === 'single-photo' || layout === 'single-photo-fill' || layout === 'single-photo-layered') {
      const p = pageData.photo || {};
      const isFill = layout === 'single-photo-fill' || pageData.fill === true || pageData.fit === 'fill';
      const isLayered = layout === 'single-photo-layered' || pageData.style === 'paste-over-print';
      const frameCls = pageData.frame === 'stamp'
        ? ' frame-postage-stamp'
        : (pageData.frame === 'torn' ? ' frame-torn-paper' : '');

      if (isLayered) {
        const bgSrc = (pageData.bgPhoto && pageData.bgPhoto.src) || p.src;
        contentHtml = `
          <div class="page-header-banner">${pageData.pageHeader || ''}</div>
          <div class="single-layered-stage${pageData.note ? ' has-layered-note' : ''}">
            <div class="single-layered-bg" aria-hidden="true">
              <img src="${escapeAttr(bgSrc)}" class="${focusClass(pageData.bgPhoto || p)}" alt="" loading="lazy" />
              <div class="single-layered-veil"></div>
            </div>
            <div class="single-layered-fg polaroid-print${frameCls}" style="transform: ${getRandomPhotoTransform(3.4, 5)};" data-lightbox-src="${escapeAttr(p.src)}" data-lightbox-caption="${escapeAttr(p.caption || '')}">
              ${renderPhotoAttachment(pageIdx + 1, 'top')}
              <img src="${escapeAttr(p.src)}" class="${focusClass(p)}" alt="Photo" loading="lazy" />
              ${p.caption ? `<p class="polaroid-caption">${p.caption}</p>` : ''}
            </div>
            ${renderPaperCutDoodles(pageIdx + 2, (pageData.note || pageData.easterEgg) ? 'single-tr' : 'single')}
          </div>
          ${pageData.note ? `<div class="scrapbook-sticky-note single-layered-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
          ${renderSongBadge(pageData.song)}
        `;
      } else if (isFill) {
        contentHtml = `
          <div class="page-header-banner">${pageData.pageHeader || ''}</div>
          <div class="single-photo-fill-wrap" data-lightbox-src="${escapeAttr(p.src)}" data-lightbox-caption="${escapeAttr(p.caption || '')}">
            <img src="${escapeAttr(p.src)}" class="${focusClass(p)}" alt="Photo" loading="lazy" />
          </div>
          ${pageData.note ? `<div class="scrapbook-sticky-note single-fill-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
          ${renderSongBadge(pageData.song)}
        `;
      } else {
        contentHtml = `
          <div class="page-header-banner">${pageData.pageHeader || ''}</div>
          <div class="single-photo-box polaroid-print${frameCls}" style="transform: ${getRandomPhotoTransform(3.2, 6)};" data-lightbox-src="${escapeAttr(p.src)}" data-lightbox-caption="${escapeAttr(p.caption || '')}">
            ${renderPhotoAttachment(pageIdx, 'top')}
            <img src="${escapeAttr(p.src)}" class="${focusClass(p)}" alt="Photo" loading="lazy" />
            ${p.caption ? `<p class="polaroid-caption">${p.caption}</p>` : ''}
          </div>
          ${renderPaperCutDoodles(pageIdx, (pageData.note || pageData.easterEgg) ? 'single-tr' : 'single')}
          ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
          ${renderSongBadge(pageData.song)}
        `;
      }
    }
    else if (layout === '2-photo-diagonal') {
      const photos = pageData.photos || [];
      const p1 = photos[0] || {};
      const p2 = photos[1] || {};
      const hasNote = Boolean(pageData.note);
      const noteInTopRight = hasNote && (Math.random() < 0.5);
      const doodleMode = hasNote
        ? (noteInTopRight ? 'diagonal-bl-only' : 'diagonal-tr-only')
        : 'diagonal';
      const diagNoteHtml = hasNote
        ? `<div class="diag-corner-note ${noteInTopRight ? 'diag-note-tr' : 'diag-note-bl'}"><p>${formatNoteHtml(pageData.note)}</p></div>`
        : '';
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="two-photo-diagonal-stage">
          ${p1.src ? `
            <div class="diag-photo diag-top-left polaroid-print" style="transform: ${getRandomPhotoTransform(4.2, 5)};" data-lightbox-src="${escapeAttr(p1.src)}" data-lightbox-caption="${escapeAttr(p1.caption || '')}">
              ${renderPhotoAttachment(pageIdx + 1, 'left')}
              <img src="${escapeAttr(p1.src)}" class="${focusClass(p1)}" alt="Photo" loading="lazy" />
              ${p1.caption ? `<p class="polaroid-caption">${p1.caption}</p>` : ''}
            </div>
          ` : ''}
          ${p2.src ? `
            <div class="diag-photo diag-bottom-right polaroid-print" style="transform: ${getRandomPhotoTransform(4.2, 5)};" data-lightbox-src="${escapeAttr(p2.src)}" data-lightbox-caption="${escapeAttr(p2.caption || '')}">
              ${renderPhotoAttachment(pageIdx + 3, 'right')}
              <img src="${escapeAttr(p2.src)}" class="${focusClass(p2)}" alt="Photo" loading="lazy" />
              ${p2.caption ? `<p class="polaroid-caption">${p2.caption}</p>` : ''}
            </div>
          ` : ''}
          ${renderPaperCutDoodles(pageIdx, doodleMode)}
          ${diagNoteHtml}
        </div>
        ${renderSongBadge(pageData.song)}
      `;
    }
    else if (layout === '2-photo-fill-vertical') {
      const photos = (pageData.photos || []).slice(0, 2);
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="two-photo-fill-vertical-wrap">
          ${photos.map((ph) => `
            <div class="fill-vertical-slot" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
              <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
            </div>
          `).join('')}
        </div>
        ${pageData.note ? `<div class="scrapbook-sticky-note single-fill-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
      `;
    }
    else if (layout === '2-photo-vertical') {
      const photos = pageData.photos || [];
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="two-photo-vertical-wrap">
          ${photos.map((ph, idx) => `
            <div class="photo-stacked polaroid-print" style="transform: ${getRandomPhotoTransform(3.8, 7)};" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
              ${renderPhotoAttachment(pageIdx + idx * 2, idx === 0 ? 'left' : 'right')}
              <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
              ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
            </div>
          `).join('')}
        </div>
        ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 1)}
      `;
    }
    else if (layout === '2-photo-side') {
      const photos = pageData.photos || [];
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="two-photo-side-wrap">
          ${photos.map((ph, idx) => `
            <div class="photo-side polaroid-print" style="transform: ${getRandomPhotoTransform(3.8, 7)};" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
              ${renderPhotoAttachment(pageIdx + idx * 3, 'top')}
              <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
              ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
            </div>
          `).join('')}
        </div>
        ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 1)}
      `;
    }
    else if (layout === '2-photo-1-note') {
      const topP = pageData.topPhoto || {};
      const botP = pageData.bottomPhoto || {};
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="layout-2p-1n-grid">
          <div class="top-row-photo polaroid-print" style="transform: ${getRandomPhotoTransform(3.4, 6)};" data-lightbox-src="${escapeAttr(topP.src)}" data-lightbox-caption="${escapeAttr(topP.caption || '')}">
            <div class="washi-tape washi-top-center"></div>
            <img src="${escapeAttr(topP.src)}" class="${focusClass(topP)}" alt="Photo" loading="lazy" />
            ${topP.caption ? `<p class="polaroid-caption">${topP.caption}</p>` : ''}
          </div>
          <div class="bottom-split-row">
            <div class="bottom-photo polaroid-print" style="transform: ${getRandomPhotoTransform(3.6, 5)};" data-lightbox-src="${escapeAttr(botP.src)}" data-lightbox-caption="${escapeAttr(botP.caption || '')}">
              <img src="${escapeAttr(botP.src)}" class="${focusClass(botP)}" alt="Photo" loading="lazy" />
              ${botP.caption ? `<p class="polaroid-caption">${botP.caption}</p>` : ''}
            </div>
            <div class="bottom-note-card">
              <p>${pageData.note || ''}</p>
            </div>
          </div>
        </div>
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 2)}
      `;
    }
    else if (layout === '2x2-grid') {
      const items = pageData.items || [];
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="layout-2x2-checker-grid">
          ${items.map((it, idx) => {
            if (it.type === 'photo') {
              return `
                <div class="grid-item-photo polaroid-print" style="transform: ${getRandomPhotoTransform(4.0, 5)};" data-lightbox-src="${escapeAttr(it.src)}" data-lightbox-caption="${escapeAttr(it.caption || '')}">
                  <img src="${escapeAttr(it.src)}" class="${focusClass(it)}" alt="Photo" loading="lazy" />
                  ${it.caption ? `<p class="polaroid-caption">${it.caption}</p>` : ''}
                </div>
              `;
            }
            return `
              <div class="grid-item-note ${idx % 2 === 0 ? 'note-pastel-yellow' : 'note-pastel-pink'}">
                <p>${it.text || ''}</p>
              </div>
            `;
          }).join('')}
        </div>
        ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 3)}
      `;
    }
    else if (layout === 'diary-entry') {
      const p = pageData.photo || {};
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="diary-entry-layout">
          <div class="diary-photo polaroid-print" style="transform: ${getRandomPhotoTransform(3.5, 6)};" data-lightbox-src="${escapeAttr(p.src)}" data-lightbox-caption="${escapeAttr(p.caption || '')}">
            <div class="paper-clip"></div>
            <img src="${escapeAttr(p.src)}" class="${focusClass(p)}" alt="Photo" loading="lazy" />
            ${p.caption ? `<p class="polaroid-caption">${p.caption}</p>` : ''}
          </div>
          <div class="diary-lined-paper">
            ${pageData.heading ? `<h3 class="diary-heading">${pageData.heading}</h3>` : ''}
            <p class="diary-text">${pageData.note ? pageData.note.replace(/\n/g, '<br>') : ''}</p>
          </div>
        </div>
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 4)}
      `;
    }
    else if (layout === 'photobooth-strip') {
      const photos = (pageData.photos || []).slice(0, 4);
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="photobooth-layout">
          <div class="photobooth-strip-col" style="transform: ${getRandomPhotoTransform(2.6, 4)};">
            ${photos.map(ph => `
              <div class="photobooth-frame" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
                <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photobooth Frame" loading="lazy" />
              </div>
            `).join('')}
            <div class="photobooth-strip-footer">${pageData.stamp || 'OUR PHOTOBOOTH ♥'}</div>
          </div>
          <div class="photobooth-note-col">
            ${pageData.heading ? `<h3 class="photobooth-heading">${pageData.heading}</h3>` : ''}
            ${pageData.note ? `<div class="photobooth-note-box"><p>${pageData.note}</p></div>` : ''}
            ${renderSongBadge(pageData.song)}
          </div>
        </div>
        ${getRandomSticker(pageIdx + 5)}
      `;
    }
    else if (layout === 'polaroid-stack') {
      const photos = pageData.photos || [];
      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="polaroid-stack-layout">
          <div class="polaroid-stack-deck" data-stack-total="${photos.length}" data-stack-top="0">
            ${photos.map((ph, idx) => {
              const z = photos.length - idx;
              return `
                <div class="stack-card polaroid-print" data-stack-idx="${idx}" style="z-index: ${z}; transform: ${getRandomPhotoTransform(5.2, 6)};">
                  <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Stack Photo" loading="lazy" />
                  ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          <div class="stack-controls">
            <span class="stack-counter">1 / ${photos.length}</span>
          </div>
          ${pageData.note ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        </div>
        ${renderSongBadge(pageData.song)}
      `;
    }
    else if (layout === '3-photo-collage') {
      const photos = pageData.photos || [];
      const isTopWide = pageData.variant === 'top-1-bottom-2';
      const hasCornerNote = !isTopWide && pageData.note && pageData.notePosition === 'bottom-right';
      const renderSingleRow = (ph) => ph ? `
        <div class="three-photo-bottom-row${hasCornerNote ? ' has-corner-note' : ''}">
          <div class="polaroid-print" style="transform: ${getRandomPhotoTransform(3.4, 6)};" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
            <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
            ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
          </div>
          ${hasCornerNote ? `<div class="three-photo-corner-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        </div>
      ` : '';
      const renderPairRow = (pair) => `
        <div class="three-photo-top-row">
          ${pair.map(ph => `
            <div class="polaroid-print" style="transform: ${getRandomPhotoTransform(3.8, 6)};" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
              <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
              ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
            </div>
          `).join('')}
        </div>
      `;
      const rowsHtml = isTopWide
        ? `${renderSingleRow(photos[0])}${renderPairRow(photos.slice(1, 3))}`
        : `${renderPairRow(photos.slice(0, 2))}${renderSingleRow(photos[2])}`;

      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="three-photo-collage-wrap${isTopWide ? ' is-top-wide' : ''}">
          ${rowsHtml}
        </div>
        ${(pageData.note && !hasCornerNote) ? `<div class="scrapbook-sticky-note"><p>${formatNoteHtml(pageData.note)}</p></div>` : ''}
        ${renderSongBadge(pageData.song)}
        ${getRandomSticker(pageIdx + 2)}
      `;
    }
    else if (layout === 'ticket-stub') {
      const photosArr = Array.isArray(pageData.photos) && pageData.photos.length ? pageData.photos : null;
      const p = pageData.photo || {};
      const tk = pageData.ticket || {};
      const items = tk.items || [];
      const photoHtml = photosArr
        ? `<div class="ticket-photos-row">
            ${photosArr.slice(0, 2).map(ph => `
              <div class="polaroid-print" style="transform: ${getRandomPhotoTransform(3.6, 5)};" data-lightbox-src="${escapeAttr(ph.src)}" data-lightbox-caption="${escapeAttr(ph.caption || '')}">
                <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="Photo" loading="lazy" />
                ${ph.caption ? `<p class="polaroid-caption">${ph.caption}</p>` : ''}
              </div>
            `).join('')}
          </div>`
        : `<div class="ticket-photo-box polaroid-print" style="transform: ${getRandomPhotoTransform(3.4, 6)};" data-lightbox-src="${escapeAttr(p.src)}" data-lightbox-caption="${escapeAttr(p.caption || '')}">
            <div class="washi-tape washi-top-center"></div>
            <img src="${escapeAttr(p.src)}" class="${focusClass(p)}" alt="Photo" loading="lazy" />
            ${p.caption ? `<p class="polaroid-caption">${p.caption}</p>` : ''}
          </div>`;

      contentHtml = `
        <div class="page-header-banner">${pageData.pageHeader || ''}</div>
        <div class="ticket-stub-layout">
          ${photoHtml}
          <div class="vintage-ticket">
            <div class="ticket-header">
              <span class="ticket-venue">${tk.venue || 'SPECIAL MEMORY'}</span>
              <span class="ticket-date">${tk.date || ''}</span>
            </div>
            <ul class="ticket-items">
              ${items.map(it => `
                <li>
                  <span>${it.name || ''}</span>
                  <span class="ticket-item-price">${it.price || ''}</span>
                </li>
              `).join('')}
            </ul>
            <div class="ticket-footer">${tk.footer || 'ADMIT TWO • FOREVER ♥'}</div>
          </div>
        </div>
        ${renderSongBadge(pageData.song)}
      `;
    }

    const isPrintedFillPage =
      layout === 'single-photo-fill' ||
      layout === 'single-photo-layered' ||
      layout === '2-photo-fill-vertical' ||
      (layout === 'single-photo' && (pageData.fill === true || pageData.fit === 'fill' || pageData.style === 'paste-over-print'));
    const paperStockCls = ` ${getPaperStockClass()}`;

    const easterEggHtml = (pageData.easterEgg && pageData.easterEgg.href)
      ? `<a class="scrapbook-easter-egg" href="${escapeAttr(pageData.easterEgg.href)}"${pageData.easterEgg.sameTab ? '' : ' target="_blank" rel="noopener noreferrer"'} aria-label="${escapeAttr(pageData.easterEgg.title || 'Secret note')}" title="${escapeAttr(pageData.easterEgg.title || '')}">
          <span class="easter-egg-heart" aria-hidden="true">${escapeAttr(pageData.easterEgg.icon || '♡')}</span>
          ${pageData.easterEgg.text ? `<span class="easter-egg-mark">${escapeAttr(pageData.easterEgg.text)}</span>` : ''}
        </a>`
      : '';

    return `
      <div class="page-inner inside-page-layout layout-${layout}${isPrintedFillPage ? ' is-printed-fill-page' : ''}${paperStockCls}">
        <div class="page-color-header-block"></div>
        ${contentHtml}
        ${easterEggHtml}
        <div class="page-corner-number">${pageNumber}</div>
      </div>
    `;
  }

  // --- 10. MINIATURE SCRAPBOOK FILMSTRIP RENDERER ---
  function renderMiniFilmstrip() {
    if (!scrapbookMiniFilmstrip) return;
    scrapbookMiniFilmstrip.innerHTML = '';

    bookPagesList.forEach((pData, idx) => {
      const card = document.createElement('button');
      card.className = 'mini-page-card';
      card.setAttribute('data-page-index', idx);
      card.setAttribute('title', `Go to Page ${idx + 1}`);

      let microContent = '';
      if (pData.pageType === 'cover') {
        const cPhotos = getCoverPhotos(pData.cover);
        if (cPhotos.length >= 2) {
          microContent = `
            <div class="micro-sketch micro-cover-hardprint is-dual">
              <img src="${escapeAttr(cPhotos[0].src)}" class="micro-img" alt="" loading="lazy" />
              <img src="${escapeAttr(cPhotos[1].src)}" class="micro-img" alt="" loading="lazy" />
            </div>
          `;
        } else if (cPhotos.length === 1) {
          microContent = `
            <div class="micro-sketch micro-cover-hardprint">
              <img src="${escapeAttr(cPhotos[0].src)}" class="micro-img" alt="" loading="lazy" />
            </div>
          `;
        } else {
          microContent = `<div class="micro-sketch micro-cover"><div class="micro-cover-stamp">♥</div></div>`;
        }
      } else if (pData.pageType === 'rewind-stats') {
        microContent = `
          <div class="micro-sketch micro-closing">
            <span class="micro-trophy">✨</span>
            <span class="micro-ps-badge">REWIND</span>
          </div>
        `;
      } else if (pData.pageType === 'rewind-letter') {
        microContent = `
          <div class="micro-sketch micro-closing">
            <span class="micro-trophy">💌</span>
            <span class="micro-ps-badge">LETTER</span>
          </div>
        `;
      } else {
        const layout = pData.layout || 'single-photo';
        if (layout === 'single-video') {
          const posterSrc = (pData.video && pData.video.poster) || '';
          microContent = `
            <div class="micro-sketch micro-single micro-video">
              <div class="micro-polaroid">
                ${posterSrc ? `<img src="${escapeAttr(posterSrc)}" class="micro-img" alt="" loading="lazy" />` : ''}
                <span class="micro-video-play" aria-hidden="true">▶</span>
              </div>
            </div>
          `;
        } else if (layout === 'thermal-bill') {
          microContent = `
            <div class="micro-sketch micro-thermal-bill">
              <div class="micro-bill-slip">
                <span class="micro-bill-head"></span>
                <span class="micro-bill-line"></span>
                <span class="micro-bill-line is-short"></span>
                <span class="micro-bill-line"></span>
                <span class="micro-bill-total"></span>
              </div>
            </div>
          `;
        } else if (layout === 'single-photo' || layout === 'single-photo-fill' || layout === 'single-photo-layered') {
          const imgSrc = pData.photo ? pData.photo.src : '';
          const isFill = layout === 'single-photo-fill' || pData.fill === true || pData.fit === 'fill';
          const isLayered = layout === 'single-photo-layered' || pData.style === 'paste-over-print';
          if (isLayered) {
            const bgSrc = (pData.bgPhoto && pData.bgPhoto.src) || imgSrc;
            microContent = `
              <div class="micro-sketch micro-single-layered">
                <div class="micro-fill-header"></div>
                <div class="micro-layered-body">
                  <img src="${escapeAttr(bgSrc)}" class="micro-layered-bg-img" alt="" loading="lazy" />
                  <div class="micro-layered-fg">
                    <img src="${escapeAttr(imgSrc)}" class="micro-img" alt="" loading="lazy" />
                  </div>
                </div>
              </div>
            `;
          } else if (isFill) {
            microContent = `
              <div class="micro-sketch micro-single-fill">
                <div class="micro-fill-header"></div>
                <img src="${escapeAttr(imgSrc)}" class="micro-img" alt="" loading="lazy" />
              </div>
            `;
          } else {
            microContent = `
              <div class="micro-sketch micro-single ${pData.note ? 'has-note' : ''}">
                <div class="micro-polaroid">
                  <img src="${escapeAttr(imgSrc)}" class="micro-img" alt="" loading="lazy" />
                  <span class="micro-caption-dash"></span>
                </div>
                ${pData.note ? `<div class="micro-note-bar"></div>` : ''}
              </div>
            `;
          }
        } else if (layout === '2-photo-diagonal') {
          const p1 = pData.photos && pData.photos[0] ? pData.photos[0].src : '';
          const p2 = pData.photos && pData.photos[1] ? pData.photos[1].src : '';
          microContent = `
            <div class="micro-sketch micro-2p-diag">
              <div class="micro-polaroid micro-diag-tl">
                <img src="${escapeAttr(p1)}" class="micro-img" alt="" loading="lazy" />
              </div>
              <div class="micro-polaroid micro-diag-br">
                <img src="${escapeAttr(p2)}" class="micro-img" alt="" loading="lazy" />
              </div>
            </div>
          `;
        } else if (layout === '2-photo-fill-vertical') {
          const p1 = pData.photos && pData.photos[0] ? pData.photos[0].src : '';
          const p2 = pData.photos && pData.photos[1] ? pData.photos[1].src : '';
          microContent = `
            <div class="micro-sketch micro-2p-fill-vert">
              <div class="micro-fill-header"></div>
              <div class="micro-fill-rows">
                <img src="${escapeAttr(p1)}" class="micro-img" alt="" loading="lazy" />
                <img src="${escapeAttr(p2)}" class="micro-img" alt="" loading="lazy" />
              </div>
            </div>
          `;
        } else if (layout === '2-photo-vertical') {
          const p1 = pData.photos && pData.photos[0] ? pData.photos[0].src : '';
          const p2 = pData.photos && pData.photos[1] ? pData.photos[1].src : '';
          microContent = `
            <div class="micro-sketch micro-2p-vert">
              <div class="micro-polaroid">
                <img src="${escapeAttr(p1)}" class="micro-img" alt="" loading="lazy" />
                <span class="micro-caption-dash"></span>
              </div>
              <div class="micro-polaroid">
                <img src="${escapeAttr(p2)}" class="micro-img" alt="" loading="lazy" />
                <span class="micro-caption-dash"></span>
              </div>
            </div>
          `;
        } else if (layout === '2-photo-side') {
          const p1 = pData.photos && pData.photos[0] ? pData.photos[0].src : '';
          const p2 = pData.photos && pData.photos[1] ? pData.photos[1].src : '';
          microContent = `
            <div class="micro-sketch micro-2p-side">
              <div class="micro-polaroid">
                <img src="${escapeAttr(p1)}" class="micro-img" alt="" loading="lazy" />
              </div>
              <div class="micro-polaroid">
                <img src="${escapeAttr(p2)}" class="micro-img" alt="" loading="lazy" />
              </div>
            </div>
          `;
        } else if (layout === '2-photo-1-note') {
          const topSrc = pData.topPhoto ? pData.topPhoto.src : '';
          const botSrc = pData.bottomPhoto ? pData.bottomPhoto.src : '';
          microContent = `
            <div class="micro-sketch micro-2p-1n">
              <div class="micro-polaroid wide">
                <img src="${escapeAttr(topSrc)}" class="micro-img" alt="" loading="lazy" />
                <span class="micro-caption-dash"></span>
              </div>
              <div class="micro-split">
                <div class="micro-polaroid">
                  <img src="${escapeAttr(botSrc)}" class="micro-img" alt="" loading="lazy" />
                  <span class="micro-caption-dash"></span>
                </div>
                <div class="micro-note-box"></div>
              </div>
            </div>
          `;
        } else if (layout === '2x2-grid') {
          const items = pData.items || [];
          microContent = `
            <div class="micro-sketch micro-2x2">
              ${items.map(it => {
                if (it.type === 'photo' && it.src) {
                  return `<div class="micro-polaroid"><img src="${escapeAttr(it.src)}" class="micro-img" alt="" loading="lazy" /></div>`;
                }
                return `<div class="micro-note-box"></div>`;
              }).join('')}
            </div>
          `;
        } else if (layout === 'diary-entry') {
          const imgSrc = pData.photo ? pData.photo.src : '';
          microContent = `
            <div class="micro-sketch micro-diary">
              <div class="micro-polaroid diary">
                <img src="${escapeAttr(imgSrc)}" class="micro-img" alt="" loading="lazy" />
                <span class="micro-caption-dash"></span>
              </div>
              <div class="micro-lines"></div>
            </div>
          `;
        } else if (layout === 'photobooth-strip') {
          const phs = (pData.photos || []).slice(0, 3);
          microContent = `
            <div class="micro-sketch micro-photobooth">
              <div class="micro-pb-col">
                ${phs.map(ph => `<img src="${escapeAttr(ph.src)}" alt="" loading="lazy" />`).join('')}
              </div>
              <div class="micro-note-box"></div>
            </div>
          `;
        } else if (layout === 'polaroid-stack') {
          const firstSrc = pData.photos && pData.photos[0] ? pData.photos[0].src : '';
          microContent = `
            <div class="micro-sketch micro-stack">
              <span class="micro-stack-bg"></span>
              <div class="micro-polaroid">
                <img src="${escapeAttr(firstSrc)}" class="micro-img" alt="" loading="lazy" />
              </div>
            </div>
          `;
        } else if (layout === '3-photo-collage') {
          const phs = pData.photos || [];
          const isTopWide = pData.variant === 'top-1-bottom-2';
          microContent = isTopWide
            ? `
              <div class="micro-sketch micro-3p-collage">
                ${phs[0] ? `<div class="micro-3p-bot"><div class="micro-polaroid"><img src="${escapeAttr(phs[0].src)}" class="micro-img" alt="" loading="lazy" /></div></div>` : ''}
                <div class="micro-3p-top">
                  <div class="micro-polaroid"><img src="${escapeAttr(phs[1] ? phs[1].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
                  <div class="micro-polaroid"><img src="${escapeAttr(phs[2] ? phs[2].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
                </div>
              </div>
            `
            : `
              <div class="micro-sketch micro-3p-collage">
                <div class="micro-3p-top">
                  <div class="micro-polaroid"><img src="${escapeAttr(phs[0] ? phs[0].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
                  <div class="micro-polaroid"><img src="${escapeAttr(phs[1] ? phs[1].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
                </div>
                ${phs[2] ? `<div class="micro-3p-bot"><div class="micro-polaroid"><img src="${escapeAttr(phs[2].src)}" class="micro-img" alt="" loading="lazy" /></div></div>` : ''}
              </div>
            `;
        } else if (layout === 'ticket-stub') {
          const photosArr = Array.isArray(pData.photos) && pData.photos.length ? pData.photos : null;
          const topHtml = photosArr
            ? `<div class="micro-ticket-row">
                <div class="micro-polaroid"><img src="${escapeAttr(photosArr[0] ? photosArr[0].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
                <div class="micro-polaroid"><img src="${escapeAttr(photosArr[1] ? photosArr[1].src : '')}" class="micro-img" alt="" loading="lazy" /></div>
              </div>`
            : `<div class="micro-polaroid"><img src="${escapeAttr(pData.photo ? pData.photo.src : '')}" class="micro-img" alt="" loading="lazy" /></div>`;
          microContent = `
            <div class="micro-sketch micro-ticket">
              ${topHtml}
              <div class="micro-ticket-stub"></div>
            </div>
          `;
        }
      }

      card.innerHTML = `
        <div class="mini-page-paper">${microContent}</div>
        <span class="mini-page-num">${idx + 1}</span>
      `;

      card.addEventListener('click', () => {
        card.blur();
        stopSlideshow();
        if (isDesktopMode()) {
          const targetSpread = isRewindMode
            ? Math.floor(idx / 2)
            : (idx === 0 ? 0 : 1 + Math.floor((idx - 1) / 2));
          const dir = targetSpread > currentSpreadIndex ? 'next' : 'prev';
          currentSpreadIndex = targetSpread;
          renderBookView(dir);
        } else {
          const dir = idx > currentPageIndex ? 'next' : 'prev';
          currentPageIndex = idx;
          renderBookView(dir);
        }
      });

      scrapbookMiniFilmstrip.appendChild(card);
    });

    tuneDiagonalPhotos();
    updateMiniFilmstripHighlight();
  }

  function updateMiniFilmstripHighlight() {
    if (!scrapbookMiniFilmstrip) return;
    const cards = scrapbookMiniFilmstrip.querySelectorAll('.mini-page-card');
    const isDesktop = isDesktopMode();

    let primaryIdx = currentPageIndex;
    if (isDesktop) {
      if (isRewindMode) {
        primaryIdx = currentSpreadIndex * 2;
      } else {
        primaryIdx = currentSpreadIndex === 0 ? 0 : 1 + (currentSpreadIndex - 1) * 2;
      }
    }

    cards.forEach((c, idx) => {
      let isActive = false;
      if (isDesktop) {
        if (!isRewindMode && currentSpreadIndex === 0) {
          isActive = (idx === 0);
        } else {
          const leftPageIdx = isRewindMode ? currentSpreadIndex * 2 : 1 + (currentSpreadIndex - 1) * 2;
          const rightPageIdx = leftPageIdx + 1;
          isActive = (idx === leftPageIdx || idx === rightPageIdx);
        }
      } else {
        isActive = (idx === currentPageIndex);
      }
      c.classList.toggle('is-active', isActive);

      if (isActive && idx === primaryIdx) {
        c.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  // --- 11. BOOK PRESENTATION, PRELOADING & SLIDESHOW ENGINE ---
  function isDesktopMode() {
    return window.innerWidth > 768;
  }

  function getDesktopTotalSpreads() {
    if (isRewindMode) return Math.ceil(bookPagesList.length / 2);
    if (bookPagesList.length <= 1) return 1;
    return 1 + Math.ceil((bookPagesList.length - 1) / 2);
  }

  function applyRandomScrapbookPalette() {
    const palCandidates = SCRAPBOOK_PALETTES
      .map((_, idx) => idx)
      .filter(idx => idx !== lastBookPaletteIdx);
    const nextPalIdx = palCandidates.length
      ? palCandidates[Math.floor(Math.random() * palCandidates.length)]
      : 0;
    lastBookPaletteIdx = nextPalIdx;
    const pal = SCRAPBOOK_PALETTES[nextPalIdx];

    const stockCandidates = PAPER_STOCK_CLASSES.filter(cls => cls !== lastBookPaperStock);
    currentBookPaperStock = stockCandidates.length
      ? stockCandidates[Math.floor(Math.random() * stockCandidates.length)]
      : PAPER_STOCK_CLASSES[0];
    lastBookPaperStock = currentBookPaperStock;

    currentBookDoodleOffset = Math.floor(Math.random() * 5);

    scrapbookBook.style.setProperty('--theme-light', pal.light);
    scrapbookBook.style.setProperty('--theme-medium', pal.medium);
    scrapbookBook.style.setProperty('--theme-accent', pal.accent);
    scrapbookBook.style.setProperty('--theme-grid', pal.grid);
    scrapbookBook.style.setProperty('--theme-tag-bg', pal.tagBg);
  }

  function preloadUpcomingPages(startIndex) {
    for (let i = startIndex; i < Math.min(bookPagesList.length, startIndex + 3); i++) {
      const p = bookPagesList[i];
      if (!p) continue;
      const srcs = [];
      getCoverPhotos(p.cover).forEach(ph => srcs.push(ph.src));
      if (p.photo) srcs.push(p.photo.src);
      if (p.video && p.video.poster) srcs.push(p.video.poster);
      if (p.topPhoto) srcs.push(p.topPhoto.src);
      if (p.bottomPhoto) srcs.push(p.bottomPhoto.src);
      if (Array.isArray(p.photos)) p.photos.forEach(ph => ph.src && srcs.push(ph.src));
      if (Array.isArray(p.items)) p.items.forEach(it => it.type === 'photo' && it.src && srcs.push(it.src));
      srcs.forEach(src => { const img = new Image(); img.src = src; });
    }
  }

  function pauseAllScrapbookVideos() {
    if (!scrapbookBook) return;
    scrapbookBook.querySelectorAll('video.scrapbook-video').forEach(vid => {
      try { vid.pause(); } catch (_) {}
      const wrap = vid.closest('.video-frame-wrap');
      if (wrap) wrap.classList.remove('is-playing');
    });
  }

  function renderBookView(animateDirection = null) {
    if (!bookPagesList.length) return;
    pauseAllScrapbookVideos();
    const isCoverOnly = bookPagesList.length === 1;
    const isDesktop = isDesktopMode() && !isCoverOnly;

    scrapbookBook.classList.toggle('is-cover-only', isCoverOnly);

    if (animateDirection) playPaperFlipSound();

    if (isDesktop) {
      const totalSpreads = getDesktopTotalSpreads();
      currentSpreadIndex = Math.max(0, Math.min(currentSpreadIndex, totalSpreads - 1));

      const isSingleCoverSpread = !isRewindMode && currentSpreadIndex === 0;
      const currentMemIdx = (!isRewindMode && currentMemory) ? sortedMemories.findIndex(m => m.date === currentMemory.date) : -1;
      const hasPrevBook = isRewindMode ? sortedMemories.length > 0 : currentMemIdx > 0;
      const hasNextBook = !isRewindMode; // Date books always lead either to next date or to Year Rewind!

      if (isSingleCoverSpread) {
        scrapbookBook.classList.add('mobile-single', 'is-single-cover-view');
        pageLeft.style.display = 'none';
        spiralBinding.classList.add('spiral-left');

        pageRight.innerHTML = renderPageHTML(bookPagesList[0], 1);

        if (animateDirection === 'next') {
          pageRight.classList.remove('animate-flip-next', 'animate-flip-prev');
          void pageRight.offsetWidth;
          pageRight.classList.add('animate-flip-next');
        } else if (animateDirection === 'prev') {
          pageRight.classList.remove('animate-flip-next', 'animate-flip-prev');
          void pageRight.offsetWidth;
          pageRight.classList.add('animate-flip-prev');
        }

        btnBookPrev.disabled = (currentSpreadIndex === 0 && !hasPrevBook);
        btnBookNext.disabled = (currentSpreadIndex === totalSpreads - 1 && !hasNextBook);
        pageCounterBadge.textContent = `Cover • 1 of ${bookPagesList.length}`;

        preloadUpcomingPages(1);

        scrapbookBook.style.setProperty('--left-stack', '0px');
        scrapbookBook.style.setProperty('--right-stack', '10px');
      } else {
        scrapbookBook.classList.remove('mobile-single', 'is-single-cover-view');
        pageLeft.style.display = 'block';
        spiralBinding.classList.remove('spiral-left');

        const leftPageIdx = isRewindMode ? currentSpreadIndex * 2 : 1 + (currentSpreadIndex - 1) * 2;
        const rightPageIdx = leftPageIdx + 1;

        const leftData = bookPagesList[leftPageIdx];
        const rightData = bookPagesList[rightPageIdx];

        pageLeft.innerHTML = renderPageHTML(leftData, leftPageIdx + 1);
        pageRight.innerHTML = renderPageHTML(rightData, rightPageIdx + 1);

        if (animateDirection === 'next') {
          pageRight.classList.remove('animate-flip-next', 'animate-flip-prev');
          void pageRight.offsetWidth;
          pageRight.classList.add('animate-flip-next');
        } else if (animateDirection === 'prev') {
          pageLeft.classList.remove('animate-flip-next', 'animate-flip-prev');
          void pageLeft.offsetWidth;
          pageLeft.classList.add('animate-flip-prev');
        }

        btnBookPrev.disabled = (currentSpreadIndex === 0 && !hasPrevBook);
        btnBookNext.disabled = (currentSpreadIndex === totalSpreads - 1 && !hasNextBook);
        if (rightData) {
          pageCounterBadge.textContent = `Pages ${leftPageIdx + 1}-${rightPageIdx + 1} of ${bookPagesList.length}`;
        } else {
          pageCounterBadge.textContent = `Page ${leftPageIdx + 1} of ${bookPagesList.length}`;
        }

        preloadUpcomingPages(rightPageIdx + 1);

        // Update 3D Stacked Paper Thickness on Left & Right Outer Edges
        const leftRatio = totalSpreads > 1 ? currentSpreadIndex / (totalSpreads - 1) : 0.2;
        const leftPx = Math.round(2 + leftRatio * 10);
        const rightPx = Math.round(2 + (1 - leftRatio) * 10);
        scrapbookBook.style.setProperty('--left-stack', `${leftPx}px`);
        scrapbookBook.style.setProperty('--right-stack', `${rightPx}px`);
      }
    } else {
      scrapbookBook.classList.remove('is-single-cover-view');
      scrapbookBook.classList.add('mobile-single');
      pageLeft.style.display = 'none';
      spiralBinding.classList.add('spiral-left');

      currentPageIndex = Math.max(0, Math.min(currentPageIndex, bookPagesList.length - 1));
      const pageData = bookPagesList[currentPageIndex];

      pageRight.innerHTML = renderPageHTML(pageData, currentPageIndex + 1);

      // Update 3D Right Paper Stack Thickness on Mobile (thins as you reach the end!)
      const remRatio = bookPagesList.length > 1
        ? (bookPagesList.length - 1 - currentPageIndex) / (bookPagesList.length - 1)
        : 0;
      const rightMobilePx = Math.round(2 + remRatio * 8);
      scrapbookBook.style.setProperty('--right-stack', `${rightMobilePx}px`);

      if (animateDirection === 'next') {
        pageRight.classList.remove('animate-flip-next', 'animate-flip-prev');
        void pageRight.offsetWidth;
        pageRight.classList.add('animate-flip-next');
      } else if (animateDirection === 'prev') {
        pageRight.classList.remove('animate-flip-next', 'animate-flip-prev');
        void pageRight.offsetWidth;
        pageRight.classList.add('animate-flip-prev');
      }

      const currentMemIdx = (!isRewindMode && currentMemory) ? sortedMemories.findIndex(m => m.date === currentMemory.date) : -1;
      const hasPrevBook = isRewindMode ? sortedMemories.length > 0 : currentMemIdx > 0;
      const hasNextBook = !isRewindMode;

      btnBookPrev.disabled = (currentPageIndex === 0 && !hasPrevBook);
      btnBookNext.disabled = (currentPageIndex === bookPagesList.length - 1 && !hasNextBook);
      pageCounterBadge.textContent = `Page ${currentPageIndex + 1} of ${bookPagesList.length}`;

      preloadUpcomingPages(currentPageIndex + 1);
    }

    tuneDiagonalPhotos();
    updateMiniFilmstripHighlight();
  }

  function tuneDiagonalPhotos() {
    if (!scrapbookBook) return;
    scrapbookBook.querySelectorAll('.diag-photo img').forEach(img => {
      const box = img.closest('.diag-photo');
      if (!box) return;
      const applyRatio = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        const r = img.naturalWidth / img.naturalHeight;
        box.classList.toggle('is-landscape-diag', r >= 0.92);
        box.classList.toggle('is-wide-diag', r >= 0.66 && r < 0.92);
      };
      if (img.complete && img.naturalWidth) {
        applyRatio();
      } else {
        img.addEventListener('load', applyRatio, { once: true });
      }
    });
  }

  function showChapterToast(msg) {
    if (!chapterToast) return;
    chapterToast.textContent = msg;
    chapterToast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      chapterToast.classList.remove('visible');
    }, 2000);
  }

  function turnNext() {
    if (isDesktopMode()) {
      const totalSpreads = getDesktopTotalSpreads();
      if (currentSpreadIndex < totalSpreads - 1) {
        currentSpreadIndex++;
        renderBookView('next');
        return true;
      }
    } else {
      if (currentPageIndex < bookPagesList.length - 1) {
        currentPageIndex++;
        renderBookView('next');
        return true;
      }
    }

    // At the last page/spread -> seamlessly move to next scrapbook (or Year Rewind Finale!)
    if (!isRewindMode && currentMemory) {
      const currentIdx = sortedMemories.findIndex(m => m.date === currentMemory.date);
      if (currentIdx >= 0 && currentIdx < sortedMemories.length - 1) {
        const nextMem = sortedMemories[currentIdx + 1];
        const nextTitle = (nextMem.cover && nextMem.cover.title) || nextMem.title || nextMem.date;
        pendingEntryEdge = 'start';
        playPaperFlipSound();
        showChapterToast(`Next: ${nextTitle} ➔`);
        navigateToDate(nextMem.date);
        return true;
      } else {
        // Past the very last scrapbook -> seamlessly open Year Rewind & Love Letter Scrapbook!
        pendingEntryEdge = 'start';
        playChimeSound(523.25);
        showChapterToast('✨ Our Year Rewind & Love Letter');
        navigateToRewind();
        return true;
      }
    }
    return false;
  }

  function turnPrev() {
    if (isDesktopMode()) {
      if (currentSpreadIndex > 0) {
        currentSpreadIndex--;
        renderBookView('prev');
        return true;
      }
    } else {
      if (currentPageIndex > 0) {
        currentPageIndex--;
        renderBookView('prev');
        return true;
      }
    }

    // At Page 1 / Spread 1 -> seamlessly flip back into the previous scrapbook's last page!
    if (isRewindMode && sortedMemories.length) {
      const lastMem = sortedMemories[sortedMemories.length - 1];
      const lastTitle = (lastMem.cover && lastMem.cover.title) || lastMem.title || lastMem.date;
      pendingEntryEdge = 'end';
      playPaperFlipSound();
      showChapterToast(`← ${lastTitle}`);
      navigateToDate(lastMem.date);
      return true;
    }

    if (!isRewindMode && currentMemory) {
      const currentIdx = sortedMemories.findIndex(m => m.date === currentMemory.date);
      if (currentIdx > 0) {
        const prevMem = sortedMemories[currentIdx - 1];
        const prevTitle = (prevMem.cover && prevMem.cover.title) || prevMem.title || prevMem.date;
        pendingEntryEdge = 'end';
        playPaperFlipSound();
        showChapterToast(`← ${prevTitle}`);
        navigateToDate(prevMem.date);
        return true;
      }
    }
    return false;
  }

  // Auto-Play Slideshow
  function stopSlideshow() {
    if (slideshowTimer) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
    if (btnSlideshowToggle) btnSlideshowToggle.classList.remove('is-active');
    if (slideshowIconPlay) slideshowIconPlay.style.display = 'block';
    if (slideshowIconPause) slideshowIconPause.style.display = 'none';
  }

  function toggleSlideshow() {
    if (slideshowTimer) {
      stopSlideshow();
      return;
    }
    if (btnSlideshowToggle) btnSlideshowToggle.classList.add('is-active');
    if (slideshowIconPlay) slideshowIconPlay.style.display = 'none';
    if (slideshowIconPause) slideshowIconPause.style.display = 'block';

    slideshowTimer = setInterval(() => {
      const turned = turnNext();
      if (!turned) stopSlideshow();
    }, 3600);
  }

  if (btnSlideshowToggle) {
    btnSlideshowToggle.addEventListener('click', () => {
      btnSlideshowToggle.blur();
      toggleSlideshow();
    });
  }

  if (staticShelfBooks) {
    staticShelfBooks.addEventListener('wheel', (e) => {
      if (staticShelfBooks.scrollWidth <= staticShelfBooks.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        staticShelfBooks.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  if (scrapbookMiniFilmstrip) {
    scrapbookMiniFilmstrip.addEventListener('wheel', (e) => {
      if (scrapbookMiniFilmstrip.scrollWidth <= scrapbookMiniFilmstrip.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        scrapbookMiniFilmstrip.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  // --- YEAR IN REVIEW INTERACTIVE OVERLAYS (LIBRARY SHELF, PHOTO WALL, PLACE SHELF) ---
  const rewindDrawerOverlay = document.getElementById('rewind-drawer-overlay');
  const rewindDrawerPanel = document.getElementById('rewind-drawer-panel');
  const rewindDrawerEyebrow = document.getElementById('rewind-drawer-eyebrow');
  const rewindDrawerTitle = document.getElementById('rewind-drawer-title');
  const rewindDrawerBody = document.getElementById('rewind-drawer-body');
  const rewindDrawerClose = document.getElementById('rewind-drawer-close');
  const rewindDrawerCalendar = document.getElementById('rewind-drawer-calendar');

  function buildShelfBookHTML(memory) {
    const c = memory.cover || {};
    const coverPhotos = getCoverPhotos(c);
    const isDual = coverPhotos.length >= 2;
    const title = c.title || memory.title || 'Our Memory';
    const dObj = new Date(memory.date + 'T00:00:00');
    const shortDate = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const stampTxt = c.stamp || shortDate;
    const photosHtml = coverPhotos.length
      ? `<div class="static-book-bg ${isDual ? 'is-dual' : ''}">
          ${coverPhotos.slice(0, 2).map(ph => `<img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="" loading="lazy" decoding="async" />`).join('')}
        </div>`
      : '';
    return `
      <button type="button" class="static-shelf-book drawer-shelf-book" data-open-date="${escapeAttr(memory.date)}" title="${escapeAttr(title)} (${escapeAttr(shortDate)})" aria-label="Open scrapbook ${escapeAttr(title)}">
        <div class="static-book-spiral" aria-hidden="true">
          <span class="mini-coil"></span><span class="mini-coil"></span><span class="mini-coil"></span>
          <span class="mini-coil"></span><span class="mini-coil"></span><span class="mini-coil"></span>
        </div>
        <div class="static-book-cover-clip">
          ${photosHtml}
          <div class="static-book-scrim" aria-hidden="true"></div>
          <div class="static-book-header">
            <span class="static-book-date">${escapeAttr(stampTxt)}</span>
            <strong class="static-book-title">${escapeAttr(title)}</strong>
          </div>
        </div>
      </button>
    `;
  }

  function closeRewindDrawer() {
    if (!rewindDrawerOverlay) return;
    rewindDrawerOverlay.classList.remove('active', 'is-compact');
    rewindDrawerOverlay.setAttribute('aria-hidden', 'true');
  }

  function openRewindDrawer(eyebrow, title, bodyHTML, isCompact = false) {
    if (!rewindDrawerOverlay || !rewindDrawerBody) return;
    if (rewindDrawerEyebrow) rewindDrawerEyebrow.textContent = eyebrow;
    if (rewindDrawerTitle) rewindDrawerTitle.textContent = title;
    rewindDrawerBody.innerHTML = bodyHTML;
    rewindDrawerBody.scrollTop = 0;
    rewindDrawerOverlay.classList.toggle('is-compact', isCompact);
    rewindDrawerOverlay.classList.add('active');
    rewindDrawerOverlay.setAttribute('aria-hidden', 'false');
  }

  function openLibraryShelfOverlay() {
    const groupsHtml = monthsData.map(m => {
      const books = (m.memories || []).map(buildShelfBookHTML).join('');
      return `
        <section class="library-tier">
          <h3 class="library-tier-label">${escapeAttr(m.monthName)}</h3>
          <div class="library-tier-books">${books}</div>
          <div class="library-oak-ledge" aria-hidden="true"></div>
        </section>
      `;
    }).join('');
    openRewindDrawer(`${sortedMemories.length} SCRAPBOOKS • YEAR ONE`, 'Our Scrapbook Library', `<div class="library-shelves-wrap">${groupsHtml}</div>`, false);
  }

  function openPhotoWallOverlay() {
    let totalCount = 0;
    const sectionsHtml = sortedMemories.map(mem => {
      const photos = collectMemoryPhotos(mem);
      if (!photos.length) return '';
      totalCount += photos.length;
      const title = (mem.cover && mem.cover.title) || mem.title || 'Memory';
      const stamp = (mem.cover && mem.cover.stamp) || mem.date;
      const tiles = photos.map(ph => `
        <div class="photo-wall-tile">
          <img src="${escapeAttr(ph.src)}" class="${focusClass(ph)}" alt="" loading="lazy" decoding="async" />
        </div>
      `).join('');
      return `
        <section class="photo-wall-group">
          <div class="photo-wall-group-head">
            <span class="photo-wall-date">${escapeAttr(stamp)}</span>
            <span class="photo-wall-title">${escapeAttr(title)}</span>
          </div>
          <div class="photo-wall-grid">${tiles}</div>
        </section>
      `;
    }).join('');
    openRewindDrawer(`${totalCount} PHOTOS • YEAR ONE`, 'Our Photo Album', `<div class="photo-wall-wrap">${sectionsHtml}</div>`, false);
  }

  function handleRewindLocationClick(locationName) {
    if (!locationName) return;
    const matches = sortedMemories.filter(mem => {
      const locList = (mem.cover && Array.isArray(mem.cover.locations))
        ? mem.cover.locations
        : ((mem.cover && mem.cover.location) || mem.location ? [(mem.cover && mem.cover.location) || mem.location] : []);
      return locList.includes(locationName);
    });
    if (!matches.length) return;
    playPaperFlipSound();
    if (matches.length === 1) {
      closeRewindDrawer();
      navigateToDate(matches[0].date);
      return;
    }
    const booksHtml = matches.map(buildShelfBookHTML).join('');
    openRewindDrawer(
      `${matches.length} SCRAPBOOKS HERE`,
      locationName,
      `<div class="place-shelf-wrap">
        <div class="library-tier-books is-centered">${booksHtml}</div>
        <div class="library-oak-ledge" aria-hidden="true"></div>
      </div>`,
      true
    );
  }

  if (rewindDrawerClose) {
    rewindDrawerClose.addEventListener('click', closeRewindDrawer);
  }
  if (rewindDrawerCalendar) {
    rewindDrawerCalendar.addEventListener('click', () => {
      closeRewindDrawer();
      navigateToCalendar();
    });
  }
  if (rewindDrawerOverlay) {
    rewindDrawerOverlay.addEventListener('click', (e) => {
      if (e.target === rewindDrawerOverlay) {
        closeRewindDrawer();
        return;
      }
      const bookBtn = e.target.closest('[data-open-date]');
      if (bookBtn) {
        const targetDate = bookBtn.getAttribute('data-open-date');
        if (targetDate) {
          playPaperFlipSound();
          closeRewindDrawer();
          navigateToDate(targetDate);
        }
      }
    });
  }

  // Delegated Clicks inside Scrapbook (Polaroid Stack Peel, Lightbox, Closing Buttons)
  scrapbookBook.addEventListener('click', (e) => {
    // Year in Review interactive cards & places
    const statCard = e.target.closest('[data-rewind-stat]');
    if (statCard) {
      e.stopPropagation();
      const kind = statCard.getAttribute('data-rewind-stat');
      playPaperFlipSound();
      if (kind === 'scrapbooks') openLibraryShelfOverlay();
      else if (kind === 'photos') openPhotoWallOverlay();
      return;
    }

    const placeChip = e.target.closest('[data-location]');
    if (placeChip) {
      e.stopPropagation();
      handleRewindLocationClick(placeChip.getAttribute('data-location'));
      return;
    }
    // Scrapbook Video Mute/Unmute Toggle
    const muteBtn = e.target.closest('.video-mute-btn');
    if (muteBtn) {
      e.stopPropagation();
      const wrap = muteBtn.closest('.video-frame-wrap');
      const vid = wrap && wrap.querySelector('video.scrapbook-video');
      if (vid) {
        vid.muted = !vid.muted;
        muteBtn.textContent = vid.muted ? '🔇' : '🔊';
      }
      return;
    }

    // Scrapbook Video Play/Pause Toggle
    const videoWrap = e.target.closest('.video-frame-wrap');
    if (videoWrap) {
      e.stopPropagation();
      const vid = videoWrap.querySelector('video.scrapbook-video');
      if (!vid) return;
      if (!vid.dataset.boundEvents) {
        vid.dataset.boundEvents = '1';
        const progressEl = videoWrap.querySelector('.video-progress-fill');
        vid.addEventListener('timeupdate', () => {
          if (progressEl && vid.duration > 0) {
            progressEl.style.width = `${Math.min(100, (vid.currentTime / vid.duration) * 100)}%`;
          }
        });
        vid.addEventListener('play', () => videoWrap.classList.add('is-playing'));
        vid.addEventListener('pause', () => videoWrap.classList.remove('is-playing'));
        vid.addEventListener('ended', () => {
          videoWrap.classList.remove('is-playing');
          if (progressEl) progressEl.style.width = '100%';
        });
      }
      if (vid.paused) {
        stopSlideshow();
        pauseAllScrapbookVideos();
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Fallback for strict autoplay policies: retry muted
            vid.muted = true;
            const mb = videoWrap.querySelector('.video-mute-btn');
            if (mb) mb.textContent = '🔇';
            vid.play().catch(() => {});
          });
        }
      } else {
        vid.pause();
      }
      return;
    }

    const easterEggLink = e.target.closest('.scrapbook-easter-egg');
    if (easterEggLink) {
      e.stopPropagation();
      playChimeSound(659.25);
      return;
    }

    const nextDateBtn = e.target.closest('[data-next-date]');
    if (nextDateBtn) {
      stopSlideshow();
      navigateToDate(nextDateBtn.getAttribute('data-next-date'));
      return;
    }

    const rewindBtn = e.target.closest('[data-open-rewind]');
    if (rewindBtn) {
      stopSlideshow();
      navigateToRewind();
      return;
    }

    // Explicit zoom button on polaroid stack
    const stackZoom = e.target.closest('.stack-zoom-btn');
    if (stackZoom) {
      e.stopPropagation();
      openLightboxBySrc(
        stackZoom.getAttribute('data-lightbox-src'),
        stackZoom.getAttribute('data-lightbox-caption'),
        currentMemory ? collectMemoryPhotos(currentMemory) : []
      );
      return;
    }

    // Tap-to-Peel Polaroid Stack
    const stackDeck = e.target.closest('.polaroid-stack-deck');
    if (stackDeck) {
      const cards = Array.from(stackDeck.querySelectorAll('.stack-card'));
      if (cards.length <= 1) return;

      // Find highest z-index card
      let topCard = cards[0];
      let maxZ = parseInt(topCard.style.zIndex || '0', 10);
      cards.forEach(c => {
        const z = parseInt(c.style.zIndex || '0', 10);
        if (z > maxZ) { maxZ = z; topCard = c; }
      });

      playPaperFlipSound();
      topCard.classList.add('is-peeling');

      const total = cards.length;
      const nextTop = (parseInt(stackDeck.getAttribute('data-stack-top') || '0', 10) + 1) % total;
      stackDeck.setAttribute('data-stack-top', nextTop);

      const counterEl = stackDeck.parentElement.querySelector('.stack-counter');
      if (counterEl) counterEl.textContent = `${nextTop + 1} / ${total}`;

      setTimeout(() => {
        cards.forEach(c => {
          const z = parseInt(c.style.zIndex || '0', 10);
          c.style.zIndex = (c === topCard) ? 1 : z + 1;
        });
        topCard.classList.remove('is-peeling');
      }, 320);
      return;
    }

    // Playful Paper-Cut Doodle Tap-to-Wiggle & Heart-Pop Easter Egg
    const doodleEl = e.target.closest('.papercut-doodle');
    if (doodleEl) {
      e.stopPropagation();
      doodleEl.classList.remove('is-wiggling');
      void doodleEl.offsetWidth;
      doodleEl.classList.add('is-wiggling');
      setTimeout(() => doodleEl.classList.remove('is-wiggling'), 600);

      const rect = doodleEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const symbols = ['♥', '✨', '✿', '💕', '⭐'];
      const colors = ['#E86A7A', '#F4A261', '#FFD166', '#F28482', '#C86A58'];
      for (let i = 0; i < 5; i++) {
        const p = document.createElement('span');
        p.className = 'doodle-pop-particle';
        p.textContent = symbols[(i + Math.floor(Math.random() * symbols.length)) % symbols.length];
        p.style.left = `${cx + (Math.random() * 18 - 9)}px`;
        p.style.top = `${cy + (Math.random() * 14 - 7)}px`;
        p.style.color = colors[i % colors.length];
        p.style.setProperty('--dx', `${(Math.random() * 76 - 38).toFixed(0)}px`);
        p.style.setProperty('--dr', `${(Math.random() * 44 - 22).toFixed(0)}deg`);
        p.style.animationDelay = `${i * 45}ms`;
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 1050);
      }
      return;
    }

    // Standard Lightbox Photo Click
    const photoEl = e.target.closest('[data-lightbox-src]');
    if (photoEl) {
      openLightboxBySrc(
        photoEl.getAttribute('data-lightbox-src'),
        photoEl.getAttribute('data-lightbox-caption'),
        currentMemory ? collectMemoryPhotos(currentMemory) : []
      );
    }
  });

  // Delegated Click on Desktop Desk Polaroids (Opens Month Reel Date Scrapbook!)
  document.addEventListener('click', (e) => {
    const deskPhoto = e.target.closest('.desk-polaroid[data-lightbox-src]');
    if (deskPhoto) {
      const reelDate = deskPhoto.getAttribute('data-reel-date');
      if (reelDate && memoryMap.has(reelDate)) {
        playPaperFlipSound();
        navigateToDate(reelDate);
        return;
      }
      const deskGallery = [];
      document.querySelectorAll('.desk-polaroid[data-lightbox-src]').forEach(el => {
        deskGallery.push({
          src: el.getAttribute('data-lightbox-src'),
          caption: el.getAttribute('data-lightbox-caption') || ''
        });
      });
      openLightboxBySrc(
        deskPhoto.getAttribute('data-lightbox-src'),
        deskPhoto.getAttribute('data-lightbox-caption'),
        deskGallery
      );
    }
  });

  // Touch Swipe on Scrapbook
  let touchStartX = 0;
  let touchStartY = 0;
  scrapbookBook.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });

  scrapbookBook.addEventListener('touchend', (e) => {
    const diffX = e.changedTouches[0].screenX - touchStartX;
    const diffY = e.changedTouches[0].screenY - touchStartY;
    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
      stopSlideshow();
      if (diffX < 0) turnNext();
      else turnPrev();
    }
  }, { passive: true });

  btnBookPrev.addEventListener('click', () => { stopSlideshow(); turnPrev(); });
  btnBookNext.addEventListener('click', () => { stopSlideshow(); turnNext(); });

  // --- 12. SWIPEABLE LIGHTBOX GALLERY ---
  function openLightboxBySrc(src, caption, galleryList = []) {
    if (!src) return;
    playShutterClick();
    currentGallery = galleryList.length ? galleryList : [{ src, caption: caption || '' }];
    const foundIdx = currentGallery.findIndex(item => item.src === src && (item.caption || '') === (caption || ''));
    currentLightboxIndex = foundIdx >= 0 ? foundIdx : Math.max(0, currentGallery.findIndex(item => item.src === src));
    if (currentLightboxIndex < 0) {
      currentGallery.unshift({ src, caption: caption || '' });
      currentLightboxIndex = 0;
    }
    renderLightboxFrame();
    lightbox.classList.add('active');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function renderLightboxFrame() {
    const item = currentGallery[currentLightboxIndex];
    if (!item) return;
    lightboxImg.src = item.src;
    lightboxCaption.textContent = item.caption || '';

    const multi = currentGallery.length > 1;
    if (lightboxCounter) {
      lightboxCounter.textContent = multi ? `${currentLightboxIndex + 1} / ${currentGallery.length}` : '';
      lightboxCounter.style.display = multi ? 'inline-block' : 'none';
    }
    if (lightboxPrev) lightboxPrev.classList.toggle('is-hidden', !multi);
    if (lightboxNext) lightboxNext.classList.toggle('is-hidden', !multi);
  }

  function stepLightbox(delta) {
    if (currentGallery.length <= 1) return;
    currentLightboxIndex = (currentLightboxIndex + delta + currentGallery.length) % currentGallery.length;
    playShutterClick();
    renderLightboxFrame();
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImg.src = '';
    lightboxCaption.textContent = '';
  }

  if (lightboxPrev) lightboxPrev.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(-1); });
  if (lightboxNext) lightboxNext.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(1); });

  let lbTouchStartX = 0;
  lightbox.addEventListener('touchstart', (e) => {
    lbTouchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    const diffX = e.changedTouches[0].screenX - lbTouchStartX;
    if (Math.abs(diffX) > 45) {
      if (diffX < 0) stepLightbox(1);
      else stepLightbox(-1);
    }
  }, { passive: true });

  window.openLightbox = function (src, caption) {
    openLightboxBySrc(src, caption, []);
  };

  // --- 13. FALLING PETALS CANVAS (ACTIVE FOR YEAR REWIND FINALE SCRAPBOOK) ---
  let confettiAnimId = null;

  function startRewindPetals() {
    if (!rewindConfettiCanvas) return;
    stopRewindPetals();
    rewindConfettiCanvas.classList.add('active');
    const ctx = rewindConfettiCanvas.getContext('2d');
    const resize = () => {
      rewindConfettiCanvas.width = window.innerWidth;
      rewindConfettiCanvas.height = window.innerHeight;
    };
    resize();

    const colors = ['#FFD166', '#F4A29E', '#E07A5F', '#FFF0D4', '#FF99AC'];
    const particles = Array.from({ length: 38 }, () => ({
      x: Math.random() * rewindConfettiCanvas.width,
      y: Math.random() * rewindConfettiCanvas.height - rewindConfettiCanvas.height,
      size: Math.random() * 7 + 5,
      speedY: Math.random() * 1.3 + 0.65,
      speedX: Math.random() * 0.9 - 0.45,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
      color: colors[Math.floor(Math.random() * colors.length)],
      isHeart: Math.random() > 0.55
    }));

    function draw() {
      ctx.clearRect(0, 0, rewindConfettiCanvas.width, rewindConfettiCanvas.height);
      particles.forEach(p => {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(p.y * 0.015) * 0.4;
        p.rot += p.rotSpeed;
        if (p.y > rewindConfettiCanvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * rewindConfettiCanvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.72;
        if (p.isHeart) {
          ctx.font = `${p.size * 1.6}px serif`;
          ctx.fillText('♥', -p.size / 2, p.size / 2);
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
      confettiAnimId = requestAnimationFrame(draw);
    }
    draw();
  }

  function stopRewindPetals() {
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
    if (rewindConfettiCanvas) {
      rewindConfettiCanvas.classList.remove('active');
      const ctx = rewindConfettiCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, rewindConfettiCanvas.width, rewindConfettiCanvas.height);
    }
  }

  if (btnOpenRewind) {
    btnOpenRewind.addEventListener('click', () => {
      pendingEntryEdge = 'start';
      playChimeSound(523.25);
      navigateToRewind();
    });
  }

  // --- 14. DATE & REWIND SCRAPBOOK ROUTER ---
  function openMemoryScrapbook(dateStr) {
    const memory = memoryMap.get(dateStr);
    if (!memory) return false;

    stopSlideshow();
    stopRewindPetals();
    isRewindMode = false;
    markDateVisited(dateStr);

    // Sync tent calendar sheet to match the opened date (supports standard & split-month sheets!)
    const matchingMonthIdx = monthsData.findIndex(m => m.memories.some(mem => mem.date === dateStr));
    if (matchingMonthIdx >= 0) {
      currentMonthIndex = matchingMonthIdx;
      renderTentCalendar(currentMonthIndex);
    }

    currentMemory = memory;
    bookPagesList = buildBookPagesList(memory);

    // Land on start or end depending on cross-book swipe direction!
    const totalSpreads = getDesktopTotalSpreads();
    if (pendingEntryEdge === 'end') {
      currentSpreadIndex = Math.max(0, totalSpreads - 1);
      currentPageIndex = Math.max(0, bookPagesList.length - 1);
    } else {
      currentSpreadIndex = 0;
      currentPageIndex = 0;
    }
    pendingEntryEdge = 'start';

    applyRandomScrapbookPalette();

    const dObj = new Date(memory.date + 'T00:00:00');
    const formattedShort = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const location = (memory.cover && memory.cover.location) || memory.location || '';
    const title = (memory.cover && memory.cover.title) || memory.title || 'Our Memory';
    const stampTxt = (memory.cover && memory.cover.stamp) || formattedShort;
    const vibePlain = ((memory.cover && memory.cover.vibe) || '').replace(/[^\p{L}\p{N}\s&'’-]/gu, '').trim();
    const metaSub = location || vibePlain;

    dateQuickBadge.textContent = `${formattedShort}${location ? ' • ' + location : ''}`;
    if (sbEditorialEyebrow) sbEditorialEyebrow.textContent = `${stampTxt}${metaSub ? ' • ' + metaSub : ''}`;
    if (sbEditorialTitle) sbEditorialTitle.textContent = title;

    const currentIndex = sortedMemories.findIndex(m => m.date === dateStr);
    if (btnPrevMemory) btnPrevMemory.style.visibility = currentIndex > 0 ? 'visible' : 'hidden';
    if (btnNextMemory) btnNextMemory.style.visibility = 'visible'; // Always leads to next date OR Year Rewind!

    if (currentIndex > 0) {
      const prevMem = sortedMemories[currentIndex - 1];
      const prevTitle = (prevMem.cover && prevMem.cover.title) || prevMem.title;
      if (btnPrevMemory) {
        btnPrevMemory.onclick = () => {
          pendingEntryEdge = 'start';
          navigateToDate(prevMem.date);
        };
        btnPrevMemory.title = `Previous: ${prevTitle}`;
      }
      if (sbNeighborPrev) {
        sbNeighborPrev.textContent = `← ${prevTitle}`;
        sbNeighborPrev.style.display = 'inline-flex';
        sbNeighborPrev.onclick = () => {
          pendingEntryEdge = 'start';
          playPaperFlipSound();
          navigateToDate(prevMem.date);
        };
      }
    } else if (sbNeighborPrev) {
      sbNeighborPrev.style.display = 'none';
      sbNeighborPrev.onclick = null;
    }

    if (currentIndex < sortedMemories.length - 1) {
      const nextMem = sortedMemories[currentIndex + 1];
      const nextTitle = (nextMem.cover && nextMem.cover.title) || nextMem.title;
      if (btnNextMemory) {
        btnNextMemory.onclick = () => {
          pendingEntryEdge = 'start';
          navigateToDate(nextMem.date);
        };
        btnNextMemory.title = `Next: ${nextTitle}`;
      }
      if (sbNeighborNext) {
        sbNeighborNext.textContent = `${nextTitle} →`;
        sbNeighborNext.style.display = 'inline-flex';
        sbNeighborNext.onclick = () => {
          pendingEntryEdge = 'start';
          playPaperFlipSound();
          navigateToDate(nextMem.date);
        };
      }
    } else {
      if (btnNextMemory) {
        btnNextMemory.onclick = () => {
          pendingEntryEdge = 'start';
          navigateToRewind();
        };
        btnNextMemory.title = 'Next: ✨ Year Rewind & Anniversary Letter';
      }
      if (sbNeighborNext) {
        sbNeighborNext.textContent = 'Year Rewind →';
        sbNeighborNext.style.display = 'inline-flex';
        sbNeighborNext.onclick = () => {
          pendingEntryEdge = 'start';
          playChimeSound(523.25);
          navigateToRewind();
        };
      }
    }
    if (sbNeighborDot) {
      sbNeighborDot.style.display = (currentIndex > 0) ? 'inline' : 'none';
    }

    renderSpiralRings();
    renderBookView();
    renderMiniFilmstrip();

    document.title = `${title} • ${formattedShort} | Our Scrapbook`;

    return true;
  }

  function openRewindScrapbook() {
    stopSlideshow();
    isRewindMode = true;
    currentMemory = null;
    bookPagesList = buildRewindPagesList();

    currentSpreadIndex = 0;
    currentPageIndex = 0;
    pendingEntryEdge = 'start';

    // Warm Golden-Ivory Anniversary Palette
    scrapbookBook.style.setProperty('--theme-light', '#FFFDF6');
    scrapbookBook.style.setProperty('--theme-medium', '#FBE8C8');
    scrapbookBook.style.setProperty('--theme-accent', '#C86A58');
    scrapbookBook.style.setProperty('--theme-grid', '#F5DFB8');
    scrapbookBook.style.setProperty('--theme-tag-bg', '#FFE082');

    dateQuickBadge.textContent = '✨ Year Rewind • 1st Anniversary';
    if (sbEditorialEyebrow) sbEditorialEyebrow.textContent = '1ST ANNIVERSARY • YEAR ONE';
    if (sbEditorialTitle) sbEditorialTitle.textContent = 'Our Year Rewind';

    if (btnPrevMemory) btnPrevMemory.style.visibility = sortedMemories.length ? 'visible' : 'hidden';
    if (btnNextMemory) btnNextMemory.style.visibility = 'hidden';
    if (sortedMemories.length) {
      const lastMem = sortedMemories[sortedMemories.length - 1];
      const lastTitle = (lastMem.cover && lastMem.cover.title) || lastMem.title;
      if (btnPrevMemory) {
        btnPrevMemory.onclick = () => {
          pendingEntryEdge = 'end';
          navigateToDate(lastMem.date);
        };
        btnPrevMemory.title = `Back to: ${lastTitle}`;
      }
      if (sbNeighborPrev) {
        sbNeighborPrev.textContent = `← ${lastTitle}`;
        sbNeighborPrev.style.display = 'inline-flex';
        sbNeighborPrev.onclick = () => {
          pendingEntryEdge = 'end';
          playPaperFlipSound();
          navigateToDate(lastMem.date);
        };
      }
    } else if (sbNeighborPrev) {
      sbNeighborPrev.style.display = 'none';
    }
    if (sbNeighborNext) {
      sbNeighborNext.style.display = 'none';
      sbNeighborNext.onclick = null;
    }
    if (sbNeighborDot) sbNeighborDot.style.display = 'none';

    renderSpiralRings();
    renderBookView('next');
    renderMiniFilmstrip();
    startRewindPetals();

    document.title = '✨ Our Year Rewind • Our Scrapbook';
    return true;
  }

  function navigateToDate(dateStr) {
    window.location.hash = `date=${dateStr}`;
  }

  function navigateToRewind() {
    window.location.hash = 'rewind';
  }

  function navigateToCalendar() {
    closeRewindDrawer();
    pauseAllScrapbookVideos();
    stopSlideshow();
    stopRewindPetals();
    window.location.hash = '';
  }

  window.navigateToDate = navigateToDate;

  let wasViewingBook = false;

  function handleRoute() {
    const hash = window.location.hash || '';

    if (hash === '#rewind') {
      wasViewingBook = true;
      openRewindScrapbook();
      calendarView.style.display = 'none';
      dateView.style.display = 'flex';
      return;
    }

    const match = hash.match(/^#date=([0-9]{4}-[0-9]{2}-[0-9]{2})$/);
    if (match) {
      const dateStr = match[1];
      const success = openMemoryScrapbook(dateStr);
      if (success) {
        wasViewingBook = true;
        calendarView.style.display = 'none';
        dateView.style.display = 'flex';
        return;
      }
    }

    stopSlideshow();
    stopRewindPetals();
    isRewindMode = false;
    dateView.style.display = 'none';
    calendarView.style.display = 'flex';
    if (wasViewingBook) {
      wasViewingBook = false;
      if (typeof refreshPinboardWall === 'function') refreshPinboardWall();
    }
    renderTentCalendar(currentMonthIndex);

    if (typeof STORY_CONFIG !== 'undefined' && STORY_CONFIG.pageTitle) {
      document.title = STORY_CONFIG.pageTitle;
    } else {
      document.title = 'Our Scrapbook';
    }
  }

  // --- 15. GLOBAL EVENT LISTENERS ---
  window.addEventListener('hashchange', handleRoute);
  btnBackToCalendar.addEventListener('click', navigateToCalendar);

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (rewindDrawerOverlay && rewindDrawerOverlay.classList.contains('active')) closeRewindDrawer();
      else if (lightbox.classList.contains('active')) closeLightbox();
      else if (introOverlay && introOverlay.classList.contains('active') && !introOverlay.classList.contains('is-countdown-locked')) closeIntroEnvelopeOverlay();
      else if (dateView.style.display === 'flex') navigateToCalendar();
    } else if (lightbox.classList.contains('active')) {
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    } else if (dateView.style.display === 'flex') {
      if (e.key === 'ArrowRight') { stopSlideshow(); turnNext(); }
      if (e.key === 'ArrowLeft') { stopSlideshow(); turnPrev(); }
    } else if (calendarView.style.display === 'flex' && !(introOverlay && introOverlay.classList.contains('active'))) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') flipMonthUp();
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') flipMonthDown();
    }
  });

  window.addEventListener('resize', () => {
    if (dateView.style.display === 'flex') {
      renderBookView();
    }
  });

  // --- 16. BOOTSTRAP & UNIFIED 31 DEC ENVELOPE COUNTDOWN GATE ---
  const appShellEl = document.getElementById('app');
  const cdDaysWrap = document.getElementById('cd-days-wrap');
  const cdDaysColon = document.getElementById('cd-days-colon');
  const cdDaysEl = document.getElementById('cd-days');
  const cdHoursEl = document.getElementById('cd-hours');
  const cdMinsEl = document.getElementById('cd-mins');
  const cdSecsEl = document.getElementById('cd-secs');

  let appBooted = false;
  function bootScrapbookApp(forceShowEnvelope = false, keepExistingEnvelope = false) {
    if (appBooted) return;
    appBooted = true;
    if (appShellEl) appShellEl.style.display = '';

    applyConfig();
    initAmbientDust();
    populateIntroEnvelope();
    initDeskProps();
    renderTentTopSpiral();
    renderMiniMonthStrip();
    renderTentCalendar(0);
    handleRoute();

    if (keepExistingEnvelope) return;

    const now = new Date();
    const urlParams = new URLSearchParams(window.location.search);
    const forceJan1 = urlParams.get('test') === 'jan1';
    const isJan1 = forceJan1 || (now.getMonth() === 0 && now.getDate() === 1);
    const yrStr = String(now.getFullYear());

    let introSeenEver = false;
    let seenThisJan1 = false;
    try {
      introSeenEver = localStorage.getItem('our_scrapbook_intro_seen') === '1';
      seenThisJan1 = localStorage.getItem('our_scrapbook_intro_jan1_year') === yrStr;
    } catch (_) {}

    const shouldAutoOpenEnvelope =
      forceShowEnvelope ||
      forceJan1 ||
      (isJan1 && !seenThisJan1) ||
      (!introSeenEver && !window.location.hash);

    if (shouldAutoOpenEnvelope) {
      openIntroEnvelopeOverlay();
    }
  }

  function startDec31CountdownLock(targetMs) {
    if (!introOverlay) {
      bootScrapbookApp(true);
      return;
    }
    // Hide main app completely until midnight; show the EXACT same wax-sealed envelope locked with countdown!
    if (appShellEl) appShellEl.style.display = 'none';
    populateIntroEnvelope();
    envelopeWrapper.classList.remove('is-open');
    introOverlay.classList.remove('closing', 'is-countdown-fading');
    introOverlay.classList.add('active', 'is-countdown-locked');
    introOverlay.setAttribute('aria-hidden', 'false');
    document.title = 'Our Scrapbook • Unlocking at Midnight';

    const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
    let timerId = null;

    const tick = () => {
      const rem = targetMs - Date.now();
      if (rem <= 0) {
        if (timerId) clearInterval(timerId);
        // Seamless one-time midnight unlock transition: envelope stays anchored while countdown dissolves!
        introOverlay.classList.add('is-countdown-fading');
        playChimeSound(523.25);
        setTimeout(() => playChimeSound(659.25), 140);
        setTimeout(() => playChimeSound(783.99), 280);
        if (btnWaxSeal) btnWaxSeal.classList.add('is-midnight-unlocked');

        setTimeout(() => {
          introOverlay.classList.remove('is-countdown-locked', 'is-countdown-fading');
          // Boot the calendar quietly behind the exact same open envelope (zero page flash!)
          bootScrapbookApp(false, true);
        }, 680);
        return;
      }
      const totalSecs = Math.ceil(rem / 1000);
      const days = Math.floor(totalSecs / 86400);
      const hours = Math.floor((totalSecs % 86400) / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;
      if (cdDaysWrap) {
        cdDaysWrap.style.display = days > 0 ? 'flex' : 'none';
        if (cdDaysColon) cdDaysColon.style.display = days > 0 ? 'inline' : 'none';
        if (cdDaysEl) cdDaysEl.textContent = pad(days);
      }
      if (cdHoursEl) cdHoursEl.textContent = pad(hours);
      if (cdMinsEl) cdMinsEl.textContent = pad(mins);
      if (cdSecsEl) cdSecsEl.textContent = pad(secs);
    };

    tick();
    timerId = setInterval(tick, 500);
  }

  // Always init theme first so even the Countdown Lock respects Day/Night mode!
  initNightMode();

  const bootParams = new URLSearchParams(window.location.search);
  const testMode = bootParams.get('test');
  const bypassLock = bootParams.get('preview') === '1' || testMode === 'open' || testMode === 'jan1';
  const unlockAt = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const isBeforeAnniversary = Date.now() < unlockAt;

  if (testMode === 'countdown10') {
    startDec31CountdownLock(Date.now() + 10000);
  } else if (testMode === 'countdown' || (isBeforeAnniversary && !bypassLock)) {
    startDec31CountdownLock(unlockAt);
  } else {
    bootScrapbookApp(false);
  }

  // Refresh Calendar Home randomness (pinboard + month collage) when resuming PWA after >30s in background
  let appHiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      appHiddenAt = Date.now();
    } else if (document.visibilityState === 'visible') {
      const hiddenMs = appHiddenAt ? (Date.now() - appHiddenAt) : 0;
      appHiddenAt = 0;
      const isHomeVisible = appBooted
        && calendarView
        && calendarView.style.display === 'flex'
        && !(introOverlay && introOverlay.classList.contains('active'));
      if (hiddenMs > 30000 && isHomeVisible) {
        if (typeof refreshPinboardWall === 'function') refreshPinboardWall();
        renderTentCalendar(currentMonthIndex);
      }
    }
  });

  // Register lightweight offline Service Worker with automatic instant PWA updates
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
    const hadController = !!navigator.serviceWorker.controller;
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swReloading) return;
      swReloading = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              reg.update().catch(() => {});
            }
          });
        })
        .catch(() => {});
    });
  }
})();
