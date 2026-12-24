import { addDaysISO, startOfWeekISO, todayISO } from "./dates.js";
import { estimatedOneRepMax, muscleVolume, roundToStep } from "./workout-math.js";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

const dayDiff = (a, b) => {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
};

export const workingSets = (sets = []) =>
  (sets || []).filter((s) => s.done !== false && s.type !== "warmup" && num(s.reps) > 0);

/** Every session that contains `exerciseName`, newest first. */
export function exerciseSessions(workouts = [], exerciseName) {
  const rows = [];
  workouts.forEach((w) => {
    const entry = (w.exercises || []).find((ex) => ex.name === exerciseName);
    if (!entry) return;
    const sets = workingSets(entry.sets);
    if (!sets.length) return;
    const e1rm = sets.reduce((best, s) => Math.max(best, estimatedOneRepMax(s.weight, s.reps)), 0);
    const topWeight = sets.reduce((max, s) => Math.max(max, num(s.weight)), 0);
    rows.push({
      workoutId: w.id,
      date: w.performed_on,
      muscle_group: entry.muscle_group,
      sets,
      e1rm: Math.round(e1rm),
      topWeight,
      volume: sets.reduce((sum, s) => sum + num(s.weight) * num(s.reps), 0),
    });
  });
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Deterministic next-session target. Reads the last session's working sets and
 * either adds load, repeats it, or asks for one more rep — with a plain reason.
 */
export function nextSessionSuggestion(lastSets, muscleGroup = "") {
  const sets = workingSets(lastSets);
  if (!sets.length) return null;
  const topWeight = sets.reduce((max, s) => Math.max(max, num(s.weight)), 0);
  if (!topWeight) return null;

  const atTop = sets.filter((s) => num(s.weight) === topWeight);
  const minReps = Math.min(...atTop.map((s) => num(s.reps)));
  const bestReps = sets.reduce((max, s) => Math.max(max, num(s.reps)), 0);
  const lowerBody = ["Quads", "Hamstrings", "Glutes", "Calves"].includes(muscleGroup);
  const step = lowerBody && topWeight >= 60 ? 5 : 2.5;

  let weight = topWeight;
  let reps = Math.min(12, Math.max(5, bestReps));
  let reason;

  if (minReps >= 8) {
    weight = roundToStep(topWeight + step, 2.5);
    reps = Math.max(5, Math.min(8, bestReps - 2));
    reason = `Every top set reached ${minReps}+ reps. Add ${step} kg and build the reps back up.`;
  } else if (minReps >= 5) {
    weight = roundToStep(topWeight + step, 2.5);
    reps = Math.max(4, minReps);
    reason = `Top sets reached ${minReps} reps, so a ${step} kg increase keeps the same effort.`;
  } else {
    weight = topWeight;
    reps = Math.min(10, bestReps + 1);
    reason = `Top sets stalled at ${minReps} reps. Repeat ${topWeight} kg and add a rep before adding weight.`;
  }

  return {
    weight,
    reps,
    from: topWeight,
    delta: weight - topWeight,
    sets: sets.length,
    reason,
  };
}

/** Unique exercises ordered by most recently trained. */
export function recentExercises(workouts = [], limit = 4) {
  const map = new Map();
  workouts.forEach((w) => {
    (w.exercises || []).forEach((ex) => {
      if (!ex.name) return;
      const sets = workingSets(ex.sets);
      if (!sets.length) return;
      const current = map.get(ex.name);
      if (!current || (w.performed_on || "") > current.lastDate) {
        map.set(ex.name, {
          name: ex.name,
          muscle_group: ex.muscle_group || "",
          lastDate: w.performed_on,
          sets,
        });
      }
    });
  });
  return [...map.values()]
    .sort((a, b) => (a.lastDate < b.lastDate ? 1 : -1))
    .slice(0, limit);
}

/** Sustained stalls: no estimated-strength or top-weight progress over the recent window. */
export function detectPlateaus(workouts = [], { minSessions = 5, window = 4 } = {}) {
  const names = new Set();
  workouts.forEach((w) => (w.exercises || []).forEach((ex) => ex.name && names.add(ex.name)));
  const out = [];

  names.forEach((name) => {
    const sessions = exerciseSessions(workouts, name);
    if (sessions.length < minSessions) return;

    const recent = sessions.slice(0, window);
    const older = sessions.slice(window);
    if (!older.length) return;
    if (dayDiff(recent[0].date, recent[recent.length - 1].date) < 14) return;

    const recentPeak = Math.max(...recent.map((s) => s.e1rm));
    const olderBest = Math.max(...older.map((s) => s.e1rm));
    const olderTopWeight = Math.max(...older.map((s) => s.topWeight));
    const weightProgress = recent[0].topWeight > olderTopWeight;
    const strengthProgress = recentPeak > olderBest * 1.02;
    if (weightProgress || strengthProgress) return;

    const recentVolume = recent.reduce((sum, s) => sum + s.volume, 0) / recent.length;
    const olderVolume = older.reduce((sum, s) => sum + s.volume, 0) / older.length;

    const adjustments = [];
    if (recentVolume < olderVolume * 0.9) {
      adjustments.push("Take a lighter week at 70% and rebuild");
    } else {
      adjustments.push("Rotate to a close variation for two weeks");
    }
    if (recent[0].sets.length >= 5) {
      adjustments.push("Trim to 3 working sets and add a rep target");
    } else {
      adjustments.push("Add one back-off set after the top set");
    }
    adjustments.push("Change the rep range for three sessions");

    out.push({
      name,
      muscle_group: recent[0].muscle_group || "",
      sessions: sessions.length,
      lastDate: sessions[0].date,
      peak: Math.max(...sessions.map((s) => s.e1rm)),
      recentPeak,
      evidence: recent
        .slice()
        .reverse()
        .map((s) => ({ date: s.date, e1rm: s.e1rm, weight: s.topWeight })),
      adjustments,
      signature: `${name}|${sessions[0].date}|${recent.length}`,
    });
  });

  return out.sort((a, b) => (a.lastDate < b.lastDate ? 1 : -1));
}

/** Weight, estimated-strength and rep records, newest first. */
export function personalRecords(workouts = [], { limit = 200 } = {}) {
  const asc = workouts
    .filter((w) => w.performed_on)
    .slice()
    .sort((a, b) => (a.performed_on < b.performed_on ? -1 : 1));
  const best = new Map();
  const events = [];

  asc.forEach((w) => {
    (w.exercises || []).forEach((ex) => {
      const sets = workingSets(ex.sets);
      if (!sets.length || !ex.name) return;

      const state = best.get(ex.name) || { weight: 0, e1rm: 0, repsAt: new Map() };
      let topWeight = 0;
      let topWeightSet = null;
      let topE1rm = 0;
      let topE1rmSet = null;
      const repsAt = new Map();

      sets.forEach((s) => {
        const weight = num(s.weight);
        const reps = num(s.reps);
        if (!reps) return;
        const e1rm = Math.round(estimatedOneRepMax(weight, reps));
        if (weight > topWeight) {
          topWeight = weight;
          topWeightSet = { weight, reps, e1rm };
        }
        if (e1rm > topE1rm) {
          topE1rm = e1rm;
          topE1rmSet = { weight, reps, e1rm };
        }
        repsAt.set(weight, Math.max(repsAt.get(weight) || 0, reps));
      });

      const base = {
        exercise: ex.name,
        muscle_group: ex.muscle_group || "",
        date: w.performed_on,
        workoutId: w.id,
      };

      if (topWeightSet && topWeight > state.weight) {
        events.push({
          ...base,
          id: `${w.id}-${ex.name}-weight`,
          type: "weight",
          previous: state.weight,
          ...topWeightSet,
        });
      }
      if (topE1rmSet && topE1rm > state.e1rm) {
        events.push({
          ...base,
          id: `${w.id}-${ex.name}-strength`,
          type: "strength",
          previous: state.e1rm,
          first: state.e1rm === 0,
          ...topE1rmSet,
        });
      }

      let bestRep = null;
      repsAt.forEach((reps, weight) => {
        const previous = state.repsAt.get(weight) || 0;
        if (!previous || reps <= previous || weight <= 0) return;
        const gain = reps - previous;
        if (!bestRep || gain > bestRep.gain) bestRep = { weight, reps, previous, gain };
      });
      if (bestRep) {
        events.push({
          ...base,
          id: `${w.id}-${ex.name}-reps`,
          type: "reps",
          weight: bestRep.weight,
          reps: bestRep.reps,
          previous: bestRep.previous,
          e1rm: Math.round(estimatedOneRepMax(bestRep.weight, bestRep.reps)),
        });
      }

      state.weight = Math.max(state.weight, topWeight);
      state.e1rm = Math.max(state.e1rm, topE1rm);
      repsAt.forEach((reps, weight) =>
        state.repsAt.set(weight, Math.max(state.repsAt.get(weight) || 0, reps)),
      );
      best.set(ex.name, state);
    });
  });

  return events
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, limit);
}

