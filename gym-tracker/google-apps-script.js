/**
 * GymLog — Google Sheets 2-Way Sync Bridge (Google Apps Script)
 *
 * Tabs managed automatically:
 *   1. "Logs"     — One clean row per exercise / cardio / walk logged
 *   2. "Defaults" — Your auto-updating & editable default logging values
 *
 * UPDATE:
 *   Paste into Extensions → Apps Script, set SECRET_PIN, Save, then:
 *   Deploy → Manage deployments → Edit → Version: New version → Deploy.
 */

const SECRET_PIN = '1234'; // <-- CHANGE THIS to your own secret PIN!
const LOGS_SHEET_NAME = 'Logs';
const DEFAULTS_SHEET_NAME = 'Defaults';
const BODY_SHEET_NAME = 'Body';
const META_SHEET_NAME = '_AppSync';

const BODY_HEADERS = ['Date', 'Weight_kg', 'MuscleMass_kg', 'FatMass_kg', 'BodyFat_pct', 'BMI'];

const LOGS_HEADERS = [
  'SessionID',
  'Date',
  'Type',          // 'Strength' | 'Cardio'
  'Exercise',
  'Variation',     // e.g. 'Cable', 'Dumbbell', 'Wide Grip', 'Close Grip'
  'MuscleGroup',
  'Kind',          // 'weighted' | 'bodyweight' | 'assisted' | 'cardio'
  'Sets',
  'TotalReps',
  'Volume_kg',
  'SetsDetail',
  'Calories',
  'Minutes',
  'Distance_km',
  'AvgSpeed_kmh',
  'Incline',
  'Resistance',
  'RawSetsJSON',
];

const DEFAULTS_HEADERS = [
  'Category',
  'Key',
  'DefaultSets',
  'DefaultReps',
  'DefaultWeight_kg',
  'DefaultUnit',
  'Calories',
  'Minutes',
  'Distance_km',
  'Incline',
  'Resistance',
];

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sh;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyPin(pin) {
  return String(pin || '') === String(SECRET_PIN);
}

