import { useCloudSync, BASE_KEY } from "@/lib/useCloudSync";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Flame,
  CalendarCheck2,
  Target,
  Clock3,
  NotebookPen,
  Map as MapIcon,
  Sparkles,
  BarChart3,
  Download,
  Upload,
  Trash2,
  Pencil,
  BedDouble,
  Check,
  Gauge,
  CalendarDays,
  LayoutTemplate,
  Plus,
  Search,
  ChevronDown,
  ArrowUpDown,
  Columns3,
  Eye,
  ListTodo,
  Rocket,
  BookOpen,
  Code2,
  PenLine,
  Coffee,
  GraduationCap,
  Sun,
  Moon,
  Sunset,
  Circle,
  Battery,
  Copy,
  Undo2,
  Tag,
  Share2,
  CalendarRange,
  CalendarClock,
  SlidersHorizontal,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  ComposedChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import SessionTimer from "@/components/SessionTimer";
import Planner from "./Planner";
import { useTheme, type ThemeName } from "@/contexts/ThemeContext";
import {
  PHASES,
  SEGMENTS,
  SKILLS,
  SKILL_LEVELS,
  SKILL_LEVEL_COLORS,
  GOAL_HOURS,
  DAILY_TARGET_MIN,
  normalizeSettings,
  computeStats,
  entryMinutes,
  exportCSV,
  exportJSON,
  fmtHours,
  fmtMinutes,
  formatDate,
  lastNDays,
  lastNMonths,
  loadData,
  parseImport,
  parseTags,
  saveData,
  SUGGESTED_TAGS,
  todayStr,
  uid,
  weeklySummary,
  allSkills,
  skillReadiness,
  shortSkillName,
  slugifySkill,
  SKILL_SUGGESTIONS,
  type CustomTemplate,
  type LogEntry,
  type PhaseId,
  type SegmentKey,
  type Skill,
  type TrackerData,
} from "@/lib/tracker";
import { cn } from "@/lib/utils";

type View = "logger" | "planner" | "database" | "roadmap" | "skills" | "analytics" | "settings";
const VIEWS: { key: View; label: string; icon: typeof NotebookPen; desc: string }[] = [
  { key: "logger", label: "Daily Logger", icon: NotebookPen, desc: "Log today, reflect honestly" },
  { key: "planner", label: "Planner", icon: CalendarClock, desc: "Top 3, time blocks, habits & reviews" },
  { key: "database", label: "Session Database", icon: Columns3, desc: "Every session as a Notion-style table" },
  { key: "roadmap", label: "Roadmap", icon: MapIcon, desc: "24 months, 4 phases" },
  { key: "skills", label: "Skills", icon: Sparkles, desc: "Mastery matrix & readiness radar" },
  { key: "analytics", label: "Analytics", icon: BarChart3, desc: "Graphs that tell the truth" },
  { key: "settings", label: "Settings", icon: SlidersHorizontal, desc: "Goals, theme and backups" },
];

function viewFromHash(): View {
  const h = window.location.hash.replace("#", "");
  return VIEWS.some((v) => v.key === h) ? (h as View) : "logger";
}

const emptyForm = () => ({
  date: todayStr(),
  studyMin: 45,
  codingMin: 90,
  reflectMin: 15,
  phase: 1 as PhaseId,
  learned: "",
  blocker: "",
  decision: "",
  isRest: false,
  energy: 0 as 0 | 1 | 2 | 3 | 4 | 5,
  tags: "",
});

/* ---------------- Templates (Notion-style one-click entries) ---------------- */
interface Template {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  phase: PhaseId;
  studyMin: number;
  codingMin: number;
  reflectMin: number;
  learned: string;
  blocker: string;
  decision: string;
  note: string;
}

const TEMPLATES: Template[] = [
  {
    id: "deep-build",
    name: "Deep Build Day",
    icon: <Code2 className="h-4 w-4" />,
    color: "var(--t-coding)",
    phase: 2,
    studyMin: 30,
    codingMin: 120,
    reflectMin: 15,
    learned: "Built: ",
    blocker: "",
    decision: "Chose ",
    note: "Full 2h45m · agent-building heavy",
  },
  {
    id: "concepts",
    name: "Concept & Paper Day",
    icon: <BookOpen className="h-4 w-4" />,
    color: "var(--t-study)",
    phase: 1,
    studyMin: 105,
    codingMin: 45,
    reflectMin: 15,
    learned: "Studied: ",
    blocker: "",
    decision: "Key idea to apply: ",
    note: "Reading-first · papers, docs, courses",
  },
  {
    id: "eval",
    name: "Evals & Hardening",
    icon: <Gauge className="h-4 w-4" />,
    color: "#6940a5",
    phase: 3,
    studyMin: 45,
    codingMin: 90,
    reflectMin: 15,
    learned: "Measured: ",
    blocker: "Failure mode found: ",
    decision: "Guardrail / fix: ",
    note: "Benchmarks, LLM-as-Judge, latency",
  },
  {
    id: "capstone",
    name: "Capstone / Scoping",
    icon: <Rocket className="h-4 w-4" />,
    color: "var(--t-reflect)",
    phase: 4,
    studyMin: 45,
    codingMin: 75,
    reflectMin: 30,
    learned: "Scoped / shipped: ",
    blocker: "Customer risk: ",
    decision: "Runbook update: ",
    note: "Enterprise-style delivery practice",
  },
  {
    id: "light",
    name: "Light Day (1h)",
    icon: <Coffee className="h-4 w-4" />,
    color: "var(--t-ink-2)",
    phase: 1,
    studyMin: 25,
    codingMin: 30,
    reflectMin: 5,
    learned: "",
    blocker: "",
    decision: "",
    note: "Busy day · protect the streak",
  },
  {
    id: "rest",
    name: "Rest / Holiday",
    icon: <BedDouble className="h-4 w-4" />,
    color: "var(--t-danger)",
    phase: 1,
    studyMin: 0,
    codingMin: 0,
    reflectMin: 0,
    learned: "",
    blocker: "",
    decision: "",
    note: "Pauses streak · recovery counts",
  },
];

const tooltipStyle = {
  backgroundColor: "var(--t-surface)",
  border: "1px solid var(--t-border)",
  borderRadius: 8,
  color: "var(--t-ink)",
  fontSize: 12,
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
} as const;

const axisTick = { fill: "var(--t-ink-2)", fontSize: 11 } as const;

/* Custom (user-created) templates */
const TEMPLATE_ICONS: { key: string; label: string; node: React.ReactNode }[] = [
  { key: "code", label: "Code", node: <Code2 className="h-4 w-4" /> },
  { key: "book", label: "Book", node: <BookOpen className="h-4 w-4" /> },
  { key: "pen", label: "Pen", node: <PenLine className="h-4 w-4" /> },
  { key: "rocket", label: "Rocket", node: <Rocket className="h-4 w-4" /> },
  { key: "gauge", label: "Gauge", node: <Gauge className="h-4 w-4" /> },
  { key: "coffee", label: "Coffee", node: <Coffee className="h-4 w-4" /> },
  { key: "bed", label: "Rest", node: <BedDouble className="h-4 w-4" /> },
  { key: "flame", label: "Flame", node: <Flame className="h-4 w-4" /> },
  { key: "sparkles", label: "Sparkles", node: <Sparkles className="h-4 w-4" /> },
  { key: "target", label: "Target", node: <Target className="h-4 w-4" /> },
];
const TEMPLATE_COLORS = ["var(--t-coding)", "var(--t-study)", "var(--t-reflect)", "#6940a5", "var(--t-danger)", "var(--t-ink-2)"];
function templateIcon(key: string): React.ReactNode {
  return TEMPLATE_ICONS.find((i) => i.key === key)?.node ?? TEMPLATE_ICONS[0].node;
}
const emptyTemplateForm = () => ({
  name: "",
  note: "",
  phase: 1 as PhaseId,
  studyMin: 45,
  codingMin: 90,
  reflectMin: 15,
  learned: "",
  blocker: "",
  decision: "",
  isRest: false,
  color: "var(--t-coding)",
  icon: "code",
});

