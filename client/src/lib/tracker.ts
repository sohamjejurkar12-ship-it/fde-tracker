export type PhaseId = 1 | 2 | 3 | 4;
export type SegmentKey = "study" | "coding" | "reflect";

export interface LogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: "session" | "rest";
  studyMin: number;
  codingMin: number;
  reflectMin: number;
  phase: PhaseId;
  learned: string;
  blocker: string;
  decision: string;
  createdAt: number;
  energy?: 1 | 2 | 3 | 4 | 5; // 1 = drained, 5 = energised
  tags?: string[];
}

export interface TrackerData {
  version: 1;
  startDate: string; // YYYY-MM-DD
  logs: LogEntry[];
  skills: Record<string, number>; // skillKey -> 0..3
  checklist: Record<string, boolean>; // topicId -> done
  customTemplates?: CustomTemplate[];
  planner?: PlannerData;
  customSkills?: Skill[];
  hiddenSkills?: string[]; // built-in skill keys hidden by user
  settings?: Settings;
}

export type Priority = "high" | "medium" | "low";
export interface PlanTask {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD, scheduled day
  start: string; // HH:MM or "" = unscheduled/backlog
  end: string; // HH:MM or ""
  estimateMin: number; // 0 = no estimate
  actualMin: number; // 0 = not measured yet
  priority: Priority;
  tags: string[];
  note: string;
  done: boolean;
  top3: boolean;
  createdAt: number;
  carriedFrom?: string;
}
export interface HabitDef { id: string; name: string; }
export interface WellnessDay { sleepH?: number; waterGlasses?: number; movementMin?: number; mood?: 1 | 2 | 3 | 4 | 5; }
export interface DayReview { shipped: string; slipped: string; tweak: string; }
export interface PlannerData {
  tasks: PlanTask[];
  habits: HabitDef[];
  habitLog: Record<string, Record<string, boolean>>; // habitId -> date -> done
  wellness: Record<string, WellnessDay>; // date -> wellness
  scratchpad: string;
  reviews: Record<string, DayReview>; // date -> review
}

export interface CustomTemplate {
  id: string;
  name: string;
  note: string;
  phase: PhaseId;
  studyMin: number;
  codingMin: number;
  reflectMin: number;
  learned: string;
  blocker: string;
  decision: string;
  isRest: boolean;
  color: string;
  icon: string; // key into the icon picker in the UI
}

export let GOAL_HOURS = 1800;
export let DAILY_TARGET_MIN = 150; // 2.5h
export interface Settings { goalHours: number; dailyTargetMin: number; }
export function normalizeSettings(s?: Partial<Settings>): Settings {
  return { goalHours: Number(s?.goalHours) > 0 ? Number(s!.goalHours) : 1800, dailyTargetMin: Number(s?.dailyTargetMin) > 0 ? Number(s!.dailyTargetMin) : 150 };
}
export const STORAGE_KEY = "fde-tracker-v1";

export interface Phase {
  id: PhaseId;
  name: string;
  short: string;
  months: string;
  monthRange: [number, number];
  targetHours: number;
  color: string;
  description: string;
  topics: string[];
}

