import { describe, expect, it } from "vitest";
import {
  addDays,
  computeStats,
  computeStreak,
  emptyData,
  parseTags,
  todayStr,
  weeklySummary,
  type LogEntry,
  type TrackerData,
} from "./tracker";

function entry(partial: Partial<LogEntry>): LogEntry {
  return {
    id: Math.random().toString(36).slice(2),
    date: todayStr(),
    type: "session",
    studyMin: 45,
    codingMin: 90,
    reflectMin: 15,
    phase: 1,
    learned: "",
    blocker: "",
    decision: "",
    createdAt: Date.now(),
    ...partial,
  };
}

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    const t = todayStr();
    const logs = [entry({ date: addDays(t, -2) }), entry({ date: addDays(t, -1) }), entry({ date: t })];
    expect(computeStreak(logs)).toBe(3);
  });

  it("does not break on today-not-logged-yet", () => {
    const t = todayStr();
    const logs = [entry({ date: addDays(t, -1) }), entry({ date: addDays(t, -2) })];
    expect(computeStreak(logs)).toBe(2);
  });

  it("rest days pause but do not break the streak", () => {
    const t = todayStr();
    const logs = [
      entry({ date: addDays(t, -3) }),
      entry({ date: addDays(t, -2), type: "rest", studyMin: 0, codingMin: 0, reflectMin: 0 }),
      entry({ date: addDays(t, -1) }),
      entry({ date: t }),
    ];
    expect(computeStreak(logs)).toBe(3);
  });

  it("breaks on a genuine gap", () => {
    const t = todayStr();
    const logs = [entry({ date: addDays(t, -4) }), entry({ date: t })];
    expect(computeStreak(logs)).toBe(1);
  });
});

describe("computeStats", () => {
  it("sums segment and phase minutes, ignoring rest entries", () => {
    const data: TrackerData = {
      ...emptyData(),
      logs: [
        entry({ studyMin: 45, codingMin: 90, reflectMin: 15, phase: 2 }),
        entry({ type: "rest", studyMin: 0, codingMin: 0, reflectMin: 0, phase: 1 }),
      ],
    };
    const s = computeStats(data);
    expect(s.totalMinutes).toBe(150);
    expect(s.phaseMinutes[2]).toBe(150);
    expect(s.segmentMinutes.coding).toBe(90);
    expect(s.restDays).toBe(1);
    expect(s.activeDays).toBe(1);
  });

  it("starts in Phase 1 on day 1", () => {
    const s = computeStats(emptyData());
    expect(s.currentPhase).toBe(1);
    expect(s.journeyDay).toBe(1);
    expect(s.journeyMonth).toBe(1);
  });

  it("computes best streak, average energy, and projected finish", () => {
    const t = todayStr();
    const data: TrackerData = {
      ...emptyData(),
      startDate: addDays(t, -9),
      logs: [
        entry({ date: addDays(t, -6), energy: 5 }),
        entry({ date: addDays(t, -5), energy: 4 }),
        entry({ date: addDays(t, -4), energy: 3 }),
        entry({ date: addDays(t, -1), energy: 2 }),
      ],
    };
    const s = computeStats(data);
    expect(s.bestStreak).toBe(3);
    expect(s.avgEnergy).toBe(3.5);
    expect(s.projectedDaysLeft).not.toBeNull();
    expect(s.projectedFinishDate).not.toBeNull();
  });

  it("returns null energy and projection with no sessions", () => {
    const s = computeStats(emptyData());
    expect(s.avgEnergy).toBeNull();
    expect(s.projectedDaysLeft).toBeNull();
    expect(s.projectedFinishDate).toBeNull();
  });
});

describe("parseTags", () => {
  it("lowercases, strips #, splits, and de-duplicates", () => {
    expect(parseTags("#RAG, Evals rag  bugfix")).toEqual(["rag", "evals", "bugfix"]);
    expect(parseTags("")).toEqual([]);
    expect(parseTags("  , ,")).toEqual([]);
  });

  it("caps at 8 tags", () => {
    const many = Array.from({ length: 12 }, (_, i) => `tag${i}`).join(" ");
    expect(parseTags(many)).toHaveLength(8);
  });
});

describe("weeklySummary", () => {
  it("summarises only the last 7 days", () => {
    const t = todayStr();
    const data: TrackerData = {
      ...emptyData(),
      logs: [
        entry({ date: addDays(t, -10), learned: "old session" }),
        entry({ date: addDays(t, -1), learned: "recent build", energy: 4 }),
      ],
    };
    const text = weeklySummary(data);
    expect(text).toContain("last 7 days");
    expect(text).toContain("recent build");
    expect(text).not.toContain("old session");
    expect(text).toContain("4/5");
  });
});

import { carryOverUndone, emptyPlanner, estimateAccuracy, findOverlaps, habitCompletion, habitStreak, normalizePlanner, plannerDaySummary, toICS, type PlanTask } from "./tracker";