const sumOf = (list, key) => list.reduce((total, w) => total + (w[key] || 0), 0);

/** One week of training, compared with the week before it. */
export function weeklyReview(
  workouts = [],
  { profile, plan = [], weekStart = startOfWeekISO(), today = todayISO() } = {},
) {
  const end = addDaysISO(weekStart, 6);
  const prevStart = addDaysISO(weekStart, -7);
  const current = workouts.filter((w) => w.performed_on >= weekStart && w.performed_on <= end);
  const previous = workouts.filter((w) => w.performed_on >= prevStart && w.performed_on < weekStart);

  const volume = sumOf(current, "total_volume");
  const prevVolume = sumOf(previous, "total_volume");
  const deltaPct = prevVolume > 0 ? Math.round(((volume - prevVolume) / prevVolume) * 100) : null;
  const target = plan.filter((p) => !p.is_rest).length || profile?.session_target || 4;

  const muscles = muscleVolume(current);
  const prevMuscles = new Map(muscleVolume(previous).map((m) => [m.group, m]));
  const muscleRows = muscles.map((m) => {
    const prevSets = prevMuscles.get(m.group)?.sets || 0;
    return { ...m, prevSets, deltaSets: m.sets - prevSets };
  });

  const bestNow = new Map();
  current.forEach((w) =>
    (w.exercises || []).forEach((ex) =>
      workingSets(ex.sets).forEach((s) => {
        const e1rm = Math.round(estimatedOneRepMax(s.weight, s.reps));
        const row = bestNow.get(ex.name) || {
          name: ex.name,
          group: ex.muscle_group || "",
          e1rm: 0,
          weight: 0,
          reps: 0,
        };
        if (e1rm > row.e1rm) {
          row.e1rm = e1rm;
          row.weight = num(s.weight);
          row.reps = num(s.reps);
        }
        bestNow.set(ex.name, row);
      }),
    ),
  );

  const bestPrev = new Map();
  previous.forEach((w) =>
    (w.exercises || []).forEach((ex) =>
      workingSets(ex.sets).forEach((s) => {
        const e1rm = Math.round(estimatedOneRepMax(s.weight, s.reps));
        if (!bestPrev.has(ex.name) || bestPrev.get(ex.name) < e1rm) bestPrev.set(ex.name, e1rm);
      }),
    ),
  );

  const bestLifts = [...bestNow.values()]
    .sort((a, b) => b.e1rm - a.e1rm)
    .slice(0, 4)
    .map((row) => {
      const prevE1rm = bestPrev.get(row.name) || 0;
      return { ...row, prevE1rm, delta: prevE1rm ? row.e1rm - prevE1rm : null };
    });

  const days = [...new Set(current.map((w) => w.performed_on))];
  const topMuscle = muscleRows[0];

  let summary;
  if (!current.length) {
    summary = "No sessions logged this week. One session is enough to restart the trend.";
  } else {
    const parts = [
      `${current.length} session${current.length === 1 ? "" : "s"} and ${Math.round(
        volume,
      ).toLocaleString("en-US")} kg moved`,
    ];
    if (deltaPct !== null) parts.push(`${deltaPct >= 0 ? "+" : ""}${deltaPct}% vs last week`);
    if (topMuscle) parts.push(`${topMuscle.group} took the most volume`);
    summary = `${parts.join(" · ")}.`;
  }

  return {
    weekStart,
    end,
    prevStart,
    current,
    previous,
    sessions: current.length,
    target,
    volume,
    prevVolume,
    deltaPct,
    sets: sumOf(current, "total_sets"),
    time: sumOf(current, "duration_seconds"),
    daysTrained: days.length,
    muscleRows,
    bestLifts,
    summary,
  };
}

