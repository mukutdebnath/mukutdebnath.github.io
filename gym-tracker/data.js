// GymLog — Streamlined 3-Category Exercise & Cardio Catalog
window.GymConfig = (() => {
  // Dashboard Cards split into 2 tabs: Muscle (6) & Warmup & Core (6) — 3 rows × 2 cols each (single calm navy accent)
  const NAVY = 'var(--chart-color, #1e3a5f)';
  const DASHBOARD_CARDS = [
    // Tab 1: Muscle (exact order: Biceps & Triceps, Chest & Legs, Back & Shoulders)
    { id: 'Biceps', label: 'Biceps', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    { id: 'Triceps', label: 'Triceps', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    { id: 'Chest', label: 'Chest', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    { id: 'Legs', label: 'Legs', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    { id: 'Back', label: 'Back', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    { id: 'Shoulders', label: 'Shoulders', tab: 'muscle', color: NAVY, mode: 'muscle_vol' },
    // Tab 2: Cardio & BW (exact order: Cardio & Plank, Push-ups & Pull-ups, Squats & Core)
    { id: 'Cardio', label: 'Cardio', tab: 'warmup', color: NAVY, mode: 'cardio_kcal' },
    { id: 'Plank', label: 'Plank', tab: 'warmup', color: NAVY, mode: 'ex_secs', exerciseName: 'Plank' },
    { id: 'Push-ups', label: 'Push-ups', tab: 'warmup', color: NAVY, mode: 'ex_reps', exerciseName: 'Push-ups' },
    { id: 'Pull-ups', label: 'Pull-ups', tab: 'warmup', color: NAVY, mode: 'ex_pullup_vol', exerciseName: 'Pull-ups' },
    { id: 'Squats', label: 'Squats', tab: 'warmup', color: NAVY, mode: 'ex_reps', exerciseName: 'Squats' },
    { id: 'Core', label: 'Core', tab: 'warmup', color: NAVY, mode: 'core_reps' },
  ];

  const MUSCLE_GROUPS = DASHBOARD_CARDS.filter((c) => c.tab === 'muscle');
  const MUSCLE_COLORS = Object.fromEntries(DASHBOARD_CARDS.map((m) => [m.id, m.color]));

  // Default Weekly Schedule (0 = Sun .. 6 = Sat) — synced via _AppSync!B1 profile
  const DEFAULT_WEEKLY_SCHEDULE = {
    0: [],
    1: ['Back', 'Biceps'],
    2: ['Legs'],
    3: ['Chest', 'Triceps'],
    4: ['Shoulders'],
    5: ['Cardio', 'Core'],
    6: ['Core'],
  };

  const LOG_CHIP_ORDER = ['Chest', 'Triceps', 'Back', 'Biceps', 'Legs', 'Shoulders', 'Core', 'Cardio'];

  // 1. WARMUP (kept for History filter compatibility)
  const WARMUP_EXERCISES = [
    { name: 'Push-ups', category: 'warmup', muscle: 'Chest', kind: 'bodyweight', defaultReps: 15, formNotes: ['Body straight like a plank (no sagging hips)', 'Elbows angled ~45° back, chest close to floor'] },
    { name: 'Pull-ups', category: 'warmup', muscle: 'Back', kind: 'assisted', defaultReps: 8, defaultWeightKg: 24.9, defaultUnit: 'lbs', formNotes: ['Pull shoulders down away from ears first', 'Pull chest to bar, lower smoothly with control'] },
    { name: 'Squats', category: 'warmup', muscle: 'Legs', kind: 'bodyweight', defaultReps: 20, formNotes: ['Chest tall, knees track over toes', 'Controlled depth, no bouncing at bottom'] },
  ];

  // 2. WEIGHT TRAINING (combined exercises + optional 1-tap variation pills)
  const WEIGHT_EXERCISES = [
    // Chest & Triceps
    { name: 'Chest Press', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 10, defaultWeightKg: 20, variations: ['Machine', 'Dumbbell', 'Barbell'], formNotes: ['Shoulder blades pinched back into pad', 'Smooth press, stop just short of locking elbows'] },
    { name: 'Incline Bench Press', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 10, defaultWeightKg: 20, variations: ['Barbell', 'Dumbbell', 'Machine'], formNotes: ['Bench ~30° (not too steep)', 'Lower to upper chest, elbows ~45° arrow shape'] },
    { name: 'Pec Fly', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 12, defaultWeightKg: 20, variations: ['Machine', 'Cable', 'Dumbbell'], formNotes: ['Slight fixed elbow bend — hug a big tree', 'Squeeze 1s in center, slow open back'] },
    { name: 'Triceps Pushdown', category: 'weight', muscle: 'Triceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, variations: ['Cable', 'Rope', 'Bar'], formNotes: ['Elbows glued to sides (no drifting forward)', 'Push down & squeeze 1s, return to ~90°'] },
    { name: 'Triceps Overhead Extension', category: 'weight', muscle: 'Triceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 10, variations: ['Dumbbell', 'Cable'], singleWeight: true, formNotes: ['Upper arms vertical next to ears, elbows in', 'Lower slowly behind head, move only forearms'] },

    // Back & Biceps
    { name: 'Seated Row', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 10, defaultWeightKg: 30, variations: ['Cable', 'Machine'], formNotes: ['Chest tall, shoulders down (no shrugging)', 'Squeeze shoulder blades 1s, avoid rounding back'] },
    { name: 'Dumbbell Rows', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 10, defaultWeightKg: 10, formNotes: ['Flat back braced on bench, pull elbow to hip', 'Pause 1s at top, slow controlled lower (×2 for both sides)'] },
    { name: 'Pulldown', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 10, defaultWeightKg: 30, variations: ['Wide Grip', 'Close Grip', 'Cable'], formNotes: ['Pull elbows down toward ribs/hips', 'Lean back ~10–15°, touch upper chest, 2s up'] },
    { name: 'Biceps Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 7.5, variations: ['Dumbbell', 'Cable', 'Machine'], formNotes: ['Palms UP (supinated) — peaks & length', 'Elbows pinned to sides, squeeze 1s, 2s down'] },
    { name: 'Hammer Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'], formNotes: ['Palms face each other (neutral) — do not twist', 'Thumbs up; builds brachialis & arm thickness'] },
    { name: 'Preacher Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 10, defaultWeightKg: 10, variations: ['EZ Bar', 'Machine', 'Dumbbell'], formNotes: ['Armpits snug on pad, elbows stay planted', 'Lower to ~90% straight (never snap bottom)'] },

    // Legs & Shoulders
    { name: 'Leg Press', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 10, defaultWeightKg: 32, formNotes: ['Feet shoulder-width, flat on sled', 'Lower with control; never lock knees at top'] },
    { name: 'Dumbbell Squats', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, singleWeight: true, formNotes: ['Hold 1 DB tight to chest, toes out ~15–20°', 'Sit hips back & down, knees over toes'] },
    { name: 'Leg Curl', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 25, formNotes: ['Keep hips pressed flat into pad', 'Squeeze hamstrings 1s, 2–3s slow return'] },
    { name: 'Leg Extension', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 25, formNotes: ['Pad just above ankles, back flat on seat', 'Pause 1s at full extension, lower slowly'] },
    { name: 'Calf Raise', category: 'weight', muscle: 'Legs', kind: 'bodyweight', defaultReps: 12, variations: ['Standing', 'Machine', 'Dumbbell'], formNotes: ['Full stretch down, press high onto big toes', 'Pause 1s at top, slow controlled lower'] },
    { name: 'Shoulder Press', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 10, defaultWeightKg: 10, variations: ['Dumbbell', 'Machine', 'Barbell'], formNotes: ['Ribs down (no lower-back arching)', 'Press smoothly, lower to ear/chin level'] },
    { name: 'Front Raise', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'], formNotes: ['Stand tall — zero hip swing', 'Raise to eye height, lower 2–3s slowly'] },
    { name: 'Lateral Raise', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'], formNotes: ['Slight forward lean, raise slightly in front', 'Lead with elbows to shoulder height'] },
    { name: 'Rear Delt Fly', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, variations: ['Machine', 'Dumbbell', 'Cable'], formNotes: ['Soft elbow bend, open arms like wings', 'Stop in line with back — zero swinging'] },
    { name: 'Shrugs', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 15, defaultWeightKg: 15, variations: ['Dumbbell', 'Barbell'], formNotes: ['Pull straight up to ears (no rolling circles)', 'Hold 1–2s at top, lower completely'] },
  ];

  // 3. CORE (Saturday home routine — zero equipment)
  const CORE_EXERCISES = [
    { name: 'Crunches', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8, formNotes: ['Hands across chest, eyes fixed on ceiling', 'Lift blades 2–3 in, exhale 1s, 2–3s down'] },
    { name: 'Bicycle Crunch', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8, formNotes: ['Right elbow to left knee & alternate slowly', 'Pause 1s per side; keep neck relaxed, no rushing'] },
    { name: 'Reverse Crunch', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8, formNotes: ['Curl tailbone 2–3 in off floor using abs', '3s slow lower — zero kicking or momentum'] },
    { name: 'Leg Raises', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 6, formNotes: ['Lower back glued flat — use bent knees if arching', 'Exhale while lowering; stop before back lifts'] },
    { name: 'Seated Knee Tucks', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 10, formNotes: ['Hands by hips for balance, chest tall', 'Tuck knees to chest, extend smoothly with control'] },
    { name: 'Heel Touches', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 10, formNotes: ['Slide fingers side-to-side to heels', 'Exhale every tap, keep neck relaxed'] },
    { name: 'Plank', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 45, isTimed: true, formNotes: ['Elbows under shoulders, tuck tailbone slightly', 'Stop right before hips/belly start sagging'] },
    { name: 'Side Plank', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 30, isTimed: true, formNotes: ['Elbow under shoulder, drive top hip high', 'Keep chest open facing forward'] },
    { name: 'Glute Bridge', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8, formNotes: ['Push through heels, knees in line with toes', 'Optional towel squeeze; hold glutes 1s at top'] },
  ];

  // 4. CARDIO
  const CARDIO_MACHINES = [
    {
      id: 'treadmill',
      name: 'Treadmill',
      hasIncline: true,
      hasResistance: false,
      defaults: { calories: 150, minutes: 15, distance: '', incline: '' },
    },
    {
      id: 'cross_trainer',
      name: 'Cross Trainer',
      hasIncline: true,
      hasResistance: true,
      defaults: { calories: 150, minutes: 15, distance: '', incline: '', resistance: '' },
    },
  ];

  const ALL_STRENGTH = [...WARMUP_EXERCISES, ...WEIGHT_EXERCISES, ...CORE_EXERCISES];

  return {
    DASHBOARD_CARDS,
    MUSCLE_GROUPS,
    MUSCLE_COLORS,
    DEFAULT_WEEKLY_SCHEDULE,
    LOG_CHIP_ORDER,
    WARMUP_EXERCISES,
    WEIGHT_EXERCISES,
    CORE_EXERCISES,
    ALL_STRENGTH,
    CARDIO_MACHINES,
  };
})();
