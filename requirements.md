# Requirements — FDE & AI Agent 2-Year Mastery Tracker

## Goal
Track a daily 2.5-hour learning program (45m study / 90m hands-on / 15m reflect) over 24 months toward ~1,800 hours, ending production-ready as a Forward Deployed Engineer for AI.

## Functional Requirements
1. **Daily Session Logger & Timer**
   - Built-in timer with preset segments: 45m Concept & Paper Reading, 90m Hands-on Coding & Agent Building, 15m Log & Reflection. Start/pause/reset; completion beep; "fill logger with elapsed time" action.
   - Log form: date, per-segment minutes (study/coding/reflect, defaults 45/90/15, total auto-summed, defaulting to 2.5h), phase category tag (Phase 1–4), structured reflections ("What did I build/learn?", "What broke / blocker?", "Key architectural decision?").
   - Holiday/Rest Day toggle: marks a date as rest; pauses streak without resetting it.
   - Edit and delete existing entries; recent entries listed newest-first.
2. **Roadmap & Phase Progress**
   - Phase 1 (Months 1–6): Core Python, Linux/CLI, Web APIs (FastAPI), Docker, Relational DBs.
   - Phase 2 (Months 7–12): LLM Primitives, Custom Agent Loops, Tool Calling, Memory, RAG, LangGraph.
   - Phase 3 (Months 13–18): LLM Evals (LLM-as-a-Judge), vLLM Serving, Latency/Cost Optimization, Guardrails, AI System Design.
   - Phase 4 (Months 19–24): Enterprise Capstones, Customer Scoping, Technical Runbooks, Interview Prep.
   - Per-phase completion % and overall 24-month progress; topic checklists per phase; each phase targets 450h (4 × 450 = 1,800h goal).
3. **Dashboard Analytics**
   - Total hours vs 1,800h goal with progress bar; current streak; total active days; pace vs expected (start date × 2.5h/day).
   - Weekly chart (last 14 days daily bars) and monthly chart (last 6 months); category distribution (study/coding/reflect pie + phase split).
4. **Skill Mastery Matrix**
   - Competencies: Linux & Shell, Python/FastAPI, Agent Primitives, RAG & Search, Evals & Benchmarks, AI System Design, Customer Scoping.
   - Levels: Not Started / Learning / Proficient / Production Ready, persisted, with overall readiness %.
5. **Storage & Export**
   - LocalStorage persistence across sessions; Export JSON and CSV; Import JSON backup; Clear all data.

## Constraints
- Static front-end only; no account/database (data lives in the browser by design, hence export).
- Responsive desktop + mobile; modern developer dark mode (Slate/Zinc, emerald/cyan accents); sidebar navigation.

## Update — Graphs & Notion-style interface
- Analytics must include graphs: stacked daily/weekly bars, monthly totals, cumulative pace vs ideal, phase-vs-target, segment distribution, skill radar, and a consistency heatmap.
- Interface follows a Notion-template layout: sidebar workspace navigation, database table view for all sessions, and one-click entry templates.

## Update — Skill slots & theme modes
- Skills tab has 15 slots: Phase 1 (Linux & Shell, Python/FastAPI, Git & Collaboration, Docker & Deployment, SQL & Data Modeling), Phase 2 (Agent Primitives, LLM APIs & Prompting, RAG & Search, LangGraph & Workflows), Phase 3 (Evals & Benchmarks, LLM Serving & vLLM, Latency & Cost Optimization, AI System Design), Phase 4 (Customer Scoping, Runbooks & Delivery) — each with the 4-level selector, grouped by phase.
- Three theme modes — White, Dark, Sunset (yellow dusk + warm white/cream) — switchable from the sidebar (compact switcher on mobile), remembered across sessions.

## Update — Mobile database & custom templates
- Session Database table fits mobile screens with no inner horizontal scrollbar; on phones the header row is hidden and each row shows date, phase, minutes and blocker beneath the session text. Desktop keeps the full table.
- "Start from a template" includes six built-in one-click templates plus user-created templates via "New template": name, note, phase, study/coding/reflect minutes, starter text for the three reflection fields, rest toggle, icon and colour. Custom templates appear as cards and in the sidebar, can be edited/deleted, are saved in browser storage, and are included in JSON export/import.

## Update — Planner (daily planning & review)
- New Planner view (`#planner`): date anchor with prev/today/next + date picker; Day / Week / Month horizon tabs (week strip and month grid jump days).
- Top 3: star up to 3 tasks per day (enforced in UI); priority markers High/Medium/Low with colour dots; free tags.
- Time-blocking timeline: start/end (+ estimate fallback), scheduled-hours total, gap = buffer, overlap warning when blocks collide; estimate vs actual minutes per task with per-task over/under and overall accuracy multiplier.
- Split lists: scheduled timeline vs unscheduled-today vs Backlog (no start time). Backlog items can be moved to a day and given a start time inline. "Carry over past undone → today" moves unfinished past tasks to today, records `carriedFrom`, clears Top 3.
- Habits: max 5 (enforced), tick per selected date, streak + 30-day completion %, last-7-days dots.
- Wellness per day: sleep hours, water glasses, movement minutes, mood 1–5.
- Scratchpad: auto-saving free notes (persisted, in JSON backup).
- End-of-day review per day: shipped / slipped / one tweak; weekly roll-up lists shipped entries for the week of the selected date.
- Calendar: one-way `.ics` export of timed blocks for Google/Apple/Outlook import (no account server, so no true two-way sync — stated in UI). Copyable day summary.
- All planner data persists in LocalStorage via existing save path and is included in JSON export/import (normalized safely for old backups).

## Update — Custom skills
- Skills tab: "New skill" creates a custom skill (name, roadmap phase 1–4, optional "production ready" description). Key auto-slugified from name; duplicates rejected.
- Custom skills appear in their phase group in the mastery matrix, in the readiness radar + list, and in readiness % (denominator = visible skills). Marked CUSTOM; editable (rename/re-phase/re-describe, level preserved) and deletable (level removed too).
- Built-in 15 skills cannot be deleted — only hidden via eye button, with Restore chips above the matrix. Hidden skills leave readiness denominator.
- One-click suggestions (10): TypeScript & React, System Design Interviews, SQL Optimization, Observability & Tracing, Prompt Engineering, Vector Databases, Kubernetes, Technical Writing, Customer Discovery, Fine-tuning & LoRA. Already-added suggestions disappear.
- Persisted in browser storage + JSON export/import; old backups normalize safely (invalid/duplicate entries dropped).