/** Training-load context from the user's own sessions only. */
export function recoveryContext(workouts = [], today = todayISO()) {
  const volume = (list) => list.reduce((total, w) => total + (w.total_volume || 0), 0);
  const week = workouts.filter((w) => w.performed_on >= addDaysISO(today, -6) && w.performed_on <= today);
  const month = workouts.filter((w) => w.performed_on >= addDaysISO(today, -27) && w.performed_on <= today);
  const priorWeek = workouts.filter(
    (w) => w.performed_on >= addDaysISO(today, -13) && w.performed_on < addDaysISO(today, -6),
  );

  const load7 = volume(week);
  const load28 = volume(month);
  const weeklyAvg = load28 / 4;
  const ratio = weeklyAvg > 0 ? load7 / weeklyAvg : 0;
  const priorVolume = volume(priorWeek);
  const delta = priorVolume > 0 ? Math.round(((load7 - priorVolume) / priorVolume) * 100) : null;
  const daysTrained = new Set(week.map((w) => w.performed_on)).size;

  let state = "No sessions this week";
  if (week.length > 0) {
    if (ratio >= 1.3) state = "Heavier than your recent average";
    else if (ratio <= 0.7) state = "Lighter than your recent average";
    else state = "Around your recent average";
  }

  return {
    sessions7: week.length,
    sessions28: month.length,
    load7,
    load28,
    weeklyAvg,
    ratio,
    delta,
    daysTrained,
    state,
    note: "Built only from your logged volume and frequency — it is training load, not a readiness or medical score.",
  };
}

