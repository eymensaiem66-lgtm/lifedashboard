/**
 * Maps logged training onto the anatomy model from react-body-highlighter.
 * A muscle's heat comes from the volume (kg) logged against it: primary
 * movers take the full load of a set, assisting muscles a share of it.
 */

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const SECONDARY_SHARE = 0.35;
/** Bodyweight sets move your own mass, so they count instead of landing at zero. */
const BODYWEIGHT_KG = 70;
/** In a co-primary lift the prime mover listed first carries most of the load. */
const PRIMARY_SHARE = 0.68;

export const BODY_KEYS = [
  "chest",
  "upper-back",
  "lower-back",
  "trapezius",
  "front-deltoids",
  "back-deltoids",
  "biceps",
  "triceps",
  "forearm",
  "abs",
  "obliques",
  "quadriceps",
  "hamstring",
  "gluteal",
  "abductors",
  "adductor",
  "calves",
];

export const MUSCLE_LABELS = {
  chest: "Chest",
  "upper-back": "Lats & mid-back",
  "lower-back": "Lower back",
  trapezius: "Traps",
  "front-deltoids": "Front delts",
  "back-deltoids": "Rear delts",
  biceps: "Biceps",
  triceps: "Triceps",
  forearm: "Forearms",
  abs: "Abs",
  obliques: "Obliques",
  quadriceps: "Quads",
  hamstring: "Hamstrings",
  gluteal: "Glutes",
  abductors: "Abductors",
  adductor: "Adductors",
  calves: "Calves",
};

/** Fallback when an exercise name says nothing useful: use its stored group. */
const GROUP_TARGETS = {
  Chest: { primary: ["chest"], secondary: ["triceps", "front-deltoids"] },
  Back: { primary: ["upper-back"], secondary: ["biceps", "back-deltoids", "lower-back"] },
  Shoulders: { primary: ["front-deltoids", "back-deltoids"], secondary: ["trapezius"] },
  Biceps: { primary: ["biceps"], secondary: ["forearm"] },
  Triceps: { primary: ["triceps"], secondary: ["chest"] },
  Quads: { primary: ["quadriceps"], secondary: ["gluteal", "adductor"] },
  Hamstrings: { primary: ["hamstring"], secondary: ["gluteal", "lower-back"] },
  Glutes: { primary: ["gluteal"], secondary: ["hamstring", "abductors"] },
  Calves: { primary: ["calves"], secondary: [] },
  Core: { primary: ["abs", "obliques"], secondary: ["lower-back"] },
  Forearms: { primary: ["forearm"], secondary: ["biceps"] },
  "Full body": {
    primary: ["quadriceps", "gluteal", "upper-back", "chest", "front-deltoids", "abs"],
    secondary: ["hamstring", "triceps", "biceps"],
  },
};

/**
 * Movement patterns, most specific first. Judging by the movement — not only the
 * stored category — is what keeps a Romanian deadlift off the quadriceps and a
 * reverse fly off the lats.
 */
const PATTERNS = [
  { test: /calf|calves|soleus|tibialis/i, primary: ["calves"], secondary: [] },
  { test: /leg ?curl|nordic|hamstring curl/i, primary: ["hamstring"], secondary: ["calves"] },
  { test: /leg ?extension|sissy squat/i, primary: ["quadriceps"], secondary: [] },
  {
    test: /hip thrust|glute|bridge|abduction|abductor|frog pump/i,
    primary: ["gluteal", "abductors"],
    secondary: ["hamstring"],
  },
  { test: /adduction|adductor|copenhagen/i, primary: ["adductor"], secondary: ["quadriceps"] },
  {
    test: /squat|leg ?press|hack|belt squat|lunge|split squat|step.?up|pistol/i,
    primary: ["quadriceps", "gluteal"],
    secondary: ["adductor", "hamstring", "lower-back"],
  },
  {
    test: /deadlift|\brdl\b|romanian|good ?morning|hyperextension|back extension|rack pull|hip hinge/i,
    primary: ["hamstring", "gluteal", "lower-back"],
    secondary: ["upper-back", "trapezius", "forearm"],
  },
  { test: /upright row/i, primary: ["front-deltoids", "trapezius"], secondary: ["biceps"] },
  {
    test: /pulldown|pull.?down|pull.?up|chin.?up|row|straight.?arm|lat prayer|muscle.?up/i,
    primary: ["upper-back"],
    secondary: ["biceps", "back-deltoids", "lower-back", "forearm"],
  },
  { test: /shrug/i, primary: ["trapezius"], secondary: ["upper-back", "forearm"] },
  {
    test: /rear delt|reverse fly|reverse pec|face ?pull|prone y|scapular/i,
    primary: ["back-deltoids"],
    secondary: ["trapezius", "upper-back"],
  },
  { test: /lateral raise|side raise|lu raise/i, primary: ["front-deltoids"], secondary: ["trapezius"] },
  { test: /front raise|plate raise/i, primary: ["front-deltoids"], secondary: [] },
  {
    test: /overhead press|\bohp\b|shoulder press|military|arnold|push press|landmine press|z press/i,
    primary: ["front-deltoids"],
    secondary: ["triceps", "upper-back"],
  },
  {
    test: /bench|chest press|push.?up|press.?up|\bfly\b|pec deck|\bpec\b|dip/i,
    primary: ["chest"],
    secondary: ["triceps", "front-deltoids"],
  },
  {
    test: /tricep|skull|pushdown|push.?down|overhead extension|kickback|close.?grip|jm press/i,
    primary: ["triceps"],
    secondary: ["chest"],
  },
  { test: /wrist|forearm|grip|dead ?hang/i, primary: ["forearm"], secondary: [] },
  {
    test: /plank|crunch|sit.?up|ab ?wheel|leg raise|knee raise|hollow|oblique|russian twist|woodchop|pallof|dead bug|toes to bar|side bend/i,
    primary: ["abs", "obliques"],
    secondary: ["lower-back"],
  },
  { test: /curl|preacher|spider/i, primary: ["biceps"], secondary: ["forearm"] },
  {
    test: /clean|snatch|\bjerk\b|thruster|burpee|swing|carry|sled|farmer/i,
    primary: ["quadriceps", "gluteal", "upper-back", "front-deltoids"],
    secondary: ["hamstring", "trapezius", "abs", "forearm"],
  },
];

