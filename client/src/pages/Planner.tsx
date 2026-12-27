import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Star, Plus, Trash2, Flame, Download, ArrowRight, Check, Clock3, Battery, NotebookPen, Moon, Droplets, Footprints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  PLANNER_PRIORITIES, addDays, carryOverUndone, estimateAccuracy, exportICS, findOverlaps,
  formatDate, habitCompletion, habitStreak, minToTime, normalizePlanner, parseTags, plannerDaySummary,
  taskEndMin, timeToMin, todayStr, uid, type PlanTask, type Priority, type TrackerData,
} from "@/lib/tracker";

const emptyTaskForm = (date: string) => ({ title: "", date, start: "", end: "", estimateMin: 60, priority: "medium" as Priority, tags: "", note: "", top3: false });
const inputCls = "border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]";
const selCls = "h-10 w-full rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-3 text-sm text-[var(--t-ink)]";

export default function Planner({ data, setData }: { data: TrackerData; setData: React.Dispatch<React.SetStateAction<TrackerData>> }) {
  const planner = useMemo(() => normalizePlanner(data.planner), [data.planner]);
  const [date, setDate] = useState(todayStr());
  const [form, setForm] = useState(emptyTaskForm(todayStr()));
  const [habitName, setHabitName] = useState("");
  const [horizon, setHorizon] = useState<"day" | "week" | "month">("day");

  const patch = (fn: (p: ReturnType<typeof normalizePlanner>) => ReturnType<typeof normalizePlanner>) =>
    setData((d) => ({ ...d, planner: fn(normalizePlanner(d.planner)) }));

  const dayTasks = planner.tasks.filter((t) => t.date === date);
  const backlog = planner.tasks.filter((t) => !t.done && !t.start);
  const top3 = dayTasks.filter((t) => t.top3 && !t.done);
  const overlaps = useMemo(() => new Set(findOverlaps(planner.tasks, date)), [planner.tasks, date]);
  const scheduled = dayTasks.filter((t) => timeToMin(t.start) !== null).sort((a, b) => a.start.localeCompare(b.start));
  const unscheduledToday = dayTasks.filter((t) => timeToMin(t.start) === null);
  const plannedMin = scheduled.reduce((s, t) => s + ((taskEndMin(t) ?? 0) - (timeToMin(t.start) ?? 0)), 0);
  const acc = estimateAccuracy(planner.tasks);
  const wellness = planner.wellness[date] ?? {};
  const review = planner.reviews[date] ?? { shipped: "", slipped: "", tweak: "" };
  const weekStart = addDays(date, -((parseDateDay(date) + 6) % 7));
  const weekReviews = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter((d) => planner.reviews[d]?.shipped);

  function parseDateDay(s: string) { return new Date(s + "T00:00:00").getDay(); }
  function jump(d: string) { setDate(d); setForm((f) => ({ ...f, date: d })); }

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Task title required."); return; }
    if (form.top3 && dayTasks.filter((t) => t.top3 && !t.done).length >= 3 && form.date === date) { toast.error("Top 3 is full for this day (max 3)."); return; }
    if (form.start && form.end && form.end <= form.start) { toast.error("End time must be after start time."); return; }
    const t: PlanTask = {
      id: uid(), title: form.title.trim(), date: form.date, start: form.start, end: form.end,
      estimateMin: Math.max(0, form.estimateMin || 0), actualMin: 0, priority: form.priority,
      tags: parseTags(form.tags), note: form.note.trim(), done: false, top3: form.top3, createdAt: Date.now(),
    };
    patch((p) => ({ ...p, tasks: [t, ...p.tasks] }));
    setForm(emptyTaskForm(form.date));
    toast.success("Task added" + (t.start ? ` at ${t.start}` : " to backlog") + ".");
  };

  const updateTask = (id: string, up: Partial<PlanTask>) => patch((p) => ({ ...p, tasks: p.tasks.map((t) => t.id === id ? { ...t, ...up } : t) }));
  const deleteTask = (id: string) => patch((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }));

  const toggleTop3 = (t: PlanTask) => {
    if (!t.top3 && dayTasks.filter((x) => x.top3 && !x.done).length >= 3) { toast.error("Top 3 full — untag another task first."); return; }
    updateTask(t.id, { top3: !t.top3 });
  };

  const doCarryOver = () => {
    const { planner: next, moved } = carryOverUndone(planner, todayStr());
    if (!moved) { toast.info("No past undone tasks to carry over."); return; }
    setData((d) => ({ ...d, planner: next }));
    toast.success(`Carried ${moved} undone task${moved === 1 ? "" : "s"} to today.`);
  };

  const addHabit = () => {
    const name = habitName.trim();
    if (!name) return;
    if (planner.habits.length >= 5) { toast.error("Max 5 habits — remove one first. Keeps focus, avoids burnout."); return; }
    patch((p) => ({ ...p, habits: [...p.habits, { id: uid(), name }] }));
    setHabitName(""); toast.success(`Habit "${name}" added.`);
  };

  const toggleHabit = (id: string, d: string) => patch((p) => {
    const log = { ...(p.habitLog[id] ?? {}) };
    if (log[d]) delete log[d]; else log[d] = true;
    return { ...p, habitLog: { ...p.habitLog, [id]: log } };
  });

  const setWellness = (k: "sleepH" | "waterGlasses" | "movementMin" | "mood", v: number) =>
    patch((p) => ({ ...p, wellness: { ...p.wellness, [date]: { ...p.wellness[date], [k]: v } } }));

  const setReview = (k: "shipped" | "slipped" | "tweak", v: string) =>
    patch((p) => ({ ...p, reviews: { ...p.reviews, [date]: { ...(p.reviews[date] ?? { shipped: "", slipped: "", tweak: "" }), [k]: v } } }));

  const monthDays = Array.from({ length: 30 }, (_, i) => addDays(date.slice(0, 8) + "01", i)).filter((d) => d.slice(0, 7) === date.slice(0, 7));

  return (
    <section className="mt-6 space-y-4">
      {/* Date + horizon anchors */}
      <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock className="h-4 w-4 text-[var(--t-study)]" /> {formatDate(date)}</h3>
          <span className="text-xs text-[var(--t-ink-3)]">Day anchor — everything below is for this date.</span>
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" className={inputCls} onClick={() => jump(addDays(date, -1))}>← Prev</Button>
            <Button size="sm" variant="outline" className={inputCls} onClick={() => jump(todayStr())}>Today</Button>
            <Button size="sm" variant="outline" className={inputCls} onClick={() => jump(addDays(date, 1))}>Next →</Button>
            <Input type="date" value={date} max={addDays(todayStr(), 365)} onChange={(e) => jump(e.target.value)} className={cn("h-9 w-44", inputCls)} aria-label="Planner date" />
          </div>
        </div>
        <div className="mt-3 flex gap-1" role="tablist" aria-label="Horizon">
          {(["day", "week", "month"] as const).map((h) => (
            <button key={h} role="tab" aria-selected={horizon === h} onClick={() => setHorizon(h)}
              className={cn("rounded-md px-3 py-1.5 text-xs font-medium capitalize", horizon === h ? "bg-[var(--t-ink)] text-white" : "border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-ink)]")}>{h} view</button>
          ))}
          <span className="ml-auto text-xs text-[var(--t-ink-3)]">Horizon: {date.slice(0, 7)} · Phase by month in Roadmap</span>
        </div>
        {horizon === "week" && (
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d) => {
              const n = planner.tasks.filter((t) => t.date === d).length;
              const dn = planner.tasks.filter((t) => t.date === d && t.done).length;
              return <button key={d} onClick={() => jump(d)} className={cn("rounded-lg border p-2 text-center text-xs", d === date ? "border-[var(--t-ink)] bg-[var(--t-sidebar)] font-semibold" : "border-[var(--t-border)] bg-[var(--t-bg)]")}>
                <span className="block">{new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" })}</span>
                <span className="block font-mono">{d.slice(8)}</span><span className="text-[var(--t-ink-3)]">{dn}/{n}</span>
              </button>;
            })}
          </div>
        )}
        {horizon === "month" && (
          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:grid-cols-10">
            {monthDays.map((d) => {
              const n = planner.tasks.filter((t) => t.date === d && !t.done).length;
              return <button key={d} onClick={() => jump(d)} className={cn("rounded-md border px-1 py-1.5 text-center text-[11px] font-mono", d === date ? "border-[var(--t-ink)] bg-[var(--t-sidebar)] font-bold" : "border-[var(--t-border)] bg-[var(--t-bg)]")}>{d.slice(8)}{n ? ` ·${n}` : ""}</button>;
            })}
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {/* Top 3 */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Star className="h-4 w-4 text-[var(--t-reflect)]" /> Top 3 — {formatDate(date)} <span className="text-xs font-normal text-[var(--t-ink-3)]">{top3.length}/3 starred. Star any task below.</span></h3>
            {top3.length === 0 ? <p className="mt-2 text-sm text-[var(--t-ink-2)]">Nothing starred yet. Pick the 3 that matter today — the rest is backlog.</p> : (
              <ul className="mt-2 space-y-1.5">{top3.map((t) => <li key={t.id} className="flex items-center gap-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-2 text-sm"><Star className="h-3.5 w-3.5 fill-[var(--t-reflect)] text-[var(--t-reflect)]" />{t.title}<span className="ml-auto font-mono text-xs text-[var(--t-ink-3)]">{t.start || "no time"}</span></li>)}</ul>
            )}
          </div>

          {/* Timeline */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Clock3 className="h-4 w-4 text-[var(--t-coding)]" /> Day timeline <span className="text-xs font-normal text-[var(--t-ink-3)]">{(plannedMin / 60).toFixed(1)}h scheduled · buffer = gaps between blocks</span></h3>
            {overlaps.size > 0 && <p className="mt-2 rounded-md bg-[var(--t-chip-amber-bg)] px-3 py-2 text-xs font-medium text-[var(--t-reflect)]">⚠ {overlaps.size} block(s) overlap — the plan does not physically fit. Move one.</p>}
            {scheduled.length === 0 && unscheduledToday.length === 0 ? <p className="mt-2 text-sm text-[var(--t-ink-2)]">No tasks this day. Add one below, or pull from backlog.</p> : (
              <ol className="mt-3 space-y-1.5">
                {scheduled.map((t) => (
                  <li key={t.id} className={cn("flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm", overlaps.has(t.id) ? "border-[var(--t-danger)] bg-[var(--t-bg)]" : "border-[var(--t-border)] bg-[var(--t-bg)]", t.done && "opacity-60")}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLANNER_PRIORITIES.find((p) => p.key === t.priority)?.color }} />
                    <button onClick={() => updateTask(t.id, { done: !t.done })} aria-label={t.done ? "Mark not done" : "Mark done"} className="flex h-5 w-5 items-center justify-center rounded border border-[var(--t-border)]">{t.done && <Check className="h-3.5 w-3.5" />}</button>
                    <span className={cn("font-mono text-xs", t.done && "line-through")}>{t.start}–{minToTime(taskEndMin(t)!)}</span>
                    <span className={cn("min-w-0 flex-1", t.done && "line-through")}>{t.title}</span>
                    {t.carriedFrom && <span className="rounded bg-[var(--t-border-soft)] px-1.5 py-0.5 text-[10px]">carried from {t.carriedFrom}</span>}
                    <button onClick={() => toggleTop3(t)} aria-label="Toggle Top 3" className={t.top3 ? "text-[var(--t-reflect)]" : "text-[var(--t-ink-3)]"}><Star className={cn("h-4 w-4", t.top3 && "fill-[var(--t-reflect)]")} /></button>
                    <button onClick={() => deleteTask(t.id)} aria-label="Delete task" className="text-[var(--t-ink-3)] hover:text-[var(--t-danger)]"><Trash2 className="h-4 w-4" /></button>
                    <span className="flex w-full items-center gap-2 pl-7 text-[11px] text-[var(--t-ink-3)]">
                      est <input type="number" min={0} value={t.estimateMin || ""} placeholder="0" onChange={(e) => updateTask(t.id, { estimateMin: Math.max(0, Number(e.target.value) || 0) })} className="w-14 rounded border border-[var(--t-border)] bg-[var(--t-surface)] px-1 py-0.5 font-mono" aria-label="Estimate minutes" />m ·
                      actual <input type="number" min={0} value={t.actualMin || ""} placeholder="—" onChange={(e) => updateTask(t.id, { actualMin: Math.max(0, Number(e.target.value) || 0) })} className="w-14 rounded border border-[var(--t-border)] bg-[var(--t-surface)] px-1 py-0.5 font-mono" aria-label="Actual minutes" />m
                      {t.estimateMin > 0 && t.actualMin > 0 && <span>{t.actualMin >= t.estimateMin ? "over" : "under"} by {Math.abs(t.actualMin - t.estimateMin)}m</span>}
                      {t.tags.map((x) => <span key={x} className="rounded-full border border-[var(--t-border)] px-1.5 py-px">#{x}</span>)}
                    </span>
                    {t.note && <span className="w-full pl-7 text-xs text-[var(--t-ink-2)]">{t.note}</span>}
                  </li>
                ))}
              </ol>
            )}
            {unscheduledToday.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--t-ink-3)]">Today, no time set</p>
                <ul className="mt-1.5 space-y-1.5">{unscheduledToday.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 rounded-lg border border-dashed border-[var(--t-border)] px-3 py-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLANNER_PRIORITIES.find((p) => p.key === t.priority)?.color }} />
                    <span className="flex-1">{t.title}</span>
                    <button onClick={() => deleteTask(t.id)} aria-label="Delete task" className="text-[var(--t-ink-3)] hover:text-[var(--t-danger)]"><Trash2 className="h-4 w-4" /></button>
                  </li>))}</ul>
              </div>
            )}
            <p className="mt-3 text-[11px] text-[var(--t-ink-3)]">Estimate accuracy: {acc.pairs ? `actual runs ${acc.avgRatio}× your estimates across ${acc.pairs} measured task(s). >1.0 = chronic under-estimating.` : "log estimate + actual on finished tasks to see your real multiplier."}</p>
          </div>

          {/* Add task */}
          <form onSubmit={addTask} className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Plus className="h-4 w-4" /> Add task / time block</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Title *</span><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Build RAG eval harness" className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Date</span><Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Priority</span>
                <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as Priority }))} className={selCls}>{PLANNER_PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Start (blank = backlog)</span><Input type="time" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">End (blank = start + estimate)</span><Input type="time" value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))} className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Estimate (minutes)</span><Input type="number" min={0} value={form.estimateMin} onChange={(e) => setForm((f) => ({ ...f, estimateMin: Math.max(0, Number(e.target.value) || 0) }))} className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Tags</span><Input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="rag evals" className={inputCls} /></label>
              <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Note / why</span><Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="Context, links, why this exists" className={inputCls} /></label>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.top3} onChange={(e) => setForm((f) => ({ ...f, top3: e.target.checked }))} className="h-4 w-4 accent-[var(--t-reflect)]" /> Star as Top 3 (max 3/day)</label>
            <Button type="submit" className="mt-3 bg-[var(--t-ink)] font-semibold text-white hover:opacity-90">Add task</Button>
          </form>

          {/* Backlog */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">Backlog — flexible list <span className="text-xs font-normal text-[var(--t-ink-3)]">No time set. Schedule or carry-over moves them.</span>
              <Button size="sm" variant="outline" className={cn("ml-auto", inputCls)} onClick={doCarryOver}>Carry over past undone → today</Button></h3>
            {backlog.length === 0 ? <p className="mt-2 text-sm text-[var(--t-ink-2)]">Backlog empty. Add a task with no start time.</p> : (
              <ul className="mt-2 space-y-1.5">{backlog.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PLANNER_PRIORITIES.find((p) => p.key === t.priority)?.color }} />
                  <span className="min-w-0 flex-1">{t.title} <span className="text-[11px] text-[var(--t-ink-3)]">· {t.date}{t.estimateMin ? ` · est ${t.estimateMin}m` : ""}</span></span>
                  <input type="time" defaultValue={t.start} aria-label={`Start time for ${t.title}`} className="h-8 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-1.5 text-xs" onChange={(e) => { if (e.target.value) { updateTask(t.id, { date, start: e.target.value }); toast.success(`Scheduled ${t.title} at ${e.target.value} on ${date}.`); } }} />
                  <Button size="sm" variant="outline" className={inputCls} onClick={() => { updateTask(t.id, { date }); toast.success(`Moved to ${date} (still no time — in today's unscheduled list).`); }}>To {date.slice(5)} <ArrowRight className="ml-1 h-3 w-3" /></Button>
                  <button onClick={() => deleteTask(t.id)} aria-label="Delete task" className="text-[var(--t-ink-3)] hover:text-[var(--t-danger)]"><Trash2 className="h-4 w-4" /></button>
                </li>))}</ul>
            )}
            <p className="mt-2 text-[11px] text-[var(--t-ink-3)]">Carry-over moves every undone task dated before today to today and clears its Top 3 star, so yesterday's priorities don't silently become today's.</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Habits */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Flame className="h-4 w-4 text-[var(--t-reflect)]" /> Habits <span className="text-xs font-normal text-[var(--t-ink-3)]">max 5 · {planner.habits.length}/5</span></h3>
            <div className="mt-2 flex gap-1.5">
              <Input value={habitName} onChange={(e) => setHabitName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addHabit(); } }} placeholder="e.g. No phone till 9am" className={inputCls} aria-label="New habit" />
              <Button size="sm" onClick={addHabit} className="bg-[var(--t-ink)] text-white hover:opacity-90">Add</Button>
            </div>
            {planner.habits.length === 0 ? <p className="mt-2 text-sm text-[var(--t-ink-2)]">Add 3–5 daily habits. Tick them for the selected date.</p> : (
              <ul className="mt-2 space-y-2">{planner.habits.map((h) => {
                const log = planner.habitLog[h.id] ?? {};
                const done = !!log[date];
                return <li key={h.id} className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-2">
                  <div className="flex items-center gap-2 text-sm">
                    <button onClick={() => toggleHabit(h.id, date)} aria-pressed={done} aria-label={`Toggle ${h.name} for ${date}`} className={cn("flex h-5 w-5 items-center justify-center rounded border", done ? "bg-[var(--t-coding)] text-white" : "border-[var(--t-border)]")}>{done && <Check className="h-3.5 w-3.5" />}</button>
                    <span className={cn("flex-1", done && "line-through")}>{h.name}</span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-xs text-[var(--t-reflect)]"><Flame className="h-3 w-3" />{habitStreak(log)}</span>
                    <span className="font-mono text-xs text-[var(--t-ink-3)]">{habitCompletion(log, 30)}%/30d</span>
                    <button onClick={() => patch((p) => ({ ...p, habits: p.habits.filter((x) => x.id !== h.id) }))} aria-label={`Remove ${h.name}`} className="text-[var(--t-ink-3)] hover:text-[var(--t-danger)]"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="mt-1.5 flex gap-1 pl-7">{Array.from({ length: 7 }, (_, i) => addDays(date, i - 6)).map((d) => <span key={d} title={d} className={cn("h-2.5 w-2.5 rounded-[3px] border border-[var(--t-border)]", log[d] ? "bg-[var(--t-coding)]" : "bg-transparent")} />)}</div>
                </li>;
              })}</ul>
            )}
          </div>

          {/* Wellness */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Battery className="h-4 w-4 text-[var(--t-reflect)]" /> Wellness — {date.slice(5)}</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--t-ink-2)]"><Moon className="h-3.5 w-3.5" /> Sleep (h)</span><Input type="number" step="0.5" min={0} max={24} value={wellness.sleepH ?? ""} onChange={(e) => setWellness("sleepH", Number(e.target.value) || 0)} className={inputCls} aria-label="Sleep hours" /></label>
              <label className="block"><span className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--t-ink-2)]"><Droplets className="h-3.5 w-3.5" /> Water (glasses)</span><Input type="number" min={0} value={wellness.waterGlasses ?? ""} onChange={(e) => setWellness("waterGlasses", Math.max(0, Number(e.target.value) || 0))} className={inputCls} aria-label="Water glasses" /></label>
              <label className="block"><span className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--t-ink-2)]"><Footprints className="h-3.5 w-3.5" /> Movement (min)</span><Input type="number" min={0} value={wellness.movementMin ?? ""} onChange={(e) => setWellness("movementMin", Math.max(0, Number(e.target.value) || 0))} className={inputCls} aria-label="Movement minutes" /></label>
              <div><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Mood /5</span>
                <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setWellness("mood", wellness.mood === n ? 0 : n)} aria-pressed={wellness.mood === n} className={cn("flex-1 rounded-md border py-2 text-xs font-semibold", wellness.mood === n ? "border-[var(--t-ink)] bg-[var(--t-ink)] text-white" : "border-[var(--t-border)] bg-[var(--t-surface)]")}>{n}</button>)}</div></div>
            </div>
            <p className="mt-2 text-[11px] text-[var(--t-ink-3)]">Saved per day. Correlate with Analytics energy later — honest logs beat perfect ones.</p>
          </div>

          {/* Scratchpad */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><NotebookPen className="h-4 w-4 text-[var(--t-study)]" /> Scratchpad</h3>
            <Textarea value={planner.scratchpad} onChange={(e) => patch((p) => ({ ...p, scratchpad: e.target.value }))} rows={5} placeholder="Quick captures, links, meeting notes — why tasks exist…" className={cn("mt-2", inputCls)} aria-label="Scratchpad" />
            <p className="mt-1 text-[11px] text-[var(--t-ink-3)]">Auto-saves as you type. Included in JSON backup.</p>
          </div>

          {/* Review */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="text-sm font-semibold">End-of-day review — {date.slice(5)}</h3>
            <label className="mt-2 block"><span className="mb-1 block text-xs font-medium text-[var(--t-coding)]">What shipped?</span><Textarea value={review.shipped} onChange={(e) => setReview("shipped", e.target.value)} rows={2} className={inputCls} /></label>
            <label className="mt-2 block"><span className="mb-1 block text-xs font-medium text-[var(--t-danger)]">What slipped?</span><Textarea value={review.slipped} onChange={(e) => setReview("slipped", e.target.value)} rows={2} className={inputCls} /></label>
            <label className="mt-2 block"><span className="mb-1 block text-xs font-medium text-[var(--t-study)]">One tweak for tomorrow</span><Textarea value={review.tweak} onChange={(e) => setReview("tweak", e.target.value)} rows={2} className={inputCls} /></label>
            {weekReviews.length > 0 && (
              <div className="mt-3 border-t border-[var(--t-border)] pt-2">
                <p className="text-xs font-semibold text-[var(--t-ink-2)]">This week ({weekStart} → {addDays(weekStart, 6)})</p>
                <ul className="mt-1 space-y-1 text-xs text-[var(--t-ink-2)]">{weekReviews.map((d) => <li key={d}><span className="font-mono">{d.slice(5)}</span> — {planner.reviews[d].shipped}</li>)}</ul>
              </div>
            )}
          </div>

          {/* Calendar export */}
          <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Download className="h-4 w-4 text-[var(--t-study)]" /> Calendar</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--t-ink-2)]">Export timed blocks as <b>.ics</b> and import into Google / Apple / Outlook Calendar. One-way only — true two-way sync needs an account server, which this offline tracker deliberately doesn't have. Your JSON backup still holds everything.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className={inputCls} onClick={() => exportICS(data)}>Export .ics</Button>
              <Button size="sm" variant="outline" className={inputCls} onClick={() => { void navigator.clipboard?.writeText(plannerDaySummary(data, date)).then(() => toast.success("Day summary copied.")).catch(() => toast.error("Clipboard blocked.")); }}>Copy day summary</Button>
            </div>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3 font-mono text-[11px] text-[var(--t-ink-2)]">{plannerDaySummary(data, date)}</pre>
          </div>
        </div>
      </div>
    </section>
  );
}