export const PHASES: Phase[] = [
  {
    id: 1,
    name: "Core Systems",
    short: "Phase 1",
    months: "Months 1–6",
    monthRange: [1, 6],
    targetHours: 450,
    color: "#0f7b6c",
    description:
      "The engineering bedrock. Python fluency, Linux command-line mastery, production-style APIs with FastAPI, Dockerized services, and relational data modeling — the toolkit every FDE deploy starts from.",
    topics: [
      "Python idioms, typing & virtualenvs",
      "Linux CLI, shell scripting & permissions",
      "Git workflows & GitHub PR discipline",
      "FastAPI: routing, validation, auth",
      "PostgreSQL & SQL modeling",
      "Docker & docker-compose",
      "HTTP fundamentals & API debugging",
      "Unit tests with pytest",
    ],
  },
  {
    id: 2,
    name: "Agent Primitives",
    short: "Phase 2",
    months: "Months 7–12",
    monthRange: [7, 12],
    targetHours: 450,
    color: "#2383e2",
    description:
      "Build agents from first principles before reaching for frameworks: raw LLM calls, hand-rolled agent loops, tool calling, memory, and retrieval — then orchestrate it all with LangGraph.",
    topics: [
      "LLM APIs, tokens & structured output",
      "Custom agent loop from scratch",
      "Tool / function calling patterns",
      "Short & long-term memory design",
      "Embeddings & vector search",
      "RAG pipeline end-to-end",
      "LangGraph state machines",
      "Streaming & async agent execution",
    ],
  },
  {
    id: 3,
    name: "Evals & Hardening",
    short: "Phase 3",
    months: "Months 13–18",
    monthRange: [13, 18],
    targetHours: 450,
    color: "#6940a5",
    description:
      "Make agents measurable and production-safe: LLM-as-a-Judge evals, self-hosted serving with vLLM, latency and cost optimization, guardrails, and AI system design at scale.",
    topics: [
      "Eval sets & LLM-as-a-Judge",
      "Benchmarking & regression gates",
      "vLLM serving & batching",
      "Latency / cost profiling & caching",
      "Guardrails & prompt-injection defense",
      "Observability & tracing",
      "AI system design reviews",
      "Load testing LLM services",
    ],
  },
  {
    id: 4,
    name: "Capstones & Scoping",
    short: "Phase 4",
    months: "Months 19–24",
    monthRange: [19, 24],
    targetHours: 450,
    color: "#d9730d",
    description:
      "Operate like a deployed engineer: enterprise capstone builds, customer scoping and discovery, technical runbooks, and interview-grade system design — portfolio proof of production readiness.",
    topics: [
      "Enterprise capstone #1",
      "Enterprise capstone #2",
      "Customer discovery & scoping",
      "Technical runbooks & onboarding docs",
      "Stakeholder demos & workshops",
      "Incident response playbooks",
      "AI system design interviews",
      "Portfolio & case-study write-ups",
    ],
  },
];

export const SEGMENTS: {
  key: SegmentKey;
  label: string;
  short: string;
  minutes: number;
  color: string;
}[] = [
  { key: "study", label: "Concept & Paper Reading", short: "Study", minutes: 45, color: "#2383e2" },
  { key: "coding", label: "Hands-on Coding & Agent Building", short: "Coding", minutes: 90, color: "#0f7b6c" },
  { key: "reflect", label: "Log & Technical Reflection", short: "Reflect", minutes: 15, color: "#d9730d" },
];

export interface Skill {
  key: string;
  name: string;
  description: string;
  phase: PhaseId;
  custom?: boolean;
}

export const SKILLS: Skill[] = [
  // Phase 1 — Core Systems
  { key: "linux", name: "Linux & Shell", description: "CLI fluency, scripting, process & permission debugging under pressure.", phase: 1 },
  { key: "python", name: "Python / FastAPI", description: "Typed, tested, production-grade Python services and APIs.", phase: 1 },
  { key: "git", name: "Git & Collaboration", description: "Branching, PR reviews, and shipping code others can maintain.", phase: 1 },
  { key: "docker", name: "Docker & Deployment", description: "Containerized services, compose stacks, and clean environments.", phase: 1 },
  { key: "sql", name: "SQL & Data Modeling", description: "Relational schemas, queries, and indexes that survive real data.", phase: 1 },
  // Phase 2 — Agent Primitives
  { key: "agents", name: "Agent Primitives", description: "Hand-built agent loops, tool calling, memory and orchestration.", phase: 2 },
  { key: "llm", name: "LLM APIs & Prompting", description: "Structured output, context design, and reliable model integration.", phase: 2 },
  { key: "rag", name: "RAG & Search", description: "Retrieval pipelines that ground answers in real customer data.", phase: 2 },
  { key: "langgraph", name: "LangGraph & Workflows", description: "Stateful, multi-step agent graphs with human-in-the-loop control.", phase: 2 },
  // Phase 3 — Evals & Hardening
  { key: "evals", name: "Evals & Benchmarks", description: "LLM-as-a-Judge, regression gates and quality you can measure.", phase: 3 },
  { key: "serving", name: "LLM Serving & vLLM", description: "Self-hosted inference, batching, and throughput tuning.", phase: 3 },
  { key: "optimize", name: "Latency & Cost Optimization", description: "Profiling, caching, and model routing to hit budget and speed.", phase: 3 },
  { key: "design", name: "AI System Design", description: "Latency, cost and reliability trade-offs for LLM systems at scale.", phase: 3 },
  // Phase 4 — Capstones & Scoping
  { key: "scoping", name: "Customer Scoping", description: "Discovery, technical runbooks and de-risking enterprise rollouts.", phase: 4 },
  { key: "runbooks", name: "Runbooks & Delivery", description: "Onboarding docs, incident playbooks, and stakeholder demos.", phase: 4 },
];