export default function Home() {
  const { theme, setTheme } = useTheme();
  const [data, setData] = useState<TrackerData>(() => loadData());
  const [view, setView] = useState<View>(() => viewFromHash());
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<string | null>(null);
  const [range, setRange] = useState<"14d" | "30d" | "6m">("14d");
  const [dbSearch, setDbSearch] = useState("");
  const [dbPhase, setDbPhase] = useState<"all" | PhaseId>("all");
  const [dbSort, setDbSort] = useState<"new" | "old" | "hours">("new");
  const [showTemplateBuilder, setShowTemplateBuilder] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] = useState(emptyTemplateForm);
  const [showSkillBuilder, setShowSkillBuilder] = useState(false);
  const [editingSkillKey, setEditingSkillKey] = useState<string | null>(null);
  const [skillForm, setSkillForm] = useState({ name: "", description: "", phase: 1 as PhaseId });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { saveData(data); }, [data]);
  const sync = useCloudSync(data, setData);
  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const stats = useMemo(() => computeStats(data), [data]);

  useEffect(() => {
    if (!editingId && !activeTemplate) setForm((f) => ({ ...f, phase: stats.currentPhase }));
  }, [stats.currentPhase, editingId, activeTemplate]);

  const totalFormMin = form.studyMin + form.codingMin + form.reflectMin;

  const go = (v: View) => { setView(v); window.location.hash = v; };

  const applyTimer = (segment: SegmentKey, minutes: number) => {
    setForm((f) => ({
      ...f,
      isRest: false,
      [segment === "study" ? "studyMin" : segment === "coding" ? "codingMin" : "reflectMin"]: minutes,
    }));
    go("logger");
    toast.success(`${minutes}m applied to today's entry`);
  };

  const applyTemplate = (t: Template) => {
    setActiveTemplate(t.id);
    setEditingId(null);
    setForm({
      date: todayStr(),
      studyMin: t.studyMin,
      codingMin: t.codingMin,
      reflectMin: t.reflectMin,
      phase: t.phase,
      learned: t.learned,
      blocker: t.blocker,
      decision: t.decision,
      isRest: t.id === "rest",
      energy: 0 as 0 | 1 | 2 | 3 | 4 | 5,
      tags: "",
    });
    go("logger");
    toast.success(`Template “${t.name}” applied — tweak and log it.`);
  };

  const customTemplates = data.customTemplates ?? [];

  const applyCustomTemplate = (t: CustomTemplate) => {
    setActiveTemplate(t.id);
    setEditingId(null);
    setForm({
      date: todayStr(),
      studyMin: t.studyMin,
      codingMin: t.codingMin,
      reflectMin: t.reflectMin,
      phase: t.phase,
      learned: t.learned,
      blocker: t.blocker,
      decision: t.decision,
      isRest: t.isRest,
      energy: 0 as 0 | 1 | 2 | 3 | 4 | 5,
      tags: "",
    });
    go("logger");
    toast.success(`Template “${t.name}” applied — tweak and log it.`);
  };

  const openNewTemplate = () => {
    setEditingTemplateId(null);
    setTemplateForm(emptyTemplateForm());
    setShowTemplateBuilder(true);
  };

  const openEditTemplate = (t: CustomTemplate) => {
    setEditingTemplateId(t.id);
    setTemplateForm({
      name: t.name, note: t.note, phase: t.phase,
      studyMin: t.studyMin, codingMin: t.codingMin, reflectMin: t.reflectMin,
      learned: t.learned, blocker: t.blocker, decision: t.decision,
      isRest: t.isRest, color: t.color, icon: t.icon,
    });
    setShowTemplateBuilder(true);
  };

  const saveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = templateForm.name.trim();
    if (!name) { toast.error("Give your template a name first."); return; }
    if (!templateForm.isRest && templateForm.studyMin + templateForm.codingMin + templateForm.reflectMin <= 0) {
      toast.error("Add at least a few minutes, or mark it as a rest template.");
      return;
    }
    const tpl: CustomTemplate = {
      id: editingTemplateId ?? uid(),
      name,
      note: templateForm.note.trim(),
      phase: templateForm.phase,
      studyMin: templateForm.isRest ? 0 : Math.max(0, templateForm.studyMin),
      codingMin: templateForm.isRest ? 0 : Math.max(0, templateForm.codingMin),
      reflectMin: templateForm.isRest ? 0 : Math.max(0, templateForm.reflectMin),
      learned: templateForm.learned,
      blocker: templateForm.blocker,
      decision: templateForm.decision,
      isRest: templateForm.isRest,
      color: templateForm.color,
      icon: templateForm.icon,
    };
    setData((d) => ({
      ...d,
      customTemplates: editingTemplateId
        ? (d.customTemplates ?? []).map((x) => (x.id === editingTemplateId ? tpl : x))
        : [...(d.customTemplates ?? []), tpl],
    }));
    setShowTemplateBuilder(false);
    setEditingTemplateId(null);
    setTemplateForm(emptyTemplateForm());
    toast.success(editingTemplateId ? `Template "${name}" updated.` : `Template "${name}" added — find it below.`);
  };

  const deleteTemplate = (t: CustomTemplate) => {
    setData((d) => ({ ...d, customTemplates: (d.customTemplates ?? []).filter((x) => x.id !== t.id) }));
    if (activeTemplate === t.id) setActiveTemplate(null);
    toast.success(`Template "${t.name}" deleted.`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.isRest && totalFormMin <= 0) {
      toast.error("Enter at least a few minutes, or mark it as a rest day.");
      return;
    }
    const entry: LogEntry = {
      id: editingId ?? uid(),
      date: form.date,
      type: form.isRest ? "rest" : "session",
      studyMin: form.isRest ? 0 : form.studyMin,
      codingMin: form.isRest ? 0 : form.codingMin,
      reflectMin: form.isRest ? 0 : form.reflectMin,
      phase: form.phase,
      learned: form.learned.trim(),
      blocker: form.blocker.trim(),
      decision: form.decision.trim(),
      createdAt: editingId ? (data.logs.find((l) => l.id === editingId)?.createdAt ?? Date.now()) : Date.now(),
      energy: form.isRest || form.energy === 0 ? undefined : form.energy,
      tags: form.isRest ? undefined : parseTags(form.tags),
    };
    setData((d) => ({
      ...d,
      logs: editingId ? d.logs.map((l) => (l.id === editingId ? entry : l)) : [entry, ...d.logs],
    }));
    setEditingId(null);
    setActiveTemplate(null);
    setForm(emptyForm());
    toast.success(
      form.isRest
        ? "Rest day logged — streak paused, momentum kept."
        : editingId
          ? "Entry updated."
          : `Session logged: ${(totalFormMin / 60).toFixed(1)}h toward ${GOAL_HOURS}h.`
    );
  };

  const editEntry = (e: LogEntry) => {
    setEditingId(e.id);
    setActiveTemplate(null);
    setForm({
      date: e.date,
      studyMin: e.studyMin,
      codingMin: e.codingMin,
      reflectMin: e.reflectMin,
      phase: e.phase,
      learned: e.learned,
      blocker: e.blocker,
      decision: e.decision,
      isRest: e.type === "rest",
      energy: (e.energy ?? 0) as 0 | 1 | 2 | 3 | 4 | 5,
      tags: (e.tags ?? []).join(" "),
    });
    go("logger");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteEntry = (id: string) => {
    const removed = data.logs.find((l) => l.id === id);
    setData((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== id) }));
    if (editingId === id) { setEditingId(null); setForm(emptyForm()); }
    if (removed) {
      toast.success("Entry deleted.", {
        action: {
          label: "Undo",
          onClick: () => setData((d) => (d.logs.some((l) => l.id === removed.id) ? d : { ...d, logs: [removed, ...d.logs] })),
        },
      });
    } else {
      toast.success("Entry deleted.");
    }
  };

  const duplicateEntry = (e: LogEntry) => {
    const copy: LogEntry = { ...e, id: uid(), createdAt: Date.now() };
    setData((d) => ({ ...d, logs: [copy, ...d.logs] }));
    toast.success("Entry duplicated — find it at the top of Recent entries.");
  };

  const setSkill = (key: string, level: number) =>
    setData((d) => ({ ...d, skills: { ...d.skills, [key]: level } }));

  const visibleSkills = useMemo(() => allSkills(data), [data]);

  const saveCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const name = skillForm.name.trim();
    if (!name) { toast.error("Give the skill a name."); return; }
    const key = editingSkillKey ?? slugifySkill(name);
    if (!editingSkillKey && visibleSkills.some((s) => s.key === key)) { toast.error("A skill with that name already exists."); return; }
    const skill: Skill = { key, name, description: skillForm.description.trim(), phase: skillForm.phase, custom: true };
    setData((d) => ({
      ...d,
      customSkills: editingSkillKey
        ? (d.customSkills ?? []).map((x) => (x.key === editingSkillKey ? skill : x))
        : [...(d.customSkills ?? []), skill],
      hiddenSkills: (d.hiddenSkills ?? []).filter((k) => k !== key),
    }));
    setShowSkillBuilder(false); setEditingSkillKey(null);
    setSkillForm({ name: "", description: "", phase: 1 });
    toast.success(editingSkillKey ? `Skill "${name}" updated.` : `Skill "${name}" added — set its level below.`);
  };

  const addSuggestedSkill = (sug: { name: string; description: string; phase: PhaseId }) => {
    const key = slugifySkill(sug.name);
    if (visibleSkills.some((s) => s.key === key)) { toast.info(`"${sug.name}" is already in your matrix.`); return; }
    setData((d) => ({ ...d, customSkills: [...(d.customSkills ?? []), { ...sug, key, custom: true }], hiddenSkills: (d.hiddenSkills ?? []).filter((k) => k !== key) }));
    toast.success(`"${sug.name}" added.`);
  };

  const deleteCustomSkill = (s: Skill) => {
    setData((d) => {
      const skills = { ...d.skills }; delete skills[s.key];
      return { ...d, customSkills: (d.customSkills ?? []).filter((x) => x.key !== s.key), skills };
    });
    toast.success(`Skill "${s.name}" deleted.`);
  };

  const hideBuiltinSkill = (s: Skill) => {
    setData((d) => ({ ...d, hiddenSkills: [...new Set([...(d.hiddenSkills ?? []), s.key])] }));
    toast.success(`"${s.name}" hidden. Restore it below if needed.`);
  };

  const restoreSkill = (key: string) => setData((d) => ({ ...d, hiddenSkills: (d.hiddenSkills ?? []).filter((k) => k !== key) }));

  const toggleTopic = (topicId: string) =>
    setData((d) => ({ ...d, checklist: { ...d.checklist, [topicId]: !d.checklist[topicId] } }));

  const onImport = async (file: File) => {
    try {
      const imported = parseImport(await file.text());
      setData(imported);
      setForm(emptyForm());
      setEditingId(null);
      setActiveTemplate(null);
      toast.success(`Backup restored — ${imported.logs.length} entries loaded.`);
    } catch {
      toast.error("That file isn't a valid FDE Tracker backup.");
    }
  };


  const readiness = useMemo(() => skillReadiness(data), [data]);

  const sortedLogs = useMemo(
    () => [...data.logs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [data.logs]
  );

  const dbRows = useMemo(() => {
    let rows = sortedLogs;
    if (dbPhase !== "all") rows = rows.filter((e) => e.phase === dbPhase);
    const q = dbSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter((e) =>
        [e.learned, e.blocker, e.decision, e.date, e.type, (e.tags ?? []).join(" ")].join(" ").toLowerCase().includes(q)
      );
    }
    rows = [...rows].sort((a, b) => {
      if (dbSort === "old") return a.date.localeCompare(b.date);
      if (dbSort === "hours") return entryMinutes(b) - entryMinutes(a);
      return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
    });
    return rows;
  }, [sortedLogs, dbSearch, dbPhase, dbSort]);

  /* ---------- chart data ---------- */
  const chartData = useMemo(() => {
    if (range === "6m") return lastNMonths(data.logs, 6).map((m) => ({ label: m.label, hours: m.hours, study: 0, coding: 0, reflect: 0 }));
    const days = range === "30d" ? 30 : 14;
    const byDate = new Map<string, { study: number; coding: number; reflect: number }>();
    for (const e of data.logs) {
      if (e.type !== "session") continue;
      const cur = byDate.get(e.date) ?? { study: 0, coding: 0, reflect: 0 };
      cur.study += e.studyMin; cur.coding += e.codingMin; cur.reflect += e.reflectMin;
      byDate.set(e.date, cur);
    }
    const out: { label: string; hours: number; study: number; coding: number; reflect: number }[] = [];
    const today = todayStr();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today + "T00:00:00");
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const v = byDate.get(key) ?? { study: 0, coding: 0, reflect: 0 };
      out.push({
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        hours: Math.round(((v.study + v.coding + v.reflect) / 60) * 100) / 100,
        study: Math.round((v.study / 60) * 100) / 100,
        coding: Math.round((v.coding / 60) * 100) / 100,
        reflect: Math.round((v.reflect / 60) * 100) / 100,
      });
    }
    return out;
  }, [data.logs, range]);

  const cumulative = useMemo(() => {
    const rows = lastNDays(data.logs, 30);
    let cum = 0;
    return rows.map((r) => {
      cum += r.hours;
      return { label: r.label, actual: Math.round(cum * 100) / 100, ideal: Math.round((rows.indexOf(r) + 1) * (DAILY_TARGET_MIN / 60) * 100) / 100 };
    });
  }, [data.logs]);

  const segmentPie = SEGMENTS.map((s) => ({
    name: s.short,
    value: Math.round(stats.segmentMinutes[s.key]),
    color: s.color,
  })).filter((d) => d.value > 0);

  const phaseBars = PHASES.map((p) => ({
    name: p.short,
    hours: Math.round((stats.phaseMinutes[p.id] / 60) * 10) / 10,
    target: p.targetHours,
    fill: p.color,
  }));

  const radarData = visibleSkills.map((s) => ({
    skill: shortSkillName(s.name),
    full: s.name,
    level: data.skills[s.key] ?? 0,
  }));

  const heatmap = useMemo(() => lastNDays(data.logs, 84), [data.logs]);

  const numField = (label: string, value: number, set: (n: number) => void, accent: string) => (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
        {label}
      </span>
      <div className="flex items-center gap-1">
        <Input
          type="number" min={0} max={1440} value={value}
          onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))}
          className="border-[var(--t-border)] bg-[var(--t-surface)] font-mono text-[var(--t-ink)]"
          aria-label={`${label} minutes`}
        />
        <span className="text-xs text-[var(--t-ink-3)]">min</span>
      </div>
    </label>
  );

  const activeView = VIEWS.find((v) => v.key === view) ?? VIEWS[0];

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[var(--t-ink)]">
      {/* ---------- Main ---------- */}
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-4xl px-4 pb-32 pt-8 sm:px-6 sm:pt-12">
          {/* Page title (Notion-style) */}
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0">
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--t-ink)]">{activeView.label}</h1>
              <p className="mt-1 text-sm text-[var(--t-ink-3)]">{stats.goalPct.toFixed(1)}% of {GOAL_HOURS}h · {stats.streak} day streak</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--t-ink)]">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--t-ink-2)]" />
                Day {stats.journeyDay} · Month {stats.journeyMonth}/24
              </span>
              {view !== "logger" && (
                <Button size="sm" onClick={() => go("logger")}><Plus className="mr-1 h-4 w-4" /> Log session</Button>
              )}
            </div>
          </div>

          {view === "analytics" && (<>
          {/* Stat row */}
          <section aria-label="Summary" className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard icon={<Target className="h-4 w-4 text-[var(--t-coding)]" />} label="Goal progress" value={fmtHours(stats.totalMinutes)} sub={`of ${GOAL_HOURS}h · ${stats.goalPct.toFixed(1)}%`} bar={stats.goalPct} />
            <StatCard icon={<Flame className="h-4 w-4 text-[var(--t-reflect)]" />} label="Current streak" value={`${stats.streak} day${stats.streak === 1 ? "" : "s"}`} sub="Rest days pause, never break" />
            <StatCard icon={<CalendarCheck2 className="h-4 w-4 text-[var(--t-study)]" />} label="Active days" value={`${stats.activeDays}`} sub={`${stats.restDays} rest day${stats.restDays === 1 ? "" : "s"} logged`} />
            <StatCard icon={<Gauge className="h-4 w-4 text-[#6940a5]" />} label="Pace vs plan" value={`${stats.pacePct}%`} sub={`expected ${fmtHours(stats.expectedMinutes)} by now`} />
          </section>

          {/* Phase stack */}
          <div className="mt-3 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--t-ink-2)]">
              <span className="font-semibold text-[var(--t-ink)]">24-month roadmap</span>
              <span className="font-mono">Month {stats.journeyMonth} of 24 · {PHASES[stats.currentPhase - 1].short}: {PHASES[stats.currentPhase - 1].name}</span>
              <span className="ml-auto font-mono">{fmtHours(stats.totalMinutes)} / {GOAL_HOURS}h</span>
            </div>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-[var(--t-border-soft)]">
              {PHASES.map((p) => {
                const pct = Math.min(100, (stats.phaseMinutes[p.id] / 60 / p.targetHours) * 100);
                return (
                  <div key={p.id} className="relative h-full" style={{ width: `${(p.targetHours / 1800) * 100}%` }} title={`${p.short} ${p.name}: ${pct.toFixed(1)}%`}>
                    <div className="absolute inset-y-0 left-0 transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: p.color }} />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {PHASES.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1.5 text-[11px] text-[var(--t-ink-2)]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.short} · {fmtHours(stats.phaseMinutes[p.id])}/{p.targetHours}h
                </span>
              ))}
            </div>
          </div>
          </>)}

          {/* ================= LOGGER ================= */}
          {view === "logger" && (
            <section className="mt-6 flex flex-col">
              {/* Templates strip */}
              <div className="order-last mt-4 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <LayoutTemplate className="h-4 w-4 text-[var(--t-ink-2)]" /> Start from a template
                  <span className="hidden text-xs font-normal text-[var(--t-ink-3)] sm:inline">One click fills the entry below — then make it yours.</span>
                  <button type="button" onClick={openNewTemplate} className="ml-auto inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--t-ink)] transition-colors hover:bg-[var(--t-sidebar)]">
                    <Plus className="h-3.5 w-3.5" /> New template
                  </button>
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => applyTemplate(t)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-all hover:shadow-sm",
                        activeTemplate === t.id ? "border-[var(--t-ink)] bg-[var(--t-sidebar)]" : "border-[var(--t-border)] bg-[var(--t-bg)] hover:border-[var(--t-border)]"
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: t.color }}>
                        {t.icon} {t.name}
                      </span>
                      <span className="mt-1 block text-[11px] leading-snug text-[var(--t-ink-2)]">{t.note}</span>
                      <span className="mt-1.5 block font-mono text-[11px] text-[var(--t-ink-3)]">
                        {t.id === "rest" ? "0h" : `${((t.studyMin + t.codingMin + t.reflectMin) / 60).toFixed(1)}h · P${t.phase}`}
                      </span>
                    </button>
                  ))}
                  {customTemplates.map((t) => (
                    <div key={t.id} className={cn("relative rounded-lg border p-3 transition-all hover:shadow-sm", activeTemplate === t.id ? "border-[var(--t-ink)] bg-[var(--t-sidebar)]" : "border-[var(--t-border)] bg-[var(--t-bg)]")}>
                      <button type="button" onClick={() => applyCustomTemplate(t)} className="block w-full text-left" aria-label={`Use template ${t.name}`}>
                        <span className="flex items-center gap-1.5 pr-10 text-[13px] font-semibold" style={{ color: t.color }}>
                          {templateIcon(t.icon)} {t.name}
                        </span>
                        <span className="mt-1 block text-[11px] leading-snug text-[var(--t-ink-2)]">{t.note || "Your template"}</span>
                        <span className="mt-1.5 block font-mono text-[11px] text-[var(--t-ink-3)]">
                          {t.isRest ? "0h · Rest" : `${((t.studyMin + t.codingMin + t.reflectMin) / 60).toFixed(1)}h · P${t.phase}`}
                        </span>
                      </button>
                      <span className="absolute right-1.5 top-1.5 flex gap-0.5">
                        <button type="button" onClick={() => openEditTemplate(t)} aria-label={`Edit template ${t.name}`} className="rounded p-1 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => deleteTemplate(t)} aria-label={`Delete template ${t.name}`} className="rounded p-1 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-danger)]"><Trash2 className="h-3.5 w-3.5" /></button>
                      </span>
                    </div>
                  ))}
                </div>
                {showTemplateBuilder && (
                  <form onSubmit={saveTemplate} className="mt-3 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <LayoutTemplate className="h-4 w-4 text-[var(--t-ink-2)]" />
                      {editingTemplateId ? "Edit your template" : "Create a new template"}
                      <span className="text-xs font-normal text-[var(--t-ink-3)]">Saved in this browser and included in your JSON backup.</span>
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Template name *</span>
                        <Input required value={templateForm.name} onChange={(e) => setTemplateForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Sunday Paper Sprint" className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Short note (shown on the card)</span>
                        <Input value={templateForm.note} onChange={(e) => setTemplateForm((f) => ({ ...f, note: e.target.value }))} placeholder="e.g. Papers + write-up, light coding" className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Roadmap phase</span>
                        <select value={templateForm.phase} onChange={(e) => setTemplateForm((f) => ({ ...f, phase: Number(e.target.value) as PhaseId }))} className="h-10 w-full rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-3 text-sm text-[var(--t-ink)]">
                          {PHASES.map((p) => <option key={p.id} value={p.id}>{p.short}: {p.name} ({p.months})</option>)}
                        </select>
                      </label>
                      <div className="flex items-center justify-between rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-3 py-2.5">
                        <span className="flex items-center gap-2 text-sm"><BedDouble className="h-4 w-4 text-[var(--t-reflect)]" /> Rest template</span>
                        <Switch checked={templateForm.isRest} onCheckedChange={(v) => setTemplateForm((f) => ({ ...f, isRest: v }))} aria-label="Rest template" />
                      </div>
                    </div>
                    <fieldset disabled={templateForm.isRest} className={cn("mt-3", templateForm.isRest && "opacity-40")}>
                      <div className="grid grid-cols-3 gap-3">
                        {numField("Study", templateForm.studyMin, (n) => setTemplateForm((f) => ({ ...f, studyMin: n })), "var(--t-study)")}
                        {numField("Coding", templateForm.codingMin, (n) => setTemplateForm((f) => ({ ...f, codingMin: n })), "var(--t-coding)")}
                        {numField("Reflect", templateForm.reflectMin, (n) => setTemplateForm((f) => ({ ...f, reflectMin: n })), "var(--t-reflect)")}
                      </div>
                    </fieldset>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Starter text — What did I build / learn?</span>
                        <Textarea value={templateForm.learned} onChange={(e) => setTemplateForm((f) => ({ ...f, learned: e.target.value }))} rows={2} placeholder="Built: " className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Starter text — What broke?</span>
                        <Textarea value={templateForm.blocker} onChange={(e) => setTemplateForm((f) => ({ ...f, blocker: e.target.value }))} rows={2} className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Starter text — Key decision?</span>
                        <Textarea value={templateForm.decision} onChange={(e) => setTemplateForm((f) => ({ ...f, decision: e.target.value }))} rows={2} className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <div>
                        <p className="mb-1 text-xs font-medium text-[var(--t-ink-2)]">Icon</p>
                        <div className="flex flex-wrap gap-1">
                          {TEMPLATE_ICONS.map((i) => (
                            <button key={i.key} type="button" title={i.label} aria-label={`${i.label} icon`} onClick={() => setTemplateForm((f) => ({ ...f, icon: i.key }))} className={cn("rounded-md border p-1.5", templateForm.icon === i.key ? "border-[var(--t-ink)] bg-[var(--t-sidebar)]" : "border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-sidebar)]")}>{i.node}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-medium text-[var(--t-ink-2)]">Colour</p>
                        <div className="flex gap-1.5">
                          {TEMPLATE_COLORS.map((c) => (
                            <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => setTemplateForm((f) => ({ ...f, color: c }))} className={cn("h-6 w-6 rounded-full border-2", templateForm.color === c ? "border-[var(--t-ink)]" : "border-transparent")} style={{ backgroundColor: c }} />
                          ))}
                        </div>
                      </div>
                      <p className="ml-auto font-mono text-xs text-[var(--t-ink-2)]">Total: {templateForm.isRest ? "0h · Rest" : `${(((templateForm.studyMin + templateForm.codingMin + templateForm.reflectMin) / 60).toFixed(1))}h`}</p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button type="submit" className="bg-[var(--t-ink)] font-semibold text-white hover:opacity-90">{editingTemplateId ? "Save changes" : "Add template"}</Button>
                      <Button type="button" variant="outline" className="border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-sidebar)]" onClick={() => { setShowTemplateBuilder(false); setEditingTemplateId(null); setTemplateForm(emptyTemplateForm()); }}>Cancel</Button>
                    </div>
                  </form>
                )}
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
                <SessionTimer onUseElapsed={applyTimer} />

                <form onSubmit={submit} className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <PenLine className="h-4 w-4 text-[var(--t-ink-2)]" />
                    {editingId ? "Edit entry" : activeTemplate ? `New entry — ${TEMPLATES.find((t) => t.id === activeTemplate)?.name ?? customTemplates.find((t) => t.id === activeTemplate)?.name ?? "Template"}` : "Log today's session"}
                  </h3>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Date</span>
                      <Input
                        type="date" required value={form.date} max={todayStr()}
                        onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                        className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Roadmap phase</span>
                      <select
                        value={form.phase}
                        onChange={(e) => setForm((f) => ({ ...f, phase: Number(e.target.value) as PhaseId }))}
                        className="h-10 w-full rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-3 text-sm text-[var(--t-ink)]"
                      >
                        {PHASES.map((p) => (
                          <option key={p.id} value={p.id}>{p.short}: {p.name} ({p.months})</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-2.5">
                    <span className="flex items-center gap-2 text-sm">
                      <BedDouble className="h-4 w-4 text-[var(--t-reflect)]" /> Holiday / Rest day
                    </span>
                    <Switch checked={form.isRest} onCheckedChange={(v) => setForm((f) => ({ ...f, isRest: v }))} aria-label="Rest day" />
                  </div>
                  {form.isRest && (
                    <p className="mt-2 text-xs text-[var(--t-reflect)]">Rest pauses your streak without resetting it. Recovery is part of the plan.</p>
                  )}

                  <fieldset disabled={form.isRest} className={cn(form.isRest && "opacity-40")}>
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      {numField("Study", form.studyMin, (n) => setForm((f) => ({ ...f, studyMin: n })), "var(--t-study)")}
                      {numField("Coding", form.codingMin, (n) => setForm((f) => ({ ...f, codingMin: n })), "var(--t-coding)")}
                      {numField("Reflect", form.reflectMin, (n) => setForm((f) => ({ ...f, reflectMin: n })), "var(--t-reflect)")}
                    </div>
                    <p className="mt-2 text-right font-mono text-xs text-[var(--t-ink-2)]">
                      Total: {(totalFormMin / 60).toFixed(2)}h ({totalFormMin}m)
                    </p>

                    <label className="mt-3 block">
                      <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">What did I build / learn today?</span>
                      <Textarea value={form.learned} onChange={(e) => setForm((f) => ({ ...f, learned: e.target.value }))} rows={3}
                        placeholder="e.g. FastAPI dependency injection + first pytest suite…"
                        className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                    </label>
                    <label className="mt-3 block">
                      <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">What broke / blocker?</span>
                      <Textarea value={form.blocker} onChange={(e) => setForm((f) => ({ ...f, blocker: e.target.value }))} rows={2}
                        placeholder="e.g. CORS preflight failing behind the proxy…"
                        className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                    </label>
                    <label className="mt-3 block">
                      <span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Key architectural decision made?</span>
                      <Textarea value={form.decision} onChange={(e) => setForm((f) => ({ ...f, decision: e.target.value }))} rows={2}
                        placeholder="e.g. Postgres over SQLite — needed concurrent writes for eval runs…"
                        className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                    </label>

                    <div className="mt-4">
                      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Battery className="h-3.5 w-3.5" /> How did today's session feel?</span>
                      <div className="flex gap-1.5" role="radiogroup" aria-label="Energy level">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={form.energy === n} onClick={() => setForm((f) => ({ ...f, energy: (f.energy === n ? 0 : n) as typeof f.energy }))}
                            className={cn("flex-1 rounded-md border px-1 py-2 text-center text-xs font-medium transition-all", form.energy === n ? "border-[var(--t-ink)] bg-[var(--t-ink)] text-white" : "border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink-2)] hover:text-[var(--t-ink)]")}>
                            {n}<span className="mt-0.5 block text-[9px] font-normal uppercase tracking-wide opacity-80">{["", "Drained", "Low", "Okay", "Good", "Charged"][n]}</span>
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--t-ink-3)]">Optional — over weeks this shows which templates and phases energise you vs drain you.</p>
                    </div>

                    <div className="mt-3">
                      <label className="block">
                        <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Tag className="h-3.5 w-3.5" /> Tags (optional)</span>
                        <Input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="e.g. rag evals bugfix" className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" aria-label="Tags" />
                      </label>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {SUGGESTED_TAGS.map((t) => {
                          const on = parseTags(form.tags).includes(t);
                          return (
                            <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, tags: on ? parseTags(f.tags).filter((x) => x !== t).join(" ") : [...parseTags(f.tags), t].join(" ") }))}
                              className={cn("rounded-full border px-2 py-0.5 text-[11px]", on ? "border-[var(--t-ink)] bg-[var(--t-ink)] text-white" : "border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink-2)] hover:text-[var(--t-ink)]")}>#{t}</button>
                          );
                        })}
                      </div>
                    </div>
                  </fieldset>

                  <div className="mt-4 flex gap-2">
                    <Button type="submit" className="flex-1 bg-[var(--t-ink)] font-semibold text-white hover:opacity-90">
                      {editingId ? "Save changes" : form.isRest ? "Log rest day" : "Log session"}
                    </Button>
                    {(editingId || activeTemplate) && (
                      <Button type="button" variant="outline" className="border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-sidebar)]"
                        onClick={() => { setEditingId(null); setActiveTemplate(null); setForm(emptyForm()); }}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </div>

              {/* Recent entries (page blocks) */}
              <div className="mt-6">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Clock3 className="h-4 w-4 text-[var(--t-ink-2)]" /> Recent entries
                  <span className="text-xs font-normal text-[var(--t-ink-3)]">{sortedLogs.length} total · open the Database view for the full table</span>
                </h3>
                {sortedLogs.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-[var(--t-border)] bg-[var(--t-surface)] p-8 text-center">
                    <p className="text-sm font-medium">No sessions yet — Day 1 starts now.</p>
                    <p className="mt-1 text-xs text-[var(--t-ink-2)]">Pick a template above, run the 45-minute study block, then log what you built.</p>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    {sortedLogs.slice(0, 5).map((e) => (
                      <EntryRow key={e.id} e={e} onEdit={() => editEntry(e)} onDelete={() => deleteEntry(e.id)} onDuplicate={() => duplicateEntry(e)} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ================= DATABASE ================= */}
          {view === "database" && (
            <section className="mt-6">
              <div className="overflow-hidden rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)]">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--t-border)] px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--t-border-soft)] px-2 py-1 text-xs font-medium">
                    <Columns3 className="h-3.5 w-3.5" /> Table
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--t-ink-3)]"><Eye className="h-3.5 w-3.5" /> All sessions</span>
                  <div className="relative ml-auto w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--t-ink-3)]" />
                    <Input value={dbSearch} onChange={(e) => setDbSearch(e.target.value)} placeholder="Search entries…"
                      className="h-8 border-[var(--t-border)] bg-[var(--t-bg)] pl-8 text-xs" aria-label="Search entries" />
                  </div>
                  <select value={dbPhase} onChange={(e) => setDbPhase(e.target.value === "all" ? "all" : (Number(e.target.value) as PhaseId))}
                    className="h-8 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-2 text-xs" aria-label="Filter by phase">
                    <option value="all">All phases</option>
                    {PHASES.map((p) => <option key={p.id} value={p.id}>{p.short}: {p.name}</option>)}
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[var(--t-ink-2)]">
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <select value={dbSort} onChange={(e) => setDbSort(e.target.value as typeof dbSort)}
                      className="h-8 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-2 text-xs text-[var(--t-ink)]" aria-label="Sort entries">
                      <option value="new">Newest first</option>
                      <option value="old">Oldest first</option>
                      <option value="hours">Most hours</option>
                    </select>
                  </label>
                </div>

                {/* Table */}
                <div className="no-scrollbar overflow-x-auto">
                  <table className="w-full table-fixed text-left text-[13px] sm:table-auto lg:min-w-[820px]">
                    <thead className="hidden sm:table-header-group">
                      <tr className="border-b border-[var(--t-border)] bg-[var(--t-bg)] text-[11px] uppercase tracking-wide text-[var(--t-ink-3)]">
                        <th className="px-3 py-2.5 font-medium sm:px-4">Session</th>
                        <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Date</th>
                        <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Phase</th>
                        <th className="hidden px-3 py-2.5 font-medium md:table-cell">Study</th>
                        <th className="hidden px-3 py-2.5 font-medium md:table-cell">Coding</th>
                        <th className="hidden px-3 py-2.5 font-medium md:table-cell">Reflect</th>
                        <th className="w-[76px] px-3 py-2.5 font-medium sm:w-auto sm:px-3">Total</th>
                        <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Blocker</th>
                        <th className="w-[68px] px-2 py-2.5 font-medium sm:w-auto sm:px-3"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {dbRows.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-10 text-center text-sm text-[var(--t-ink-2)]">
                            {sortedLogs.length === 0
                              ? "No entries yet. Log your first session from the Daily Logger."
                              : "No entries match this filter."}
                          </td>
                        </tr>
                      ) : (
                        dbRows.map((e) => {
                          const mins = entryMinutes(e);
                          const phase = PHASES[e.phase - 1];
                          return (
                            <tr key={e.id} className="group border-b border-[var(--t-border-soft)] align-top hover:bg-[var(--t-bg)]">
                              <td className="min-w-0 px-3 py-3 sm:max-w-[260px] sm:px-4">
                                {e.type === "rest" ? (
                                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--t-reflect)]"><BedDouble className="h-4 w-4" /> Rest day</span>
                                ) : (
                                  <span className="line-clamp-2 font-medium text-[var(--t-ink)]">{e.learned || "Session (no notes)"}</span>
                                )}
                                {e.decision && <span className="mt-0.5 line-clamp-1 block text-xs text-[var(--t-ink-3)]">⚑ {e.decision}</span>}
                                {(e.tags ?? []).length > 0 && (
                                  <span className="mt-1 flex flex-wrap gap-1">
                                    {(e.tags ?? []).map((t) => (
                                      <span key={t} className="rounded-full border border-[var(--t-border)] bg-[var(--t-bg)] px-1.5 py-px text-[10px] text-[var(--t-ink-2)]">#{t}</span>
                                    ))}
                                  </span>
                                )}
                                <span className="mt-1.5 block text-[11px] leading-relaxed text-[var(--t-ink-3)] sm:hidden">
                                  {formatDate(e.date)} · <span className="font-semibold text-white" style={{ backgroundColor: phase.color, borderRadius: 3, padding: "0 4px" }}>{phase.short}</span>
                                  {e.type !== "rest" && <> · <span style={{ color: "var(--t-study)" }}>{e.studyMin}m</span> study · <span style={{ color: "var(--t-coding)" }}>{e.codingMin}m</span> coding · <span style={{ color: "var(--t-reflect)" }}>{e.reflectMin}m</span> reflect</>}
                                  {e.blocker && <span className="mt-0.5 block line-clamp-2 text-[var(--t-ink-2)]">Blocker: {e.blocker}</span>}
                                </span>
                              </td>
                              <td className="hidden whitespace-nowrap px-3 py-3 text-[var(--t-ink-2)] sm:table-cell">{formatDate(e.date)}</td>
                              <td className="hidden px-3 py-3 sm:table-cell">
                                <span className="whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold text-white" style={{ backgroundColor: phase.color }}>
                                  {phase.short}
                                </span>
                              </td>
                              <td className="hidden px-3 py-3 font-mono text-xs text-[var(--t-study)] md:table-cell">{e.type === "rest" ? "—" : `${e.studyMin}m`}</td>
                              <td className="hidden px-3 py-3 font-mono text-xs text-[var(--t-coding)] md:table-cell">{e.type === "rest" ? "—" : `${e.codingMin}m`}</td>
                              <td className="hidden px-3 py-3 font-mono text-xs text-[var(--t-reflect)] md:table-cell">{e.type === "rest" ? "—" : `${e.reflectMin}m`}</td>
                              <td className="px-3 py-3">
                                <span className="font-mono text-xs font-semibold">{fmtMinutes(mins)}</span>
                                {mins > 0 && (
                                  <span className="mt-1 hidden h-1 w-16 overflow-hidden rounded-full bg-[var(--t-border-soft)] sm:block">
                                    <span className="block h-full bg-[var(--t-coding)]" style={{ width: `${Math.min(100, (mins / 150) * 100)}%` }} />
                                  </span>
                                )}
                              </td>
                              <td className="hidden max-w-[200px] px-3 py-3 text-xs text-[var(--t-ink-2)] lg:table-cell">
                                <span className="line-clamp-2">{e.blocker || "—"}</span>
                              </td>
                              <td className="whitespace-nowrap px-2 py-3 sm:px-3">
                                <button onClick={() => duplicateEntry(e)} aria-label="Duplicate entry" title="Duplicate entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Copy className="h-3.5 w-3.5" /></button>
                                <button onClick={() => editEntry(e)} aria-label="Edit entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Pencil className="h-3.5 w-3.5" /></button>
                                <button onClick={() => deleteEntry(e.id)} aria-label="Delete entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-danger)]"><Trash2 className="h-3.5 w-3.5" /></button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center gap-3 border-t border-[var(--t-border)] bg-[var(--t-bg)] px-4 py-2.5 text-xs text-[var(--t-ink-2)]">
                  <span>{dbRows.length} entr{dbRows.length === 1 ? "y" : "ies"}</span>
                  <span className="font-mono">{fmtHours(dbRows.reduce((a, e) => a + entryMinutes(e), 0))} in view</span>
                  <span className="ml-auto hidden sm:inline">Tip: search “docker”, filter Phase 1, sort by Most hours.</span>
                </div>
              </div>

              {/* Mini stats under table */}
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <MiniStat label="Sessions logged" value={`${stats.totalSessions}`} />
                <MiniStat label="Avg per active day" value={stats.activeDays > 0 ? fmtMinutes(stats.totalMinutes / stats.activeDays) : "—"} />
                <MiniStat label="Longest day" value={sortedLogs.length ? fmtMinutes(Math.max(...sortedLogs.map(entryMinutes))) : "—"} />
              </div>
            </section>
          )}

          {/* ================= ROADMAP ================= */}
          {view === "roadmap" && (
            <section className="mt-6 space-y-4">
              <p className="text-sm text-[var(--t-ink-2)]">4 phases × 450h = {GOAL_HOURS}h at 2.5h/day. Check off topics as you ship them — progress is saved instantly.</p>
              {PHASES.map((p) => {
                const mins = stats.phaseMinutes[p.id];
                const hours = mins / 60;
                const pct = Math.min(100, (hours / p.targetHours) * 100);
                const doneCount = p.topics.filter((t) => data.checklist[`${p.id}:${t}`]).length;
                const isCurrent = stats.currentPhase === p.id;
                return (
                  <article key={p.id} className={cn("rounded-xl border bg-[var(--t-surface)] p-5", isCurrent ? "border-[var(--t-border)] shadow-sm" : "border-[var(--t-border)]")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded px-2 py-1 font-mono text-[11px] font-bold text-white" style={{ backgroundColor: p.color }}>{p.short}</span>
                      <h3 className="font-semibold">{p.name}</h3>
                      <span className="text-xs text-[var(--t-ink-3)]">{p.months} · target {p.targetHours}h</span>
                      {isCurrent && <span className="rounded-full bg-[var(--t-chip-green-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--t-coding)]">You are here</span>}
                      <span className="ml-auto font-mono text-sm">{fmtHours(mins)} <span className="text-[var(--t-ink-3)]">/ {p.targetHours}h · {pct.toFixed(1)}%</span></span>
                    </div>
                    <Progress value={pct} className="mt-3 h-1.5 bg-[var(--t-border-soft)]" style={{ ["--progress-color" as string]: p.color }} />
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--t-ink-2)]">{p.description}</p>
                    <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--t-ink-3)]">
                      <ListTodo className="h-3.5 w-3.5" /> Micro-milestones · {doneCount}/{p.topics.length} done
                    </p>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {p.topics.map((t) => {
                        const id = `${p.id}:${t}`;
                        const done = !!data.checklist[id];
                        return (
                          <button key={id} onClick={() => toggleTopic(id)} aria-pressed={done}
                            className={cn("flex items-center gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                              done ? "border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-ink-3)] line-through" : "border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-bg)]")}>
                            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border"
                              style={done ? { backgroundColor: p.color, borderColor: p.color, color: "#fff" } : { borderColor: "var(--t-ink-3)" }}>
                              {done && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* ================= SKILLS ================= */}
          {view === "skills" && (
            <section className="mt-6">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h2 className="font-semibold">Mastery matrix</h2>
                    <span className="text-xs text-[var(--t-ink-3)]">Honest self-assessment, updated as you ship.</span>
                  </div>
                  <Progress value={readiness} className="mt-3 h-1.5 bg-[var(--t-border-soft)] [&>div]:bg-[#6940a5]" />
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <p className="text-xs text-[var(--t-ink-2)]">Overall readiness <span className="font-mono font-semibold text-[#6940a5]">{readiness}%</span> · {visibleSkills.length} skills tracked</p>
                    <button type="button" onClick={() => { setEditingSkillKey(null); setSkillForm({ name: "", description: "", phase: stats.currentPhase }); setShowSkillBuilder(true); }} className="ml-auto inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--t-ink)] hover:bg-[var(--t-sidebar)]"><Plus className="h-3.5 w-3.5" /> New skill</button>
                  </div>
                  {showSkillBuilder && (
                    <form onSubmit={saveCustomSkill} className="mt-3 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                      <p className="text-sm font-semibold">{editingSkillKey ? "Edit skill" : "Add a new skill"}</p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Skill name *</span><Input required value={skillForm.name} onChange={(e) => setSkillForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Kubernetes" className="border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-ink)]" /></label>
                        <label className="block"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">Roadmap phase</span>
                          <select value={skillForm.phase} onChange={(e) => setSkillForm((f) => ({ ...f, phase: Number(e.target.value) as PhaseId }))} className="h-10 w-full rounded-md border border-[var(--t-border)] bg-[var(--t-bg)] px-3 text-sm text-[var(--t-ink)]">{PHASES.map((ph) => <option key={ph.id} value={ph.id}>{ph.short}: {ph.name}</option>)}</select></label>
                        <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-[var(--t-ink-2)]">What “production ready” looks like (optional)</span><Input value={skillForm.description} onChange={(e) => setSkillForm((f) => ({ ...f, description: e.target.value }))} placeholder="e.g. Deploy & scale services in clusters confidently." className="border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-ink)]" /></label>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button type="submit" className="bg-[var(--t-ink)] font-semibold text-white hover:opacity-90">{editingSkillKey ? "Save changes" : "Add skill"}</Button>
                        <Button type="button" variant="outline" onClick={() => { setShowSkillBuilder(false); setEditingSkillKey(null); }} className="border-[var(--t-border)]">Cancel</Button>
                      </div>
                    </form>
                  )}
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--t-ink-3)]">Suggested skills — one click to add</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {SKILL_SUGGESTIONS.filter((sg) => !visibleSkills.some((s) => s.key === slugifySkill(sg.name))).map((sg) => (
                        <button key={sg.name} type="button" onClick={() => addSuggestedSkill(sg)} className="inline-flex items-center gap-1 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1 text-xs text-[var(--t-ink-2)] hover:text-[var(--t-ink)]"><Plus className="h-3 w-3" />{sg.name}<span className="text-[var(--t-ink-3)]">P{sg.phase}</span></button>
                      ))}
                      {SKILL_SUGGESTIONS.every((sg) => visibleSkills.some((s) => s.key === slugifySkill(sg.name))) && <span className="text-xs text-[var(--t-ink-3)]">All suggestions added.</span>}
                    </div>
                  </div>
                  {(data.hiddenSkills ?? []).length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[var(--t-ink-3)]">Hidden:</span>
                      {(data.hiddenSkills ?? []).map((k) => { const orig = SKILLS.find((x) => x.key === k); return orig ? <button key={k} type="button" onClick={() => restoreSkill(k)} className="rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] px-2 py-0.5 text-xs text-[var(--t-ink-2)] hover:text-[var(--t-ink)]">Restore {orig.name}</button> : null; })}
                    </div>
                  )}
                  {PHASES.map((phase) => {
                    const group = visibleSkills.filter((s) => s.phase === phase.id);
                    const groupDone = group.filter((s) => (data.skills[s.key] ?? 0) >= 2).length;
                    return (
                      <div key={phase.id} className="mt-5">
                        <div className="flex items-center gap-2">
                          <span className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white" style={{ backgroundColor: phase.color }}>{phase.short}</span>
                          <h3 className="text-[13px] font-semibold">{phase.name}</h3>
                          <span className="text-[11px] text-[var(--t-ink-3)]">{phase.months} · {groupDone}/{group.length} proficient+</span>
                          <span className="h-px flex-1 bg-[var(--t-border-soft)]" />
                        </div>
                        <div className="mt-2.5 grid gap-3 md:grid-cols-2">
                          {group.map((s) => {
                            const level = data.skills[s.key] ?? 0;
                            return (
                              <article key={s.key} className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                                <div className="flex items-start gap-2">
                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-sm font-semibold">{s.name} {s.custom && <span className="ml-1 rounded bg-[var(--t-border-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--t-ink-2)]">CUSTOM</span>}</h4>
                                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--t-ink-2)]">{s.description || "Your custom skill — edit to add what production-ready means."}</p>
                                  </div>
                                  {s.custom ? (
                                    <span className="flex shrink-0 gap-0.5">
                                      <button type="button" onClick={() => { setEditingSkillKey(s.key); setSkillForm({ name: s.name, description: s.description, phase: s.phase }); setShowSkillBuilder(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label={`Edit ${s.name}`} className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Pencil className="h-3.5 w-3.5" /></button>
                                      <button type="button" onClick={() => deleteCustomSkill(s)} aria-label={`Delete ${s.name}`} className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-danger)]"><Trash2 className="h-3.5 w-3.5" /></button>
                                    </span>
                                  ) : (
                                    <button type="button" onClick={() => hideBuiltinSkill(s)} aria-label={`Hide ${s.name}`} title="Hide built-in skill (restorable above)" className="shrink-0 rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Eye className="h-3.5 w-3.5" /></button>
                                  )}
                                </div>
                                <div className="mt-3 flex gap-1.5" role="radiogroup" aria-label={`${s.name} level`}>
                                  {SKILL_LEVELS.map((label, i) => (
                                    <button key={label} role="radio" aria-checked={level === i} onClick={() => setSkill(s.key, i)}
                                      className={cn("flex-1 rounded-md border px-1 py-2 text-[11px] font-medium leading-tight transition-all",
                                        level === i ? "text-white" : "border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-ink-2)] hover:border-[var(--t-ink-3)] hover:text-[var(--t-ink)]")}
                                      style={level === i ? { backgroundColor: SKILL_LEVEL_COLORS[i], borderColor: SKILL_LEVEL_COLORS[i] } : undefined}>
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <h3 className="text-sm font-semibold">Readiness radar</h3>
                  <p className="text-xs text-[var(--t-ink-3)]">0 = not started · 3 = production ready. Spikes are strengths; dents are next quarter's plan.</p>
                  <div className="mt-2 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData} outerRadius="68%">
                        <PolarGrid stroke="var(--t-border)" />
                        <PolarAngleAxis dataKey="skill" tick={{ fill: "var(--t-ink)", fontSize: 9 }} tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
                        <PolarRadiusAxis domain={[0, 3]} tick={{ fill: "var(--t-ink-3)", fontSize: 9 }} axisLine={false} />
                        <Radar name="Level" dataKey="level" stroke="#6940a5" fill="#6940a5" fillOpacity={0.25} strokeWidth={2} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [SKILL_LEVELS[Number(v ?? 0)], "Level"]} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-1 space-y-1">
                    {visibleSkills.map((s) => {
                      const lv = data.skills[s.key] ?? 0;
                      return (
                        <li key={s.key} className="flex items-center gap-2 text-xs">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SKILL_LEVEL_COLORS[lv] }} />
                          <span className="text-[var(--t-ink)]">{s.name}</span>
                          <span className="ml-auto font-medium" style={{ color: SKILL_LEVEL_COLORS[lv] }}>{SKILL_LEVELS[lv]}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* ================= ANALYTICS ================= */}
          {view === "analytics" && (
            <section className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1" role="tablist" aria-label="Chart range">
                  {([["14d", "14 days"], ["30d", "30 days"], ["6m", "6 months"]] as const).map(([key, label]) => (
                    <button key={key} role="tab" aria-selected={range === key} onClick={() => setRange(key)}
                      className={cn("rounded-md px-3 py-1.5 text-xs font-medium",
                        range === key ? "bg-[var(--t-ink)] text-[var(--t-surface)]" : "border border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:bg-[var(--t-sidebar)]")}>
                      {label}
                    </button>
                  ))}
                </div>
                <span className="ml-auto text-xs text-[var(--t-ink-3)]">Consistency beats intensity.</span>
              </div>

              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <h3 className="text-sm font-semibold">
                    {range === "6m" ? "Monthly hours" : range === "30d" ? "Daily hours — last 30 days" : "Daily hours — last 14 days"}
                  </h3>
                  <p className="text-xs text-[var(--t-ink-3)]">
                    {range === "6m" ? "Total hours per month. Aim for ~75h/month (2.5h × 30)." : "Stacked by segment: study · coding · reflect. Grey days = rest or missed."}
                  </p>
                  <div className="mt-3 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -14 }} barCategoryGap="28%">
                        <CartesianGrid stroke="var(--t-grid)" vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [`${Number(v ?? 0)}h`, String(name)]} />
                        {range !== "6m" ? (
                          <>
                            <Bar dataKey="study" name="Study" stackId="h" fill="var(--t-study)" radius={[0, 0, 0, 0]} />
                            <Bar dataKey="coding" name="Coding" stackId="h" fill="var(--t-coding)" />
                            <Bar dataKey="reflect" name="Reflect" stackId="h" fill="var(--t-reflect)" radius={[5, 5, 0, 0]} />
                          </>
                        ) : (
                          <Bar dataKey="hours" name="Hours" fill="var(--t-coding)" radius={[6, 6, 0, 0]} />
                        )}
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <h3 className="text-sm font-semibold">Time by segment</h3>
                  <p className="text-xs text-[var(--t-ink-3)]">Where the 1,800 hours actually go.</p>
                  {segmentPie.length === 0 ? (
                    <p className="mt-12 text-center text-sm text-[var(--t-ink-2)]">Log a session to see your split.</p>
                  ) : (
                    <>
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={segmentPie} dataKey="value" nameKey="name" innerRadius={54} outerRadius={84} paddingAngle={3} stroke="var(--t-surface)" strokeWidth={2}>
                              {segmentPie.map((d) => <Cell key={d.name} fill={d.color} />)}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [fmtMinutes(Number(v ?? 0)), String(name)]} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <ul className="mt-1 space-y-1.5">
                        {segmentPie.map((d) => (
                          <li key={d.name} className="flex items-center gap-2 text-xs">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                            {d.name}
                            <span className="ml-auto font-mono text-[var(--t-ink-2)]">{fmtMinutes(d.value)} · {Math.round((d.value / Math.max(1, stats.totalMinutes)) * 100)}%</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Cumulative pace */}
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <h3 className="text-sm font-semibold">Pace: actual vs ideal (30 days)</h3>
                  <p className="text-xs text-[var(--t-ink-3)]">Cumulative hours vs your daily target line. Above = ahead of plan.</p>
                  <div className="mt-3 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={cumulative} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
                        <CartesianGrid stroke="var(--t-grid)" vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={6} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [`${Number(v ?? 0)}h`, String(name)]} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area type="monotone" dataKey="actual" name="Actual (cumulative)" stroke="var(--t-coding)" fill="var(--t-coding)" fillOpacity={0.14} strokeWidth={2} />
                        <Line type="monotone" dataKey="ideal" name="Ideal pace" stroke="var(--t-reflect)" strokeDasharray="5 4" strokeWidth={2} dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Phase progress bars */}
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <h3 className="text-sm font-semibold">Hours by phase vs 450h target</h3>
                  <p className="text-xs text-[var(--t-ink-3)]">Each phase needs ~450h. The bar shows how far each one has come.</p>
                  <div className="mt-3 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={phaseBars} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }}>
                        <CartesianGrid stroke="var(--t-grid)" horizontal={false} />
                        <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" tick={{ fill: "var(--t-ink)", fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v, _name, item) => [`${Number(v ?? 0)}h of ${item?.payload?.target ?? 450}h`, "Logged"]} />
                        <Bar dataKey="hours" name="Logged" radius={[0, 6, 6, 0]} barSize={22}>
                          {phaseBars.map((d) => <Cell key={d.name} fill={d.fill} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Heatmap */}
              <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <h3 className="text-sm font-semibold">Consistency heatmap — last 12 weeks</h3>
                <p className="text-xs text-[var(--t-ink-3)]">Each square is a day. Darker = more hours. Blank weeks are the enemy, not rest days.</p>
                <div className="mt-3 overflow-x-auto pb-1">
                  <div className="inline-flex gap-[3px]">
                    {chunk(heatmap, 7).map((week, wi) => (
                      <div key={wi} className="flex flex-col gap-[3px]">
                        {week.map((d) => (
                          <span
                            key={d.date}
                            title={`${formatDate(d.date)} — ${d.hours}h`}
                            className="h-[13px] w-[13px] rounded-[3px] border border-[var(--t-border)]"
                            style={{ backgroundColor: heatColor(d.hours) }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--t-ink-3)]">
                  <span>Less</span>
                  {[0, 0.5, 1.5, 2.5, 3.5].map((h) => (
                    <span key={h} className="h-[11px] w-[11px] rounded-[3px] border border-[var(--t-border)]" style={{ backgroundColor: heatColor(h) }} />
                  ))}
                  <span>More (2.5h+ = full day)</span>
                </div>
              </div>

              {/* Bottom stats */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><CalendarDays className="h-3.5 w-3.5 text-[var(--t-study)]" /> Started</p>
                  <p className="mt-1.5 font-semibold">{formatDate(data.startDate)}</p>
                  <p className="text-xs text-[var(--t-ink-3)]">Day {stats.journeyDay} of ~730 · Month {stats.journeyMonth} of 24</p>
                </div>
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Clock3 className="h-3.5 w-3.5 text-[var(--t-coding)]" /> Hours remaining</p>
                  <p className="mt-1.5 font-mono text-xl font-bold">{Math.max(0, GOAL_HOURS - stats.totalHours).toFixed(1)}h</p>
                  <p className="text-xs text-[var(--t-ink-3)]">{stats.totalSessions} sessions · avg {stats.activeDays > 0 ? `${(stats.totalMinutes / stats.activeDays / 60).toFixed(1)}h/active day` : "—"}</p>
                </div>
                <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Sparkles className="h-3.5 w-3.5 text-[#6940a5]" /> Skill readiness</p>
                  <p className="mt-1.5 font-mono text-xl font-bold">{readiness}%</p>
                  <p className="text-xs text-[var(--t-ink-3)]">{visibleSkills.filter((s) => (data.skills[s.key] ?? 0) >= 2).length} of {visibleSkills.length} skills proficient or better</p>
                </div>
              </div>

              {/* Insights */}
              <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold"><Gauge className="h-4 w-4 text-[var(--t-coding)]" /> Insights</h3>
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText(weeklySummary(data)).then(() => toast.success("Weekly summary copied — paste it anywhere.")).catch(() => toast.error("Copy failed — your browser blocked clipboard access.")); }}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--t-ink)] transition-colors hover:bg-[var(--t-sidebar)]">
                    <Share2 className="h-3.5 w-3.5" /> Copy weekly summary
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Flame className="h-3.5 w-3.5 text-[var(--t-reflect)]" /> Best streak</p>
                    <p className="mt-1 font-mono text-lg font-bold">{stats.bestStreak} day{stats.bestStreak === 1 ? "" : "s"}</p>
                    <p className="text-[11px] text-[var(--t-ink-3)]">Current streak: {stats.streak} · Rest days pause, never break</p>
                  </div>
                  <div className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><Battery className="h-3.5 w-3.5 text-[var(--t-reflect)]" /> Average energy</p>
                    <p className="mt-1 font-mono text-lg font-bold">{stats.avgEnergy === null ? "—" : `${stats.avgEnergy}/5`}</p>
                    <p className="text-[11px] text-[var(--t-ink-3)]">{stats.avgEnergy === null ? "Rate your sessions in the Daily Logger to see this." : "From sessions where you set an energy rating."}</p>
                  </div>
                  <div className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]"><CalendarRange className="h-3.5 w-3.5 text-[var(--t-study)]" /> Projected finish</p>
                    <p className="mt-1 font-mono text-lg font-bold">{stats.projectedFinishDate ? formatDate(stats.projectedFinishDate) : "—"}</p>
                    <p className="text-[11px] text-[var(--t-ink-3)]">{stats.projectedDaysLeft === null ? "Log sessions to project your finish at your current pace." : stats.projectedDaysLeft === 0 ? "Goal reached — goal complete." : `~${stats.projectedDaysLeft} days left at your current pace`}</p>
                  </div>
                </div>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--t-ink-2)]">{weeklySummary(data)}</pre>
              </div>
            </section>
          )}

          {view === "settings" && (
            <section className="mt-6 max-w-xl space-y-4">
              <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <h2 className="text-sm font-semibold">Sync across devices</h2>
                <p className="my-2 text-xs text-[var(--t-ink-3)]">{sync.user ? `${sync.user.email} · ${sync.status}` : sync.status}</p>
                <Button size="sm" onClick={sync.user ? sync.signOut : sync.signIn}>{sync.user ? "Sign out" : "Sign in with Google"}</Button>
              </div>
              <div className="space-y-4 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <h2 className="text-sm font-semibold">Your plan</h2>
                {([
                  ["Start date", "date", data.startDate, (v: string) => v && setData((d) => ({ ...d, startDate: v }))],
                  ["Daily target (hours)", "number", DAILY_TARGET_MIN / 60, (v: string) => Number(v) > 0 && setData((d) => ({ ...d, settings: { ...normalizeSettings(d.settings), dailyTargetMin: Math.round(Math.min(24, Number(v)) * 60) } }))],
                  ["Total goal (hours)", "number", GOAL_HOURS, (v: string) => Number(v) > 0 && setData((d) => ({ ...d, settings: { ...normalizeSettings(d.settings), goalHours: Number(v) } }))],
                ] as const).map(([label, type, value, onSet]) => (
                  <label key={label} className="block text-xs font-medium text-[var(--t-ink-2)]">
                    {label}
                    <Input key={String(value)} type={type} step="any" defaultValue={value} onBlur={(e) => onSet(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                      className="mt-1 border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]" />
                  </label>
                ))}
                <p className="text-[11px] text-[var(--t-ink-3)]">Changes save when you leave a field. Roadmap phase targets stay at 450h each.</p>
              </div>
              <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <h2 className="mb-2 text-sm font-semibold">Theme</h2>
                <ThemeSwitcher theme={theme} setTheme={setTheme} compact={false} />
              </div>
              <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <ExportBox onExportJSON={() => exportJSON(data)} onExportCSV={() => exportCSV(data)} onImportClick={() => fileRef.current?.click()} />
              </div>
            </section>
          )}

          {view === "planner" && <Planner data={data} setData={setData} />}

          <footer className="mt-8 pb-4 text-center text-[11px] text-[var(--t-ink-3)]">
            2.5 hours a day compounds: 45m study · 90m building · 15m reflection — for 730 days.
          </footer>
        </main>
      </div>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="flex w-full max-w-xl justify-between gap-0.5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/90 p-1.5 backdrop-blur">
          {VIEWS.map((v) => {
            const Icon = v.icon;
            const active = view === v.key;
            return (
              <button key={v.key} onClick={() => go(v.key)} aria-current={active ? "page" : undefined} aria-label={v.label}
                className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10px] transition-colors",
                  active ? "bg-[var(--t-active)] font-semibold text-[var(--t-ink)]" : "text-[var(--t-ink-3)] hover:text-[var(--t-ink)]")}>
                <Icon className="h-[18px] w-[18px]" />
                <span className="max-w-full truncate">{v.label.replace("Daily Logger", "Log").replace("Session Database", "History")}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-hidden="true" tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); e.target.value = ""; }} />
    </div>
  );
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function heatColor(hours: number): string {
  if (hours <= 0) return "var(--t-heat-0)";
  if (hours < 1) return "var(--t-heat-1)";
  if (hours < 2) return "var(--t-heat-2)";
  if (hours < 2.5) return "var(--t-heat-3)";
  return "var(--t-heat-4)";
}

const THEME_OPTIONS: { key: ThemeName; label: string; icon: typeof Sun; swatch: string }[] = [
  { key: "white", label: "White", icon: Sun, swatch: "#fbfbfa" },
  { key: "dark", label: "Dark", icon: Moon, swatch: "#1c1c1a" },
  { key: "sunset", label: "Sunset", icon: Sunset, swatch: "#f6c453" },
];

function ThemeSwitcher({
  theme,
  setTheme,
  compact,
}: {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-0.5 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] p-0.5" role="radiogroup" aria-label="Theme">
        {THEME_OPTIONS.map((o) => {
          const Icon = o.icon;
          const active = theme === o.key;
          return (
            <button
              key={o.key}
              role="radio"
              aria-checked={active}
              aria-label={`${o.label} theme`}
              title={o.label}
              onClick={() => setTheme(o.key)}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                active ? "bg-[var(--t-ink)] text-[var(--t-surface)]" : "text-[var(--t-ink-2)] hover:bg-[var(--t-border-soft)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="px-1 pb-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--t-ink-3)]">Theme</p>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Theme">
        {THEME_OPTIONS.map((o) => {
          const Icon = o.icon;
          const active = theme === o.key;
          return (
            <button
              key={o.key}
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(o.key)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-medium transition-all",
                active
                  ? "border-[var(--t-ink)] bg-[var(--t-surface)] text-[var(--t-ink)] shadow-sm"
                  : "border-[var(--t-border)] bg-[var(--t-surface-2)] text-[var(--t-ink-2)] hover:border-[var(--t-ink-3)] hover:text-[var(--t-ink)]"
              )}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-black/10" style={{ backgroundColor: o.swatch }}>
                <Icon className="h-3.5 w-3.5" style={{ color: o.key === "dark" ? "#ece9e2" : o.key === "sunset" ? "#7a4a08" : "#37352f" }} />
              </span>
              {o.label}
              {active && <Check className="h-3 w-3 text-[var(--t-coding)]" strokeWidth={3} />}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] text-[var(--t-ink-3)]">
        {theme === "sunset" ? "Yellow dusk on warm cream — evening sessions." : theme === "dark" ? "Low-glare charcoal for late nights." : "Warm white, calm and clean."}
      </p>
    </div>
  );
}

function StatCard({ icon, label, value, sub, bar }: { icon: React.ReactNode; label: string; value: string; sub: string; bar?: number }) {
  return (
    <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--t-ink-2)]">{icon} {label}</p>
      <p className="mt-1.5 font-mono text-[22px] font-bold tabular-nums leading-none">{value}</p>
      {typeof bar === "number" && <Progress value={bar} className="mt-2.5 h-1.5 bg-[var(--t-border-soft)] [&>div]:bg-[var(--t-coding)]" />}
      <p className="mt-1.5 text-[11px] text-[var(--t-ink-3)]">{sub}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
      <p className="text-xs font-medium text-[var(--t-ink-2)]">{label}</p>
      <p className="mt-1 font-mono text-lg font-bold">{value}</p>
    </div>
  );
}

function EntryRow({ e, onEdit, onDelete, onDuplicate }: { e: LogEntry; onEdit: () => void; onDelete: () => void; onDuplicate: () => void }) {
  const mins = entryMinutes(e);
  const phase = PHASES[e.phase - 1];
  return (
    <article className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{formatDate(e.date)}</span>
        {e.type === "rest" ? (
          <span className="inline-flex items-center gap-1 rounded bg-[var(--t-chip-amber-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--t-reflect)]">
            <BedDouble className="h-3 w-3" /> Rest day
          </span>
        ) : (
          <>
            <span className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white" style={{ backgroundColor: phase.color }}>{phase.short}</span>
            <span className="font-mono text-xs text-[var(--t-ink-2)]">{fmtMinutes(mins)} · {e.studyMin}m / {e.codingMin}m / {e.reflectMin}m</span>
            {typeof e.energy === "number" && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--t-ink-3)]" title={`Energy ${e.energy}/5`}>
                <Battery className="h-3.5 w-3.5" />
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: n <= (e.energy as number) ? "var(--t-reflect)" : "var(--t-border)" }} />
                ))}
              </span>
            )}
          </>
        )}
        <span className="ml-auto flex gap-1">
          <button onClick={onDuplicate} aria-label="Duplicate entry" title="Duplicate entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Copy className="h-3.5 w-3.5" /></button>
          <button onClick={onEdit} aria-label="Edit entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-ink)]"><Pencil className="h-3.5 w-3.5" /></button>
          <button onClick={onDelete} aria-label="Delete entry" className="rounded-md p-1.5 text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-danger)]"><Trash2 className="h-3.5 w-3.5" /></button>
        </span>
      </div>
      {(e.tags ?? []).length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {(e.tags ?? []).map((t) => (
            <span key={t} className="rounded-full border border-[var(--t-border)] bg-[var(--t-bg)] px-2 py-0.5 text-[11px] text-[var(--t-ink-2)]">#{t}</span>
          ))}
        </div>
      )}
      {(e.learned || e.blocker || e.decision) && (
        <dl className="mt-2.5 space-y-1 text-sm">
          {e.learned && <div className="flex gap-2"><dt className="shrink-0 font-medium text-[var(--t-coding)]">Built/learned:</dt><dd className="min-w-0 flex-1 text-[var(--t-ink)]/90 [overflow-wrap:anywhere]">{e.learned}</dd></div>}
          {e.blocker && <div className="flex gap-2"><dt className="shrink-0 font-medium text-[var(--t-danger)]">Blocker:</dt><dd className="min-w-0 flex-1 text-[var(--t-ink)]/90 [overflow-wrap:anywhere]">{e.blocker}</dd></div>}
          {e.decision && <div className="flex gap-2"><dt className="shrink-0 font-medium text-[var(--t-study)]">Decision:</dt><dd className="min-w-0 flex-1 text-[var(--t-ink)]/90 [overflow-wrap:anywhere]">{e.decision}</dd></div>}
        </dl>
      )}
    </article>
  );
}

