const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function setVolume(set) {
  if (!set?.done) return 0;
  if (set.type === "warmup") return 0;
  return num(set.weight) * num(set.reps);
}

export function workoutVolume(exercises = []) {
  return exercises.reduce(
    (total, ex) => total + (ex.sets || []).reduce((sum, s) => sum + setVolume(s), 0),
    0,
  );
}

export function workoutSetCount(exercises = []) {
  return exercises.reduce(
    (total, ex) =>
      total + (ex.sets || []).filter((s) => s.done && s.type !== "warmup" && num(s.reps) > 0).length,
    0,
  );
}

export function estimatedOneRepMax(weight, reps) {
  const w = num(weight);
  const r = num(reps);
  if (!w || !r) return 0;
  if (r <= 1) return w;
  return Math.round(w * (1 + r / 30));
}

export const roundToStep = (value, step = 2.5) =>
  Math.round(num(value) / step) * step;

/** Deterministic warm-up ramp: 40% / 60% / 80% of the working weight. */
export function warmupRamp(workingWeight) {
  const w = num(workingWeight);
  if (!w) return [];
  return [
    { pct: 40, weight: roundToStep(w * 0.4), reps: 8 },
    { pct: 60, weight: roundToStep(w * 0.6), reps: 5 },
    { pct: 80, weight: roundToStep(w * 0.8), reps: 3 },
  ];
}

export function muscleVolume(workouts = []) {
  const map = new Map();
  workouts.forEach((w) => {
    (w.exercises || []).forEach((ex) => {
      const group = ex.muscle_group || "Other";
      const vol = (ex.sets || []).reduce((sum, s) => sum + setVolume(s), 0);
      const entry = map.get(group) || { group, volume: 0, sets: 0 };
      entry.volume += vol;
      entry.sets += (ex.sets || []).filter((s) => s.done && s.type !== "warmup").length;
      map.set(group, entry);
    });
  });
  return [...map.values()].sort((a, b) => b.volume - a.volume);
}

export function computeStreak(workouts = [], today) {
  const dates = new Set(workouts.map((w) => w.performed_on).filter(Boolean));
  if (dates.size === 0) return 0;
  let cursor = today;
  if (!dates.has(cursor)) {
    const [y, m, d] = today.split("-").map(Number);
    const yesterday = new Date(y, m - 1, d - 1);
    cursor = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(
      yesterday.getDate(),
    ).padStart(2, "0")}`;
    if (!dates.has(cursor)) return 0;
  }
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    const [y, m, d] = cursor.split("-").map(Number);
    const prev = new Date(y, m - 1, d - 1);
    cursor = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}-${String(
      prev.getDate(),
    ).padStart(2, "0")}`;
  }
  return streak;
}

export const SET_TYPES = [
  { key: "normal", label: "Normal", short: "N" },
  { key: "warmup", label: "Warm-up", short: "W" },
  { key: "drop", label: "Drop set", short: "D" },
  { key: "failure", label: "Failure", short: "F" },
  { key: "backoff", label: "Back-off", short: "B" },
];