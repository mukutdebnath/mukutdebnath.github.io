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
    // Tab 2: Warmup & Core (exact order: Treadmill & X-Trainer, Push-ups & Pull-ups, Squats & Core)
    { id: 'Treadmill', label: 'Treadmill', tab: 'warmup', color: NAVY, mode: 'cardio_kcal', machineId: 'treadmill' },
    { id: 'Cross Trainer', label: 'X-Trainer', tab: 'warmup', color: NAVY, mode: 'cardio_kcal', machineId: 'cross_trainer' },
    { id: 'Push-ups', label: 'Push-ups', tab: 'warmup', color: NAVY, mode: 'ex_reps', exerciseName: 'Push-ups' },
    { id: 'Pull-ups', label: 'Pull-ups', tab: 'warmup', color: NAVY, mode: 'ex_pullup_vol', exerciseName: 'Pull-ups' },
    { id: 'Squats', label: 'Squats', tab: 'warmup', color: NAVY, mode: 'ex_reps', exerciseName: 'Squats' },
    { id: 'Core', label: 'Core', tab: 'warmup', color: NAVY, mode: 'muscle_sets' },
  ];

  const MUSCLE_GROUPS = DASHBOARD_CARDS.filter((c) => c.tab === 'muscle');
  const MUSCLE_COLORS = Object.fromEntries(DASHBOARD_CARDS.map((m) => [m.id, m.color]));

  // 1. WARMUP
  const WARMUP_EXERCISES = [
    { name: 'Push-ups', category: 'warmup', muscle: 'Chest', kind: 'bodyweight', defaultReps: 15 },
    { name: 'Pull-ups', category: 'warmup', muscle: 'Back', kind: 'assisted', defaultReps: 8, defaultWeightKg: 24.9, defaultUnit: 'lbs' },
    { name: 'Squats', category: 'warmup', muscle: 'Legs', kind: 'bodyweight', defaultReps: 20 },
  ];

  // 2. WEIGHT TRAINING (combined exercises + optional 1-tap variation pills)
  const WEIGHT_EXERCISES = [
    // Chest & Triceps
    { name: 'Chest Press', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 10, defaultWeightKg: 20, variations: ['Machine', 'Dumbbell', 'Barbell'] },
    { name: 'Incline Bench Press', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 10, defaultWeightKg: 20, variations: ['Barbell', 'Dumbbell', 'Machine'] },
    { name: 'Pec Fly', category: 'weight', muscle: 'Chest', kind: 'weighted', defaultReps: 12, defaultWeightKg: 20, variations: ['Machine', 'Cable', 'Dumbbell'] },
    { name: 'Triceps Pushdown', category: 'weight', muscle: 'Triceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, variations: ['Cable', 'Rope', 'Bar'] },
    { name: 'Triceps Overhead Extension', category: 'weight', muscle: 'Triceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 10, variations: ['Dumbbell', 'Cable'], singleWeight: true },

    // Back & Biceps
    { name: 'Seated Row', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 10, defaultWeightKg: 30, variations: ['Cable', 'Machine'] },
    { name: 'Pulldown', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 10, defaultWeightKg: 30, variations: ['Wide Grip', 'Close Grip'] },
    { name: 'Rear Delt Fly', category: 'weight', muscle: 'Back', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, variations: ['Machine', 'Dumbbell', 'Cable'] },
    { name: 'Biceps Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 7.5, variations: ['Dumbbell', 'Cable', 'Machine'] },
    { name: 'Hammer Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'] },
    { name: 'Preacher Curl', category: 'weight', muscle: 'Biceps', kind: 'weighted', defaultReps: 10, defaultWeightKg: 10, variations: ['EZ Bar', 'Machine', 'Dumbbell'] },

    // Legs & Shoulders
    { name: 'Dumbbell Squats', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 15, singleWeight: true },
    { name: 'Leg Curl', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 25 },
    { name: 'Leg Extension', category: 'weight', muscle: 'Legs', kind: 'weighted', defaultReps: 12, defaultWeightKg: 25 },
    { name: 'Shoulder Press', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 10, defaultWeightKg: 10, variations: ['Dumbbell', 'Machine', 'Barbell'] },
    { name: 'Front Raise', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'] },
    { name: 'Lateral Raise', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 12, defaultWeightKg: 5, variations: ['Dumbbell', 'Cable'] },
    { name: 'Shrugs', category: 'weight', muscle: 'Shoulders', kind: 'weighted', defaultReps: 15, defaultWeightKg: 15, variations: ['Dumbbell', 'Barbell'] },
  ];

  // 3. CORE (Saturday home routine — zero equipment)
  const CORE_EXERCISES = [
    { name: 'Crunches', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8 },
    { name: 'Leg Raises', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 6 },
    { name: 'Plank', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 45, isTimed: true },
    { name: 'Glute Bridge', category: 'core', muscle: 'Core', kind: 'bodyweight', defaultReps: 8 },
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
    WARMUP_EXERCISES,
    WEIGHT_EXERCISES,
    CORE_EXERCISES,
    ALL_STRENGTH,
    CARDIO_MACHINES,
  };
})();