export const SKILL_LEVELS = ["Not Started", "Learning", "Proficient", "Production Ready"];
export const SKILL_LEVEL_COLORS = ["#9b9a97", "#d9730d", "#0f7b6c", "#6940a5"];

// ---------- date helpers (local, YYYY-MM-DD safe) ----------
export function todayStr(): string {
  const d = new Date();
  return toDateStr(d.getFullYear(), d.getMonth(), d.getDate());
}
export function toDateStr(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d.getFullYear(), d.getMonth(), d.getDate());
}
export function diffDays(a: string, b: string): number {
  const ms = parseDate(b).getTime() - parseDate(a).getTime();
  return Math.round(ms / 86400000);
}
export function formatDate(s: string): string {
  return parseDate(s).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function monthLabel(s: string): string {
  return parseDate(s).toLocaleDateString(undefined, { month: "short", year: "2-digit" });
}

// ---------- storage ----------
export function emptyPlanner(): PlannerData {
  return { tasks: [], habits: [], habitLog: {}, wellness: {}, scratchpad: "", reviews: {} };
}
export function normalizePlanner(p: Partial<PlannerData> | undefined | null): PlannerData {
  const e = emptyPlanner();
  if (!p) return e;
  return {
    tasks: Array.isArray(p.tasks) ? p.tasks.filter((t) => t && typeof t.title === "string") : [],
    habits: Array.isArray(p.habits) ? p.habits.filter((h) => h && typeof h.name === "string") : [],
    habitLog: p.habitLog && typeof p.habitLog === "object" ? p.habitLog : {},
    wellness: p.wellness && typeof p.wellness === "object" ? p.wellness : {},
    scratchpad: typeof p.scratchpad === "string" ? p.scratchpad : "",
    reviews: p.reviews && typeof p.reviews === "object" ? p.reviews : {},
  };
}
export function emptyData(): TrackerData {
  return { version: 1, startDate: todayStr(), logs: [], skills: {}, checklist: {}, customTemplates: [], planner: emptyPlanner() };
}

export function loadData(): TrackerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as TrackerData;
    if (parsed.version !== 1 || !Array.isArray(parsed.logs)) return emptyData();
    return {
      version: 1,
      startDate: parsed.startDate || todayStr(),
      logs: parsed.logs,
      skills: parsed.skills || {},
      checklist: parsed.checklist || {},
      customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
      planner: normalizePlanner(parsed.planner),
      customSkills: normalizeCustomSkills(parsed.customSkills),
      settings: normalizeSettings(parsed.settings),
      hiddenSkills: Array.isArray(parsed.hiddenSkills) ? parsed.hiddenSkills.filter((k) => typeof k === "string") : [],
    };
  } catch {
    return emptyData();
  }
}

export function saveData(data: TrackerData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage full/blocked — data still lives in memory for the session
  }
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- stats ----------
export function entryMinutes(e: LogEntry): number {
  if (e.type === "rest") return 0;
  return (e.studyMin || 0) + (e.codingMin || 0) + (e.reflectMin || 0);
}

export interface Stats {
  totalMinutes: number;
  totalHours: number;
  goalPct: number;
  streak: number;
  activeDays: number;
  restDays: number;
  totalSessions: number;
  expectedMinutes: number;
  pacePct: number;
  segmentMinutes: Record<SegmentKey, number>;
  phaseMinutes: Record<PhaseId, number>;
  currentPhase: PhaseId;
  journeyDay: number; // 1-based day number, min 1
  journeyMonth: number; // 1-based month number
  bestStreak: number;
  avgEnergy: number | null;
  projectedFinishDate: string | null;
  projectedDaysLeft: number | null;
}

