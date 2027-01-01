// GymLog — Instant Per-Exercise Logger, Muscle Group Dashboard & Google Sheets Sync
(() => {
  const STORAGE_KEY = 'gymlog_v3';
  const DEFAULT_GS_URL = 'https://script.google.com/macros/s/AKfycbxHBrdiesbyYV2w-5zlLdLBfpag4-wBdYKWo5VWsXlxrRel7vpJ43Hwx6AgkA7DBMSS/exec';
  const {
    MUSCLE_COLORS,
    DEFAULT_WEEKLY_SCHEDULE,
    LOG_CHIP_ORDER,
    WARMUP_EXERCISES,
    WEIGHT_EXERCISES,
    CORE_EXERCISES,
    ALL_STRENGTH,
    CARDIO_MACHINES,
  } = window.GymConfig;
  const C = window.GymCharts;

  let state = loadState();
  let currentView = 'dashboard';
  let dashTab = 'muscle';
  let selectedLogDate = C.toISO(new Date());
  let activeLogChips = new Set();
  let logSpecialMode = ''; // '' | 'body' | 'note'
  let bodyChartMode = 'comp'; // 'comp' | 'fat' | 'bmi'
  let muscleSplitMode = 'sets'; // 'sets' | 'vol'
  let selectedMonthYM = C.toISO(new Date()).slice(0, 7);
  let plankTimerSec = 0;
  let plankTimerId = null;
  let bodyLogUnit = 'kg';
  let expandedSchedDays = new Set();

  function getDowForDate(dateStr) {
    const d = C.parseISO(dateStr);
    return Number.isNaN(d.getTime()) ? new Date().getDay() : d.getDay();
  }

  function getScheduleForDate(dateStr) {
    const dow = getDowForDate(dateStr);
    const sched = state.settings.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE;
    const arr = Array.isArray(sched[dow]) ? sched[dow] : [];
    return arr.length ? arr : ['all'];
  }

  function getDailyWorkoutsForDate(dateStr) {
    const dow = getDowForDate(dateStr);
    const dw = state.settings.dailyWorkouts || {};
    return Array.isArray(dw[dow]) ? dw[dow].filter(Boolean) : [];
  }

  function applyScheduleForDate(dateStr) {
    logSpecialMode = '';
    const plan = getDailyWorkoutsForDate(dateStr);
    activeLogChips = plan.length ? new Set(['plan']) : new Set(getScheduleForDate(dateStr));
  }

  applyScheduleForDate(selectedLogDate);

  function getLatestKnownBodyWeightKg() {
    const bwEntries = (state.bodyLogs || [])
      .filter((b) => b && b.date && Number(b.weightKg) > 0)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (bwEntries.length) return Number(bwEntries[0].weightKg);

    const pullupEntries = [];
    (state.sessions || []).forEach((s) => {
      (s.exercises || []).forEach((ex) => {
        if (ex.kind === 'assisted') {
          (ex.sets || []).forEach((st) => {
            if (Number(st.bodyWeightKg) > 0) {
              pullupEntries.push({ date: s.date, bw: Number(st.bodyWeightKg) });
            }
          });
        }
      });
    });
    if (pullupEntries.length) {
      pullupEntries.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return pullupEntries[0].bw;
    }
    return Number(state.settings.bodyWeightKg) || 0;
  }

  // Quick-log modal draft (single exercise or cardio entry)
  let quickDraft = null;
  // { type: 'strength'|'cardio', date, editSessionId, editIndex, name, muscle, kind, unit, variation, variations, sets }
  // or cardio: { type: 'cardio', date, editSessionId, editIndex, machine, values }

  function normalizeExerciseName(name) {
    const low = String(name || '').toLowerCase();
    if (low === 'assisted pull-ups') return 'Pull-ups';
    if (low === 'tricep extension') return 'Triceps Pushdown';
    if (low === 'dumbell rows') return 'Dumbbell Rows';
    return name;
  }

  function normalizeSession(s) {
    return {
      id: s.id || `day-${C.normalizeDateStr(s.date) || s.date}`,
      date: C.normalizeDateStr(s.date) || s.date,
      note: String(s.note || s.notes || ''),
      exercises: (s.exercises || []).map((e) => ({
        name: normalizeExerciseName(e.name),
        variation: e.variation || '',
        muscle: e.muscle || 'Chest',
        kind: e.kind || 'weighted',
        perHand: Boolean(e.perHand),
        sets: Array.isArray(e.sets) ? e.sets : [],
      })),
      cardio: Array.isArray(s.cardio) ? s.cardio.filter((c) => c.id !== 'walk') : [],
    };
  }

  const prefersDarkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function getSystemTheme() {
    return prefersDarkMQ && prefersDarkMQ.matches ? 'dark' : 'light';
  }
  function getEffectiveTheme() {
    return state.settings.themeOverride === 'light' || state.settings.themeOverride === 'dark'
      ? state.settings.themeOverride
      : getSystemTheme();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const defs = p.defaults && typeof p.defaults === 'object' ? p.defaults : { cardio: {}, exercises: {} };
        if (defs.exercises && defs.exercises['Assisted Pull-ups']) {
          defs.exercises['Pull-ups'] = defs.exercises['Assisted Pull-ups'];
          delete defs.exercises['Assisted Pull-ups'];
        }
        if (defs.exercises && defs.exercises['Tricep Extension']) {
          defs.exercises['Triceps Pushdown'] = defs.exercises['Tricep Extension'];
          delete defs.exercises['Tricep Extension'];
        }
        const displayUnit = p.settings?.unitV5Set ? (p.settings.displayUnit || 'kg') : 'kg';
        return {
          sessions: Array.isArray(p.sessions) ? p.sessions.map(normalizeSession) : [],
          bodyLogs: Array.isArray(p.bodyLogs) ? p.bodyLogs : [],
          customExercises: Array.isArray(p.customExercises) ? p.customExercises : [],
          defaults: defs,
          pendingSync: Boolean(p.pendingSync),
          settings: {
            weeklyGoal: Number(p.settings?.weeklyGoal) || 5,
            userName: p.settings?.userName || '',
            heightCm: Number(p.settings?.heightCm) || '',
            weeklySchedule: p.settings?.weeklySchedule && typeof p.settings.weeklySchedule === 'object'
              ? { ...DEFAULT_WEEKLY_SCHEDULE, ...p.settings.weeklySchedule }
              : { ...DEFAULT_WEEKLY_SCHEDULE },
            dailyWorkouts: p.settings?.dailyWorkouts && typeof p.settings.dailyWorkouts === 'object'
              ? { ...p.settings.dailyWorkouts }
              : {},
            themeOverride: p.settings?.themeOverride || '', // '' = inherit device theme
            displayUnit,
            unitV5Set: Boolean(p.settings?.unitV5Set),
            autoUpdateDefaults: p.settings?.autoUpdateDefaults !== false,
            gsUrl: p.settings?.gsUrl || DEFAULT_GS_URL,
            gsPin: p.settings?.gsPin || '',
          },
        };
      }
    } catch (e) {
      console.warn('Could not load state:', e);
    }
    return {
      sessions: [],
      bodyLogs: [],
      customExercises: [],
      defaults: { cardio: {}, exercises: {} },
      pendingSync: false,
      settings: {
        weeklyGoal: 5,
        userName: '',
        heightCm: '',
        weeklySchedule: { ...DEFAULT_WEEKLY_SCHEDULE },
        dailyWorkouts: {},
        themeOverride: '',
        displayUnit: 'kg',
        unitV5Set: false,
        autoUpdateDefaults: true,
        gsUrl: DEFAULT_GS_URL,
        gsPin: '',
      },
    };
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function allStrengthCatalog() {
    const map = new Map();
    ALL_STRENGTH.forEach((e) => map.set(e.name.toLowerCase(), e));
    state.customExercises.forEach((e) => map.set(e.name.toLowerCase(), { category: 'weight', ...e }));
    return Array.from(map.values());
  }

  function getLastExerciseLog(name) {
    const sorted = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date));
    for (const s of sorted) {
      const found = (s.exercises || []).find((e) => e.name.toLowerCase() === name.toLowerCase());
      if (found && found.sets?.length) return { ...JSON.parse(JSON.stringify(found)), date: s.date };
    }
    return null;
  }

  function getLastCardioLog(machineId) {
    const sorted = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date));
    for (const s of sorted) {
      const found = (s.cardio || []).find((c) => c.id === machineId);
      if (found) return { ...JSON.parse(JSON.stringify(found)), date: s.date };
    }
    return null;
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // ---- GOOGLE SHEETS 2-WAY SYNC ----
  function isSyncConfigured() {
    return Boolean(state.settings.gsUrl && state.settings.gsPin);
  }

  function setSyncPill(status, text) {
    const btn = document.getElementById('syncStatusBtn');
    btn.classList.toggle('hidden', !isSyncConfigured());
    btn.classList.remove('ok', 'err', 'pending');
    if (status === 'ok') btn.classList.add('ok');
    if (status === 'pending') btn.classList.add('pending');
    if (status === 'err') btn.classList.add('err');
    btn.textContent = text;
  }

  async function pullFromGoogleSheets(silent = false) {
    if (!isSyncConfigured()) return false;
    // If we have unsynced offline edits, push them first!
    if (state.pendingSync) {
      return await pushToGoogleSheets(silent);
    }
    setSyncPill('', '☁️…');
    try {
      const url = `${state.settings.gsUrl}?pin=${encodeURIComponent(state.settings.gsPin)}`;
      const res = await fetch(url, { method: 'GET' });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Sync failed');

      if (Array.isArray(data.sessions) && data.sessions.length === 0 && state.sessions.length > 0) {
        return await pushToGoogleSheets(silent);
      }

      if (Array.isArray(data.sessions)) {
        state.sessions = data.sessions.map(normalizeSession);
      }
      if (Array.isArray(data.bodyLogs)) {
        state.bodyLogs = data.bodyLogs;
      }
      if (Array.isArray(data.customExercises) && data.customExercises.length) {
        state.customExercises = data.customExercises;
      }
      if (data.profile && typeof data.profile === 'object') {
        if (Number(data.profile.heightCm) > 0) state.settings.heightCm = Number(data.profile.heightCm);
        if (Number(data.profile.weeklyGoal) >= 1 && Number(data.profile.weeklyGoal) <= 7) {
          state.settings.weeklyGoal = Number(data.profile.weeklyGoal);
        }
        if (typeof data.profile.userName === 'string') state.settings.userName = data.profile.userName;
        if (typeof data.profile.autoUpdateDefaults === 'boolean') {
          state.settings.autoUpdateDefaults = data.profile.autoUpdateDefaults;
        }
        if (data.profile.displayUnit === 'kg' || data.profile.displayUnit === 'lbs') {
          state.settings.displayUnit = data.profile.displayUnit;
          state.settings.unitV5Set = true;
        }
        if (data.profile.weeklySchedule && typeof data.profile.weeklySchedule === 'object') {
          state.settings.weeklySchedule = { ...DEFAULT_WEEKLY_SCHEDULE, ...data.profile.weeklySchedule };
        }
        if (data.profile.dailyWorkouts && typeof data.profile.dailyWorkouts === 'object') {
          state.settings.dailyWorkouts = { ...data.profile.dailyWorkouts };
        }
        applyScheduleForDate(selectedLogDate);
      }
      // Backfill BMI on any Body log row missing BMI when heightCm is known
      if (Number(state.settings.heightCm) > 0 && Array.isArray(state.bodyLogs)) {
        state.bodyLogs = state.bodyLogs.map((b) =>
          b && Number(b.weightKg) > 0 && (b.bmi === null || b.bmi === undefined || b.bmi === '')
            ? { ...b, bmi: C.calcBmi(b.weightKg, state.settings.heightCm) }
            : b
        );
      }
      if (data.defaults && typeof data.defaults === 'object') {
        const mergedEx = { ...(state.defaults?.exercises || {}), ...(data.defaults.exercises || {}) };
        if (mergedEx['Assisted Pull-ups']) {
          mergedEx['Pull-ups'] = mergedEx['Assisted Pull-ups'];
          delete mergedEx['Assisted Pull-ups'];
        }
        state.defaults = {
          cardio: { ...(state.defaults?.cardio || {}), ...(data.defaults.cardio || {}) },
          exercises: mergedEx,
        };
      }
      state.pendingSync = false;
      saveState();
      render();
      setSyncPill('ok', '☁️✓');
      if (!silent) showToast(`Synced ${state.sessions.length} days`);
      return true;
    } catch (err) {
      setSyncPill('err', '☁️!');
      if (!silent) showToast(`Sync error: ${err.message}`);
      return false;
    }
  }

  async function pushToGoogleSheets(silent = false) {
    if (!isSyncConfigured()) return false;
    if (!navigator.onLine) {
      state.pendingSync = true;
      saveState();
      setSyncPill('pending', '☁️⏳');
      if (!silent) showToast('Offline — queued to sync when back online');
      return false;
    }
    setSyncPill('', '☁️↑');
    try {
      const res = await fetch(state.settings.gsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          pin: state.settings.gsPin,
          sessions: state.sessions,
          bodyLogs: state.bodyLogs || [],
          customExercises: state.customExercises,
          defaults: state.defaults,
          profile: {
            ...(Number(state.settings.heightCm) > 0 ? { heightCm: Number(state.settings.heightCm) } : {}),
            weeklyGoal: Number(state.settings.weeklyGoal) || 5,
            userName: state.settings.userName || '',
            autoUpdateDefaults: state.settings.autoUpdateDefaults !== false,
            displayUnit: state.settings.displayUnit || 'kg',
            weeklySchedule: state.settings.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE,
            dailyWorkouts: state.settings.dailyWorkouts || {},
          },
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Push failed');
      state.pendingSync = false;
      saveState();
      setSyncPill('ok', '☁️✓');
      if (!silent) showToast('Saved to Google Sheets');
      return true;
    } catch (err) {
      state.pendingSync = true;
      saveState();
      setSyncPill('pending', '☁️⏳');
      if (!silent) showToast('Queued offline — will retry when online');
      return false;
    }
  }

  // ---- CHROME & NAV ----
  function applyChrome() {
    const t = getEffectiveTheme();
    document.documentElement.setAttribute('data-theme', t);
    document.getElementById('themeToggleBtn').textContent = t === 'light' ? '🌙' : '☀️';

    const u = state.settings.displayUnit || 'kg';
    document.querySelectorAll('#globalUnitSwitch .unit-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.unit === u);
    });

    document.getElementById('syncStatusBtn').classList.toggle('hidden', !isSyncConfigured());
  }

  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
    document.querySelectorAll('.nav-pill').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    render();
  }

  function render() {
    applyChrome();
    if (currentView === 'dashboard') renderDashboard();
    else if (currentView === 'log') renderLogView();
    else if (currentView === 'history') renderHistory();
    else if (currentView === 'settings') renderSettings();
  }

  // ---- DASHBOARD ----
  function renderDashboard() {
    document.querySelectorAll('#dashTabSwitch .unit-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.dtab === dashTab);
    });
    const isBody = dashTab === 'body';
    document.getElementById('dashWorkoutsPanel')?.classList.toggle('hidden', isBody);
    document.getElementById('dashBodyPanel')?.classList.toggle('hidden', !isBody);
    const qBtn = document.getElementById('dashQuickLogBtn');
    if (qBtn) qBtn.textContent = isBody ? '+ Log Body' : '+ Log';
    if (isBody) {
      renderBodyView();
      return;
    }

    const sessions = state.sessions;
    const goal = state.settings.weeklyGoal || 5;
    const unit = state.settings.displayUnit || 'kg';

    const today = new Date();
    const thisWeekStart = C.startOfWeek(today);
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
    thisWeekEnd.setHours(23, 59, 59, 999);
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    const thisWeekSess = sessions.filter((s) => {
      const d = C.parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= thisWeekStart && d <= thisWeekEnd;
    });
    const lastWeekSess = sessions.filter((s) => {
      const d = C.parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= lastWeekStart && d < thisWeekStart;
    });

    document.getElementById('kpiWeekSessions').textContent = `${thisWeekSess.length}/${goal}`;

    const weekVolKg = thisWeekSess.reduce((s, x) => s + C.calcSessionVolumeKg(x), 0);
    const prevVolKg = lastWeekSess.reduce((s, x) => s + C.calcSessionVolumeKg(x), 0);
    const calcWtSets = (sess) =>
      (sess.exercises || []).filter((e) => e.kind === 'weighted').reduce((sum, e) => sum + (e.sets?.length || 0), 0);
    const weekSets = thisWeekSess.reduce((s, x) => s + calcWtSets(x), 0);
    const prevSets = lastWeekSess.reduce((s, x) => s + calcWtSets(x), 0);
    const weekKcal = thisWeekSess.reduce((s, x) => s + C.calcSessionCardioKcal(x), 0);
    const prevKcal = lastWeekSess.reduce((s, x) => s + C.calcSessionCardioKcal(x), 0);

    const volDisp = C.kgToDisplay(weekVolKg, unit);
    document.getElementById('kpiWeekVolume').textContent =
      volDisp >= 1000 ? `${(volDisp / 1000).toFixed(1)}k ${unit}` : `${volDisp} ${unit}`;
    document.getElementById('kpiVolumeSub').textContent =
      prevVolKg > 0 ? `${Math.round(((weekVolKg - prevVolKg) / prevVolKg) * 100) >= 0 ? '+' : ''}${Math.round(((weekVolKg - prevVolKg) / prevVolKg) * 100)}% vs last wk` : '';
    document.getElementById('kpiWeekSets').textContent = `${weekSets}`;
    document.getElementById('kpiSetsSub').textContent =
      prevSets > 0 ? `${weekSets - prevSets >= 0 ? '+' : ''}${weekSets - prevSets} vs last wk` : '';
    document.getElementById('kpiWeekKcal').textContent = `${weekKcal} kcal`;
    document.getElementById('kpiKcalSub').textContent =
      prevKcal > 0 ? `${weekKcal - prevKcal >= 0 ? '+' : ''}${weekKcal - prevKcal} vs last wk` : '';

    // 2-Tab (Muscle / Warmup) 3×2 Comparison Grid
    document.querySelectorAll('#dashTabSwitch .unit-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.dtab === dashTab);
    });

    const bwKg = Number(state.settings.bodyWeightKg) || 0;
    const bwLogs = state.bodyLogs || [];
    const cards = C.computeDashboardCards(sessions, unit, bwKg, bwLogs).filter((c) => c.tab === dashTab);
    const grid = document.getElementById('muscleCardsGrid');
    grid.innerHTML = cards
      .map((m) => {
        const trend4 = C.getCardWeeklyTrend(sessions, m.id, unit, bwKg, bwLogs).points.slice(-4);
        const sparkHtml = C.renderMiniSparkChart(trend4, m.color);
        return `
          <button type="button" class="muscle-card" data-open-muscle="${m.id}">
            <div class="muscle-card-top">
              <span class="muscle-name">${m.label}</span>
              <span class="delta-badge ${m.deltaClass}">${m.deltaLabel}</span>
            </div>
            <div class="muscle-val-row">
              <span class="muscle-main-val">${m.mainText}</span>
              <span class="muscle-compare">${m.lastText}</span>
            </div>
            <div class="muscle-spark">${sparkHtml}</div>
          </button>`;
      })
      .join('');

    grid.querySelectorAll('[data-open-muscle]').forEach((btn) => {
      btn.addEventListener('click', () => openMuscleDetail(btn.dataset.openMuscle));
    });

    // Ranked Muscle Split bar chart (Sets % | Volume %)
    const splitCard = document.getElementById('muscleSplitCard');
    if (splitCard) {
      splitCard.classList.toggle('hidden', dashTab !== 'muscle');
      document.querySelectorAll('#muscleSplitSwitch .unit-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.ms === muscleSplitMode);
      });
      const splitRows = C.computeMuscleSplit(thisWeekSess, muscleSplitMode, unit);
      const maxSplit = Math.max(...splitRows.map((x) => x.raw), 1);
      const splitEl = document.getElementById('muscleSplitList');
      if (splitEl) {
        splitEl.innerHTML = splitRows
          .map(
            (r) => `
            <div class="ms-row">
              <span class="ms-name">${r.name}</span>
              <div class="ms-track"><div class="ms-fill" style="width:${Math.round((r.raw / maxSplit) * 100)}%;"></div></div>
              <span class="ms-val">${r.pct}% · ${r.valText}</span>
            </div>`
          )
          .join('');
      }
    }

    C.renderHeatmap(document.getElementById('heatmapArea'), sessions);
  }

  // ---- INSTANT PER-EXERCISE LOG VIEW (UNIFIED MULTI-SELECT) ----
  function renderLogView() {
    document.getElementById('logPickerDate').value = selectedLogDate;

    const dailyPlan = getDailyWorkoutsForDate(selectedLogDate);
    const planChip = document.getElementById('logPlanChip');
    if (planChip) {
      planChip.classList.toggle('hidden', dailyPlan.length === 0);
      planChip.textContent = dailyPlan.length ? `Plan (${dailyPlan.length})` : 'Plan';
    }
    if (activeLogChips.has('plan') && dailyPlan.length === 0) {
      activeLogChips = new Set(getScheduleForDate(selectedLogDate));
    }

    const daysSince = C.getMuscleDaysSinceLast(state.sessions);
    document.querySelectorAll('#unifiedLogChips .filter-chip[data-lc]').forEach((b) => {
      const lc = b.dataset.lc;
      const isSpecial = lc === 'body' || lc === 'note';
      const isActive = isSpecial ? logSpecialMode === lc : !logSpecialMode && activeLogChips.has(lc);
      b.classList.toggle('active', isActive);
      if (['Chest', 'Triceps', 'Back', 'Biceps', 'Legs', 'Shoulders'].includes(lc)) {
        const d = daysSince[lc];
        const tag = d === undefined ? '' : d === 0 ? ' · today' : ` · ${d}d`;
        b.innerHTML = `${lc}${tag ? `<span class="rest-days">${tag}</span>` : ''}`;
      }
    });

    const grid = document.getElementById('exerciseTileGrid');
    const notePanel = document.getElementById('dailyNotePanel');
    const bodyPanel = document.getElementById('bodyLogPanel');
    const unit = state.settings.displayUnit || 'kg';

    grid.classList.toggle('hidden', logSpecialMode === 'note' || logSpecialMode === 'body');
    notePanel.classList.toggle('hidden', logSpecialMode !== 'note');
    bodyPanel.classList.toggle('hidden', logSpecialMode !== 'body');

    if (logSpecialMode === 'note') {
      document.getElementById('dailyNoteDateLabel').textContent =
        selectedLogDate === C.toISO(new Date()) ? 'Today' : selectedLogDate;
    } else if (logSpecialMode === 'body') {
      document.getElementById('bodyLogDateLabel').textContent =
        selectedLogDate === C.toISO(new Date()) ? 'Body Check-in (Today)' : `Body Check-in (${selectedLogDate})`;
      document.querySelectorAll('.bw-u-lbl').forEach((el) => (el.textContent = bodyLogUnit));
      document.querySelectorAll('#bodyLogUnitSwitch .unit-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.bu === bodyLogUnit);
      });
      const existing = (state.bodyLogs || []).find((b) => b.date === selectedLogDate);
      document.getElementById('bodyWeightInput').value = existing?.weightKg ? C.kgToDisplay(existing.weightKg, bodyLogUnit) : '';
      document.getElementById('bodyMuscleInput').value = existing?.muscleMassKg ? C.kgToDisplay(existing.muscleMassKg, bodyLogUnit) : '';
      document.getElementById('bodyFatMassInput').value = existing?.fatMassKg ? C.kgToDisplay(existing.fatMassKg, bodyLogUnit) : '';
      updateBodyDerivedPreview();
    } else {
      const showPlan = activeLogChips.has('plan') && dailyPlan.length > 0;
      const planSet = new Set(dailyPlan);
      const showAll = !showPlan && (activeLogChips.has('all') || activeLogChips.size === 0);
      const showCardio = showPlan || showAll || activeLogChips.has('Cardio');

      const todaySess = state.sessions.find((s) => s.date === selectedLogDate);
      const loggedExNames = new Set((todaySess?.exercises || []).map((x) => x.name));
      const loggedCardioIds = new Set((todaySess?.cardio || []).map((x) => x.id));

      const strList = [...allStrengthCatalog()]
        .filter((e) => (showPlan ? planSet.has(e.name) : showAll || activeLogChips.has(e.muscle)))
        .sort((a, b) => C.compareExerciseLabels(a.name, b.name));

      const strTiles = strList.map((e) => {
        const last = getLastExerciseLog(e.name);
        const doneToday = loggedExNames.has(e.name);
        let hint = 'Tap to log';
        if (last) {
          const u = e.kind === 'assisted' ? 'lbs' : unit;
          hint =
            e.kind === 'bodyweight'
              ? last.sets.map((s) => (e.isTimed ? `${s.reps}s` : s.reps)).join(', ')
              : last.sets.map((s) => `${s.reps}@${C.kgToDisplay(s.weightKg, u)}${u}`).join(', ');
        }
        return `
          <button type="button" class="ex-tile${doneToday ? ' logged-today' : ''}" data-pick-str="${escapeHtml(e.name)}">
            <div class="ex-tile-top">
              <span class="ex-tile-name">${doneToday ? '<span class="ex-done-check">✓</span>' : ''}${escapeHtml(e.name)}</span>
              <span class="muscle-tag">${escapeHtml(e.muscle)}</span>
            </div>
            <span class="ex-tile-last">${hint}</span>
          </button>`;
      });

      const cardioTiles = showCardio
        ? CARDIO_MACHINES.filter((m) => (!showPlan || planSet.has(`cardio:${m.id}`))).map((m) => {
            const last = getLastCardioLog(m.id);
            const doneToday = loggedCardioIds.has(m.id);
            let hint = 'Tap to log';
            if (last) {
              hint = [last.calories ? `${last.calories} kcal` : '', last.minutes ? C.formatMinutesMMSS(last.minutes) : '', last.distance ? `${last.distance}km` : ''].filter(Boolean).join(' • ');
            }
            return `
              <button type="button" class="ex-tile${doneToday ? ' logged-today' : ''}" data-pick-cardio="${m.id}">
                <div class="ex-tile-top">
                  <span class="ex-tile-name">${doneToday ? '<span class="ex-done-check">✓</span>' : ''}${escapeHtml(m.name)}</span>
                  <span class="muscle-tag">Cardio</span>
                </div>
                <span class="ex-tile-last">${hint}</span>
              </button>`;
          })
        : [];

      grid.innerHTML = [...strTiles, ...cardioTiles].join('') || '<div class="empty-msg">Tap any muscle chip above to show exercises.</div>';

      grid.querySelectorAll('[data-pick-str]').forEach((b) => {
        b.addEventListener('click', () => {
          const found = allStrengthCatalog().find((x) => x.name === b.dataset.pickStr);
          if (found) openQuickStrengthModal(found);
        });
      });
      grid.querySelectorAll('[data-pick-cardio]').forEach((b) => {
        b.addEventListener('click', () => openQuickCardioModal(b.dataset.pickCardio));
      });
    }

    renderLoggedOnSelectedDate();
  }

  function renderLoggedOnSelectedDate() {
    const unit = state.settings.displayUnit || 'kg';
    const isToday = selectedLogDate === C.toISO(new Date());
    document.getElementById('loggedDateHeading').textContent = isToday ? 'Logged Today' : `Logged on ${selectedLogDate}`;

    const daySessions = state.sessions.filter((s) => s.date === selectedLogDate);
    const existingNote = daySessions.map((s) => s.note).filter(Boolean).join(' • ');
    document.getElementById('dailyNoteInput').value = existingNote;
    const listEl = document.getElementById('loggedTodayList');

    const rows = [];
    const existingBw = (state.bodyLogs || []).find((b) => b.date === selectedLogDate);
    if (existingBw && existingBw.weightKg) {
      const parts = [`Weight: ${C.kgToDisplay(existingBw.weightKg, unit)} ${unit}`];
      const bmi = C.calcBmi(existingBw.weightKg, state.settings.heightCm);
      if (bmi !== null) parts.push(`BMI ${bmi}`);
      const bf = C.calcBodyFatPct(existingBw.fatMassKg, existingBw.weightKg);
      if (bf !== null) parts.push(`Fat ${bf}%`);
      if (existingBw.muscleMassKg) parts.push(`Muscle ${C.kgToDisplay(existingBw.muscleMassKg, unit)} ${unit}`);
      rows.push(`
        <div class="detail-ex-card">
          <div>
            <strong>⚖️ Body Check-in</strong>
            <div class="ex-tile-last" style="margin-top:3px;">${parts.join(' • ')}</div>
          </div>
          <div>
            <button class="btn btn-ghost btn-sm" data-edit-bw="${selectedLogDate}">Edit</button>
            <button class="btn btn-ghost btn-sm" data-del-bw="${selectedLogDate}">🗑</button>
          </div>
        </div>`);
    }

    if (existingNote) {
      rows.push(`<div class="detail-ex-card"><div><strong>📝 Daily Note</strong><div class="muted" style="margin-top:2px;">${escapeHtml(existingNote)}</div></div></div>`);
    }
    daySessions.forEach((sess) => {
      (sess.exercises || []).forEach((ex, idx) => {
        const ph = ex.perHand ? ' (×2)' : '';
        const setsTxt =
          ex.kind === 'bodyweight'
            ? ex.sets.map((s) => (String(ex.name || '').includes('Plank') ? `${s.reps}s` : s.reps)).join(', ')
            : ex.sets.map((s) => `${s.reps}@${C.kgToDisplay(s.weightKg, unit)}${unit}${ph}`).join(', ');
        const varTxt = ex.variation ? ` (${ex.variation})` : '';
        rows.push(`
          <div class="detail-ex-card">
            <div>
              <strong>${escapeHtml(ex.name)}${escapeHtml(varTxt)}</strong>
              <span class="muscle-tag" style="margin-left:6px;">${escapeHtml(ex.muscle)}</span>
              <div class="ex-tile-last" style="margin-top:3px;">[${setsTxt}]</div>
            </div>
            <div>
              <button class="btn btn-ghost btn-sm" data-edit-str="${sess.id}:${idx}">Edit</button>
              <button class="btn btn-ghost btn-sm" data-del-str="${sess.id}:${idx}">🗑</button>
            </div>
          </div>`);
      });

      (sess.cardio || []).forEach((c, idx) => {
        const parts = [];
        if (c.id === 'walk') {
          parts.push(`${Number(c.steps || 0).toLocaleString()} steps`);
          parts.push(`~${C.stepsToKm(c.steps)} km`);
        } else {
          if (c.calories) parts.push(`${c.calories} kcal`);
          if (c.minutes) parts.push(C.formatMinutesMMSS(c.minutes));
          if (c.distance) parts.push(`${c.distance}km`);
          const spd = C.calcAvgSpeedKmh(c.distance, c.minutes);
          if (spd) parts.push(`${spd} km/h`);
          if (c.incline !== '' && c.incline !== undefined) parts.push(`Inc ${c.incline}`);
          if (c.resistance !== '' && c.resistance !== undefined) parts.push(`Res ${c.resistance}`);
        }
        rows.push(`
          <div class="detail-ex-card">
            <div>
              <strong>${escapeHtml(c.name)}</strong>
              <span class="muscle-tag" style="margin-left:6px;">${c.id === 'walk' ? 'Walk' : 'Cardio'}</span>
              <div class="ex-tile-last" style="margin-top:3px;">${parts.join(' • ')}</div>
            </div>
            <div>
              <button class="btn btn-ghost btn-sm" data-edit-car="${sess.id}:${idx}">Edit</button>
              <button class="btn btn-ghost btn-sm" data-del-car="${sess.id}:${idx}">🗑</button>
            </div>
          </div>`);
      });
    });

    if (!rows.length) {
      listEl.innerHTML = '<div class="empty-msg" style="padding:14px;">Nothing logged yet for this date.</div>';
      return;
    }

    listEl.innerHTML = rows.join('');

    listEl.querySelectorAll('[data-edit-bw]').forEach((b) =>
      b.addEventListener('click', () => {
        logSpecialMode = 'body';
        renderLogView();
      })
    );
    listEl.querySelectorAll('[data-del-bw]').forEach((b) =>
      b.addEventListener('click', () => {
        state.bodyLogs = (state.bodyLogs || []).filter((x) => x.date !== b.dataset.delBw);
        saveState();
        render();
        showToast('Deleted body check-in');
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );

    listEl.querySelectorAll('[data-edit-str]').forEach((b) =>
      b.addEventListener('click', () => {
        const [sid, idx] = b.dataset.editStr.split(':');
        const sess = state.sessions.find((s) => s.id === sid);
        const ex = sess?.exercises?.[Number(idx)];
        if (ex) {
          const def = allStrengthCatalog().find((x) => x.name === ex.name) || ex;
          openQuickStrengthModal(def, { sessionId: sid, index: Number(idx), existing: ex });
        }
      })
    );

    listEl.querySelectorAll('[data-del-str]').forEach((b) =>
      b.addEventListener('click', () => {
        const [sid, idx] = b.dataset.delStr.split(':');
        const sess = state.sessions.find((s) => s.id === sid);
        if (!sess) return;
        sess.exercises.splice(Number(idx), 1);
        cleanupEmptySessions();
        saveState();
        render();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );

    listEl.querySelectorAll('[data-edit-car]').forEach((b) =>
      b.addEventListener('click', () => {
        const [sid, idx] = b.dataset.editCar.split(':');
        const sess = state.sessions.find((s) => s.id === sid);
        const c = sess?.cardio?.[Number(idx)];
        if (c) openQuickCardioModal(c.id, { sessionId: sid, index: Number(idx), existing: c });
      })
    );

    listEl.querySelectorAll('[data-del-car]').forEach((b) =>
      b.addEventListener('click', () => {
        const [sid, idx] = b.dataset.delCar.split(':');
        const sess = state.sessions.find((s) => s.id === sid);
        if (!sess) return;
        sess.cardio.splice(Number(idx), 1);
        cleanupEmptySessions();
        saveState();
        render();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );
  }

  function cleanupEmptySessions() {
    state.sessions = state.sessions.filter(
      (s) => (s.exercises?.length || 0) + (s.cardio?.length || 0) > 0 || (s.note && s.note.trim())
    );
  }

  // ---- SINGLE-EXERCISE QUICK LOG MODAL ----
  function openQuickStrengthModal(exDef, editOpts = null) {
    const savedDef = state.defaults?.exercises?.[exDef.name];
    const last = getLastExerciseLog(exDef.name);
    const kind = exDef.kind || 'weighted';
    const unit = savedDef?.unit || (kind === 'assisted' ? 'lbs' : exDef.defaultUnit || state.settings.displayUnit || 'kg');

    let sets = [];
    let variation = '';

    if (editOpts?.existing) {
      variation = editOpts.existing.variation || '';
      sets = (editOpts.existing.sets || []).map((s) => ({
        reps: s.reps,
        weightDisplay: kind === 'bodyweight' ? 0 : C.kgToDisplay(s.weightKg, unit),
      }));
    } else if (savedDef && savedDef.sets) {
      variation = last?.variation || '';
      const wtDisp = kind === 'bodyweight' ? 0 : C.kgToDisplay(savedDef.weightKg ?? exDef.defaultWeightKg ?? 20, unit);
      sets = Array.from({ length: savedDef.sets }, () => ({ reps: savedDef.reps || 10, weightDisplay: wtDisp }));
    } else if (last && last.sets?.length) {
      variation = last.variation || '';
      sets = last.sets.map((s) => ({
        reps: s.reps,
        weightDisplay: kind === 'bodyweight' ? 0 : C.kgToDisplay(s.weightKg, unit),
      }));
    } else {
      const r = exDef.defaultReps || 10;
      const w = kind === 'bodyweight' ? 0 : C.kgToDisplay(exDef.defaultWeightKg || 20, unit);
      sets = [{ reps: r, weightDisplay: w }, { reps: r, weightDisplay: w }, { reps: r, weightDisplay: w }];
    }

    const defaultPerHand =
      editOpts?.existing
        ? Boolean(editOpts.existing.perHand)
        : !exDef.singleWeight &&
          kind === 'weighted' &&
          (variation.toLowerCase() === 'dumbbell' || exDef.name.toLowerCase().includes('dumbbell'));

    const existingBwKg =
      editOpts?.existing?.sets?.find((s) => Number(s.bodyWeightKg) > 0)?.bodyWeightKg ||
      getLatestKnownBodyWeightKg();

    quickDraft = {
      type: 'strength',
      date: selectedLogDate,
      editSessionId: editOpts?.sessionId || null,
      editIndex: editOpts?.index ?? null,
      name: exDef.name,
      muscle: exDef.muscle || 'Chest',
      kind,
      singleWeight: Boolean(exDef.singleWeight),
      perHand: defaultPerHand,
      bodyWeightKg: kind === 'assisted' ? existingBwKg : 0,
      unit,
      variation,
      variations: exDef.variations || [],
      sets,
    };

    document.getElementById('quickLogTitle').textContent = exDef.name;
    document.getElementById('quickLogMuscleTag').textContent = exDef.muscle || 'Chest';
    renderQuickLogBody();
    document.getElementById('quickLogModal').classList.remove('hidden');
  }

  function openQuickCardioModal(machineId, editOpts = null) {
    const m = CARDIO_MACHINES.find((x) => x.id === machineId) || CARDIO_MACHINES[0];
    const savedDef = state.defaults?.cardio?.[m.id];
    const last = getLastCardioLog(m.id);

    const values = editOpts?.existing
      ? { ...m.defaults, ...editOpts.existing }
      : savedDef
        ? { ...m.defaults, ...savedDef }
        : last
          ? { ...m.defaults, ...last }
          : { ...m.defaults };

    quickDraft = {
      type: 'cardio',
      date: selectedLogDate,
      editSessionId: editOpts?.sessionId || null,
      editIndex: editOpts?.index ?? null,
      machine: m,
      values,
    };

    document.getElementById('quickLogTitle').textContent = m.name;
    document.getElementById('quickLogMuscleTag').textContent = 'Cardio';
    renderQuickLogBody();
    document.getElementById('quickLogModal').classList.remove('hidden');
  }

  function renderQuickLogBody() {
    const body = document.getElementById('quickLogBody');
    if (!quickDraft) return;

    if (quickDraft.type === 'strength') {
      const d = quickDraft;
      const hasWt = d.kind === 'weighted' || d.kind === 'assisted';
      const stepW = d.unit === 'lbs' ? 5 : 2.5;
      const wtLabel = d.kind === 'assisted' ? `Assist (${d.unit})` : `Weight (${d.unit})`;

      const varHtml = d.variations.length
        ? `<div class="var-pills">
            ${d.variations
              .map(
                (v) => `<button type="button" class="var-pill ${d.variation === v ? 'active' : ''}" data-pick-var="${escapeHtml(v)}">${escapeHtml(v)}</button>`
              )
              .join('')}
          </div>`
        : '';

      const unitHtml = hasWt
        ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            ${
              d.kind === 'weighted'
                ? `<button type="button" class="var-pill ${d.perHand ? 'active' : ''}" id="qlPerHandBtn" title="Multiply weight by 2 for both hands">×2 each hand</button>`
                : d.kind === 'assisted'
                  ? `<div class="mini-field"><span>BW (kg)</span><input type="number" min="0" step="0.5" value="${d.bodyWeightKg || ''}" placeholder="e.g. 72" id="qlBodyWeightInput" style="width:74px;" title="Your body weight for this pull-up log" /></div>`
                  : '<span></span>'
            }
            <div class="unit-switch unit-switch-xs">
              <button type="button" class="unit-btn ${d.unit === 'kg' ? 'active' : ''}" data-ql-u="kg">kg</button>
              <button type="button" class="unit-btn ${d.unit === 'lbs' ? 'active' : ''}" data-ql-u="lbs">lbs</button>
            </div>
          </div>`
        : '';

      const setsHtml = d.sets
        .map(
          (s, idx) => `
        <div class="set-line">
          <span class="set-badge">Set ${idx + 1}</span>
          ${
            hasWt
              ? `<div class="mini-field">
                  <span>${wtLabel}</span>
                  <button type="button" class="nudge-btn" data-qn="${idx}" data-f="weightDisplay" data-d="${-stepW}">−</button>
                  <input type="number" min="0" step="0.5" value="${s.weightDisplay}" data-qi="${idx}" data-f="weightDisplay" />
                  <button type="button" class="nudge-btn" data-qn="${idx}" data-f="weightDisplay" data-d="${stepW}">+</button>
                </div>`
              : ''
          }
          <div class="mini-field">
            <span>Reps</span>
            <button type="button" class="nudge-btn" data-qn="${idx}" data-f="reps" data-d="-1">−</button>
            <input type="number" min="0" value="${s.reps}" data-qi="${idx}" data-f="reps" />
            <button type="button" class="nudge-btn" data-qn="${idx}" data-f="reps" data-d="1">+</button>
          </div>
          <button type="button" class="copy-set-btn" data-qcopy="${idx}" title="Duplicate this set">⧉</button>
          ${d.sets.length > 1 ? `<button type="button" class="rm-set-btn" data-qrm="${idx}" title="Remove set">×</button>` : ''}
        </div>`
        )
        .join('');

      const exMeta = allStrengthCatalog().find((x) => x.name === d.name);
      const formNotesHtml = exMeta?.formNotes?.length
        ? `<details class="form-notes-box" open>
            <summary>ⓘ Form cues</summary>
            <ul>${exMeta.formNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>
          </details>`
        : '';

      const lastLog = getLastExerciseLog(d.name);
      let lastLineHtml = '';
      if (lastLog && lastLog.sets?.length) {
        const lastTxt =
          d.kind === 'bodyweight'
            ? lastLog.sets.map((s) => (String(d.name || '').includes('Plank') ? `${s.reps}s` : `×${s.reps}`)).join(', ')
            : lastLog.sets.map((s) => `${C.kgToDisplay(s.weightKg, d.unit)}${d.unit}×${s.reps}`).join(', ');
        const lastDateLbl = lastLog.date ? ` (${String(lastLog.date).slice(5)})` : '';
        lastLineHtml = `<div class="ql-last-line">Last${lastDateLbl}: ${lastTxt}</div>`;
      }

      const isPlankEx = String(d.name || '').includes('Plank');
      const plankTimerHtml = isPlankEx
        ? `<div class="plank-timer-bar">
            <span class="plank-timer-val" id="plankTimerVal">${plankTimerSec}s</span>
            <div class="plank-timer-btns">
              <button type="button" class="btn btn-secondary btn-sm" id="plankStartBtn">${plankTimerId ? 'Pause' : 'Start'}</button>
              <button type="button" class="btn btn-ghost btn-sm" id="plankResetBtn">Reset</button>
              <button type="button" class="btn btn-primary btn-sm" id="plankUseBtn">Use</button>
            </div>
          </div>`
        : '';

      body.innerHTML = `
        ${formNotesHtml}
        ${lastLineHtml}
        ${plankTimerHtml}
        ${varHtml}
        ${unitHtml}
        <div class="sets-stack">
          ${setsHtml}
          <div class="sets-foot">
            <button type="button" class="btn btn-ghost btn-sm" id="qlAddSetBtn">+ Add Set</button>
          </div>
        </div>`;

      if (isPlankEx) {
        document.getElementById('plankStartBtn')?.addEventListener('click', () => {
          if (plankTimerId) {
            clearInterval(plankTimerId);
            plankTimerId = null;
          } else {
            plankTimerId = setInterval(() => {
              plankTimerSec++;
              const v = document.getElementById('plankTimerVal');
              if (v) v.textContent = `${plankTimerSec}s`;
            }, 1000);
          }
          renderQuickLogBody();
        });
        document.getElementById('plankResetBtn')?.addEventListener('click', () => {
          if (plankTimerId) { clearInterval(plankTimerId); plankTimerId = null; }
          plankTimerSec = 0;
          renderQuickLogBody();
        });
        document.getElementById('plankUseBtn')?.addEventListener('click', () => {
          if (plankTimerId) { clearInterval(plankTimerId); plankTimerId = null; }
          if (plankTimerSec > 0 && d.sets.length) {
            d.sets[d.sets.length - 1].reps = plankTimerSec;
            plankTimerSec = 0;
            renderQuickLogBody();
          }
        });
      }

      body.querySelectorAll('[data-pick-var]').forEach((b) =>
        b.addEventListener('click', () => {
          d.variation = d.variation === b.dataset.pickVar ? '' : b.dataset.pickVar;
          if (d.kind === 'weighted') {
            d.perHand = !d.singleWeight && (d.variation.toLowerCase() === 'dumbbell' || d.name.toLowerCase().includes('dumbbell'));
          }
          renderQuickLogBody();
        })
      );

      document.getElementById('qlPerHandBtn')?.addEventListener('click', () => {
        d.perHand = !d.perHand;
        renderQuickLogBody();
      });

      document.getElementById('qlBodyWeightInput')?.addEventListener('input', (e) => {
        d.bodyWeightKg = Number(e.target.value) || 0;
      });

      body.querySelectorAll('[data-ql-u]').forEach((b) =>
        b.addEventListener('click', () => {
          const nu = b.dataset.qlU;
          if (nu === d.unit) return;
          d.sets.forEach((s) => {
            s.weightDisplay = C.kgToDisplay(C.displayToKg(s.weightDisplay, d.unit), nu);
          });
          d.unit = nu;
          renderQuickLogBody();
        })
      );

      body.querySelectorAll('[data-qn]').forEach((b) =>
        b.addEventListener('click', () => {
          const s = d.sets[Number(b.dataset.qn)];
          const f = b.dataset.f;
          const next = Math.max(0, Math.round(((Number(s[f]) || 0) + Number(b.dataset.d)) * 10) / 10);
          s[f] = next;
          b.parentElement.querySelector('input').value = next;
        })
      );

      body.querySelectorAll('[data-qi]').forEach((inp) =>
        inp.addEventListener('input', () => {
          d.sets[Number(inp.dataset.qi)][inp.dataset.f] = Number(inp.value) || 0;
        })
      );

      body.querySelectorAll('[data-qcopy]').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.qcopy);
          d.sets.splice(i + 1, 0, { ...d.sets[i] });
          renderQuickLogBody();
        })
      );

      body.querySelectorAll('[data-qrm]').forEach((b) =>
        b.addEventListener('click', () => {
          d.sets.splice(Number(b.dataset.qrm), 1);
          renderQuickLogBody();
        })
      );

      document.getElementById('qlAddSetBtn').addEventListener('click', () => {
        const prev = d.sets[d.sets.length - 1] || { reps: 10, weightDisplay: 20 };
        d.sets.push({ ...prev });
        renderQuickLogBody();
      });
    } else if (quickDraft.machine.isWalk) {
      const v = quickDraft.values;
      const km = C.stepsToKm(v.steps);
      body.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <div class="mini-field">
            <span>Steps</span>
            <button type="button" class="nudge-btn" data-cn="steps" data-d="-500">−</button>
            <input type="number" min="0" step="100" value="${v.steps ?? ''}" data-ci="steps" style="width:82px;" />
            <button type="button" class="nudge-btn" data-cn="steps" data-d="500">+</button>
          </div>
          <span class="ex-tile-last" id="qlSpeedPreview">≈ ${km} km</span>
        </div>`;

      function updKm() {
        document.getElementById('qlSpeedPreview').textContent = `≈ ${C.stepsToKm(v.steps)} km`;
      }
      body.querySelector('[data-ci="steps"]').addEventListener('input', (e) => {
        v.steps = e.target.value === '' ? '' : Number(e.target.value);
        updKm();
      });
      body.querySelectorAll('[data-cn="steps"]').forEach((b) =>
        b.addEventListener('click', () => {
          const next = Math.max(0, (Number(v.steps) || 0) + Number(b.dataset.d));
          v.steps = next;
          b.parentElement.querySelector('input').value = next;
          updKm();
        })
      );
    } else {
      const m = quickDraft.machine;
      const v = quickDraft.values;
      const spd = C.calcAvgSpeedKmh(v.distance, v.minutes);

      body.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <div class="mini-field">
            <span>Time (min)</span>
            <button type="button" class="nudge-btn" data-cn="minutes" data-d="-5">−</button>
            <input type="text" inputmode="decimal" placeholder="7:30" value="${v.minutes ? C.formatMinutesMMSS(v.minutes) : ''}" data-ci="minutes" style="width:62px;" />
            <button type="button" class="nudge-btn" data-cn="minutes" data-d="5">+</button>
          </div>
          <div class="mini-field">
            <span>Dist (km)</span>
            <button type="button" class="nudge-btn" data-cn="distance" data-d="-0.5">−</button>
            <input type="number" step="0.1" min="0" placeholder="0.0" value="${v.distance ?? ''}" data-ci="distance" />
            <button type="button" class="nudge-btn" data-cn="distance" data-d="0.5">+</button>
          </div>
          <div class="mini-field">
            <span>Calories</span>
            <button type="button" class="nudge-btn" data-cn="calories" data-d="-10">−</button>
            <input type="number" min="0" placeholder="opt" value="${v.calories ?? ''}" data-ci="calories" />
            <button type="button" class="nudge-btn" data-cn="calories" data-d="10">+</button>
          </div>
          ${
            m.hasIncline
              ? `<div class="mini-field"><span>Incline</span><input type="number" step="0.5" min="0" placeholder="opt" value="${v.incline ?? ''}" data-ci="incline" /></div>`
              : ''
          }
          ${
            m.hasResistance
              ? `<div class="mini-field"><span>Resist.</span><input type="number" step="1" min="0" placeholder="opt" value="${v.resistance ?? ''}" data-ci="resistance" /></div>`
              : ''
          }
        </div>
        <div class="ex-tile-last" id="qlSpeedPreview">${spd ? `Avg speed: ${spd} km/h` : ''}</div>`;

      function updSpd() {
        const s = C.calcAvgSpeedKmh(v.distance, v.minutes);
        document.getElementById('qlSpeedPreview').textContent = s ? `Avg speed: ${s} km/h` : '';
      }

      body.querySelectorAll('[data-ci]').forEach((inp) =>
        inp.addEventListener('input', () => {
          if (inp.dataset.ci === 'minutes') {
            v.minutes = C.parseMinutesInput(inp.value);
          } else {
            v[inp.dataset.ci] = inp.value === '' ? '' : Number(inp.value);
          }
          updSpd();
        })
      );
      body.querySelectorAll('[data-cn]').forEach((b) =>
        b.addEventListener('click', () => {
          const f = b.dataset.cn;
          const next = Math.max(0, Math.round(((Number(v[f]) || 0) + Number(b.dataset.d)) * 10) / 10);
          v[f] = next;
          b.parentElement.querySelector('input').value = f === 'minutes' ? (next ? C.formatMinutesMMSS(next) : '') : next;
          updSpd();
        })
      );
    }
  }

  function closeQuickLogModal() {
    if (plankTimerId) {
      clearInterval(plankTimerId);
      plankTimerId = null;
    }
    plankTimerSec = 0;
    quickDraft = null;
    document.getElementById('quickLogModal').classList.add('hidden');
  }

  function saveQuickLog() {
    if (!quickDraft) return;
    const date = quickDraft.date || selectedLogDate;

    // Find or create today's daily session
    let sess = quickDraft.editSessionId
      ? state.sessions.find((s) => s.id === quickDraft.editSessionId)
      : state.sessions.find((s) => s.date === date);

    if (!sess) {
      sess = { id: `day-${date}`, date, exercises: [], cardio: [] };
      state.sessions.push(sess);
    }

    if (quickDraft.type === 'strength') {
      const cleanSets = quickDraft.sets
        .filter((s) => (Number(s.reps) || 0) > 0)
        .map((s) => {
          if (quickDraft.kind === 'bodyweight') return { reps: Number(s.reps) };
          const obj = { reps: Number(s.reps), weightKg: C.displayToKg(Number(s.weightDisplay) || 0, quickDraft.unit) };
          if (quickDraft.kind === 'assisted' && Number(quickDraft.bodyWeightKg) > 0) {
            obj.bodyWeightKg = Number(quickDraft.bodyWeightKg);
          }
          return obj;
        });
      if (!cleanSets.length) {
        showToast('Add at least 1 set with reps > 0');
        return;
      }

      const entry = {
        name: quickDraft.name,
        variation: quickDraft.variation || '',
        muscle: quickDraft.muscle,
        kind: quickDraft.kind,
        perHand: Boolean(quickDraft.perHand),
        sets: cleanSets,
      };

      if (quickDraft.editSessionId && quickDraft.editIndex !== null) {
        sess.exercises[quickDraft.editIndex] = entry;
      } else {
        sess.exercises.push(entry);
      }

      if (state.settings.autoUpdateDefaults !== false) {
        if (!state.defaults.exercises) state.defaults.exercises = {};
        state.defaults.exercises[entry.name] = {
          sets: cleanSets.length,
          reps: cleanSets[0].reps,
          weightKg: cleanSets[0].weightKg ?? 0,
          unit: quickDraft.unit,
        };
      }
      showToast(`Logged ${entry.name}`);
    } else if (quickDraft.machine.isWalk) {
      const m = quickDraft.machine;
      const steps = Number(quickDraft.values.steps) || 0;
      if (steps <= 0) {
        showToast('Enter steps > 0');
        return;
      }
      const entry = {
        id: 'walk',
        name: m.name,
        steps,
        distance: C.stepsToKm(steps),
      };
      if (quickDraft.editSessionId && quickDraft.editIndex !== null) {
        sess.cardio[quickDraft.editIndex] = entry;
      } else {
        const existingIdx = sess.cardio.findIndex((c) => c.id === 'walk');
        if (existingIdx >= 0) sess.cardio[existingIdx] = entry;
        else sess.cardio.push(entry);
      }
      if (state.settings.autoUpdateDefaults !== false) {
        if (!state.defaults.cardio) state.defaults.cardio = {};
        state.defaults.cardio.walk = { steps };
      }
      showToast(`Logged ${steps.toLocaleString()} steps (~${entry.distance} km)`);
    } else {
      const m = quickDraft.machine;
      const v = quickDraft.values;
      const kcal = v.calories !== '' && v.calories !== undefined ? Number(v.calories) : '';
      const mins = C.parseMinutesInput(v.minutes);
      const dist = v.distance !== '' && v.distance !== undefined ? Number(v.distance) : '';
      if (!kcal && !mins && !dist) {
        showToast('Enter time, distance, or calories');
        return;
      }

      const entry = {
        id: m.id,
        name: m.name,
        calories: kcal,
        minutes: mins,
        distance: dist,
        incline: m.hasIncline && v.incline !== '' && v.incline !== undefined ? Number(v.incline) : '',
        resistance: m.hasResistance && v.resistance !== '' && v.resistance !== undefined ? Number(v.resistance) : '',
      };

      if (quickDraft.editSessionId && quickDraft.editIndex !== null) {
        sess.cardio[quickDraft.editIndex] = entry;
      } else {
        sess.cardio.push(entry);
      }

      if (state.settings.autoUpdateDefaults !== false) {
        if (!state.defaults.cardio) state.defaults.cardio = {};
        state.defaults.cardio[m.id] = {
          calories: entry.calories,
          minutes: entry.minutes,
          distance: entry.distance,
          incline: entry.incline,
          resistance: entry.resistance,
        };
      }
      showToast(`Logged ${m.name}`);
    }

    saveState();
    closeQuickLogModal();
    render();
    if (isSyncConfigured()) pushToGoogleSheets(true);
  }

  // ---- CARD DETAIL MODAL (8-WEEK INTERACTIVE TIME MACHINE + WEEKLY BREAKDOWN) ----
  function openMuscleDetail(cardId) {
    const unit = state.settings.displayUnit || 'kg';
    const color = MUSCLE_COLORS[cardId] || 'var(--chart-color)';
    const bwKg = Number(state.settings.bodyWeightKg) || 0;
    const bwLogs = state.bodyLogs || [];

    document.getElementById('muscleDetailTitle').textContent = cardId;
    const trend = C.getCardWeeklyTrend(state.sessions, cardId, unit, bwKg, bwLogs);
    document.getElementById('muscleChartMetricLabel').textContent = `Weekly ${trend.metricName}`;

    const chartEl = document.getElementById('muscleDetailChart');
    const exEl = document.getElementById('muscleDetailExercises');
    let selectedIdx = Math.max(0, trend.points.length - 1);

    const fmtSigned = (n, suffix) => (n === 0 ? `0 ${suffix}` : `${n > 0 ? '+' : ''}${n} ${suffix}`);

    function renderSelectedWeek(idx) {
      selectedIdx = idx;
      const pt = trend.points[idx];
      C.renderLineChart(chartEl, trend.points, color, 'No logs in last 8 weeks.', {
        selectedIdx: idx,
        onSelectPoint: (_p, newIdx) => renderSelectedWeek(newIdx),
      });

      if (!pt || !pt.weekStartIso) {
        exEl.innerHTML = '<div class="empty-msg">No logs for this week.</div>';
        return;
      }

      const items = C.getCardWeekBreakdown(state.sessions, cardId, pt.weekStartIso, pt.weekEndIso, bwKg, bwLogs);
      if (!items.length) {
        exEl.innerHTML = `<div class="empty-msg">No ${escapeHtml(cardId)} logs in week of ${pt.date}.</div>`;
        return;
      }

      exEl.innerHTML = items
        .map((item) => {
          if (item.kind === 'cardio') {
            const diff = Math.round(item.totalKcal - item.prevKcal);
            const badgeHtml = item.prevKcal > 0
              ? `<span class="delta-badge ${diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat'}">${fmtSigned(diff, 'kcal')}</span>`
              : '';
            const rows = item.entries
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((c) => {
                const kcalTxt = c.calories ? `${c.calories} kcal` : '—';
                const minTxt = c.minutes ? C.formatMinutesMMSS(c.minutes) : '—';
                const distTxt = c.distance ? `${c.distance}km` : '—';
                return `<div class="detail-cardio-tbl"><span class="detail-col-date">${c.date.slice(5)}</span><span class="detail-set-row">${kcalTxt}</span><span class="detail-set-row detail-c-num">${minTxt}</span><span class="detail-set-row detail-c-num">${distTxt}</span></div>`;
              })
              .join('');
            return `
              <div class="detail-ex-card">
                <div class="detail-ex-head">
                  <strong>${escapeHtml(item.name)}</strong>
                  ${badgeHtml}
                </div>
                <div class="detail-pr-line">${Math.round(item.totalKcal)} kcal this wk</div>
                <div class="detail-dates-grid detail-dates-cardio">${rows}</div>
              </div>`;
          }

          let badgeHtml = '';
          let subLine = '';
          if (item.kind === 'weighted') {
            const diff = Math.round((item.totalVolKg - item.prevVolKg) * 10) / 10;
            if (item.prevVolKg > 0) {
              const cls = diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat';
              const dDisp = C.kgToDisplay(Math.abs(diff), unit);
              const txt = diff === 0 ? `0 ${unit}` : `${diff > 0 ? '+' : '-'}${dDisp} ${unit}`;
              badgeHtml = `<span class="delta-badge ${cls}">${txt}</span>`;
            }
            const e1Str = item.bestE1rmKg ? ` • e1RM ${C.kgToDisplay(item.bestE1rmKg, unit)}${unit}` : '';
            subLine = item.bestSet
              ? `PR: ${C.kgToDisplay(item.bestSet.weightKg, unit)}${unit} ×${item.bestSet.reps}${e1Str} • ${C.formatWeight(item.totalVolKg, unit)}`
              : `${C.formatWeight(item.totalVolKg, unit)}`;
          } else if (item.kind === 'assisted') {
            const diff = Math.round((item.totalEffKg - item.prevEffKg) * 10) / 10;
            if (item.prevEffKg > 0) {
              const cls = diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat';
              const dDisp = C.kgToDisplay(Math.abs(diff), unit);
              const txt = diff === 0 ? `0 ${unit}` : `${diff > 0 ? '+' : '-'}${dDisp} ${unit}`;
              badgeHtml = `<span class="delta-badge ${cls}">${txt}</span>`;
            }
            const lowTxt = item.lowestAssistKg !== undefined ? `Best: ${C.kgToDisplay(item.lowestAssistKg, unit)}${unit} assist • ` : '';
            subLine = `${lowTxt}${C.formatWeight(item.totalEffKg, unit)} eff. • ${item.totalReps} reps`;
          } else {
            const isPlank = String(item.baseName || '').includes('Plank');
            const u = isPlank ? 'sec' : 'reps';
            const diff = item.totalReps - item.prevReps;
            if (item.prevReps > 0) {
              badgeHtml = `<span class="delta-badge ${diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat'}">${fmtSigned(diff, u)}</span>`;
            }
            subLine = `${item.totalReps} ${u} this wk`;
          }

          const sessCols = item.sessions
            .map((sess) => {
              const ph = sess.perHand ? ' (×2)' : '';
              const setItems =
                item.kind === 'bodyweight'
                  ? sess.sets.map((s) => `<div class="detail-set-row">${String(item.baseName || '').includes('Plank') ? `${s.reps}s` : `×${s.reps}`}</div>`).join('')
                  : sess.sets.map((s) => `<div class="detail-set-row">${C.kgToDisplay(s.weightKg, unit)}${unit}${ph} ×${s.reps}</div>`).join('');
              return `<div class="detail-date-col"><div class="detail-col-date">${sess.date.slice(5)}</div>${setItems}</div>`;
            })
            .join('');

          return `
            <div class="detail-ex-card">
              <div class="detail-ex-head">
                <strong class="ex-trend-link" data-open-ex-trend="${escapeHtml(item.name)}">${escapeHtml(item.name)}</strong>
                ${badgeHtml}
              </div>
              <div class="detail-pr-line">${subLine}</div>
              <div class="detail-dates-grid">${sessCols}</div>
            </div>`;
        })
        .join('');

      exEl.querySelectorAll('[data-open-ex-trend]').forEach((el) => {
        el.addEventListener('click', () => openExerciseTrend(el.dataset.openExTrend));
      });
    }

    renderSelectedWeek(selectedIdx);
    document.getElementById('muscleDetailModal').classList.remove('hidden');
  }

  function openExerciseTrend(exName) {
    const unit = state.settings.displayUnit || 'kg';
    const bwKg = Number(state.settings.bodyWeightKg) || 0;
    const t = C.getSingleExerciseTrend(state.sessions, exName, unit, bwKg, state.bodyLogs || []);
    document.getElementById('exTrendTitle').textContent = exName;
    document.getElementById('exTrendMetricLabel').textContent = t.metricLabel;
    C.renderLineChart(document.getElementById('exTrendChart'), t.points, 'var(--chart-color)', 'Not enough data yet.', { tightScale: true });
    document.getElementById('exerciseTrendModal').classList.remove('hidden');
  }

  function shiftMonthYM(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function renderMonthlyRecap() {
    const unit = state.settings.displayUnit || 'kg';
    const [y, m] = selectedMonthYM.split('-').map(Number);
    const mName = new Date(y, m - 1, 1).toLocaleString('en', { month: 'short', year: 'numeric' });
    const lbl = document.getElementById('monthlyLabel');
    if (lbl) lbl.textContent = mName;
    const grid = document.getElementById('monthlyRecapGrid');
    if (!grid) return;
    const sum = C.computeMonthlySummary(state.sessions, state.bodyLogs || [], selectedMonthYM);
    const volDisp = C.kgToDisplay(sum.volKg, unit);
    const volTxt = volDisp >= 1000 ? `${(volDisp / 1000).toFixed(1)}k ${unit}` : `${volDisp} ${unit}`;
    const bwTxt = sum.latestBw ? `${C.kgToDisplay(sum.latestBw.weightKg, unit)} ${unit}` : '—';
    grid.innerHTML = `
      <div class="monthly-stat"><span>Workouts</span><strong>${sum.days} days</strong></div>
      <div class="monthly-stat"><span>Volume</span><strong>${volTxt}</strong></div>
      <div class="monthly-stat"><span>Wt Sets</span><strong>${sum.wtSets}</strong></div>
      <div class="monthly-stat"><span>Cardio</span><strong>${sum.kcal} kcal</strong></div>
      <div class="monthly-stat"><span>Core Reps</span><strong>${sum.coreReps}</strong></div>
      <div class="monthly-stat"><span>Weight</span><strong>${bwTxt}</strong></div>`;
  }

  // ---- HISTORY ----
  function renderHistory() {
    renderMonthlyRecap();
    const unit = state.settings.displayUnit || 'kg';
    const filter = document.getElementById('historyMuscleFilter').value;
    const warmupNames = new Set(WARMUP_EXERCISES.map((e) => e.name));
    const sorted = [...state.sessions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((s) => {
        if (filter === 'all') return true;
        if (filter === 'Cardio') return (s.cardio || []).some((c) => c.id !== 'walk');
        if (filter === 'Walk') return (s.cardio || []).some((c) => c.id === 'walk');
        return (s.exercises || []).some((e) => e.muscle === filter && !warmupNames.has(e.name));
      });

    const el = document.getElementById('allHistoryList');
    if (!sorted.length) {
      el.innerHTML = '<div class="card empty-msg">No workouts logged.</div>';
      return;
    }

    el.innerHTML = sorted
      .map((sess) => {
        const blocks = [];

        [...(sess.exercises || [])]
          .sort((a, b) => C.compareExerciseLabels(`${a.name} (${a.variation || ''})`, `${b.name} (${b.variation || ''})`))
          .forEach((ex) => {
          const vTxt = ex.variation ? ` (${ex.variation})` : '';
          const ph = ex.perHand ? ' (×2)' : '';
          const setLines = (ex.sets || [])
            .map((s, i) => {
              if (ex.kind === 'bodyweight') {
                return `<div class="hist-set-line">Set ${i + 1}: ${String(ex.name || '').includes('Plank') ? `${s.reps}s` : `×${s.reps}`}</div>`;
              }
              return `<div class="hist-set-line">Set ${i + 1}: ${C.kgToDisplay(s.weightKg, unit)}${unit}${ph} ×${s.reps}</div>`;
            })
            .join('');
          let exMetric = '';
          if (ex.kind === 'weighted') {
            const vKg = C.calcExerciseVolumeKg(ex);
            exMetric = vKg > 0 ? C.formatWeight(vKg, unit) : '';
          } else if (ex.kind === 'assisted') {
            const fallbackBw = Number(state.settings.bodyWeightKg) || 0;
            const latestBw = (state.bodyLogs || []).filter((b) => Number(b.weightKg) > 0).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.weightKg || fallbackBw;
            const effKg = (ex.sets || []).reduce((sum, s) => {
              const bw = Number(s.bodyWeightKg) || Number(ex.bodyWeightKg) || Number(latestBw) || 0;
              return sum + (Number(s.reps) || 0) * Math.max(0, bw - (Number(s.weightKg) || 0));
            }, 0);
            exMetric = effKg > 0 ? C.formatWeight(effKg, unit) : `${C.calcExerciseReps(ex)} reps`;
          } else if (String(ex.name || '').includes('Plank')) {
            exMetric = `${C.calcExerciseReps(ex)}s`;
          } else {
            exMetric = `${C.calcExerciseReps(ex)} reps`;
          }

          blocks.push(`
            <div class="hist-ex-block">
              <div class="hist-ex-title"><span>${escapeHtml(ex.name)}${escapeHtml(vTxt)}</span>${exMetric ? `<span class="hist-ex-vol">${exMetric}</span>` : ''}</div>
              ${setLines}
            </div>`);
        });

        (sess.cardio || []).forEach((c) => {
          const p = [];
          if (c.calories) p.push(`${c.calories} kcal`);
          if (c.minutes) p.push(C.formatMinutesMMSS(c.minutes));
          if (c.distance) p.push(`${c.distance}km`);
          const spd = C.calcAvgSpeedKmh(c.distance, c.minutes);
          if (spd) p.push(`${spd} km/h`);
          if (c.incline !== '' && c.incline !== undefined) p.push(`Inc ${c.incline}`);
          if (c.resistance !== '' && c.resistance !== undefined) p.push(`Res ${c.resistance}`);
          blocks.push(`
            <div class="hist-ex-block">
              <div class="hist-ex-title"><span>${escapeHtml(c.name)}</span>${c.calories ? `<span class="hist-ex-vol">${c.calories} kcal</span>` : ''}</div>
              <div class="hist-set-line">${p.join(' • ')}</div>
            </div>`);
        });

        // Overall daily summary footer
        const volKg = C.calcSessionVolumeKg(sess);
        const totalSets = C.calcSessionSets(sess);
        const totalReps = (sess.exercises || []).reduce((sum, e) => sum + C.calcExerciseReps(e), 0);
        const totalEx = (sess.exercises?.length || 0) + (sess.cardio?.length || 0);
        const totalKcal = C.calcSessionCardioKcal(sess);

        const summaryItems = [];
        if (volKg > 0) summaryItems.push(`<span>Vol: <strong>${C.formatWeight(volKg, unit)}</strong></span>`);
        if (totalSets > 0) summaryItems.push(`<span><strong>${totalSets}</strong> sets</span>`);
        if (totalReps > 0) summaryItems.push(`<span><strong>${totalReps}</strong> reps</span>`);
        if (totalKcal > 0) summaryItems.push(`<span><strong>${totalKcal}</strong> kcal</span>`);
        summaryItems.push(`<span><strong>${totalEx}</strong> ${totalEx === 1 ? 'exercise' : 'exercises'}</span>`);

        return `
          <div class="hist-day-card">
            <div class="hist-day-head">
              <span class="log-date">${sess.date}</span>
              <div>
                <button class="btn btn-ghost btn-sm" data-open-day="${sess.date}">Edit</button>
                <button class="btn btn-ghost btn-sm" data-del-day="${sess.id}">🗑</button>
              </div>
            </div>
            <div class="hist-ex-list">${blocks.join('')}</div>
            ${sess.note ? `<div class="log-notes">📝 ${escapeHtml(sess.note)}</div>` : ''}
            <div class="hist-day-foot">${summaryItems.join('')}</div>
          </div>`;
      })
      .join('');

    el.querySelectorAll('[data-open-day]').forEach((b) =>
      b.addEventListener('click', () => {
        selectedLogDate = b.dataset.openDay;
        switchView('log');
      })
    );
    el.querySelectorAll('[data-del-day]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!confirm('Delete this day?')) return;
        state.sessions = state.sessions.filter((s) => s.id !== b.dataset.delDay);
        saveState();
        render();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );
  }

  // ---- BODY COMPOSITION DASHBOARD ----
  function updateBodyDerivedPreview() {
    const prev = document.getElementById('bodyDerivedPreview');
    if (!prev) return;
    const rawW = Number(document.getElementById('bodyWeightInput').value);
    const rawF = Number(document.getElementById('bodyFatMassInput').value);
    if (!rawW || rawW <= 0) {
      prev.textContent = '';
      return;
    }
    const wKg = C.displayToKg(rawW, bodyLogUnit);
    const parts = [];
    const bmi = C.calcBmi(wKg, state.settings.heightCm);
    if (bmi !== null) parts.push(`BMI: ${bmi} (${C.bmiCategory(bmi)})`);
    else parts.push('Set Height (cm) in Settings for BMI');
    if (rawF > 0) {
      const fKg = C.displayToKg(rawF, bodyLogUnit);
      const bf = C.calcBodyFatPct(fKg, wKg);
      if (bf !== null) parts.push(`Fat: ${bf}%`);
    }
    prev.textContent = parts.join(' • ');
  }

  function renderBodyView() {
    const unit = state.settings.displayUnit || 'kg';
    const heightCm = Number(state.settings.heightCm) || 0;
    const sorted = [...(state.bodyLogs || [])]
      .filter((b) => b && b.date && Number(b.weightKg) > 0)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const latest = sorted.length ? sorted[sorted.length - 1] : null;
    const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    document.querySelectorAll('#bodyChartSwitch .unit-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.bc === bodyChartMode);
    });

    if (!latest) {
      document.getElementById('bodyKpiWeight').textContent = '—';
      document.getElementById('bodyKpiWeightSub').textContent = '';
      document.getElementById('bodyKpiBmi').textContent = '—';
      document.getElementById('bodyKpiBmiSub').textContent = heightCm ? '' : 'Set height in Settings';
      document.getElementById('bodyKpiFatPct').textContent = '—';
      document.getElementById('bodyKpiFatMassSub').textContent = '';
      document.getElementById('bodyKpiMuscle').textContent = '—';
      document.getElementById('bodyKpiMuscleSub').textContent = '';
    } else {
      const wDisp = C.kgToDisplay(latest.weightKg, unit);
      document.getElementById('bodyKpiWeight').textContent = `${wDisp} ${unit}`;
      document.getElementById('bodyKpiWeightSub').textContent = prev
        ? `${wDisp - C.kgToDisplay(prev.weightKg, unit) >= 0 ? '+' : ''}${Math.round((wDisp - C.kgToDisplay(prev.weightKg, unit)) * 10) / 10} ${unit}`
        : latest.date;

      const bmi = C.calcBmi(latest.weightKg, heightCm);
      document.getElementById('bodyKpiBmi').textContent = bmi !== null ? String(bmi) : '—';
      document.getElementById('bodyKpiBmiSub').textContent = bmi !== null ? C.bmiCategory(bmi) : 'Set height in Settings';

      const latestFatEntry = [...sorted].reverse().find((x) => Number(x.fatMassKg) > 0);
      if (latestFatEntry) {
        const bf = C.calcBodyFatPct(latestFatEntry.fatMassKg, latestFatEntry.weightKg);
        document.getElementById('bodyKpiFatPct').textContent = bf !== null ? `${bf}%` : '—';
        document.getElementById('bodyKpiFatMassSub').textContent = `${C.kgToDisplay(latestFatEntry.fatMassKg, unit)} ${unit}`;
      } else {
        document.getElementById('bodyKpiFatPct').textContent = '—';
        document.getElementById('bodyKpiFatMassSub').textContent = 'Optional';
      }

      const latestMuscleEntry = [...sorted].reverse().find((x) => Number(x.muscleMassKg) > 0);
      if (latestMuscleEntry) {
        document.getElementById('bodyKpiMuscle').textContent = `${C.kgToDisplay(latestMuscleEntry.muscleMassKg, unit)} ${unit}`;
        const mPct = Math.round((latestMuscleEntry.muscleMassKg / latestMuscleEntry.weightKg) * 1000) / 10;
        document.getElementById('bodyKpiMuscleSub').textContent = `${mPct}%`;
      } else {
        document.getElementById('bodyKpiMuscle').textContent = '—';
        document.getElementById('bodyKpiMuscleSub').textContent = 'Optional';
      }
    }

    const latestFull = [...sorted].reverse().find((x) => Number(x.muscleMassKg) > 0 && Number(x.fatMassKg) > 0) || latest;
    C.renderBodyShapeCard(
      document.getElementById('bodyShapeArea'),
      document.getElementById('bodyShapeBadge'),
      latestFull,
      heightCm,
      unit
    );

    const fmtDate = (d) => {
      const p = String(d).split('-');
      return p.length === 3 ? `${Number(p[2])}/${Number(p[1])}` : d;
    };

    const dates = sorted.map((b) => fmtDate(b.date));
    const chartEl = document.getElementById('bodyCombinedChart');
    const titleEl = document.getElementById('bodyCombinedTitle');

    if (bodyChartMode === 'comp') {
      if (titleEl) titleEl.textContent = `Composition (${unit})`;
      C.renderMultiLineChart(
        chartEl,
        [
          { name: 'Weight', color: 'var(--chart-color)', values: sorted.map((b) => C.kgToDisplay(b.weightKg, unit)) },
          { name: 'Muscle', color: '#059669', values: sorted.map((b) => (Number(b.muscleMassKg) > 0 ? C.kgToDisplay(b.muscleMassKg, unit) : null)) },
          { name: 'Fat Mass', color: '#94a3b8', dashed: true, values: sorted.map((b) => (Number(b.fatMassKg) > 0 ? C.kgToDisplay(b.fatMassKg, unit) : null)) },
        ],
        dates,
        unit,
        'No check-ins yet.'
      );
    } else if (bodyChartMode === 'fat') {
      if (titleEl) titleEl.textContent = 'Muscle & Fat %';
      C.renderMultiLineChart(
        chartEl,
        [
          {
            name: 'Muscle',
            color: '#059669',
            values: sorted.map((b) => (Number(b.muscleMassKg) > 0 ? Math.round((Number(b.muscleMassKg) / Number(b.weightKg)) * 1000) / 10 : null)),
          },
          {
            name: 'Body Fat',
            color: 'var(--chart-color)',
            dashed: true,
            values: sorted.map((b) => C.calcBodyFatPct(b.fatMassKg, b.weightKg)),
          },
        ],
        dates,
        '%',
        'Log Muscle & Fat Mass to track.'
      );
    } else {
      if (titleEl) titleEl.textContent = 'BMI';
      const bmiPts = sorted
        .map((b) => ({ date: fmtDate(b.date), value: C.calcBmi(b.weightKg, heightCm) }))
        .filter((p) => p.value !== null)
        .map((p) => ({ ...p, tip: `${p.value}` }));
      C.renderLineChart(chartEl, bmiPts, 'var(--chart-color)', 'Set height in Settings.', {
        tightScale: true,
        targetVal: 22.0,
        targetLabel: 'Ideal 22.0',
      });
    }

    const histEl = document.getElementById('bodyHistoryList');
    if (!sorted.length) {
      histEl.innerHTML = '<div class="empty-msg">No body check-ins yet. Tap <strong>+ Log Body</strong> to add your first one.</div>';
      return;
    }

    histEl.innerHTML = [...sorted]
      .reverse()
      .map((b) => {
        const parts = [`<strong>${C.kgToDisplay(b.weightKg, unit)} ${unit}</strong>`];
        if (Number(b.muscleMassKg) > 0) parts.push(`Muscle ${C.kgToDisplay(b.muscleMassKg, unit)} ${unit}`);
        const bf = C.calcBodyFatPct(b.fatMassKg, b.weightKg);
        if (bf !== null) parts.push(`Fat ${bf}%`);
        const bmi = C.calcBmi(b.weightKg, heightCm);
        if (bmi !== null) parts.push(`BMI ${bmi}`);
        return `
          <div class="detail-ex-card">
            <div class="body-hist-head">
              <span class="body-hist-date">${b.date}</span>
              <div>
                <button class="btn btn-ghost btn-sm" data-bh-edit="${b.date}">Edit</button>
                <button class="btn btn-ghost btn-sm" data-bh-del="${b.date}">🗑</button>
              </div>
            </div>
            <div class="body-hist-vals">${parts.join(' • ')}</div>
          </div>`;
      })
      .join('');

    histEl.querySelectorAll('[data-bh-edit]').forEach((btn) =>
      btn.addEventListener('click', () => {
        selectedLogDate = btn.dataset.bhEdit;
        logSpecialMode = 'body';
        switchView('log');
      })
    );
    histEl.querySelectorAll('[data-bh-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (!confirm(`Delete check-in for ${btn.dataset.bhDel}?`)) return;
        state.bodyLogs = (state.bodyLogs || []).filter((x) => x.date !== btn.dataset.bhDel);
        saveState();
        render();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );
  }

  // ---- SETTINGS & DEFAULTS ----
  function renderSettings() {
    document.getElementById('goalSettingVal').textContent = state.settings.weeklyGoal;
    document.getElementById('heightCmInput').value = state.settings.heightCm || '';
    document.getElementById('userNameInput').value = state.settings.userName || '';
    document.getElementById('gsUrlInput').value = state.settings.gsUrl || DEFAULT_GS_URL;
    document.getElementById('gsPinInput').value = state.settings.gsPin || '';
    document.getElementById('autoUpdateDefaultsCheck').checked = state.settings.autoUpdateDefaults !== false;
    document.getElementById('syncConfigStatus').textContent = isSyncConfigured() ? 'Connected' : 'Not connected';

    // Weekly Schedule multi-select editor (+ optional daily exercise lineup)
    const schedEl = document.getElementById('weeklyScheduleEditor');
    if (schedEl) {
      const sched = state.settings.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE;
      const dw = state.settings.dailyWorkouts || {};
      const dayOrder = [
        [1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun'],
      ];
      schedEl.innerHTML = dayOrder
        .map(([dow, label]) => {
          const chosen = Array.isArray(sched[dow]) ? sched[dow] : [];
          const picked = Array.isArray(dw[dow]) ? dw[dow].filter(Boolean) : [];
          const isOpen = expandedSchedDays.has(dow);
          const showAllOpts = chosen.length === 0;
          const exOpts = [...allStrengthCatalog()]
            .filter((e) => showAllOpts || chosen.includes(e.muscle))
            .sort((a, b) => C.compareExerciseLabels(a.name, b.name))
            .map((e) => ({ key: e.name, label: e.name }));
          const cardioOpts = showAllOpts || chosen.includes('Cardio')
            ? CARDIO_MACHINES.map((m) => ({ key: `cardio:${m.id}`, label: m.name }))
            : [];
          const opts = [...exOpts, ...cardioOpts];
          const drawerHtml = isOpen
            ? `<div class="sched-ex-drawer">
                ${opts.map((o) => `<button type="button" class="sched-ex-chip ${picked.includes(o.key) ? 'active' : ''}" data-exd="${dow}" data-exk="${escapeHtml(o.key)}">${escapeHtml(o.label)}</button>`).join('')}
                ${picked.length ? `<button type="button" class="sched-ex-chip" data-exclr="${dow}" style="color:var(--rose);">Clear</button>` : ''}
              </div>`
            : '';
          return `
            <div class="sched-row">
              <span class="sched-day">${label}</span>
              <div class="sched-chips">
                ${LOG_CHIP_ORDER.map(
                  (c) => `<button type="button" class="sched-chip ${chosen.includes(c) ? 'active' : ''}" data-sd="${dow}" data-sc="${c}">${c}</button>`
                ).join('')}
              </div>
              <div class="sched-ex-meta">
                <button type="button" class="sched-ex-toggle" data-extgl="${dow}">${isOpen ? '▾ Hide exercises' : picked.length ? `▸ Exercises (${picked.length})` : '▸ + Pick exercises'}</button>
                ${drawerHtml}
              </div>
            </div>`;
        })
        .join('');
      schedEl.querySelectorAll('.sched-chip').forEach((btn) =>
        btn.addEventListener('click', () => {
          const dow = Number(btn.dataset.sd);
          const chip = btn.dataset.sc;
          if (!state.settings.weeklySchedule) state.settings.weeklySchedule = { ...DEFAULT_WEEKLY_SCHEDULE };
          const cur = new Set(Array.isArray(state.settings.weeklySchedule[dow]) ? state.settings.weeklySchedule[dow] : []);
          if (cur.has(chip)) cur.delete(chip);
          else cur.add(chip);
          state.settings.weeklySchedule[dow] = LOG_CHIP_ORDER.filter((x) => cur.has(x));
          saveState();
          applyScheduleForDate(selectedLogDate);
          renderSettings();
          if (isSyncConfigured()) pushToGoogleSheets(true);
        })
      );
      schedEl.querySelectorAll('[data-extgl]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const dow = Number(btn.dataset.extgl);
          if (expandedSchedDays.has(dow)) expandedSchedDays.delete(dow);
          else expandedSchedDays.add(dow);
          renderSettings();
        })
      );
      schedEl.querySelectorAll('[data-exk]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const dow = Number(btn.dataset.exd);
          const key = btn.dataset.exk;
          if (!state.settings.dailyWorkouts) state.settings.dailyWorkouts = {};
          const cur = new Set(Array.isArray(state.settings.dailyWorkouts[dow]) ? state.settings.dailyWorkouts[dow] : []);
          if (cur.has(key)) cur.delete(key);
          else cur.add(key);
          if (cur.size) state.settings.dailyWorkouts[dow] = [...cur];
          else delete state.settings.dailyWorkouts[dow];
          saveState();
          applyScheduleForDate(selectedLogDate);
          renderSettings();
          if (isSyncConfigured()) pushToGoogleSheets(true);
        })
      );
      schedEl.querySelectorAll('[data-exclr]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const dow = Number(btn.dataset.exclr);
          if (state.settings.dailyWorkouts) delete state.settings.dailyWorkouts[dow];
          saveState();
          applyScheduleForDate(selectedLogDate);
          renderSettings();
          if (isSyncConfigured()) pushToGoogleSheets(true);
        })
      );
    }

    const el = document.getElementById('defaultsEditorList');
    const unit = state.settings.displayUnit || 'kg';
    if (!state.defaults) state.defaults = { cardio: {}, exercises: {} };

    const cardioRows = CARDIO_MACHINES.map((m) => {
      const saved = state.defaults.cardio?.[m.id] || m.defaults;
      if (m.isWalk) {
        return `
          <div class="detail-ex-card" style="flex-direction:column;align-items:stretch;gap:8px;">
            <strong>${m.name}</strong>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <div class="mini-field"><span>Steps</span><input type="number" min="0" step="500" value="${saved.steps ?? ''}" data-dc="${m.id}" data-f="steps" style="width:76px;" /></div>
            </div>
          </div>`;
      }
      return `
        <div class="detail-ex-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <strong>${m.name}</strong>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <div class="mini-field"><span>Min</span><input type="number" min="0" value="${saved.minutes ?? ''}" data-dc="${m.id}" data-f="minutes" /></div>
            <div class="mini-field"><span>km</span><input type="number" step="0.1" min="0" value="${saved.distance ?? ''}" data-dc="${m.id}" data-f="distance" /></div>
            <div class="mini-field"><span>kcal</span><input type="number" min="0" value="${saved.calories ?? ''}" data-dc="${m.id}" data-f="calories" /></div>
            ${m.hasIncline ? `<div class="mini-field"><span>Inc</span><input type="number" step="0.5" min="0" value="${saved.incline ?? ''}" data-dc="${m.id}" data-f="incline" /></div>` : ''}
            ${m.hasResistance ? `<div class="mini-field"><span>Res</span><input type="number" step="1" min="0" value="${saved.resistance ?? ''}" data-dc="${m.id}" data-f="resistance" /></div>` : ''}
          </div>
        </div>`;
    });

    const namesSet = new Set(['Push-ups', 'Pull-ups', 'Squats']);
    state.sessions.forEach((s) => (s.exercises || []).forEach((e) => namesSet.add(e.name)));
    Object.keys(state.defaults.exercises || {}).forEach((n) => namesSet.add(n));

    const catalog = allStrengthCatalog();
    const strRows = Array.from(namesSet).map((name) => {
      const meta = catalog.find((e) => e.name.toLowerCase() === name.toLowerCase()) || { name, muscle: 'Chest', kind: 'weighted' };
      const saved = state.defaults.exercises?.[name];
      const u = saved?.unit || (meta.kind === 'assisted' ? 'lbs' : unit);
      const setsCount = saved?.sets || 3;
      const repsVal = saved?.reps ?? meta.defaultReps ?? 10;
      const wtDisp = C.kgToDisplay(saved?.weightKg ?? meta.defaultWeightKg ?? 20, u);
      const hasWt = meta.kind === 'weighted' || meta.kind === 'assisted';

      return `
        <div class="detail-ex-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <strong>${escapeHtml(name)}</strong>
            <span class="muscle-tag">${escapeHtml(meta.muscle)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <div class="mini-field"><span>Sets</span><input type="number" min="1" value="${setsCount}" data-de="${escapeHtml(name)}" data-u="${u}" data-f="sets" /></div>
            <div class="mini-field"><span>Reps</span><input type="number" min="1" value="${repsVal}" data-de="${escapeHtml(name)}" data-u="${u}" data-f="reps" /></div>
            ${hasWt ? `<div class="mini-field"><span>${u}</span><input type="number" step="0.5" min="0" value="${wtDisp}" data-de="${escapeHtml(name)}" data-u="${u}" data-f="weight" /></div>` : ''}
          </div>
        </div>`;
    });

    el.innerHTML = [...cardioRows, ...strRows].join('');

    el.querySelectorAll('[data-dc]').forEach((inp) =>
      inp.addEventListener('change', () => {
        const id = inp.dataset.dc;
        const m = CARDIO_MACHINES.find((x) => x.id === id);
        if (!state.defaults.cardio) state.defaults.cardio = {};
        const cur = state.defaults.cardio[id] || { ...m.defaults };
        cur[inp.dataset.f] = inp.value === '' ? '' : Number(inp.value);
        state.defaults.cardio[id] = cur;
        saveState();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );

    el.querySelectorAll('[data-de]').forEach((inp) =>
      inp.addEventListener('change', () => {
        const name = inp.dataset.de;
        const u = inp.dataset.u;
        if (!state.defaults.exercises) state.defaults.exercises = {};
        const cur = state.defaults.exercises[name] || { sets: 3, reps: 10, weightKg: 20, unit: u };
        if (inp.dataset.f === 'weight') {
          cur.weightKg = C.displayToKg(Number(inp.value) || 0, u);
          cur.unit = u;
        } else {
          cur[inp.dataset.f] = Number(inp.value) || 1;
        }
        state.defaults.exercises[name] = cur;
        saveState();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const rows = [['Date', 'Type', 'Exercise', 'Variation', 'MuscleGroup', 'Sets', 'TotalReps', 'Volume_kg', 'SetsDetail', 'Calories', 'Minutes', 'Distance_km', 'AvgSpeed_kmh', 'Incline', 'Resistance']];
    state.sessions.forEach((s) => {
      (s.exercises || []).forEach((ex) => {
        const det = ex.sets.map((x) => (ex.kind === 'bodyweight' ? x.reps : `${x.reps}@${x.weightKg}kg`)).join(', ');
        rows.push([s.date, 'Strength', ex.name, ex.variation || '', ex.muscle, ex.sets.length, C.calcExerciseReps(ex), C.calcExerciseVolumeKg(ex) || '', det, '', '', '', '', '', '']);
      });
      (s.cardio || []).forEach((c) => {
        rows.push([s.date, 'Cardio', c.name, '', 'Cardio', '', '', '', '', c.calories ?? '', c.minutes ?? '', c.distance ?? '', C.calcAvgSpeedKmh(c.distance, c.minutes) || '', c.incline ?? '', c.resistance ?? '']);
      });
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    download(`gymlog-${C.toISO(new Date())}.csv`, csv, 'text/csv');
  }

  // ---- INIT ----
  function init() {
    document.querySelectorAll('.nav-pill').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));

    document.querySelectorAll('#dashTabSwitch .unit-btn').forEach((b) =>
      b.addEventListener('click', () => {
        dashTab = b.dataset.dtab;
        renderDashboard();
      })
    );

    document.querySelectorAll('#muscleSplitSwitch .unit-btn').forEach((b) =>
      b.addEventListener('click', () => {
        muscleSplitMode = b.dataset.ms;
        renderDashboard();
      })
    );

    document.getElementById('monthPrevBtn')?.addEventListener('click', () => {
      selectedMonthYM = shiftMonthYM(selectedMonthYM, -1);
      renderMonthlyRecap();
    });
    document.getElementById('monthNextBtn')?.addEventListener('click', () => {
      selectedMonthYM = shiftMonthYM(selectedMonthYM, 1);
      renderMonthlyRecap();
    });
    document.getElementById('closeExTrendBtn')?.addEventListener('click', () => {
      document.getElementById('exerciseTrendModal').classList.add('hidden');
    });
    document.getElementById('exerciseTrendModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'exerciseTrendModal') e.currentTarget.classList.add('hidden');
    });

    document.querySelectorAll('#bodyChartSwitch .unit-btn').forEach((b) =>
      b.addEventListener('click', () => {
        bodyChartMode = b.dataset.bc;
        renderBodyView();
      })
    );

    document.getElementById('logPickerDate').addEventListener('change', (e) => {
      selectedLogDate = e.target.value || C.toISO(new Date());
      applyScheduleForDate(selectedLogDate);
      renderLogView();
    });

    document.getElementById('saveDailyNoteBtn').addEventListener('click', () => {
      const text = document.getElementById('dailyNoteInput').value.trim();
      let sess = state.sessions.find((s) => s.date === selectedLogDate);
      if (!sess && text) {
        sess = { id: `day-${selectedLogDate}`, date: selectedLogDate, note: text, exercises: [], cardio: [] };
        state.sessions.push(sess);
      } else if (sess) {
        sess.note = text;
        cleanupEmptySessions();
      }
      saveState();
      render();
      showToast(text ? 'Note saved' : 'Note cleared');
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });

    document.querySelectorAll('#unifiedLogChips .filter-chip[data-lc]').forEach((b) =>
      b.addEventListener('click', () => {
        const lc = b.dataset.lc;
        if (lc === 'body' || lc === 'note') {
          logSpecialMode = lc;
        } else if (lc === 'plan') {
          logSpecialMode = '';
          activeLogChips = new Set(['plan']);
        } else if (lc === 'all') {
          logSpecialMode = '';
          activeLogChips = new Set(['all']);
        } else {
          logSpecialMode = '';
          activeLogChips.delete('all');
          activeLogChips.delete('plan');
          if (activeLogChips.has(lc)) activeLogChips.delete(lc);
          else activeLogChips.add(lc);
          if (activeLogChips.size === 0) activeLogChips.add('all');
        }
        renderLogView();
      })
    );

    // Quick Log modal controls
    document.getElementById('closeQuickLogBtn').addEventListener('click', closeQuickLogModal);
    document.getElementById('cancelQuickLogBtn').addEventListener('click', closeQuickLogModal);
    document.getElementById('saveQuickLogBtn').addEventListener('click', saveQuickLog);
    document.getElementById('quickLogModal').addEventListener('click', (e) => {
      if (e.target.id === 'quickLogModal') closeQuickLogModal();
    });

    // Custom Exercise modal
    const customModal = document.getElementById('customExModal');
    document.getElementById('openCustomExBtn').addEventListener('click', () => {
      document.getElementById('newExName').value = '';
      customModal.classList.remove('hidden');
    });
    document.getElementById('closeCustomExBtn').addEventListener('click', () => customModal.classList.add('hidden'));
    document.getElementById('cancelCustomExBtn').addEventListener('click', () => customModal.classList.add('hidden'));
    document.getElementById('saveCustomExBtn').addEventListener('click', () => {
      const name = document.getElementById('newExName').value.trim();
      if (!name) return;
      const ex = {
        name,
        category: 'weight',
        muscle: document.getElementById('newExMuscle').value,
        kind: document.getElementById('newExKind').value,
        defaultReps: 10,
        defaultWeightKg: 15,
      };
      state.customExercises.push(ex);
      saveState();
      customModal.classList.add('hidden');
      renderLogView();
      openQuickStrengthModal(ex);
    });

    // Muscle Detail modal
    document.getElementById('closeMuscleDetailBtn').addEventListener('click', () => {
      document.getElementById('muscleDetailModal').classList.add('hidden');
    });
    document.getElementById('muscleDetailModal').addEventListener('click', (e) => {
      if (e.target.id === 'muscleDetailModal') e.currentTarget.classList.add('hidden');
    });

    document.getElementById('historyMuscleFilter').addEventListener('change', renderHistory);

    // Top bar switches
    document.querySelectorAll('#globalUnitSwitch .unit-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.settings.displayUnit = btn.dataset.unit;
        state.settings.unitV5Set = true;
        saveState();
        render();
        if (isSyncConfigured()) pushToGoogleSheets(true);
      })
    );

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      const cur = getEffectiveTheme();
      state.settings.themeOverride = cur === 'light' ? 'dark' : 'light';
      saveState();
      applyChrome();
    });

    if (prefersDarkMQ && prefersDarkMQ.addEventListener) {
      prefersDarkMQ.addEventListener('change', () => {
        if (!state.settings.themeOverride) applyChrome();
      });
    }

    document.getElementById('syncStatusBtn').addEventListener('click', () => pullFromGoogleSheets(false));

    // Settings
    document.getElementById('goalDecBtn').addEventListener('click', () => {
      state.settings.weeklyGoal = Math.max(1, state.settings.weeklyGoal - 1);
      saveState();
      render();
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });
    document.getElementById('goalIncBtn').addEventListener('click', () => {
      state.settings.weeklyGoal = Math.min(7, state.settings.weeklyGoal + 1);
      saveState();
      render();
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });
    document.getElementById('heightCmInput').addEventListener('change', (e) => {
      const val = Number(e.target.value);
      state.settings.heightCm = val > 0 ? val : '';
      saveState();
      render();
      if (val > 0) {
        showToast(`Height set to ${val} cm`);
        if (isSyncConfigured()) pushToGoogleSheets(true);
      }
    });

    // Dashboard quick + Log / + Log Body button
    document.getElementById('dashQuickLogBtn').addEventListener('click', () => {
      selectedLogDate = C.toISO(new Date());
      if (dashTab === 'body') {
        logSpecialMode = 'body';
      } else {
        applyScheduleForDate(selectedLogDate);
      }
      switchView('log');
    });

    document.querySelectorAll('#bodyLogUnitSwitch .unit-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        const nu = btn.dataset.bu;
        if (nu === bodyLogUnit) return;
        ['bodyWeightInput', 'bodyMuscleInput', 'bodyFatMassInput'].forEach((id) => {
          const inp = document.getElementById(id);
          if (inp.value) inp.value = C.kgToDisplay(C.displayToKg(Number(inp.value), bodyLogUnit), nu);
        });
        bodyLogUnit = nu;
        document.querySelectorAll('.bw-u-lbl').forEach((el) => (el.textContent = bodyLogUnit));
        document.querySelectorAll('#bodyLogUnitSwitch .unit-btn').forEach((b) => b.classList.toggle('active', b.dataset.bu === bodyLogUnit));
        updateBodyDerivedPreview();
      })
    );

    ['bodyWeightInput', 'bodyFatMassInput'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateBodyDerivedPreview);
    });

    document.getElementById('saveBodyLogBtn').addEventListener('click', () => {
      const rawW = Number(document.getElementById('bodyWeightInput').value);
      if (!rawW || rawW <= 0) {
        showToast('Enter weight > 0');
        return;
      }
      const rawM = document.getElementById('bodyMuscleInput').value;
      const rawF = document.getElementById('bodyFatMassInput').value;
      const weightKg = C.displayToKg(rawW, bodyLogUnit);
      const muscleMassKg = rawM !== '' && Number(rawM) > 0 ? C.displayToKg(Number(rawM), bodyLogUnit) : null;
      const fatMassKg = rawF !== '' && Number(rawF) > 0 ? C.displayToKg(Number(rawF), bodyLogUnit) : null;
      const bodyFatPct = C.calcBodyFatPct(fatMassKg, weightKg);
      const bmi = C.calcBmi(weightKg, state.settings.heightCm);

      if (!Array.isArray(state.bodyLogs)) state.bodyLogs = [];
      const entry = { date: selectedLogDate, weightKg, muscleMassKg, fatMassKg, bodyFatPct, bmi };
      const idx = state.bodyLogs.findIndex((b) => b.date === selectedLogDate);
      if (idx >= 0) state.bodyLogs[idx] = entry;
      else state.bodyLogs.push(entry);

      saveState();
      render();
      showToast(`Saved ${rawW} ${bodyLogUnit}`);
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });
    document.getElementById('userNameInput').addEventListener('change', (e) => {
      state.settings.userName = e.target.value.trim();
      saveState();
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });
    document.getElementById('autoUpdateDefaultsCheck').addEventListener('change', (e) => {
      state.settings.autoUpdateDefaults = e.target.checked;
      saveState();
      if (isSyncConfigured()) pushToGoogleSheets(true);
    });

    // Sync config
    document.getElementById('saveSyncConfigBtn').addEventListener('click', async () => {
      state.settings.gsUrl = document.getElementById('gsUrlInput').value.trim();
      state.settings.gsPin = document.getElementById('gsPinInput').value.trim();
      saveState();
      renderSettings();
      if (isSyncConfigured()) await pullFromGoogleSheets(false);
    });
    document.getElementById('pushToSheetBtn').addEventListener('click', () => pushToGoogleSheets(false));
    document.getElementById('pullFromSheetBtn').addEventListener('click', () => pullFromGoogleSheets(false));
    document.getElementById('disconnectSyncBtn').addEventListener('click', () => {
      state.settings.gsPin = '';
      saveState();
      render();
    });

    // Backup
    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      download(`gymlog-${C.toISO(new Date())}.json`, JSON.stringify(state, null, 2), 'application/json');
    });
    document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);
    document.getElementById('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed.sessions)) throw new Error('Invalid');
          state.sessions = parsed.sessions.map(normalizeSession);
          saveState();
          render();
          showToast(`Imported ${state.sessions.length} days`);
        } catch {
          showToast('Invalid JSON file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    document.getElementById('clearAllBtn').addEventListener('click', () => {
      if (!confirm('Clear local logs?')) return;
      state.sessions = [];
      saveState();
      render();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeQuickLogModal();
        customModal.classList.add('hidden');
        document.getElementById('muscleDetailModal').classList.add('hidden');
      }
    });

    // Offline auto-sync when connection returns
    window.addEventListener('online', () => {
      if (isSyncConfigured() && state.pendingSync) {
        pushToGoogleSheets(false);
      }
    });

    // Register PWA Service Worker (when served over HTTPS / GitHub Pages)
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    render();
    if (isSyncConfigured()) {
      if (state.pendingSync) {
        setSyncPill('pending', '☁️⏳');
        pushToGoogleSheets(true);
      } else {
        pullFromGoogleSheets(true);
      }
    }
  }

  init();
})();