function doGet(e) {
  try {
    const pin = e && e.parameter ? e.parameter.pin : '';
    if (!verifyPin(pin)) return jsonOut({ ok: false, error: 'Invalid PIN' });

    const sh = getOrCreateSheet(LOGS_SHEET_NAME, LOGS_HEADERS);
    const data = sh.getDataRange().getValues();
    const defaults = readDefaultsSheet();
    const bodyLogs = readBodySheet();
    const customExercises = readCustomExercises();
    const profile = readProfile();

    if (data.length <= 1) {
      return jsonOut({ ok: true, sessions: [], customExercises: customExercises, defaults: defaults, bodyLogs: bodyLogs, profile: profile });
    }

    const idx = {};
    data[0].forEach((h, i) => (idx[h] = i));
    const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();

    const sessionMap = {};
    for (let r = 1; r < data.length; r++) {
      const row = data[r];
      const dateRaw = row[idx['Date']];
      if (!dateRaw) continue;

      let dateStr = '';
      if (dateRaw instanceof Date) {
        dateStr = Utilities.formatDate(dateRaw, tz, 'yyyy-MM-dd');
      } else {
        const rawStr = String(dateRaw).trim();
        if (/^\d{4}-\d{1,2}-\d{1,2}/.test(rawStr)) {
          dateStr = rawStr.slice(0, 10);
        } else {
          const parsed = new Date(rawStr);
          dateStr = isNaN(parsed.getTime()) ? rawStr : Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
        }
      }

      // Group all exercises logged on the same date into one daily session
      const sid = String(row[idx['SessionID']] || ('day-' + dateStr));
      if (!sessionMap[sid]) {
        sessionMap[sid] = {
          id: sid,
          date: dateStr,
          note: '',
          exercises: [],
          cardio: [],
        };
      }

      const type = String(row[idx['Type']] || '');
      const exName = String(row[idx['Exercise']] || '');
      const variation = idx['Variation'] !== undefined ? String(row[idx['Variation']] || '') : '';
      const muscle = String(row[idx['MuscleGroup']] || 'Chest');
      const kind = String(row[idx['Kind']] || 'weighted');

      if (type === 'Note' || kind === 'note') {
        sessionMap[sid].note = String(row[idx['SetsDetail']] || '');
      } else if (type === 'Cardio' || kind === 'cardio') {
        const lower = exName.toLowerCase();
        const cid = lower.indexOf('cross') >= 0 ? 'cross_trainer' : lower.indexOf('walk') >= 0 ? 'walk' : 'treadmill';
        if (cid === 'walk') {
          const steps = row[idx['TotalReps']] !== '' ? Number(row[idx['TotalReps']]) : 0;
          sessionMap[sid].cardio.push({
            id: 'walk',
            name: 'Regular Walk',
            steps: steps,
            distance: row[idx['Distance_km']] !== '' ? Number(row[idx['Distance_km']]) : Math.round(steps * 0.00076 * 100) / 100,
          });
        } else {
          sessionMap[sid].cardio.push({
            id: cid,
            name: exName,
            calories: row[idx['Calories']] !== '' ? Number(row[idx['Calories']]) : '',
            minutes: row[idx['Minutes']] !== '' ? Number(row[idx['Minutes']]) : '',
            distance: row[idx['Distance_km']] !== '' ? Number(row[idx['Distance_km']]) : '',
            incline: row[idx['Incline']] !== '' ? Number(row[idx['Incline']]) : '',
            resistance: row[idx['Resistance']] !== '' ? Number(row[idx['Resistance']]) : '',
          });
        }
      } else if (exName) {
        let sets = [];
        const rawJson = row[idx['RawSetsJSON']];
        if (rawJson) {
          try { sets = JSON.parse(rawJson); } catch (_) {}
        }
        if (!sets.length) {
          const totalReps = Number(row[idx['TotalReps']]) || 0;
          const numSets = Math.max(1, Number(row[idx['Sets']]) || 1);
          const vol = Number(row[idx['Volume_kg']]) || 0;
          const avgReps = Math.round(totalReps / numSets);
          const avgW = totalReps > 0 ? Math.round((vol / totalReps) * 10) / 10 : 0;
          for (let s = 0; s < numSets; s++) {
            sets.push(kind === 'bodyweight' ? { reps: avgReps } : { reps: avgReps, weightKg: avgW });
          }
        }
        const detailStr = String(row[idx['SetsDetail']] || '');
        const perHand = detailStr.indexOf('(×2)') >= 0 || detailStr.indexOf('(x2)') >= 0;
        sessionMap[sid].exercises.push({
          name: exName,
          variation: variation,
          muscle: muscle,
          kind: kind,
          perHand: perHand,
          sets: sets,
        });
      }
    }

    const sessions = Object.values(sessionMap).sort((a, b) => a.date.localeCompare(b.date));
    return jsonOut({ ok: true, sessions: sessions, customExercises: customExercises, defaults: defaults, bodyLogs: bodyLogs, profile: profile });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (!verifyPin(payload.pin)) return jsonOut({ ok: false, error: 'Invalid PIN' });

    const sessions = Array.isArray(payload.sessions) ? payload.sessions : [];
    const sh = getOrCreateSheet(LOGS_SHEET_NAME, LOGS_HEADERS);

    const rows = [LOGS_HEADERS];
    const sorted = sessions.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));

    sorted.forEach((sess) => {
      (sess.exercises || []).forEach((ex) => {
        const sets = Array.isArray(ex.sets) ? ex.sets : [];
        const totalReps = sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0);
        const mult = ex.perHand ? 2 : 1;
        let volKg = 0;
        if (ex.kind === 'weighted') {
          volKg = Math.round(sets.reduce((acc, s) => acc + (Number(s.reps) || 0) * (Number(s.weightKg) || 0) * mult, 0) * 10) / 10;
        }
        const phTag = ex.perHand ? ' (×2)' : '';
        const detail = sets
          .map((s) => (ex.kind === 'bodyweight' ? String(s.reps) : s.reps + '@' + (Number(s.weightKg) || 0) + 'kg' + phTag))
          .join(', ');

        rows.push([
          sess.id,
          sess.date,
          'Strength',
          ex.name,
          ex.variation || '',
          ex.muscle || 'Chest',
          ex.kind || 'weighted',
          sets.length,
          totalReps,
          volKg || '',
          detail,
          '',
          '',
          '',
          '',
          '',
          '',
          JSON.stringify(sets),
        ]);
      });

      (sess.cardio || []).forEach((c) => {
        if (c.id === 'walk') {
          const st = Number(c.steps) || 0;
          const km = c.distance || Math.round(st * 0.00076 * 100) / 100;
          rows.push([
            sess.id,
            sess.date,
            'Cardio',
            'Regular Walk',
            '',
            'Walk',
            'cardio',
            '',
            st,
            '',
            st + ' steps',
            '',
            '',
            km,
            '',
            '',
            '',
            '',
          ]);
          return;
        }
        const dist = Number(c.distance) || 0;
        const mins = Number(c.minutes) || 0;
        const avgSpeed = dist > 0 && mins > 0 ? Math.round((dist / mins) * 60 * 10) / 10 : '';

        rows.push([
          sess.id,
          sess.date,
          'Cardio',
          c.name || (c.id === 'cross_trainer' ? 'Cross Trainer' : 'Treadmill'),
          '',
          'Cardio',
          'cardio',
          '',
          '',
          '',
          '',
          c.calories !== '' && c.calories !== undefined ? c.calories : '',
          c.minutes !== '' && c.minutes !== undefined ? c.minutes : '',
          c.distance !== '' && c.distance !== undefined ? c.distance : '',
          avgSpeed,
          c.incline !== '' && c.incline !== undefined ? c.incline : '',
          c.resistance !== '' && c.resistance !== undefined ? c.resistance : '',
          '',
        ]);
      });

      // Dedicated Daily Note row (no extra Mood/Notes columns needed!)
      if (sess.note && String(sess.note).trim()) {
        rows.push([
          sess.id,
          sess.date,
          'Note',
          'Daily Note',
          '',
          'Note',
          'note',
          '',
          '',
          '',
          String(sess.note).trim(),
          '', '', '', '', '', '', '',
        ]);
      }
    });

    sh.clearContents();
    sh.getRange(1, 1, rows.length, LOGS_HEADERS.length).setValues(rows);
    if (rows.length > 1) {
      sh.getRange(2, 2, rows.length - 1, 1).setNumberFormat('@');
      sh.getRange(2, 11, rows.length - 1, 1).setNumberFormat('@');
    }
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, LOGS_HEADERS.length).setFontWeight('bold');

    if (payload.defaults && typeof payload.defaults === 'object') {
      writeDefaultsSheet(payload.defaults);
    }
    if (Array.isArray(payload.bodyLogs)) {
      writeBodySheet(payload.bodyLogs);
    }
    if (Array.isArray(payload.customExercises)) {
      saveCustomExercises(payload.customExercises);
    }
    if (payload.profile && typeof payload.profile === 'object') {
      saveProfile(payload.profile);
    }

    return jsonOut({ ok: true, rowCount: rows.length - 1 });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function readDefaultsSheet() {
  const result = { cardio: {}, exercises: {} };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(DEFAULTS_SHEET_NAME);
  if (!sh) return result;

  const data = sh.getDataRange().getValues();
  if (data.length <= 1) return result;

  const idx = {};
  data[0].forEach((h, i) => (idx[h] = i));

  for (let r = 1; r < data.length; r++) {
    const row = data[r];
    const cat = String(row[idx['Category']] || '');
    const key = String(row[idx['Key']] || '');
    if (!key) continue;

    if (cat === 'Cardio') {
      if (key === 'walk') {
        result.cardio[key] = { steps: row[idx['DefaultReps']] !== '' ? Number(row[idx['DefaultReps']]) : 6000 };
      } else {
        result.cardio[key] = {
          calories: row[idx['Calories']] !== '' ? Number(row[idx['Calories']]) : '',
          minutes: row[idx['Minutes']] !== '' ? Number(row[idx['Minutes']]) : '',
          distance: row[idx['Distance_km']] !== '' ? Number(row[idx['Distance_km']]) : '',
          incline: row[idx['Incline']] !== '' ? Number(row[idx['Incline']]) : '',
          resistance: row[idx['Resistance']] !== '' ? Number(row[idx['Resistance']]) : '',
        };
      }
    } else if (cat === 'Strength') {
      result.exercises[key] = {
        sets: Number(row[idx['DefaultSets']]) || 3,
        reps: Number(row[idx['DefaultReps']]) || 10,
        weightKg: row[idx['DefaultWeight_kg']] !== '' ? Number(row[idx['DefaultWeight_kg']]) : 0,
        unit: String(row[idx['DefaultUnit']] || 'kg'),
      };
    }
  }
  return result;
}