export function computeStats(data: TrackerData): Stats {
  ({ goalHours: GOAL_HOURS, dailyTargetMin: DAILY_TARGET_MIN } = normalizeSettings(data.settings));
  const logs = data.logs;
  let totalMinutes = 0;
  const segmentMinutes: Record<SegmentKey, number> = { study: 0, coding: 0, reflect: 0 };
  const phaseMinutes: Record<PhaseId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const sessionDates = new Set<string>();
  let restDays = 0;
  let totalSessions = 0;

  for (const e of logs) {
    if (e.type === "rest") {
      restDays++;
      continue;
    }
    const m = entryMinutes(e);
    totalMinutes += m;
    segmentMinutes.study += e.studyMin || 0;
    segmentMinutes.coding += e.codingMin || 0;
    segmentMinutes.reflect += e.reflectMin || 0;
    phaseMinutes[e.phase] = (phaseMinutes[e.phase] || 0) + m;
    sessionDates.add(e.date);
    totalSessions++;
  }

  const today = todayStr();
  const journeyDay = Math.max(1, diffDays(data.startDate, today) + 1);
  const journeyMonth = Math.min(24, Math.max(1, Math.ceil(journeyDay / 30)));
  let currentPhase: PhaseId = 4;
  for (const p of PHASES) {
    if (journeyMonth >= p.monthRange[0] && journeyMonth <= p.monthRange[1]) {
      currentPhase = p.id;
      break;
    }
  }
  if (journeyMonth <= 6) currentPhase = 1;
  else if (journeyMonth <= 12) currentPhase = 2;
  else if (journeyMonth <= 18) currentPhase = 3;
  else currentPhase = 4;

  const expectedMinutes = journeyDay * DAILY_TARGET_MIN;
  const pacePct = expectedMinutes > 0 ? Math.round((totalMinutes / expectedMinutes) * 100) : 0;

  // Best streak ever (rest days pause, gaps reset) — walk dates oldest→newest.
  let bestStreak = 0;
  {
    let run = 0;
    const restSet = new Set(logs.filter((e) => e.type === "rest").map((e) => e.date));
    const first = logs.reduce((m, e) => (e.date < m ? e.date : m), today);
    let cursor = first;
    for (let i = 0; i < 800; i++) {
      if (sessionDates.has(cursor)) {
        run++;
        if (run > bestStreak) bestStreak = run;
      } else if (!restSet.has(cursor)) {
        run = 0;
      }
      if (cursor >= today) break;
      cursor = addDays(cursor, 1);
    }
  }
  const energies: number[] = logs.flatMap((e) => (typeof e.energy === "number" && e.energy >= 1 && e.energy <= 5 ? [e.energy] : []));
  const avgEnergy = energies.length ? Math.round((energies.reduce((a, b) => a + b, 0) / energies.length) * 10) / 10 : null;
  const recentRate = totalMinutes > 0 && journeyDay > 0 ? totalMinutes / journeyDay : 0;
  const remainingMin = Math.max(0, GOAL_HOURS * 60 - totalMinutes);
  const projectedDaysLeft = remainingMin === 0 ? 0 : recentRate > 0 ? Math.ceil(remainingMin / recentRate) : null;
  const projectedFinishDate = projectedDaysLeft === null ? null : addDays(today, projectedDaysLeft);

  return {
    totalMinutes,
    totalHours: totalMinutes / 60,
    goalPct: Math.min(100, (totalMinutes / 60 / GOAL_HOURS) * 100),
    streak: computeStreak(logs),
    activeDays: sessionDates.size,
    restDays,
    totalSessions,
    expectedMinutes,
    pacePct,
    segmentMinutes,
    phaseMinutes,
    currentPhase,
    journeyDay,
    journeyMonth,
    bestStreak,
    avgEnergy,
    projectedFinishDate,
    projectedDaysLeft,
  };
}