function task(partial: Partial<PlanTask>): PlanTask {
  return { id: Math.random().toString(36).slice(2), title: "t", date: todayStr(), start: "", end: "", estimateMin: 0, actualMin: 0, priority: "medium", tags: [], note: "", done: false, top3: false, createdAt: Date.now(), ...partial };
}

describe("planner", () => {
  it("carry-over moves past undone to today, clears top3, keeps done", () => {
    const t = todayStr();
    const p = { ...emptyPlanner(), tasks: [task({ date: addDays(t, -2), top3: true }), task({ date: addDays(t, -1), done: true }), task({ date: t })] };
    const { planner, moved } = carryOverUndone(p, t);
    expect(moved).toBe(1);
    const movedTask = planner.tasks.find((x) => x.carriedFrom === addDays(t, -2))!;
    expect(movedTask.date).toBe(t);
    expect(movedTask.top3).toBe(false);
    expect(planner.tasks.filter((x) => x.done)[0].date).toBe(addDays(t, -1));
  });

  it("detects overlapping blocks, ignores adjacent", () => {
    const t = todayStr();
    const a = task({ date: t, start: "09:00", end: "10:00" });
    const b = task({ date: t, start: "09:30", end: "10:30" });
    const c = task({ date: t, start: "10:30", end: "11:00" });
    expect(findOverlaps([a, b, c], t).sort()).toEqual([a.id, b.id].sort());
  });

  it("habit streak and 30d completion", () => {
    const t = todayStr();
    const log = { [t]: true, [addDays(t, -1)]: true, [addDays(t, -3)]: true };
    expect(habitStreak(log, t)).toBe(2);
    expect(habitCompletion(log, 30, t)).toBe(10);
  });

  it("estimate accuracy ratio", () => {
    expect(estimateAccuracy([task({ estimateMin: 60, actualMin: 90 }), task({ estimateMin: 60, actualMin: 60 })]).avgRatio).toBe(1.25);
    expect(estimateAccuracy([]).avgRatio).toBeNull();
  });

  it("ICS exports only timed tasks with escaped summary", () => {
    const data: TrackerData = { ...emptyData(), planner: { ...emptyPlanner(), tasks: [task({ title: "Build, test; ship", date: "2026-01-05", start: "09:00", end: "10:30" }), task({ title: "backlog thing" })] } };
    const ics = toICS(data);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("DTSTART:20260105T090000");
    expect(ics).toContain("Build\\, test\\; ship");
    expect(ics).not.toContain("backlog thing");
  });

  it("normalizePlanner defaults safely; day summary includes wellness+review", () => {
    expect(normalizePlanner(undefined).tasks).toEqual([]);
    const t = todayStr();
    const data: TrackerData = { ...emptyData(), planner: { ...emptyPlanner(), tasks: [task({ title: "Ship evals", date: t, start: "09:00" })], wellness: { [t]: { sleepH: 7, mood: 4 } }, reviews: { [t]: { shipped: "harness", slipped: "", tweak: "start earlier" } } } };
    const s = plannerDaySummary(data, t);
    expect(s).toContain("Ship evals");
    expect(s).toContain("sleep 7h");
    expect(s).toContain("harness");
  });
});

import { allSkills, normalizeCustomSkills, skillReadiness, slugifySkill } from "./tracker";

describe("custom skills", () => {
  it("slugifies names", () => {
    expect(slugifySkill("TypeScript & React")).toBe("typescript-react");
    expect(slugifySkill("  Kubernetes  ")).toBe("kubernetes");
  });
  it("normalizes, de-duplicates, validates phase", () => {
    const out = normalizeCustomSkills([
      { name: "Kubernetes", description: "clusters", phase: 3 },
      { name: "Kubernetes", phase: 1 },
      { name: "", phase: 1 },
      { name: "Odd", phase: 9 },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ key: "kubernetes", custom: true });
    expect(out[1].phase).toBe(1);
  });
  it("allSkills merges built-ins + customs, respects hidden, readiness uses visible count", () => {
    const base = emptyData();
    expect(allSkills(base)).toHaveLength(15);
    const withCustom: TrackerData = { ...base, customSkills: [{ key: "kubernetes", name: "Kubernetes", description: "", phase: 3, custom: true }], skills: { kubernetes: 3 } };
    expect(allSkills(withCustom)).toHaveLength(16);
    expect(skillReadiness(withCustom)).toBe(Math.round((3 / (16 * 3)) * 100));
    const hidden: TrackerData = { ...withCustom, hiddenSkills: ["linux"] };
    expect(allSkills(hidden).some((s) => s.key === "linux")).toBe(false);
    expect(allSkills(hidden)).toHaveLength(15);
  });
  it("duplicate key vs built-in is filtered out", () => {
    const dup: TrackerData = { ...emptyData(), customSkills: [{ key: "linux", name: "Linux Again", description: "", phase: 1, custom: true }] };
    expect(allSkills(dup).filter((s) => s.key === "linux")).toHaveLength(1);
    expect(allSkills(dup)).toHaveLength(15);
  });
});