function writeDefaultsSheet(defaults) {
  const sh = getOrCreateSheet(DEFAULTS_SHEET_NAME, DEFAULTS_HEADERS);
  const rows = [DEFAULTS_HEADERS];

  const cardio = defaults.cardio || {};
  Object.keys(cardio).forEach((key) => {
    const c = cardio[key] || {};
    if (key === 'walk') {
      rows.push(['Cardio', 'walk', '', c.steps || 6000, '', '', '', '', '', '', '']);
      return;
    }
    rows.push([
      'Cardio',
      key,
      '', '', '', '',
      c.calories !== '' && c.calories !== undefined ? c.calories : '',
      c.minutes !== '' && c.minutes !== undefined ? c.minutes : '',
      c.distance !== '' && c.distance !== undefined ? c.distance : '',
      c.incline !== '' && c.incline !== undefined ? c.incline : '',
      c.resistance !== '' && c.resistance !== undefined ? c.resistance : '',
    ]);
  });

  const exercises = defaults.exercises || {};
  Object.keys(exercises).forEach((name) => {
    const e = exercises[name] || {};
    rows.push([
      'Strength',
      name,
      e.sets || 3,
      e.reps || 10,
      e.weightKg !== undefined ? e.weightKg : 0,
      e.unit || 'kg',
      '', '', '', '', '',
    ]);
  });

  sh.clearContents();
  sh.getRange(1, 1, rows.length, DEFAULTS_HEADERS.length).setValues(rows);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, DEFAULTS_HEADERS.length).setFontWeight('bold');
}

function readBodySheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(BODY_SHEET_NAME);
  if (!sh) return [];
  const data = sh.getDataRange().getValues();
  if (data.length <= 1) return [];
  const tz = ss.getSpreadsheetTimeZone();
  const header = data[0].map((h) => String(h || '').trim());
  const isNewSchema = header.indexOf('MuscleMass_kg') !== -1;
  const list = [];
  for (let r = 1; r < data.length; r++) {
    const rawDate = data[r][0];
    const wt = Number(data[r][1]);
    if (!rawDate || !wt) continue;
    const dStr = rawDate instanceof Date ? Utilities.formatDate(rawDate, tz, 'yyyy-MM-dd') : String(rawDate).slice(0, 10);
    if (isNewSchema) {
      const mm = data[r][2] !== '' && data[r][2] !== null ? Number(data[r][2]) : null;
      const fm = data[r][3] !== '' && data[r][3] !== null ? Number(data[r][3]) : null;
      const bf = data[r][4] !== '' && data[r][4] !== null ? Number(data[r][4]) : null;
      const bmi = data[r][5] !== '' && data[r][5] !== null ? Number(data[r][5]) : null;
      list.push({ date: dStr, weightKg: wt, muscleMassKg: mm, fatMassKg: fm, bodyFatPct: bf, bmi: bmi });
    } else {
      list.push({ date: dStr, weightKg: wt, muscleMassKg: null, fatMassKg: null, bodyFatPct: null, bmi: null });
    }
  }
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

function writeBodySheet(bodyLogs) {
  const sh = getOrCreateSheet(BODY_SHEET_NAME, BODY_HEADERS);
  const sorted = bodyLogs.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const rows = [BODY_HEADERS];
  sorted.forEach((b) => {
    rows.push([
      b.date,
      b.weightKg !== null && b.weightKg !== undefined ? Number(b.weightKg) : '',
      b.muscleMassKg !== null && b.muscleMassKg !== undefined ? Number(b.muscleMassKg) : '',
      b.fatMassKg !== null && b.fatMassKg !== undefined ? Number(b.fatMassKg) : '',
      b.bodyFatPct !== null && b.bodyFatPct !== undefined ? Number(b.bodyFatPct) : '',
      b.bmi !== null && b.bmi !== undefined ? Number(b.bmi) : '',
    ]);
  });
  sh.clearContents();
  sh.getRange(1, 1, rows.length, BODY_HEADERS.length).setValues(rows);
  if (rows.length > 1) sh.getRange(2, 1, rows.length - 1, 1).setNumberFormat('@');
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, BODY_HEADERS.length).setFontWeight('bold');
}

function readCustomExercises() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(META_SHEET_NAME);
  if (!sh) return [];
  const val = sh.getRange('A1').getValue();
  if (!val) return [];
  try { return JSON.parse(val); } catch (_) { return []; }
}

function saveCustomExercises(list) {
  const sh = getOrCreateSheet(META_SHEET_NAME, null);
  sh.getRange('A1').setValue(JSON.stringify(list));
  sh.hideSheet();
}

function readProfile() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(META_SHEET_NAME);
  if (!sh) return {};
  const val = sh.getRange('B1').getValue();
  if (!val) return {};
  try { return JSON.parse(val); } catch (_) { return {}; }
}

function saveProfile(obj) {
  const sh = getOrCreateSheet(META_SHEET_NAME, null);
  sh.getRange('B1').setValue(JSON.stringify(obj));
  sh.hideSheet();
}