export function computeStreak(logs: LogEntry[]): number {
  const sessionDates = new Set<string>();
  const restDates = new Set<string>();
  for (const e of logs) {
    if (e.type === "rest") restDates.add(e.date);
    else if (entryMinutes(e) > 0) sessionDates.add(e.date);
  }
  let cursor = todayStr();
  // Grace: today not logged yet doesn't break the streak.
  if (!sessionDates.has(cursor) && !restDates.has(cursor)) cursor = addDays(cursor, -1);
  let streak = 0;
  // Bound the walk to 2 years of days.
  for (let i = 0; i < 800; i++) {
    if (sessionDates.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    } else if (restDates.has(cursor)) {
      cursor = addDays(cursor, -1); // rest pauses, doesn't break
    } else {
      break;
    }
  }
  return streak;
}

export interface DayPoint {
  date: string;
  label: string;
  hours: number;
}

export function lastNDays(logs: LogEntry[], n: number): DayPoint[] {
  const byDate = new Map<string, number>();
  for (const e of logs) {
    if (e.type === "session") byDate.set(e.date, (byDate.get(e.date) || 0) + entryMinutes(e));
  }
  const out: DayPoint[] = [];
  const today = todayStr();
  for (let i = n - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    out.push({
      date,
      label: parseDate(date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      hours: Math.round(((byDate.get(date) || 0) / 60) * 100) / 100,
    });
  }
  return out;
}

export interface MonthPoint {
  label: string;
  hours: number;
}

export function lastNMonths(logs: LogEntry[], n: number): MonthPoint[] {
  const byMonth = new Map<string, number>();
  for (const e of logs) {
    if (e.type === "session") {
      const key = e.date.slice(0, 7);
      byMonth.set(key, (byMonth.get(key) || 0) + entryMinutes(e));
    }
  }
  const out: MonthPoint[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({
      label: d.toLocaleDateString(undefined, { month: "short" }),
      hours: Math.round(((byMonth.get(key) || 0) / 60) * 100) / 100,
    });
  }
  return out;
}

export function fmtHours(minutes: number): string {
  const h = minutes / 60;
  if (h >= 10) return `${Math.round(h)}h`;
  return `${(Math.round(h * 10) / 10).toFixed(1)}h`;
}
export function fmtMinutes(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  return fmtHours(minutes);
}

// ---------- export ----------
function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportJSON(data: TrackerData) {
  download(
    `fde-tracker-backup-${todayStr()}.json`,
    JSON.stringify(data, null, 2),
    "application/json"
  );
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCSV(data: TrackerData) {
  const header = [
    "date",
    "type",
    "phase",
    "study_min",
    "coding_min",
    "reflect_min",
    "total_min",
    "total_hours",
    "what_i_built_learned",
    "blocker",
    "architectural_decision",
    "energy",
    "tags",
  ];
  const rows = [...data.logs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) =>
      [
        e.date,
        e.type,
        e.type === "rest" ? "" : `Phase ${e.phase}: ${PHASES[e.phase - 1].name}`,
        e.type === "rest" ? 0 : e.studyMin,
        e.type === "rest" ? 0 : e.codingMin,
        e.type === "rest" ? 0 : e.reflectMin,
        entryMinutes(e),
        (entryMinutes(e) / 60).toFixed(2),
        e.learned,
        e.blocker,
        e.decision,
        typeof e.energy === "number" ? e.energy : "",
        (e.tags ?? []).map((t) => `#${t}`).join(" "),
      ]
        .map(csvCell)
        .join(",")
    );
  download(
    `fde-tracker-log-${todayStr()}.csv`,
    [header.join(","), ...rows].join("\n"),
    "text/csv"
  );
}

export function parseImport(text: string): TrackerData {
  const parsed = JSON.parse(text) as TrackerData;
  if (parsed.version !== 1 || !Array.isArray(parsed.logs)) {
    throw new Error("Not a valid FDE Tracker backup file.");
  }
  return {
    version: 1,
    startDate: parsed.startDate || todayStr(),
    logs: parsed.logs.filter((l) => l && typeof l.date === "string"),
    skills: parsed.skills || {},
    checklist: parsed.checklist || {},
    customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
    planner: normalizePlanner(parsed.planner),
    customSkills: normalizeCustomSkills(parsed.customSkills),
    settings: normalizeSettings(parsed.settings),
    hiddenSkills: Array.isArray(parsed.hiddenSkills) ? parsed.hiddenSkills.filter((k) => typeof k === "string") : [],
  };
}

export const SUGGESTED_TAGS = ["python", "fastapi", "docker", "rag", "langgraph", "evals", "vllm", "postgres", "git", "system-design", "paper", "bugfix", "docs"];

export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(/[\s,]+/)) {
    const t = raw.trim().toLowerCase().replace(/^#/, "").slice(0, 24);
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out.slice(0, 8);
}

export function weeklySummary(data: TrackerData): string {
  const s = computeStats(data);
  const today = todayStr();
  const weekStart = addDays(today, -6);
  const weekLogs = data.logs.filter((e) => e.date >= weekStart && e.date <= today);
  const weekSessions = weekLogs.filter((e) => e.type === "session");
  const weekMinutes = weekSessions.reduce((sum, e) => sum + entryMinutes(e), 0);
  const weekSeg = { study: 0, coding: 0, reflect: 0 };
  for (const e of weekSessions) {
    weekSeg.study += e.studyMin || 0;
    weekSeg.coding += e.codingMin || 0;
    weekSeg.reflect += e.reflectMin || 0;
  }
  const weekEnergies = weekSessions.flatMap((e) => (typeof e.energy === "number" ? [e.energy] : []));
  const weekAvgEnergy = weekEnergies.length ? Math.round((weekEnergies.reduce((a, b) => a + b, 0) / weekEnergies.length) * 10) / 10 : null;
  const weekActiveDays = new Set(weekSessions.map((e) => e.date)).size;
  const weekRestDays = weekLogs.filter((e) => e.type === "rest").length;
  const lines: string[] = [
    `FDE Mastery Tracker — last 7 days (${formatDate(weekStart)} → ${formatDate(today)})`,
    `This week: ${fmtHours(weekMinutes)} in ${weekSessions.length} session${weekSessions.length === 1 ? "" : "s"} · ${weekActiveDays} active day${weekActiveDays === 1 ? "" : "s"} · ${weekRestDays} rest day${weekRestDays === 1 ? "" : "s"}`,
    `Week split — Study ${fmtHours(weekSeg.study)} · Coding ${fmtHours(weekSeg.coding)} · Reflect ${fmtHours(weekSeg.reflect)}`,
    `All-time: ${fmtHours(s.totalMinutes)} of ${GOAL_HOURS}h (${s.goalPct.toFixed(1)}%) · Day ${s.journeyDay} · Month ${s.journeyMonth}/24`,
    `Streak: ${s.streak} days (best ${s.bestStreak}) · Pace vs plan: ${s.pacePct}%`,
  ];
  if (weekAvgEnergy !== null) lines.push(`This week's average energy: ${weekAvgEnergy}/5`);
  else if (s.avgEnergy !== null) lines.push(`Average energy (all-time): ${s.avgEnergy}/5`);
  if (s.projectedFinishDate) lines.push(`At your current pace you finish around ${formatDate(s.projectedFinishDate)}`);
  const recent = [...weekLogs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 3);
  if (recent.length) {
    lines.push("", "Latest sessions this week:");
    for (const e of recent) {
      lines.push(`- ${formatDate(e.date)} (${fmtMinutes(entryMinutes(e))}) ${e.learned || (e.type === "rest" ? "Rest day" : "Session")}`);
    }
  }
  return lines.join("\n");
}

// ---------- planner helpers ----------
export const PLANNER_PRIORITIES: { key: Priority; label: string; color: string }[] = [
  { key: "high", label: "High", color: "#d9534f" },
  { key: "medium", label: "Medium", color: "#d9730d" },
  { key: "low", label: "Low", color: "#0f7b6c" },
];
export function timeToMin(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}
export function minToTime(n: number): string {
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}
export function taskEndMin(t: PlanTask): number | null {
  const s = timeToMin(t.start);
  if (s === null) return null;
  const e = timeToMin(t.end);
  return e !== null && e > s ? e : t.estimateMin > 0 ? s + t.estimateMin : s + 60;
}
export function findOverlaps(tasks: PlanTask[], date: string): string[] {
  const day = tasks.filter((t) => t.date === date && !t.done && timeToMin(t.start) !== null);
  const bad = new Set<string>();
  for (let i = 0; i < day.length; i++) {
    for (let j = i + 1; j < day.length; j++) {
      const aS = timeToMin(day[i].start)!, aE = taskEndMin(day[i])!, bS = timeToMin(day[j].start)!, bE = taskEndMin(day[j])!;
      if (aS < bE && bS < aE) { bad.add(day[i].id); bad.add(day[j].id); }
    }
  }
  return [...bad];
}
export function carryOverUndone(p: PlannerData, today: string): { planner: PlannerData; moved: number } {
  let moved = 0;
  const tasks = p.tasks.map((t) => {
    if (!t.done && t.date < today) { moved++; return { ...t, date: today, carriedFrom: t.date, top3: false }; }
    return t;
  });
  return { planner: { ...p, tasks }, moved };
}
export function habitStreak(log: Record<string, boolean> | undefined, today = todayStr()): number {
  if (!log) return 0;
  let cursor = log[today] ? today : addDays(today, -1);
  let n = 0;
  for (let i = 0; i < 800; i++) {
    if (log[cursor]) { n++; cursor = addDays(cursor, -1); } else break;
  }
  return n;
}
export function habitCompletion(log: Record<string, boolean> | undefined, days = 30, today = todayStr()): number {
  if (!log) return 0;
  let hit = 0;
  for (let i = 0; i < days; i++) if (log[addDays(today, -i)]) hit++;
  return Math.round((hit / days) * 100);
}
export function estimateAccuracy(tasks: PlanTask[]): { pairs: number; avgRatio: number | null } {
  const done = tasks.filter((t) => t.estimateMin > 0 && t.actualMin > 0);
  if (!done.length) return { pairs: 0, avgRatio: null };
  const avg = done.reduce((s, t) => s + t.actualMin / t.estimateMin, 0) / done.length;
  return { pairs: done.length, avgRatio: Math.round(avg * 100) / 100 };
}
function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}
export function toICS(data: TrackerData): string {
  const p = normalizePlanner(data.planner);
  const stamp = todayStr().replace(/-/g, "") + "T000000Z";
  const events = p.tasks.filter((t) => timeToMin(t.start) !== null).map((t) => {
    const d = t.date.replace(/-/g, "");
    const s = minToTime(timeToMin(t.start)!).replace(":", "");
    const e = minToTime(taskEndMin(t)!).replace(":", "");
    const desc = [t.note, t.estimateMin ? `Estimate: ${t.estimateMin}m` : "", t.tags.length ? t.tags.map((x) => "#" + x).join(" ") : ""].filter(Boolean).join("\n");
    return ["BEGIN:VEVENT", `UID:${t.id}@fde-tracker`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${s}00`, `DTEND:${d}T${e}00`, `SUMMARY:${icsEscape(t.title)}`, desc ? `DESCRIPTION:${icsEscape(desc)}` : "", "END:VEVENT"].filter(Boolean).join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FDE Mastery Tracker//Planner//EN", ...events, "END:VCALENDAR"].join("\r\n");
}
export function exportICS(data: TrackerData) {
  download(`fde-planner-${todayStr()}.ics`, toICS(data), "text/calendar");
}
export function plannerDaySummary(data: TrackerData, date: string): string {
  const p = normalizePlanner(data.planner);
  const day = p.tasks.filter((t) => t.date === date);
  const done = day.filter((t) => t.done);
  const w = p.wellness[date];
  const lines = [
    `Plan for ${formatDate(date)} — ${done.length}/${day.length} tasks done`,
    ...day.map((t) => `- [${t.done ? "x" : " "}] ${t.title}${t.start ? ` (${t.start}–${minToTime(taskEndMin(t)!)}${t.estimateMin ? `, est ${t.estimateMin}m` : ""}${t.actualMin ? `, actual ${t.actualMin}m` : ""})` : ""} [${t.priority}]`),
  ];
  if (w) lines.push(`Wellness: sleep ${w.sleepH ?? "—"}h · water ${w.waterGlasses ?? "—"} glasses · movement ${w.movementMin ?? "—"}m · mood ${w.mood ?? "—"}/5`);
  const r = p.reviews[date];
  if (r) lines.push(`Shipped: ${r.shipped || "—"} | Slipped: ${r.slipped || "—"} | Tomorrow: ${r.tweak || "—"}`);
  return lines.join("\n");
}

// ---------- custom skills ----------
export const SKILL_SUGGESTIONS: { name: string; description: string; phase: PhaseId }[] = [
  { name: "TypeScript & React", description: "Typed frontends that survive real product work.", phase: 1 },
  { name: "System Design Interviews", description: "Whiteboard architecture under time pressure.", phase: 4 },
  { name: "SQL Optimization", description: "Indexes, EXPLAIN plans, query tuning at scale.", phase: 1 },
  { name: "Observability & Tracing", description: "Logs, metrics, traces that find failures fast.", phase: 3 },
  { name: "Prompt Engineering", description: "Reliable prompts, few-shot design, failure modes.", phase: 2 },
  { name: "Vector Databases", description: "pgvector, Pinecone, Qdrant — indexing & hybrid search.", phase: 2 },
  { name: "Kubernetes", description: "Deploying and scaling services in clusters.", phase: 3 },
  { name: "Technical Writing", description: "Runbooks, READMEs, docs customers actually use.", phase: 4 },
  { name: "Customer Discovery", description: "Scoping workshops, stakeholder mapping, de-risking.", phase: 4 },
  { name: "Fine-tuning & LoRA", description: "Adapting open models to domain data safely.", phase: 3 },
];
export function slugifySkill(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "skill";
}
export function normalizeCustomSkills(list: unknown): Skill[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: Skill[] = [];
  for (const s of list as Partial<Skill>[]) {
    if (!s || typeof s.name !== "string" || !s.name.trim()) continue;
    const key = typeof s.key === "string" && s.key ? s.key : slugifySkill(s.name);
    if (seen.has(key)) continue;
    seen.add(key);
    const phase = ([1, 2, 3, 4] as PhaseId[]).includes(s.phase as PhaseId) ? (s.phase as PhaseId) : 1;
    out.push({ key, name: s.name.trim().slice(0, 60), description: typeof s.description === "string" ? s.description.slice(0, 300) : "", phase, custom: true });
  }
  return out;
}
export function allSkills(data: TrackerData): Skill[] {
  const hidden = new Set(data.hiddenSkills ?? []);
  const builtins = SKILLS.filter((s) => !hidden.has(s.key));
  const customs = normalizeCustomSkills(data.customSkills).filter((s) => !SKILLS.some((b) => b.key === s.key));
  return [...builtins, ...customs];
}
export function skillReadiness(data: TrackerData): number {
  const list = allSkills(data);
  if (!list.length) return 0;
  const sum = list.reduce((acc, s) => acc + Math.min(3, Math.max(0, data.skills[s.key] ?? 0)), 0);
  return Math.round((sum / (list.length * 3)) * 100);
}
export function shortSkillName(name: string): string {
  const map: Record<string, string> = {
    "Linux & Shell": "Linux", "Python / FastAPI": "Python", "Git & Collaboration": "Git",
    "Docker & Deployment": "Docker", "SQL & Data Modeling": "SQL", "Agent Primitives": "Agents",
    "LLM APIs & Prompting": "LLM APIs", "RAG & Search": "RAG", "LangGraph & Workflows": "LangGraph",
    "Evals & Benchmarks": "Evals", "LLM Serving & vLLM": "Serving", "Latency & Cost Optimization": "Latency",
    "AI System Design": "Sys Design", "Customer Scoping": "Scoping", "Runbooks & Delivery": "Runbooks",
  };
  return map[name] ?? (name.length > 14 ? `${name.slice(0, 13)}…` : name);
}
