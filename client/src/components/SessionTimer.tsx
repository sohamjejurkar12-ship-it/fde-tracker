import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Timer, ClipboardEdit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEGMENTS, type SegmentKey } from "@/lib/tracker";
import { cn } from "@/lib/utils";

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18, 0.36].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.1, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.16);
    });
  } catch {}
}

interface Props {
  onUseElapsed: (segment: SegmentKey, elapsedMin: number) => void;
}

export default function SessionTimer({ onUseElapsed }: Props) {
  const [segment, setSegment] = useState<SegmentKey>("study");
  const [totalSec, setTotalSec] = useState(45 * 60);
  const [leftSec, setLeftSec] = useState(45 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const active = SEGMENTS.find((s) => s.key === segment) ?? SEGMENTS[0];

  useEffect(() => {
    if (!running) return;
    intervalRef.current = window.setInterval(() => {
      setLeftSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setDone(true);
          beep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  const pick = (key: SegmentKey, minutes: number) => {
    setSegment(key);
    setTotalSec(minutes * 60);
    setLeftSec(minutes * 60);
    setRunning(false);
    setDone(false);
  };

  const elapsedMin = Math.round((totalSec - leftSec) / 60);
  const mm = String(Math.floor(leftSec / 60)).padStart(2, "0");
  const ss = String(leftSec % 60).padStart(2, "0");
  const progress = totalSec > 0 ? 1 - leftSec / totalSec : 0;
  const R = 84;
  const C = 2 * Math.PI * R;

  return (
    <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex items-center gap-2">
        <Timer className="h-4 w-4 text-[var(--t-ink)]" />
        <h3 className="text-sm font-semibold text-[var(--t-ink)]">Focus timer</h3>
        <span className="ml-auto text-[11px] text-[var(--t-ink-3)]">45 · 90 · 15 ritual</span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Timer presets">
        {SEGMENTS.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={segment === s.key}
            onClick={() => pick(s.key, s.minutes)}
            className={cn(
              "rounded-lg border px-2 py-2 text-center transition-all",
              segment === s.key
                ? "border-transparent text-white shadow-sm"
                : "border-[var(--t-border)] bg-[var(--t-surface-2)] text-[var(--t-ink)] hover:bg-[var(--t-border-soft)]"
            )}
            style={segment === s.key ? { backgroundColor: s.color } : undefined}
          >
            <span className="block font-mono text-sm font-bold">{s.minutes}m</span>
            <span className="block text-[10px] font-medium uppercase tracking-wide opacity-80">{s.short}</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-center text-xs text-[var(--t-ink-2)]">{active.label}</p>

      <div className="relative mx-auto mt-2 h-52 w-52">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r={R} fill="none" stroke="var(--t-track)" strokeWidth="10" />
          <circle
            cx="100" cy="100" r={R} fill="none" stroke={active.color} strokeWidth="10"
            strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl font-bold tabular-nums text-[var(--t-ink)]">{mm}:{ss}</span>
          <span className="mt-1 text-[11px] uppercase tracking-widest text-[var(--t-ink-3)]">
            {done ? "Segment complete" : running ? "In session" : "Ready"}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button onClick={() => { setDone(false); setRunning((r) => !r); }} className="bg-[var(--t-ink)] text-[var(--t-surface)] hover:opacity-90">
          {running ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
          {running ? "Pause" : leftSec < totalSec && leftSec > 0 ? "Resume" : "Start"}
        </Button>
        <Button variant="outline" onClick={() => { setLeftSec(totalSec); setRunning(false); setDone(false); }} className="border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:bg-[#f7f7f5]">
          <RotateCcw className="mr-1 h-4 w-4" /> Reset
        </Button>
      </div>

      <Button
        variant="ghost"
        className="mt-3 w-full text-[var(--t-coding)] hover:bg-[var(--t-chip-green-bg)] hover:text-[var(--t-coding)]"
        onClick={() => onUseElapsed(segment, done ? active.minutes : Math.max(1, elapsedMin))}
      >
        <ClipboardEdit className="mr-1 h-4 w-4" />
        Use {done ? active.minutes : Math.max(1, elapsedMin)}m in today's entry
      </Button>
    </div>
  );
}
