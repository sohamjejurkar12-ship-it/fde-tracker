# Architecture — FDE & AI Agent 2-Year Mastery Tracker

## Design (from confirmed Blueprint)
- **Design Movement**: Developer terminal dashboard — Slate/Zinc surfaces, neon emerald + cyan accents, mono numerals.
- **Core Principles**: Data-dense but calm; one clear primary action (log today); progress always visible in header; rest is a first-class state, not failure.
- **Color Philosophy**: Near-black zinc background (#09090b) with emerald for progress/streak, cyan for coding/analytics, amber for reflection/rest. Color encodes meaning consistently.
- **Layout Paradigm**: Left sidebar navigation (Logger, Roadmap, Skills, Analytics) + sticky top stat header; main panel swaps views. Mobile collapses to top bar + horizontal tab strip.
- **Signature Elements**: Segmented 45/90/15 timer ring; stacked 4-phase progress bar; streak flame counter.
- **Interaction Philosophy**: Every action persists instantly; timer completion pre-fills the logger; export is one click.
- **Animation**: Subtle transitions, animated progress bars, timer ring sweep. No heavy motion.
- **Typography System**: Inter for UI, JetBrains Mono for numbers/timer.
- **Brand Essence**: "1,800 hours to production-ready FDE." Disciplined, honest, momentum-building.
- **Signature Brand Color**: Neon emerald `#10b981` on zinc-950.

## Technical Architecture
- Static Vite/React SPA (no server/database features). All state in LocalStorage (`fde-tracker-v1`): logs, skill levels, checklist, start date.
- Single route `/` with view state synced to URL hash (`#/logger` etc.).
- `client/src/lib/tracker.ts` — types, phase/skill constants, storage, stats (streak, totals, grouping), export helpers.
- `client/src/components/SessionTimer.tsx` — 45/90/15 preset countdown with WebAudio completion beep; reports elapsed minutes to the logger form.
- `client/src/pages/Home.tsx` — sidebar shell, header stats, and the four views (Logger, Roadmap, Skills, Analytics) using Recharts for weekly/monthly bars and distribution pie.
- Rest days stored as log entries with `type: "rest"`; streak walk skips them without breaking.

## Update — Notion-style redesign (user request)
Interface reworked to a Notion-template aesthetic: warm off-white (#fbfbfa) canvas, #37352f ink, #e9e9e7 hairlines, soft gray sidebar (#f7f7f5), pill tags, and page-title typography. New views: Session Database (search/filter/sort table with per-segment columns and totals) and template-driven logging (Deep Build, Concept & Paper, Evals, Capstone, Light Day, Rest). Analytics expanded with stacked daily bars, cumulative pace vs ideal, phase-vs-target bars, skill radar, and a 12-week consistency heatmap. Data model unchanged (LocalStorage), so existing logs carry over.

## Update — Three themes + expanded skills (design review)
Design review (web-design-reviewer) found radar label clipping at 15 axes and low-contrast sidebar text; both fixed. Theming is now token-driven (`--t-*` CSS variables in index.css): White (warm white #fbfbfa), Dark (charcoal #111110), Sunset (yellow-dusk #e8a81c/#e8930c on warm cream #fdf6ec with a fixed gradient). ThemeContext exposes `theme`/`setTheme` (`white|dark|sunset`), persisted under `fde-theme`; charts, heatmap, timer, tables, and dialogs all read tokens so they restyle instantly. Skills expanded 7 → 15 slots grouped by phase with per-group proficient+ counts; radar axis labels shortened (Linux, Python, Git…) to avoid clipping.
