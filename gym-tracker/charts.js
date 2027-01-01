// GymLog — Muscle-Group Comparison, Volume Analytics & SVG Charts
window.GymCharts = (() => {
  const { DASHBOARD_CARDS, MUSCLE_COLORS, ALL_STRENGTH } = window.GymConfig;
  const KG_PER_LB = 0.45359237;
  const EXERCISE_ORDER = Object.fromEntries((ALL_STRENGTH || []).map((e, i) => [e.name.toLowerCase(), i]));

  function getExerciseOrder(name) {
    const base = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(EXERCISE_ORDER, base) ? EXERCISE_ORDER[base] : 999;
  }

  function compareExerciseLabels(a, b) {
    const oa = getExerciseOrder(a);
    const ob = getExerciseOrder(b);
    if (oa !== ob) return oa - ob;
    return String(a || '').localeCompare(String(b || ''));
  }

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

  function calcE1RM(weightKg, reps) {
    const w = Number(weightKg) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return Math.round(w * 10) / 10;
    return Math.round(w * (1 + r / 30) * 10) / 10;
  }

  function formatMinutesMMSS(mins) {
    const n = Number(mins);
    if (!Number.isFinite(n) || n <= 0) return '';
    const totalSec = Math.round(n * 60);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function parseMinutesInput(val) {
    const str = String(val ?? '').trim();
    if (!str) return '';
    if (str.includes(':')) {
      const [mStr, sStr] = str.split(':');
      const m = Number(mStr) || 0;
      const s = Number(sStr) || 0;
      return Math.round((m + s / 60) * 100) / 100;
    }
    const n = Number(str);
    return Number.isFinite(n) && n >= 0 ? n : '';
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

    if (card.mode === 'ex_secs') {
      let secs = 0;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (String(ex.name || '').toLowerCase().includes('plank')) {
            secs += calcExerciseReps(ex);
          }
        });
      });
      return secs;
    }

    if (card.mode === 'core_reps') {
      let reps = 0;
      sessionsInRange.forEach((sess) => {
        (sess.exercises || []).forEach((ex) => {
          if (ex.muscle === 'Core' && !String(ex.name || '').toLowerCase().includes('plank')) {
            reps += calcExerciseReps(ex);
          }
        });
      });
      return reps;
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
          if (card.machineId ? c.id === card.machineId : c.id !== 'walk') {
            kcal += Number(c.calories) || 0;
          }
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
      } else if (card.mode === 'ex_reps' || card.mode === 'core_reps' || card.mode === 'ex_secs' || card.mode === 'muscle_sets') {
        const unitLabel = card.mode === 'muscle_sets' ? 'sets' : card.mode === 'ex_secs' ? 'sec' : 'reps';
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

      // Build exact per-week exercise breakdown string for tap/hover inspection
      const exTotals = {};
      if (card.mode === 'cardio_kcal') {
        wkSess.forEach((sess) => {
          (sess.cardio || []).forEach((c) => {
            if (card.machineId ? c.id === card.machineId : c.id !== 'walk') {
              exTotals[c.name] = (exTotals[c.name] || 0) + (Number(c.calories) || 0);
            }
          });
        });
      } else {
        wkSess.forEach((sess) => {
          const fallbackBw = getBodyWeightForDate(sess.date, bodyLogs, bodyWeightKg);
          (sess.exercises || []).forEach((ex) => {
            let match = false;
            if (card.mode === 'muscle_vol') match = ex.muscle === card.id && ex.kind === 'weighted';
            else if (card.mode === 'muscle_sets') match = ex.muscle === card.id;
            else if (card.mode === 'core_reps') match = ex.muscle === 'Core' && !String(ex.name || '').toLowerCase().includes('plank');
            else if (card.mode === 'ex_secs') match = String(ex.name || '').toLowerCase().includes('plank');
            else if (card.mode === 'total_vol') match = ex.kind === 'weighted';
            else if (card.mode === 'ex_reps' || card.mode === 'ex_min_assist' || card.mode === 'ex_pullup_vol') {
              match = ex.name.toLowerCase() === card.exerciseName.toLowerCase();
            }
            if (!match) return;
            const key = ex.variation ? `${ex.name} (${ex.variation})` : ex.name;
            if (card.mode === 'muscle_vol' || card.mode === 'total_vol') {
              exTotals[key] = (exTotals[key] || 0) + calcExerciseVolumeKg(ex);
            } else if (card.mode === 'ex_pullup_vol') {
              const v = (ex.sets || []).reduce((sum, s) => {
                const bw = Number(s.bodyWeightKg) || Number(ex.bodyWeightKg) || fallbackBw;
                return sum + (Number(s.reps) || 0) * Math.max(0, bw - (Number(s.weightKg) || 0));
              }, 0);
              exTotals[key] = (exTotals[key] || 0) + v;
            } else if (card.mode === 'muscle_sets') {
              exTotals[key] = (exTotals[key] || 0) + (ex.sets?.length || 0);
            } else if (card.mode === 'ex_reps' || card.mode === 'core_reps' || card.mode === 'ex_secs') {
              exTotals[key] = (exTotals[key] || 0) + calcExerciseReps(ex);
            }
          });
        });
      }
      const detailParts = Object.entries(exTotals)
        .sort(([a], [b]) => compareExerciseLabels(a, b))
        .map(([k, v]) => {
        if (card.mode === 'muscle_vol' || card.mode === 'total_vol' || card.mode === 'ex_pullup_vol') {
          return `${k} ${kgToDisplay(v, unit)}`;
        }
        if (card.mode === 'muscle_sets' || card.mode === 'ex_secs') return `${k} ${v}s`;
        if (card.mode === 'cardio_kcal') return `${k} ${Math.round(v)}`;
        return `${k} ${v}`;
      });
      const detail = detailParts.length
        ? detailParts.map((part) => {
            const m = part.match(/^(.+?)\s+([^\s]+)$/);
            return m ? { name: m[1], val: m[2] } : { name: part, val: '' };
          })
        : [];

      const weekStartIso = toISO(start);
      const weekEndIso = toISO(end);
      if (card.mode === 'muscle_vol' || card.mode === 'total_vol') {
        const val = kgToDisplay(raw, unit);
        points.push({ date: label, weekStartIso, weekEndIso, value: val, tip: `${val} ${unit}`, detail });
      } else if (card.mode === 'ex_pullup_vol') {
        const val = raw === null ? 0 : kgToDisplay(raw, unit);
        points.push({
          date: label,
          weekStartIso,
          weekEndIso,
          value: val,
          isEmpty: raw === null,
          tip: raw === null ? 'Set body weight in Settings' : `${val} ${unit}`,
          detail,
        });
      } else if (card.mode === 'ex_reps' || card.mode === 'core_reps') {
        points.push({ date: label, weekStartIso, weekEndIso, value: raw, tip: `${raw} reps`, detail });
      } else if (card.mode === 'ex_secs') {
        points.push({ date: label, weekStartIso, weekEndIso, value: raw, tip: `${raw} sec`, detail });
      } else if (card.mode === 'muscle_sets') {
        points.push({ date: label, weekStartIso, weekEndIso, value: raw, tip: `${raw} sets`, detail });
      } else if (card.mode === 'ex_min_assist') {
        const val = raw === null ? 0 : kgToDisplay(raw, unit);
        points.push({
          date: label,
          weekStartIso,
          weekEndIso,
          value: val,
          isEmpty: raw === null,
          tip: raw === null ? 'Not logged' : `${val} ${unit} min assist`,
          detail,
        });
      } else if (card.mode === 'cardio_kcal') {
        points.push({ date: label, weekStartIso, weekEndIso, value: raw, tip: `${raw} kcal`, detail });
      }
    }

    const metricName =
      card.mode === 'muscle_vol' || card.mode === 'total_vol'
        ? `Volume (${unit})`
        : card.mode === 'ex_reps' || card.mode === 'core_reps'
          ? 'Total Reps'
          : card.mode === 'ex_secs'
            ? 'Total Hold Time (sec)'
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
          if (card.machineId ? c.id !== card.machineId : c.id === 'walk') return;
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
        else if (card.mode === 'core_reps') match = ex.muscle === 'Core' && !String(ex.name || '').toLowerCase().includes('plank');
        else if (card.mode === 'ex_secs') match = String(ex.name || '').toLowerCase().includes('plank');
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

    return Object.entries(map)
      .sort(([a], [b]) => compareExerciseLabels(a, b))
      .map(([name, history]) => {
      let bestSet = null;
      history.forEach((h) => {
        if (h.kind === 'weighted') {
          (h.sets || []).forEach((s) => {
            const w = Number(s.weightKg) || 0;
            const r = Number(s.reps) || 0;
            if (!bestSet || w > bestSet.weightKg || (w === bestSet.weightKg && r > bestSet.reps)) {
              bestSet = { weightKg: w, reps: r, date: h.date };
            }
          });
        }
      });
      return {
        name,
        kind: history[0].kind,
        latest: history[0],
        previous: history[1] || null,
        bestSet,
      };
    });
  }

  // ---- SVG CHARTS ----
  function renderLineChart(container, points, color = 'var(--chart-color, #1e3a5f)', emptyText = 'No data yet.', opts = {}) {
    const hasNonZero = points.some((p) => p.value > 0);
    if (!points.length || !hasNonZero) {
      container.innerHTML = `<div class="empty-msg">${emptyText}</div>`;
      return;
    }

    const W = 540;
    const H = 195;
    const padL = 50;
    const padR = 22;
    const innerPad = 18;
    const padT = 22;
    const padB = 30;
    const cw = W - padL - padR - innerPad * 2;
    const ch = H - padT - padB;

    const vals = points.map((p) => p.value);
    const tVal = opts?.targetVal !== undefined && opts?.targetVal !== null ? Number(opts.targetVal) : null;
    const allVals = tVal !== null && Number.isFinite(tVal) ? [...vals, tVal] : vals;
    const minData = Math.min(...allVals);
    const maxData = Math.max(...allVals);
    const isBodyScale = opts?.tightScale && minData > 0;
    const minV = isBodyScale ? Math.floor((minData - Math.max(0.5, (maxData - minData) * 0.25)) * 10) / 10 : 0;
    const maxV = isBodyScale
      ? Math.ceil((maxData + Math.max(0.5, (maxData - minData) * 0.25)) * 10) / 10
      : Math.max(...allVals, 1) * 1.12;
    const span = Math.max(0.01, maxV - minV);

    const coords = points.map((p, i) => ({
      ...p,
      x: points.length === 1 ? padL + innerPad + cw / 2 : padL + innerPad + (i / (points.length - 1)) * cw,
      y: padT + ch - ((p.value - minV) / span) * ch,
    }));

    const lineColor = 'var(--chart-color, #1e3a5f)';
    const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

    let svg = `<svg class="svg-chart" viewBox="0 0 ${W} ${H}">`;

    for (let g = 0; g <= 3; g++) {
      const y = padT + (ch / 3) * g;
      const vRaw = maxV - (span / 3) * g;
      const lbl = isBodyScale
        ? vRaw.toFixed(1)
        : Math.round(vRaw) >= 1000
          ? `${(Math.round(vRaw) / 1000).toFixed(1)}k`
          : `${Math.round(vRaw)}`;
      svg += `<line class="grid-line" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" />`;
      svg += `<text class="axis-txt" x="${padL - 8}" y="${y + 4}" text-anchor="end">${lbl}</text>`;
    }

    if (tVal !== null && Number.isFinite(tVal)) {
      const ty = padT + ch - ((tVal - minV) / span) * ch;
      svg += `<line x1="${padL}" y1="${ty}" x2="${W - padR}" y2="${ty}" stroke="${lineColor}" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.55" />`;
      if (opts?.targetLabel) {
        svg += `<text class="axis-txt" x="${W - padR}" y="${ty - 4}" text-anchor="end" style="fill:var(--muted);font-size:9px;">${opts.targetLabel}</text>`;
      }
    }

    if (coords.length > 1) {
      svg += `<polyline class="chart-line" style="stroke:${lineColor};fill:none;" points="${linePts}" />`;
    }

    const activeIdx =
      Number.isInteger(opts?.selectedIdx) && opts.selectedIdx >= 0 && opts.selectedIdx < coords.length
        ? opts.selectedIdx
        : coords.length - 1;

    const colW = coords.length > 1 ? cw / (coords.length - 1) : cw;
    coords.forEach((c, idx) => {
      const isActive = idx === activeIdx;
      svg += `<circle class="chart-dot" data-dot-idx="${idx}" style="stroke:${lineColor};fill:${isActive ? lineColor : 'var(--surface)'};" cx="${c.x}" cy="${c.y}" r="${isActive ? 5.6 : 4.2}"></circle>`;
      if (c.value > 0) {
        const shortLbl = isBodyScale
          ? String(Math.round(c.value * 10) / 10)
          : c.value >= 1000
            ? `${(c.value / 1000).toFixed(1)}k`
            : `${Math.round(c.value)}`;
        svg += `<text class="chart-pt-lbl" x="${c.x}" y="${Math.max(12, c.y - 10)}" text-anchor="middle">${shortLbl}</text>`;
      }
      svg += `<text class="axis-txt" x="${c.x}" y="${H - 8}" text-anchor="middle" style="${isActive ? 'fill:var(--text);font-weight:700;' : ''}">${c.date}</text>`;
      svg += `<rect class="chart-hit" data-pt-idx="${idx}" x="${c.x - colW / 2}" y="0" width="${colW}" height="${H}" fill="transparent"></rect>`;
    });

    svg += '</svg>';

    const latestPt = coords[activeIdx];
    const barId = 'cib-' + Math.random().toString(36).slice(2, 7);
    const fmtReadout = (pt) => {
      const head = `<div class="cib-head"><strong>${pt.date}</strong><strong>${pt.tip}</strong></div>`;
      if (Array.isArray(pt.detail) && pt.detail.length) {
        const rows = pt.detail
          .map((item) => `<div class="cib-row"><span>${item.name}</span><span class="cib-val">${item.val}</span></div>`)
          .join('');
        return `${head}<div class="cib-list">${rows}</div>`;
      }
      if (typeof pt.detail === 'string' && pt.detail) {
        return `${head}<div class="cib-list"><div class="cib-row"><span>${pt.detail}</span></div></div>`;
      }
      return head;
    };

    container.innerHTML = `${svg}<div class="chart-inspect-bar" id="${barId}">${fmtReadout(latestPt)}</div>`;
    const bar = container.querySelector(`#${barId}`);
    if (bar) {
      container.querySelectorAll('.chart-hit').forEach((hit) => {
        const idx = Number(hit.dataset.ptIdx);
        const activate = () => {
          const pt = coords[idx];
          if (!pt) return;
          if (typeof opts?.onSelectPoint === 'function') {
            opts.onSelectPoint(pt, idx);
          } else {
            bar.innerHTML = fmtReadout(pt);
          }
        };
        hit.addEventListener('click', activate);
      });
    }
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
    const H = 76;
    const padX = 20;
    const padTop = 22;
    const padBot = 19;
    const cw = W - padX * 2;
    const ch = H - padTop - padBot;

    const vals = points.map((p) => Number(p.value) || 0);
    const maxV = Math.max(...vals, 1);

    const coords = points.map((p, i) => {
      const v = Number(p.value) || 0;
      const x = points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * cw;
      const y = v === 0 ? padTop + ch : padTop + ch - (v / maxV) * ch;
      const shortVal = v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`;
      return { ...p, v, x, y, shortVal };
    });

    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const lineColor = 'var(--chart-color, #1e3a5f)';

    let svg = `<svg class="mini-svg" viewBox="0 0 ${W} ${H}">
      <line x1="${padX}" y1="${padTop + ch}" x2="${W - padX}" y2="${padTop + ch}" stroke="var(--border)" stroke-width="1"/>
      <polyline points="${poly}" fill="none" stroke="${lineColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

    coords.forEach((c) => {
      svg += `<circle cx="${c.x}" cy="${c.y}" r="3" fill="var(--surface)" stroke="${lineColor}" stroke-width="2"></circle>`;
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
      { name: 'Muscle', val: `${kgToDisplay(entry.muscleMassKg, unit)} ${unit}`, pct: res.mPct, color: '#64748b' },
      { name: 'Fat Mass', val: `${kgToDisplay(entry.fatMassKg, unit)} ${unit}`, pct: res.fPct, color: '#94a3b8' },
    ];

    const wtCtrl = Math.round((res.stdWeight - Number(entry.weightKg)) * 10) / 10;
    const fatCtrl = Math.round((res.stdFat - Number(entry.fatMassKg)) * 10) / 10;
    const curLbm = Number(entry.weightKg) - Number(entry.fatMassKg);
    const stdLbm = res.stdWeight - res.stdFat;
    const leanCtrl = Math.round((stdLbm - curLbm) * 10) / 10;
    const fmtDelta = (kg) => `${kg >= 0 ? '+' : ''}${kgToDisplay(kg, unit)} ${unit}`;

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
      </div>
      <div class="control-list">
        <div class="control-row"><span>Target Weight</span><strong>${kgToDisplay(res.stdWeight, unit)} ${unit} <span style="color:var(--muted);font-weight:500;">(${fmtDelta(wtCtrl)})</span></strong></div>
        <div class="control-row"><span>Fat Control</span><strong>${fmtDelta(fatCtrl)}</strong></div>
        <div class="control-row"><span>Lean Control</span><strong>${fmtDelta(leanCtrl)}</strong></div>
      </div>`;
  }

  function renderMultiLineChart(container, seriesList, dates, unitLabel = '', emptyText = 'No data yet.') {
    const validVals = seriesList.flatMap((s) => s.values.filter((v) => v !== null && Number.isFinite(v)));
    if (!dates.length || !validVals.length) {
      container.innerHTML = `<div class="empty-msg">${emptyText}</div>`;
      return;
    }

    const W = 540;
    const H = 215;
    const padL = 48;
    const padR = 22;
    const innerPad = 24;
    const padT = 24;
    const padB = 30;
    const cw = W - padL - padR - innerPad * 2;
    const ch = H - padT - padB;

    let minV = Math.min(...validVals);
    let maxV = Math.max(...validVals);
    const pad = Math.max(2, (maxV - minV) * 0.14);
    minV = Math.max(0, Math.floor(minV - pad));
    maxV = Math.ceil(maxV + pad);
    const span = Math.max(1, maxV - minV);

    const xAt = (i) => (dates.length === 1 ? padL + innerPad + cw / 2 : padL + innerPad + (i / (dates.length - 1)) * cw);
    const yAt = (v) => padT + ch - ((v - minV) / span) * ch;

    let svg = `<svg class="svg-chart" viewBox="0 0 ${W} ${H}">`;
    for (let g = 0; g <= 3; g++) {
      const y = padT + (ch / 3) * g;
      const vRaw = Math.round(maxV - (span / 3) * g);
      svg += `<line class="grid-line" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" />`;
      svg += `<text class="axis-txt" x="${padL - 8}" y="${y + 4}" text-anchor="end">${vRaw}</text>`;
    }

    seriesList.forEach((s) => {
      const pts = [];
      s.values.forEach((v, i) => {
        if (v !== null && Number.isFinite(v)) pts.push({ x: xAt(i), y: yAt(v), v, date: dates[i] });
      });
      if (pts.length > 1) {
        svg += `<polyline points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="5 4"' : ''} />`;
      }
      pts.forEach((p) => {
        svg += `<circle cx="${p.x}" cy="${p.y}" r="4.2" fill="var(--surface)" stroke="${s.color}" stroke-width="2.3"></circle>`;
        svg += `<text class="chart-pt-lbl" x="${p.x}" y="${Math.max(13, p.y - 9)}" text-anchor="middle">${Math.round(p.v * 10) / 10}</text>`;
      });
    });

    dates.forEach((d, i) => {
      svg += `<text class="axis-txt" x="${xAt(i)}" y="${H - 8}" text-anchor="middle">${d}</text>`;
    });
    svg += '</svg>';

    const legend = `<div class="body-legend">${seriesList
      .map((s) => `<span><i class="legend-dot" style="background:${s.color};"></i>${s.name} (${unitLabel})</span>`)
      .join('')}</div>`;
    container.innerHTML = svg + legend;
  }

  // ---- WEEKLY EXERCISE BREAKDOWN FOR A SELECTED WEEK (WITH PREV-WEEK DELTA) ----
  function getCardWeekBreakdown(sessions, cardId, weekStartIso, weekEndIso, bodyWeightKg = 0, bodyLogs = []) {
    const card = DASHBOARD_CARDS.find((c) => c.id === cardId);
    if (!card) return [];

    const curStart = parseISO(weekStartIso);
    const curEnd = parseISO(weekEndIso);
    curEnd.setHours(23, 59, 59, 999);
    const prevStart = new Date(curStart);
    prevStart.setDate(prevStart.getDate() - 7);
    const prevEnd = new Date(curStart);
    prevEnd.setMilliseconds(prevEnd.getMilliseconds() - 1);

    const curSess = sessions.filter((s) => {
      const d = parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= curStart && d <= curEnd;
    });
    const prevSess = sessions.filter((s) => {
      const d = parseISO(s.date);
      return !Number.isNaN(d.getTime()) && d >= prevStart && d <= prevEnd;
    });

    const matches = (ex) => {
      if (card.mode === 'muscle_vol') return ex.muscle === card.id && ex.kind === 'weighted';
      if (card.mode === 'muscle_sets') return ex.muscle === card.id;
      if (card.mode === 'core_reps') return ex.muscle === 'Core' && !String(ex.name || '').toLowerCase().includes('plank');
      if (card.mode === 'ex_secs') return String(ex.name || '').toLowerCase().includes('plank');
      if (card.mode === 'total_vol') return ex.kind === 'weighted';
      if (card.mode === 'ex_reps' || card.mode === 'ex_min_assist' || card.mode === 'ex_pullup_vol') {
        return ex.name.toLowerCase() === card.exerciseName.toLowerCase();
      }
      return false;
    };

    if (card.mode === 'cardio_kcal') {
      const agg = (list) => {
        const m = {};
        list.forEach((sess) => {
          (sess.cardio || []).forEach((c) => {
            if (card.machineId ? c.id !== card.machineId : c.id === 'walk') return;
            if (!m[c.name]) m[c.name] = { name: c.name, kind: 'cardio', totalKcal: 0, entries: [] };
            m[c.name].totalKcal += Number(c.calories) || 0;
            m[c.name].entries.push({ date: sess.date, ...c });
          });
        });
        return m;
      };
      const curMap = agg(curSess);
      const prevMap = agg(prevSess);
      return Object.values(curMap)
        .sort((a, b) => compareExerciseLabels(a.name, b.name))
        .map((item) => ({
          ...item,
          prevKcal: prevMap[item.name]?.totalKcal || 0,
        }));
    }

    const aggStr = (list) => {
      const m = {};
      list.forEach((sess) => {
        const fallbackBw = getBodyWeightForDate(sess.date, bodyLogs, bodyWeightKg);
        (sess.exercises || []).forEach((ex) => {
          if (!matches(ex)) return;
          const label = ex.variation ? `${ex.name} (${ex.variation})` : ex.name;
          if (!m[label]) {
            m[label] = {
              name: label,
              baseName: ex.name,
              kind: ex.kind,
              totalVolKg: 0,
              totalEffKg: 0,
              totalReps: 0,
              sessions: [],
              bestSet: null,
            };
          }
          const vol = calcExerciseVolumeKg(ex);
          const reps = calcExerciseReps(ex);
          const eff = (ex.sets || []).reduce((sum, s) => {
            const bw = Number(s.bodyWeightKg) || Number(ex.bodyWeightKg) || fallbackBw;
            return sum + (Number(s.reps) || 0) * Math.max(0, bw - (Number(s.weightKg) || 0));
          }, 0);
          m[label].totalVolKg += vol;
          m[label].totalEffKg += eff;
          m[label].totalReps += reps;
          m[label].sessions.push({ date: sess.date, sets: ex.sets || [], perHand: Boolean(ex.perHand) });
          if (ex.kind === 'weighted') {
            (ex.sets || []).forEach((s) => {
              const w = Number(s.weightKg) || 0;
              const r = Number(s.reps) || 0;
              const e1 = calcE1RM(w, r);
              if (!m[label].bestSet || w > m[label].bestSet.weightKg || (w === m[label].bestSet.weightKg && r > m[label].bestSet.reps)) {
                m[label].bestSet = { weightKg: w, reps: r, e1rmKg: e1 };
              }
              if (!m[label].bestE1rmKg || e1 > m[label].bestE1rmKg) {
                m[label].bestE1rmKg = e1;
              }
            });
          } else if (ex.kind === 'assisted') {
            (ex.sets || []).forEach((s) => {
              const a = Number(s.weightKg);
              if (Number.isFinite(a) && a >= 0) {
                if (m[label].lowestAssistKg === undefined || a < m[label].lowestAssistKg) {
                  m[label].lowestAssistKg = a;
                }
              }
            });
          }
        });
      });
      return m;
    };

    const curMap = aggStr(curSess);
    const prevMap = aggStr(prevSess);
    return Object.values(curMap)
      .sort((a, b) => compareExerciseLabels(a.name, b.name))
      .map((item) => {
        item.sessions.sort((a, b) => b.date.localeCompare(a.date));
        return {
          ...item,
          prevVolKg: prevMap[item.name]?.totalVolKg || 0,
          prevEffKg: prevMap[item.name]?.totalEffKg || 0,
          prevReps: prevMap[item.name]?.totalReps || 0,
        };
      });
  }

  function computeMuscleSplit(sessionsInRange, mode = 'sets', unit = 'kg') {
    const muscles = ['Legs', 'Back', 'Chest', 'Shoulders', 'Biceps', 'Triceps'];
    const totals = Object.fromEntries(muscles.map((m) => [m, 0]));
    sessionsInRange.forEach((sess) => {
      (sess.exercises || []).forEach((ex) => {
        if (ex.kind !== 'weighted' || !Object.prototype.hasOwnProperty.call(totals, ex.muscle)) return;
        totals[ex.muscle] += mode === 'vol' ? calcExerciseVolumeKg(ex) : (ex.sets || []).length;
      });
    });
    const grand = Object.values(totals).reduce((a, b) => a + b, 0);
    return muscles
      .map((name) => {
        const raw = totals[name];
        const pct = grand > 0 ? Math.round((raw / grand) * 100) : 0;
        const valText =
          mode === 'vol'
            ? (kgToDisplay(raw, unit) >= 1000 ? `${(kgToDisplay(raw, unit) / 1000).toFixed(1)}k` : `${Math.round(kgToDisplay(raw, unit))}`)
            : `${raw} sets`;
        return { name, raw, pct, valText };
      })
      .sort((a, b) => b.raw - a.raw);
  }

  function getSingleExerciseTrend(sessions, exName, unit = 'kg', bodyWeightKg = 0, bodyLogs = []) {
    const target = String(exName || '').trim().toLowerCase();
    const baseTarget = target.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const pts = [];
    let kind = 'weighted';
    [...sessions]
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .forEach((sess) => {
        const fallbackBw = getBodyWeightForDate(sess.date, bodyLogs, bodyWeightKg);
        (sess.exercises || []).forEach((ex) => {
          const fullLbl = (ex.variation ? `${ex.name} (${ex.variation})` : ex.name).toLowerCase();
          if (fullLbl !== target && ex.name.toLowerCase() !== baseTarget) return;
          kind = ex.kind;
          const d = String(sess.date).slice(5);
          if (ex.kind === 'weighted') {
            const bestE1 = (ex.sets || []).reduce((mx, s) => Math.max(mx, calcE1RM(s.weightKg, s.reps)), 0);
            const val = kgToDisplay(bestE1, unit);
            pts.push({ date: d, value: val, tip: `${val} ${unit} e1RM` });
          } else if (ex.kind === 'assisted') {
            const minA = Math.min(...(ex.sets || []).map((s) => Number(s.weightKg) || 0));
            const bw = (ex.sets || []).find((s) => Number(s.bodyWeightKg) > 0)?.bodyWeightKg || fallbackBw;
            const eff = bw > 0 ? Math.max(0, bw - minA) : 0;
            const val = kgToDisplay(eff > 0 ? eff : minA, unit);
            pts.push({ date: d, value: val, tip: eff > 0 ? `${val} ${unit} eff.` : `${val} ${unit} assist` });
          } else {
            const r = calcExerciseReps(ex);
            const isPlank = String(ex.name || '').toLowerCase().includes('plank');
            pts.push({ date: d, value: r, tip: isPlank ? `${r} sec` : `${r} reps` });
          }
        });
      });
    const metricLabel =
      kind === 'weighted'
        ? `Best e1RM (${unit})`
        : kind === 'assisted'
          ? `Peak Pull (${unit})`
          : String(exName || '').toLowerCase().includes('plank')
            ? 'Total Hold (sec)'
            : 'Total Reps';
    return { metricLabel, points: pts.slice(-12) };
  }

  function computeMonthlySummary(sessions, bodyLogs, ym) {
    const inMonth = (sessions || []).filter((s) => String(s.date || '').startsWith(ym));
    const days = new Set(inMonth.map((s) => s.date)).size;
    const volKg = Math.round(inMonth.reduce((sum, s) => sum + calcSessionVolumeKg(s), 0) * 10) / 10;
    const wtSets = inMonth.reduce((sum, s) => sum + (s.exercises || []).filter((e) => e.kind === 'weighted').reduce((x, e) => x + (e.sets?.length || 0), 0), 0);
    const kcal = Math.round(inMonth.reduce((sum, s) => sum + calcSessionCardioKcal(s), 0));
    let coreReps = 0;
    let plankSec = 0;
    inMonth.forEach((s) => {
      (s.exercises || []).forEach((e) => {
        if (e.muscle === 'Core') {
          if (String(e.name || '').toLowerCase().includes('plank')) plankSec += calcExerciseReps(e);
          else coreReps += calcExerciseReps(e);
        }
      });
    });
    const bm = (bodyLogs || []).filter((b) => String(b.date || '').startsWith(ym) && Number(b.weightKg) > 0).sort((a, b) => a.date.localeCompare(b.date));
    const latestBw = bm.length ? bm[bm.length - 1] : null;
    return { days, volKg, wtSets, kcal, coreReps, plankSec, latestBw };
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
    calcE1RM,
    formatMinutesMMSS,
    parseMinutesInput,
    computeMuscleSplit,
    getSingleExerciseTrend,
    computeMonthlySummary,
    calcBmi,
    bmiCategory,
    calcBodyFatPct,
    computeBodyShape,
    renderBodyShapeCard,
    computeStreak,
    computeDashboardCards,
    getCardWeeklyTrend,
    getCardExerciseBreakdown,
    getCardWeekBreakdown,
    getMuscleDaysSinceLast,
    renderLineChart,
    renderMultiLineChart,
    renderMiniSparkChart,
    renderHeatmap,
    MUSCLE_COLORS,
    compareExerciseLabels,
  };
})();