export function targetsFor(exercise) {
  const name = exercise?.name || "";
  const match = PATTERNS.find((pattern) => pattern.test.test(name));
  if (match) return { primary: match.primary, secondary: match.secondary };
  return GROUP_TARGETS[exercise?.muscle_group] || { primary: ["chest", "upper-back"], secondary: [] };
}

/** Warm-ups and unfinished sets never count toward load. */
const counts = (set) => set && set.done !== false && set.type !== "warmup" && num(set.reps) > 0;

const setLoad = (set) => num(set.reps) * (num(set.weight) > 0 ? num(set.weight) : BODYWEIGHT_KG);

function addLoad(loads, keys, share) {
  keys.forEach((key) => {
    loads[key] = (loads[key] || 0) + share;
  });
}

/**
 * A single workout's load per muscle.
 * Backfilled sessions only store total volume plus their groups, so those are
 * spread across the groups that were ticked.
 */
export function workoutLoad(workout) {
  const loads = {};
  const exercises = workout?.exercises || [];

  if (exercises.length === 0) {
    const groups = workout?.muscle_groups || [];
    const total = num(workout?.total_volume) || num(workout?.total_sets) * BODYWEIGHT_KG;
    if (groups.length === 0 || total <= 0) return loads;
    const share = total / groups.length;
    groups.forEach((group) => {
      const { primary, secondary } = GROUP_TARGETS[group] || { primary: [], secondary: [] };
      addLoad(loads, primary, primary.length ? share / primary.length : 0);
      addLoad(loads, secondary, secondary.length ? (share * SECONDARY_SHARE) / secondary.length : 0);
    });
    return loads;
  }

  exercises.forEach((exercise) => {
    const total = (exercise.sets || []).filter(counts).reduce((sum, set) => sum + setLoad(set), 0);
    if (total <= 0) return;
    const { primary, secondary } = targetsFor(exercise);
    if (primary.length <= 3) {
      const rest = (1 - PRIMARY_SHARE) / (primary.length - 1);
      primary.forEach((key, index) =>
        addLoad(loads, [key], total * (primary.length === 1 ? 1 : index === 0 ? PRIMARY_SHARE : rest)),
      );
    } else {
      addLoad(loads, primary, total / primary.length);
    }
    addLoad(loads, secondary, secondary.length ? (total * SECONDARY_SHARE) / secondary.length : 0);
  });

  return loads;
}

export function sumLoads(workouts = []) {
  return workouts.reduce((totals, workout) => {
    const loads = workoutLoad(workout);
    Object.entries(loads).forEach(([key, value]) => {
      totals[key] = (totals[key] || 0) + value;
    });
    return totals;
  }, {});
}

export const roundLoad = (value) => Math.round(num(value));

/** Five steps of heat, relative to the hardest-worked muscle in the set. */
export function heatLevels(loads = {}) {
  const values = Object.values(loads).map(num);
  const max = values.length ? Math.max(...values) : 0;
  const levels = {};
  if (max <= 0) return levels;
  Object.entries(loads).forEach(([key, value]) => {
    const ratio = num(value) / max;
    if (ratio <= 0.02) return;
    levels[key] = ratio >= 0.78 ? 5 : ratio >= 0.55 ? 4 : ratio >= 0.33 ? 3 : ratio >= 0.15 ? 2 : 1;
  });
  return levels;
}

export function topMuscles(loads = {}, count = 4) {
  const total = Object.values(loads).reduce((sum, value) => sum + num(value), 0);
  const rounded = Math.round(total);
  return BODY_KEYS.filter((key) => num(loads[key]) > 0)
    .map((key) => ({
      key,
      label: MUSCLE_LABELS[key],
      load: roundLoad(loads[key]),
      share: rounded > 0 ? Math.round((num(loads[key]) / total) * 100) : 0,
    }))
    .sort((a, b) => b.load - a.load)
    .slice(0, count);
}

/** The shape react-body-highlighter expects: one entry per muscle, frequency = heat. */
export function heatmapData(levels = {}) {
  return Object.entries(levels).map(([key, level]) => ({
    name: MUSCLE_LABELS[key] || key,
    muscles: [key],
    frequency: level,
  }));
}

export const HEAT_COLORS = {
  dark: ["#0f3f3a", "#0f766e", "#14b8a6", "#2dd4bf", "#8af3e2"],
  light: ["#ccfbf1", "#99f6e4", "#5eead4", "#2dd4bf", "#0d9488"],
};

export const BODY_COLOR = { dark: "#2c3134", light: "#e3e9e7" };

export const formatLoad = (value) => `${roundLoad(value).toLocaleString("en-US")} kg`;