/** Equipment- and muscle-compatible swaps that keep the intended stimulus. */
export function suggestSubstitutions(exercise, library = [], limit = 6) {
  if (!exercise) return [];
  const sameGroup = library.filter(
    (ex) => ex.muscle_group === exercise.muscle_group && ex.name !== exercise.name,
  );
  const rank = (ex) => {
    let score = 0;
    if (ex.equipment === exercise.equipment) score -= 3;
    if (ex.category === exercise.category) score -= 2;
    return score;
  };
  return sameGroup.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)).slice(0, limit);
}

/** Sessions, weeks and outcome summary for a training block. */
export function blockProgress(block, workouts = [], today = todayISO()) {
  const weeks = Math.max(1, Number(block.weeks) || 4);
  const perWeek = Math.max(1, Number(block.sessions_per_week) || 4);
  const start = block.start_date;
  const end = block.end_date || addDaysISO(start, weeks * 7 - 1);

  const inBlock = workouts
    .filter((w) => w.performed_on >= start && w.performed_on <= end)
    .slice()
    .sort((a, b) => (a.performed_on < b.performed_on ? -1 : 1));

  const target = weeks * perWeek;
  const pct = Math.min(100, Math.round((inBlock.length / target) * 100));

  const weekRows = Array.from({ length: weeks }, (_, i) => {
    const weekStart = addDaysISO(start, i * 7);
    const weekEnd = addDaysISO(weekStart, 6);
    const sessions = inBlock.filter(
      (w) => w.performed_on >= weekStart && w.performed_on <= weekEnd,
    ).length;
    let state = "upcoming";
    if (sessions >= perWeek) state = "done";
    else if (weekEnd < today) state = "missed";
    else if (weekStart <= today) state = "current";
    return { index: i + 1, start: weekStart, end: weekEnd, sessions, target: perWeek, state };
  });

  const volume = inBlock.reduce((sum, w) => sum + (w.total_volume || 0), 0);
  const half = Math.ceil(inBlock.length / 2);
  const firstHalf = inBlock.slice(0, half).reduce((sum, w) => sum + (w.total_volume || 0), 0);
  const secondHalf = inBlock.slice(half).reduce((sum, w) => sum + (w.total_volume || 0), 0);
  const volumeChange =
    firstHalf > 0 && secondHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : null;

  const bestLifts = [];
  const bestByExercise = new Map();
  inBlock.forEach((w) =>
    (w.exercises || []).forEach((ex) =>
      workingSets(ex.sets).forEach((s) => {
        const e1rm = Math.round(estimatedOneRepMax(s.weight, s.reps));
        const row = bestByExercise.get(ex.name) || { name: ex.name, e1rm: 0, weight: 0, reps: 0 };
        if (e1rm > row.e1rm) {
          row.e1rm = e1rm;
          row.weight = num(s.weight);
          row.reps = num(s.reps);
        }
        bestByExercise.set(ex.name, row);
      }),
    ),
  );
  bestByExercise.forEach((row) => bestLifts.push(row));
  bestLifts.sort((a, b) => b.e1rm - a.e1rm);

  return {
    start,
    end,
    weeks,
    perWeek,
    target,
    completed: inBlock.length,
    pct,
    weekRows,
    volume,
    avgVolume: inBlock.length ? Math.round(volume / inBlock.length) : 0,
    volumeChange,
    bestLifts: bestLifts.slice(0, 3),
    muscles: muscleVolume(inBlock).slice(0, 4),
    sessions: inBlock,
    remainingDays: Math.max(0, dayDiff(end, today)),
  };
}