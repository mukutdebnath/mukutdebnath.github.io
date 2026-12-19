// GymLog — Muscle-Group Comparison, Volume Analytics & SVG Charts
window.GymCharts = (() => {
  const { DASHBOARD_CARDS, MUSCLE_COLORS } = window.GymConfig;
  const KG_PER_LB = 0.45359237;

  function kgToDisplay(kg, unit = 'kg') {
    const n = Number(kg);
    if (!Number.isFinite(n)) return 0;
    const val = unit === 'lbs' ? n / KG_PER_LB : n;
    return Math.round(val * 10) / 10;
  }

  function displayToKg(val, unit = 'kg') {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    const kg = unit === 'lbs' ? n * KG_PER_LB : n;
    return Math.round(kg * 100) / 100;
  }

  function formatWeight(kg, unit = 'kg') {
    return `${kgToDisplay(kg, unit).toLocaleString()} ${unit}`;
  }

  function normalizeDateStr(str) {
    if (!str) return '';
    const s = String(str).trim();
    // Already YYYY-MM-DD or YYYY-MM-DDTHH:mm...
    const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    }
    // Fallback for Date.toString() or locale strings
    const parsed = new Date(s);
    if (!Number.isNaN(parsed.getTime())) {
      return toISO(parsed);
    }
    return '';
  }

  function parseISO(str) {
    const norm = normalizeDateStr(str);
    if (!norm) return new Date(NaN);
    const [y, m, d] = norm.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function toISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function startOfWeek(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - day);
    return d;
  }

  function calcExerciseVolumeKg(ex) {
    if (!ex || ex.kind !== 'weighted') return 0;
    const mult = ex.perHand ? 2 : 1;
    return Math.round((ex.sets || []).reduce((s, x) => s + (Number(x.reps) || 0) * (Number(x.weightKg) || 0) * mult, 0) * 10) / 10;
  }

  function calcExerciseReps(ex) {
    return (ex?.sets || []).reduce((s, x) => s + (Number(x.reps) || 0), 0);
  }

  function calcSessionVolumeKg(sess) {
    return Math.round((sess.exercises || []).reduce((s, ex) => s + calcExerciseVolumeKg(ex), 0) * 10) / 10;
  }

  function calcSessionSets(sess) {
    return (sess.exercises || []).reduce((s, ex) => s + (ex.sets ? ex.sets.length : 0), 0);
  }

  const KM_PER_STEP = 0.00076; // ~0.76m average stride

  function stepsToKm(steps) {
    const s = Number(steps) || 0;
    if (s <= 0) return 0;
    return Math.round(s * KM_PER_STEP * 100) / 100;
  }

  function calcSessionCardioKcal(sess) {
    return (sess.cardio || []).filter((c) => c.id !== 'walk').reduce((s, c) => s + (Number(c.calories) || 0), 0);
  }

  function calcSessionWalkSteps(sess) {
    return (sess.cardio || []).filter((c) => c.id === 'walk').reduce((s, c) => s + (Number(c.steps) || 0), 0);
  }

  function calcSessionWalkKm(sess) {
    return stepsToKm(calcSessionWalkSteps(sess));
  }

  function calcAvgSpeedKmh(distanceKm, minutes) {
    const d = Number(distanceKm) || 0;
    const m = Number(minutes) || 0;
    if (d <= 0 || m <= 0) return null;
    return Math.round((d / m) * 60 * 10) / 10;
  }

  function calcPaceMinPerKm(distanceKm, minutes) {
    const d = Number(distanceKm) || 0;
    const m = Number(minutes) || 0;
    if (d <= 0 || m <= 0) return null;
    const pace = m / d;
    const pm = Math.floor(pace);
    const ps = String(Math.round((pace - pm) * 60)).padStart(2, '0');
    return `${pm}:${ps}/km`;
  }

  function computeStreak(sessions) {
    if (!sessions.length) return 0;
    const dates = new Set(sessions.map((s) => s.date));
    const check = new Date();
    check.setHours(0, 0, 0, 0);
    if (!dates.has(toISO(check))) check.setDate(check.getDate() - 1);
    let streak = 0;
    while (dates.has(toISO(check))) {
      streak++;
      check.setDate(check.getDate() - 1);
    }
    return streak;
  }

  function calcBmi(weightKg, heightCm) {
    const w = Number(weightKg) || 0;
    const h = Number(heightCm) || 0;
    if (w <= 0 || h <= 0) return null;
    const hm = h / 100;
    return Math.round((w / (hm * hm)) * 10) / 10;
  }

  function bmiCategory(bmi) {
    if (bmi === null || !Number.isFinite(bmi)) return '';
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  }

  function calcBodyFatPct(fatMassKg, weightKg) {
    const f = Number(fatMassKg);
    const w = Number(weightKg) || 0;
    if (!Number.isFinite(f) || f <= 0 || w <= 0) return null;
    return Math.round((f / w) * 1000) / 10;
  }

  // Resolve historical body weight as of a given session date (latest entry <= date, else earliest entry, else fallback)
  function getBodyWeightForDate(dateStr, bodyLogs, fallbackKg = 0) {
    const valid = (Array.isArray(bodyLogs) ? bodyLogs : [])
      .filter((b) => b && b.date && Number(b.weightKg) > 0)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!valid.length) return Number(fallbackKg) || 0;
    const target = normalizeDateStr(dateStr);
    let chosen = null;
    for (const entry of valid) {
      if (normalizeDateStr(entry.date) <= target) chosen = entry;
      else break;
    }
    return Number((chosen || valid[0]).weightKg) || Number(fallbackKg) || 0;
  }

  // Helper: compute single weekly value for any of the 12 DASHBOARD_CARDS
  function computeCardBucketValue(sessionsInRange, card, bodyWeightKg = 0, bodyLogs = []) {
    if (card.mode === 'muscle_vol') {
      let volKg = 0;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (ex.muscle === card.id && ex.kind === 'weighted') {
            volKg += calcExerciseVolumeKg(ex);
          }
        });
      });
      return Math.round(volKg * 10) / 10;
    }

    if (card.mode === 'total_vol') {
      return Math.round(sessionsInRange.reduce((s, x) => s + calcSessionVolumeKg(x), 0) * 10) / 10;
    }

    if (card.mode === 'ex_reps') {
      let reps = 0;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (ex.name.toLowerCase() === card.exerciseName.toLowerCase()) {
            reps += calcExerciseReps(ex);
          }
        });
      });
      return reps;
    }

    if (card.mode === 'ex_pullup_vol') {
      const hasFallbackBw =
        (Number(bodyWeightKg) || 0) > 0 ||
        (Array.isArray(bodyLogs) && bodyLogs.some((b) => b && Number(b.weightKg) > 0));
      let hasSetBw = false;
      let volKg = 0;
      sessionsInRange.forEach((sess) => {
        const fallbackBw = getBodyWeightForDate(sess.date, bodyLogs, bodyWeightKg);
        (sess.exercises || []).forEach((ex) => {
          if (ex.name.toLowerCase() === card.exerciseName.toLowerCase()) {
            (ex.sets || []).forEach((s) => {
              const setBw = Number(s.bodyWeightKg) || Number(ex.bodyWeightKg) || fallbackBw;
              if (setBw > 0) hasSetBw = true;
              const assist = Number(s.weightKg) || 0;
              const reps = Number(s.reps) || 0;
              volKg += reps * Math.max(0, setBw - assist);
            });
          }
        });
      });
      if (!hasFallbackBw && !hasSetBw) return null;
      return Math.round(volKg * 10) / 10;
    }

    if (card.mode === 'ex_min_assist') {
      let minKg = null;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (ex.name.toLowerCase() === card.exerciseName.toLowerCase()) {
            (ex.sets || []).forEach((s) => {
              const w = Number(s.weightKg);
              if (Number.isFinite(w) && w >= 0 && (minKg === null || w < minKg)) {
                minKg = w;
              }
            });
          }
        });
      });
      return minKg; // null if not logged that week
    }

    if (card.mode === 'muscle_sets') {
      let sets = 0;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (ex.muscle === card.id) sets += (ex.sets || []).length;
        });
      });
      return sets;
    }

    if (card.mode === 'cardio_kcal') {
      let kcal = 0;
      sessionsInRange.forEach((sess) => {
        (sess.cardio || []).forEach((c) => {
          if (c.id === card.machineId) kcal += Number(c.calories) || 0;
        });
      });
      return Math.round(kcal);
    }

    return 0;
  }

  // ---- 12-CARD DASHBOARD COMPARISON (THIS WEEK VS LAST WEEK) ----
  function computeDashboardCards(sessions, unit = 'kg', bodyWeightKg = 0, bodyLogs = []) {
    const today = new Date();
    const thisWeekStart = startOfWeek(today);
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
    thisWeekEnd.setHours(23, 59, 59, 999);
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    const thisWkSess = sessions.filter((s) => {
      const d = parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= thisWeekStart && d <= thisWeekEnd;
    });
    const lastWkSess = sessions.filter((s) => {
      const d = parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= lastWeekStart && d < thisWeekStart;
    });

    return DASHBOARD_CARDS.map((card) => {
      const curRaw = computeCardBucketValue(thisWkSess, card, bodyWeightKg, bodyLogs);
      const prevRaw = computeCardBucketValue(lastWkSess, card, bodyWeightKg, bodyLogs);

      let mainText = '0';
      let lastText = 'vs 0';
      let deltaClass = 'delta-flat';
      let deltaLabel = '—';

      if (card.mode === 'muscle_vol' || card.mode === 'total_vol') {
        const curDisp = kgToDisplay(curRaw, unit);
        const prevDisp = kgToDisplay(prevRaw, unit);
        mainText = curDisp >= 1000 ? `${(curDisp / 1000).toFixed(1)}k ${unit}` : `${curDisp} ${unit}`;
        lastText = `vs ${prevDisp >= 1000 ? (prevDisp / 1000).toFixed(1) + 'k' : prevDisp}`;
        if (curRaw > 0 && prevRaw === 0) {
          deltaClass = 'delta-up';
          deltaLabel = 'New';
        } else if (prevRaw > 0) {
          const pct = Math.round(((curRaw - prevRaw) / prevRaw) * 100);
          deltaClass = pct > 0 ? 'delta-up' : pct < 0 ? 'delta-down' : 'delta-flat';
          deltaLabel = pct > 0 ? `+${pct}%` : `${pct}%`;
        }
      } else if (card.mode === 'ex_reps' || card.mode === 'muscle_sets') {
        const unitLabel = card.mode === 'muscle_sets' ? 'sets' : 'reps';
        mainText = `${curRaw} ${unitLabel}`;
        lastText = `vs ${prevRaw}`;
        if (curRaw > 0 && prevRaw === 0) {
          deltaClass = 'delta-up';
          deltaLabel = 'New';
        } else if (prevRaw > 0) {
          const pct = Math.round(((curRaw - prevRaw) / prevRaw) * 100);
          deltaClass = pct > 0 ? 'delta-up' : pct < 0 ? 'delta-down' : 'delta-flat';
          deltaLabel = pct > 0 ? `+${pct}%` : `${pct}%`;
        }
      } else if (card.mode === 'ex_pullup_vol') {
        if (curRaw === null) {
          mainText = 'Set BW';
          lastText = 'Settings → Prefs';
          deltaLabel = '—';
        } else {
          const curDisp = kgToDisplay(curRaw, unit);
          const prevDisp = kgToDisplay(prevRaw || 0, unit);
          mainText = curDisp >= 1000 ? `${(curDisp / 1000).toFixed(1)}k ${unit}` : `${curDisp} ${unit}`;
          lastText = `vs ${prevDisp >= 1000 ? (prevDisp / 1000).toFixed(1) + 'k' : prevDisp}`;
          if (curRaw > 0 && (!prevRaw || prevRaw === 0)) {
            deltaClass = 'delta-up';
            deltaLabel = 'New';
          } else if (prevRaw > 0) {
            const pct = Math.round(((curRaw - prevRaw) / prevRaw) * 100);
            deltaClass = pct > 0 ? 'delta-up' : pct < 0 ? 'delta-down' : 'delta-flat';
            deltaLabel = pct > 0 ? `+${pct}%` : `${pct}%`;
          }
        }
      } else if (card.mode === 'ex_min_assist') {
        // Lower assist weight = STRONGER (green!)
        mainText = curRaw === null ? '—' : `${kgToDisplay(curRaw, unit)} ${unit}`;
        lastText = prevRaw === null ? 'vs —' : `vs ${kgToDisplay(prevRaw, unit)}`;
        if (curRaw !== null && prevRaw === null) {
          deltaClass = 'delta-up';
          deltaLabel = 'New';
        } else if (curRaw !== null && prevRaw !== null) {
          const diffDisp = Math.round((kgToDisplay(curRaw, unit) - kgToDisplay(prevRaw, unit)) * 10) / 10;
          if (diffDisp < 0) {
            deltaClass = 'delta-up'; // Lower assist = improvement!
            deltaLabel = `${diffDisp}${unit}`;
          } else if (diffDisp > 0) {
            deltaClass = 'delta-down';
            deltaLabel = `+${diffDisp}${unit}`;
          } else {
            deltaLabel = '0';
          }
        }
      } else if (card.mode === 'cardio_kcal') {
        mainText = `${curRaw} kcal`;
        lastText = `vs ${prevRaw}`;
        if (curRaw > 0 && prevRaw === 0) {
          deltaClass = 'delta-up';
          deltaLabel = 'New';
        } else if (prevRaw > 0) {
          const pct = Math.round(((curRaw - prevRaw) / prevRaw) * 100);
          deltaClass = pct > 0 ? 'delta-up' : pct < 0 ? 'delta-down' : 'delta-flat';
          deltaLabel = pct > 0 ? `+${pct}%` : `${pct}%`;
        }
      }

      return { ...card, mainText, lastText, deltaClass, deltaLabel };
    });
  }

  // ---- WEEKLY TREND FOR ANY OF THE 12 CARDS (LAST 8 WEEKS) ----
  function getCardWeeklyTrend(sessions, cardId, unit = 'kg', bodyWeightKg = 0, bodyLogs = []) {
    const card = DASHBOARD_CARDS.find((c) => c.id === cardId) || DASHBOARD_CARDS[0];
    const today = new Date();
    const thisMon = startOfWeek(today);
    const points = [];

    for (let i = 7; i >= 0; i--) {
      const start = new Date(thisMon);
      start.setDate(thisMon.getDate() - i * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      const label = `${start.getDate()}/${start.getMonth() + 1}`;

      const wkSess = sessions.filter((s) => {
        const d = parseISO(s.date);
        return !Number.isNaN(d.getTime()) && d >= start && d <= end;
      });

      const raw = computeCardBucketValue(wkSess, card, bodyWeightKg, bodyLogs);

      if (card.mode === 'muscle_vol' || card.mode === 'total_vol') {
        const val = kgToDisplay(raw, unit);
        points.push({ date: label, value: val, tip: `${val} ${unit}` });
      } else if (card.mode === 'ex_pullup_vol') {
        const val = raw === null ? 0 : kgToDisplay(raw, unit);
        points.push({
          date: label,
          value: val,
          isEmpty: raw === null,
          tip: raw === null ? 'Set body weight in Settings' : `${val} ${unit}`,
        });
      } else if (card.mode === 'ex_reps') {
        points.push({ date: label, value: raw, tip: `${raw} reps` });
      } else if (card.mode === 'muscle_sets') {
        points.push({ date: label, value: raw, tip: `${raw} sets` });
      } else if (card.mode === 'ex_min_assist') {
        const val = raw === null ? 0 : kgToDisplay(raw, unit);
        points.push({
          date: label,
          value: val,
          isEmpty: raw === null,
          tip: raw === null ? 'Not logged' : `${val} ${unit} min assist`,
        });
      } else if (card.mode === 'cardio_kcal') {
        points.push({ date: label, value: raw, tip: `${raw} kcal` });
      }
    }

    const metricName =
      card.mode === 'muscle_vol' || card.mode === 'total_vol'
        ? `Volume (${unit})`
        : card.mode === 'ex_reps'
          ? 'Total Reps'
          : card.mode === 'muscle_sets'
            ? 'Total Sets'
            : card.mode === 'ex_pullup_vol'
              ? `Effective Volume (${unit} — BW − assist)`
              : card.mode === 'ex_min_assist'
            ? `Lowest Assist (${unit} — lower is stronger)`
            : 'Calories (kcal)';

    return { metricName, points };
  }

  // ---- EXERCISE BREAKDOWN FOR ANY OF THE 12 CARDS ----
  function getCardExerciseBreakdown(sessions, cardId) {
    const card = DASHBOARD_CARDS.find((c) => c.id === cardId);
    if (!card) return [];
    const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
    const map = {};

    if (card.mode === 'cardio_kcal') {
      sorted.forEach((sess) => {
        (sess.cardio || []).forEach((c) => {
          if (c.id !== card.machineId) return;
          const key = c.name;
          if (!map[key]) map[key] = [];
          map[key].push({ date: sess.date, ...c });
        });
      });
      return Object.entries(map).map(([name, history]) => ({
        name,
        kind: 'cardio',
        latest: history[0],
        previous: history[1] || null,
      }));
    }

    sorted.forEach((sess) => {
      (sess.exercises || []).forEach((ex) => {
        let match = false;
        if (card.mode === 'muscle_vol') match = ex.muscle === card.id && ex.kind === 'weighted';
        else if (card.mode === 'muscle_sets') match = ex.muscle === card.id;
        else if (card.mode === 'total_vol') match = ex.kind === 'weighted';
        else if (card.mode === 'ex_reps' || card.mode === 'ex_min_assist' || card.mode === 'ex_pullup_vol') {
          match = ex.name.toLowerCase() === card.exerciseName.toLowerCase();
        }
        if (!match) return;

        const label = ex.variation ? `${ex.name} (${ex.variation})` : ex.name;
        if (!map[label]) map[label] = [];
        const minAssistKg =
          ex.kind === 'assisted' && ex.sets?.length
            ? Math.min(...ex.sets.map((s) => Number(s.weightKg) || 0))
            : null;
        map[label].push({
          date: sess.date,
          kind: ex.kind,
          sets: ex.sets || [],
          volumeKg: calcExerciseVolumeKg(ex),
          totalReps: calcExerciseReps(ex),
          minAssistKg,
        });
      });
    });

    return Object.entries(map).map(([name, history]) => ({
      name,
      kind: history[0].kind,
      latest: history[0],
      previous: history[1] || null,
    }));
  }

  // ---- SVG CHARTS ----
  function renderLineChart(container, points, color = '#10b981', emptyText = 'No data yet.') {
    const hasNonZero = points.some((p) => p.value > 0);
    if (!points.length || !hasNonZero) {
      container.innerHTML = `<div class="empty-msg">${emptyText}</div>`;
      return;
    }

    const W = 540;
    const H = 195;
    const padL = 48;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const cw = W - padL - padR;
    const ch = H - padT - padB;

    const vals = points.map((p) => p.value);
    const maxV = Math.max(...vals, 1) * 1.12;
    const minV = 0;

    const coords = points.map((p, i) => ({
      ...p,
      x: points.length === 1 ? padL + cw / 2 : padL + (i / (points.length - 1)) * cw,
      y: padT + ch - ((p.value - minV) / (maxV - minV)) * ch,
    }));

    const gradId = 'grad-' + Math.random().toString(36).slice(2, 7);
    const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath =
      coords.length > 1
        ? `M ${coords[0].x},${padT + ch} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${padT + ch} Z`
        : '';

    let svg = `<svg class="svg-chart" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.30"/>
          <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
        </linearGradient>
      </defs>`;

    for (let g = 0; g <= 3; g++) {
      const y = padT + (ch / 3) * g;
      const v = Math.round(maxV * (1 - g / 3));
      const lbl = v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`;
      svg += `<line class="grid-line" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" />`;
      svg += `<text class="axis-txt" x="${padL - 8}" y="${y + 4}" text-anchor="end">${lbl}</text>`;
    }

    if (areaPath) svg += `<path d="${areaPath}" fill="url(#${gradId})" />`;
    if (coords.length > 1) svg += `<polyline class="chart-line" style="stroke:${color}" points="${linePts}" />`;

    coords.forEach((c) => {
      svg += `<circle class="chart-dot" style="stroke:${color}" cx="${c.x}" cy="${c.y}" r="4.5"><title>Week ${c.date}: ${c.tip}</title></circle>`;
      svg += `<text class="axis-txt" x="${c.x}" y="${H - 8}" text-anchor="middle">${c.date}</text>`;
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  function renderHeatmap(container, sessions) {
    const byDate = {};
    sessions.forEach((s) => {
      const key = normalizeDateStr(s.date);
      if (!key) return;
      const count = (s.exercises?.length || 0) + (s.cardio?.length || 0);
      byDate[key] = (byDate[key] || 0) + Math.max(1, count);
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = startOfWeek(today);
    start.setDate(start.getDate() - 11 * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 12 * 7 - 1);

    const labels = ['M', '', 'W', '', 'F', '', 'S'];
    let html = '<div class="heatmap-grid">';
    for (let r = 0; r < 7; r++) {
      html += `<div class="heat-lbl">${labels[r]}</div>`;
      for (let c = 0; c < 12; c++) {
        const d = new Date(start);
        d.setDate(start.getDate() + c * 7 + r);
        const iso = toISO(d);
        const cnt = byDate[iso] || 0;
        const lvl = cnt >= 5 ? 3 : cnt >= 3 ? 2 : cnt >= 1 ? 1 : 0;
        const isFuture = d > today;
        const tip = cnt ? `${iso}: ${cnt} exercises logged` : `${iso}: Rest day`;
        html += `<div class="heat-cell ${lvl ? 'lvl-' + lvl : ''} ${isFuture ? 'future' : ''}" title="${tip}"></div>`;
      }
    }
    html += '</div>';

    const startIso = toISO(start);
    const endIso = toISO(end);
    const outsideCount = Object.keys(byDate).filter((k) => k < startIso || k > endIso).length;
    html += `<div class="muted" style="margin-top:8px;font-size:0.74rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
      <span>${startIso} → ${endIso}</span>
      ${outsideCount ? `<span>(${outsideCount} logged ${outsideCount === 1 ? 'day' : 'days'} outside this 12-wk range)</span>` : ''}
    </div>`;

    container.innerHTML = html;
  }

  function renderMiniSparkChart(points, color = '#059669') {
    // Expects last 4 weekly points: [{ date, value, tip }]
    const W = 200;
    const H = 64;
    const padX = 18;
    const padTop = 18;
    const padBot = 16;
    const cw = W - padX * 2;
    const ch = H - padTop - padBot;

    const vals = points.map((p) => Number(p.value) || 0);
    const maxV = Math.max(...vals, 1);

    const coords = points.map((p, i) => {
      const v = Number(p.value) || 0;
      const x = points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * cw;
      const y = v === 0 ? padTop + ch : padTop + ch - (v / maxV) * ch;
      const shortVal = v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`;
      return { ...p, v, x, y, shortVal };
    });

    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = `M ${coords[0].x},${padTop + ch} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${padTop + ch} Z`;
    const gid = 'mg-' + Math.random().toString(36).slice(2, 7);

    let svg = `<svg class="mini-svg" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="${color}" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${padTop + ch}" x2="${W - padX}" y2="${padTop + ch}" stroke="var(--border)" stroke-width="1"/>
      <path d="${area}" fill="url(#${gid})"/>
      <polyline points="${poly}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

    coords.forEach((c) => {
      svg += `<circle cx="${c.x}" cy="${c.y}" r="3" fill="var(--surface)" stroke="${color}" stroke-width="2"><title>${c.date}: ${c.tip}</title></circle>`;
      svg += `<text x="${c.x}" y="${Math.max(10, c.y - 6)}" text-anchor="middle" class="mini-val-txt">${c.shortVal}</text>`;
      svg += `<text x="${c.x}" y="${H - 3}" text-anchor="middle" class="mini-wk-txt">${c.date}</text>`;
    });

    svg += '</svg>';
    return svg;
  }

  function getMuscleDaysSinceLast(sessions) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lastDate = {};
    sessions.forEach((s) => {
      const d = parseISO(s.date);
      if (Number.isNaN(d.getTime())) return;
      (s.exercises || []).forEach((ex) => {
        const m = ex.muscle;
        if (!m) return;
        if (!lastDate[m] || d > lastDate[m]) lastDate[m] = d;
      });
    });
    const out = {};
    Object.keys(lastDate).forEach((m) => {
      out[m] = Math.max(0, Math.floor((today - lastDate[m]) / 86400000));
    });
    return out;
  }

  function computeBodyWeightRolling(bodyLogs, unit = 'kg') {
    const sorted = [...(bodyLogs || [])]
      .filter((b) => b.date && Number(b.weightKg) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));

    return sorted.map((b) => {
      const dCur = parseISO(b.date);
      const win = sorted.filter((x) => {
        const dx = parseISO(x.date);
        const diff = (dCur - dx) / 86400000;
        return diff >= 0 && diff < 7;
      });
      const avgKg = win.reduce((s, x) => s + Number(x.weightKg), 0) / win.length;
      return {
        date: b.date,
        raw: kgToDisplay(b.weightKg, unit),
        avg: kgToDisplay(avgKg, unit),
      };
    });
  }

  function renderBodyWeightChart(container, points, unit = 'kg') {
    if (!points.length) {
      container.innerHTML = '<div class="empty-msg">Log your weight in Log → Body to see your 7-day rolling trend.</div>';
      return;
    }

    const recent = points.slice(-20);
    const W = 540;
    const H = 175;
    const padL = 46;
    const padR = 16;
    const padT = 16;
    const padB = 26;
    const cw = W - padL - padR;
    const ch = H - padT - padB;

    const allVals = recent.flatMap((p) => [p.raw, p.avg]);
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (minV === maxV) {
      minV -= 1;
      maxV += 1;
    } else {
      const pad = (maxV - minV) * 0.2;
      minV -= pad;
      maxV += pad;
    }

    const coords = recent.map((p, i) => ({
      ...p,
      x: recent.length === 1 ? padL + cw / 2 : padL + (i / (recent.length - 1)) * cw,
      yRaw: padT + ch - ((p.raw - minV) / (maxV - minV)) * ch,
      yAvg: padT + ch - ((p.avg - minV) / (maxV - minV)) * ch,
    }));

    const avgPoly = coords.map((c) => `${c.x.toFixed(1)},${c.yAvg.toFixed(1)}`).join(' ');

    let svg = `<svg class="svg-chart" viewBox="0 0 ${W} ${H}">`;
    for (let g = 0; g <= 3; g++) {
      const y = padT + (ch / 3) * g;
      const v = (maxV - ((maxV - minV) / 3) * g).toFixed(1);
      svg += `<line class="grid-line" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"/>`;
      svg += `<text class="axis-txt" x="${padL - 8}" y="${y + 4}" text-anchor="end">${v}</text>`;
    }

    if (coords.length > 1) {
      svg += `<polyline points="${avgPoly}" fill="none" stroke="var(--cyan)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    const step = Math.max(1, Math.ceil(coords.length / 6));
    coords.forEach((c, i) => {
      svg += `<circle cx="${c.x}" cy="${c.yRaw}" r="3.5" fill="var(--muted)" opacity="0.55"><title>${c.date}: ${c.raw} ${unit} (7d avg: ${c.avg} ${unit})</title></circle>`;
      svg += `<circle cx="${c.x}" cy="${c.yAvg}" r="3.8" fill="var(--surface)" stroke="var(--cyan)" stroke-width="2"><title>${c.date}: 7d avg ${c.avg} ${unit}</title></circle>`;
      if (i % step === 0 || i === coords.length - 1) {
        svg += `<text class="axis-txt" x="${c.x}" y="${H - 6}" text-anchor="middle">${c.date.slice(5)}</text>`;
      }
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  function computeBodyShape(entry, heightCm) {
    const w = Number(entry?.weightKg) || 0;
    const m = Number(entry?.muscleMassKg) || 0;
    const f = Number(entry?.fatMassKg) || 0;
    const h = Number(heightCm) || 0;
    if (w <= 0 || m <= 0 || f <= 0) return null;

    // Reference standards based on height (BMI 22 ideal weight; male baseline SMM ~44%, Fat ~15%)
    const hm = h > 0 ? h / 100 : 1.7;
    const stdWeight = h > 0 ? 22 * hm * hm : w;
    const stdMuscle = stdWeight * 0.44;
    const stdFat = stdWeight * 0.15;

    const wPct = Math.round((w / stdWeight) * 100);
    const mPct = Math.round((m / stdMuscle) * 100);
    const fPct = Math.round((f / stdFat) * 100);

    // Classic InBody C / I / D classification
    let shape = 'I';
    let label = 'I-Shape • Balanced';
    let color = '#0284c7';
    if (mPct >= wPct + 5 && mPct >= fPct) {
      shape = 'D';
      label = 'D-Shape • Athletic';
      color = '#059669';
    } else if (mPct < wPct - 5 || fPct > mPct + 15) {
      shape = 'C';
      label = 'C-Shape • Build Muscle & Trim Fat';
      color = '#d97706';
    }

    return { shape, label, color, wPct, mPct, fPct, stdWeight, stdMuscle, stdFat };
  }

  function renderBodyShapeCard(container, badgeEl, entry, heightCm, unit = 'kg') {
    if (!container) return;
    const res = computeBodyShape(entry, heightCm);
    if (!res) {
      if (badgeEl) {
        badgeEl.textContent = '—';
        badgeEl.className = 'delta-badge delta-flat';
      }
      container.innerHTML = '<div class="empty-msg">Log Weight, Muscle Mass, and Fat Mass in <strong>Log → Body</strong> to see your C / I / D shape.</div>';
      return;
    }

    if (badgeEl) {
      badgeEl.textContent = res.label;
      badgeEl.className = `delta-badge ${res.shape === 'D' ? 'delta-up' : res.shape === 'C' ? 'delta-down' : 'delta-flat'}`;
    }

    const maxScale = Math.max(160, res.wPct, res.mPct, res.fPct) * 1.08;
    const stdLeft = Math.round((100 / maxScale) * 100);

    const rows = [
      { name: 'Weight', val: `${kgToDisplay(entry.weightKg, unit)} ${unit}`, pct: res.wPct, color: '#475569' },
      { name: 'Muscle', val: `${kgToDisplay(entry.muscleMassKg, unit)} ${unit}`, pct: res.mPct, color: '#7c3aed' },
      { name: 'Fat Mass', val: `${kgToDisplay(entry.fatMassKg, unit)} ${unit}`, pct: res.fPct, color: '#0891b2' },
    ];

    container.innerHTML = `
      <div style="position:relative;display:flex;flex-direction:column;gap:12px;padding:4px 0 18px;">
        ${rows
          .map((r) => {
            const barW = Math.min(100, Math.round((r.pct / maxScale) * 100));
            return `
              <div style="display:grid;grid-template-columns:72px 1fr 96px;align-items:center;gap:10px;font-size:0.86rem;">
                <span style="font-weight:600;color:var(--text-2);">${r.name}</span>
                <div style="position:relative;height:14px;background:var(--surface-2);border-radius:999px;overflow:visible;">
                  <div style="height:100%;width:${barW}%;background:${r.color};border-radius:999px;transition:width 0.3s ease;"></div>
                  <div style="position:absolute;top:-3px;bottom:-3px;left:${stdLeft}%;width:1.5px;background:var(--muted);opacity:0.55;" title="100% reference"></div>
                </div>
                <span style="text-align:right;font-family:'JetBrains Mono',monospace;font-size:0.8rem;color:var(--text);">${r.val} <span style="color:var(--muted);">(${r.pct}%)</span></span>
              </div>`;
          })
          .join('')}
        <div style="position:absolute;bottom:0;left:calc(72px + 10px + (100% - 72px - 96px - 20px) * ${stdLeft / 100});transform:translateX(-50%);font-size:0.68rem;color:var(--muted);font-family:'JetBrains Mono',monospace;">100% std</div>
      </div>`;
  }

  return {
    kgToDisplay,
    displayToKg,
    formatWeight,
    normalizeDateStr,
    parseISO,
    toISO,
    startOfWeek,
    calcExerciseVolumeKg,
    calcExerciseReps,
    calcSessionVolumeKg,
    calcSessionSets,
    calcSessionCardioKcal,
    calcSessionWalkSteps,
    calcSessionWalkKm,
    stepsToKm,
    calcAvgSpeedKmh,
    calcPaceMinPerKm,
    calcBmi,
    bmiCategory,
    calcBodyFatPct,
    computeBodyShape,
    renderBodyShapeCard,
    computeStreak,
    computeDashboardCards,
    getCardWeeklyTrend,
    getCardExerciseBreakdown,
    getMuscleDaysSinceLast,
    computeBodyWeightRolling,
    renderLineChart,
    renderMiniSparkChart,
    renderBodyWeightChart,
    renderHeatmap,
    MUSCLE_COLORS,
  };
})();