function ExportBox({ onExportJSON, onExportCSV, onImportClick }: { onExportJSON: () => void; onExportCSV: () => void; onImportClick: () => void }) {
  return (
    <div className="space-y-2 px-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--t-ink-3)]">Backup &amp; export</p>
      <div className="flex gap-1.5">
        <Button variant="outline" size="sm" className="flex-1 border-[var(--t-border)] bg-[var(--t-surface)] text-xs hover:bg-[var(--t-sidebar)]" onClick={onExportJSON}>
          <Download className="mr-1 h-3.5 w-3.5" /> JSON
        </Button>
        <Button variant="outline" size="sm" className="flex-1 border-[var(--t-border)] bg-[var(--t-surface)] text-xs hover:bg-[var(--t-sidebar)]" onClick={onExportCSV}>
          <Download className="mr-1 h-3.5 w-3.5" /> CSV
        </Button>
        <Button variant="outline" size="sm" className="flex-1 border-[var(--t-border)] bg-[var(--t-surface)] text-xs hover:bg-[var(--t-sidebar)]" onClick={onImportClick}>
          <Upload className="mr-1 h-3.5 w-3.5" /> Import
        </Button>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="sm" className="w-full text-xs text-[var(--t-ink-3)] hover:bg-[var(--t-border-soft)] hover:text-[var(--t-danger)]">
            <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear all data
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all tracker data?</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--t-ink-2)]">
              This permanently deletes every logged session, skill level, and checked milestone in this browser. Export a JSON backup first if you might want it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-sidebar)]">Keep my data</AlertDialogCancel>
            <AlertDialogAction className="bg-[var(--t-danger)] text-white hover:opacity-90"
              onClick={() => { Object.keys(localStorage).filter((k) => k === "fde-tracker-v1" || k.startsWith(BASE_KEY)).forEach((k) => localStorage.removeItem(k)); window.location.reload(); }}>
              Clear everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// keep GraduationCap referenced (template icon set completeness)
void GraduationCap;
