import { growth } from "./growth";
import { useEffect, useMemo, useState } from "react";
import { Play, Pause, RotateCcw, SkipForward } from "lucide-react";
import type Sigma from "sigma";
import type { Note } from "../core/model";
import { Btn } from "../ui";

export function Timeline({ graph, notes }: { graph: Sigma; notes: Note[] }) {
  const ordered = useMemo(
    () => [...notes].sort((a, b) => a.created - b.created),
    [notes],
  );
  const sim = useMemo(() => growth(graph, ordered), [graph, ordered]);
  const total = notes.length;
  const [cinema, show] = useState(false);
  const [count, seek] = useState(total),
    [playing, run] = useState(false),
    [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return;
    if (count >= total) {
      run(false);
      return;
    }
    const start = performance.now(),
      base = count;
    const duration = Math.min(57000, Math.max(3000, total * 280)) / speed;
    const timer = setInterval(() => {
      const next = Math.min(
        total,
        base + Math.floor(((performance.now() - start) * total) / duration),
      );
      seek(next);
      if (next === total) run(false);
    }, 32);
    return () => clearInterval(timer);
  }, [playing, speed, total]);
  useEffect(() => {
    if (!cinema) {
      sim.restore();
      return;
    }
    sim.reveal(count);
    if (!playing) sim.step();
  }, [cinema, sim, count, playing]);
  useEffect(() => {
    if (!playing || !cinema) return;
    let frame = 0,
      last = 0;
    function tick(t: number) {
      if (t - last > 25) {
        sim.step();
        last = t;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, cinema, sim]);
  const last = ordered[count - 1];
  return (
    <div className="graph-playback">
      <Btn
        icon={playing ? Pause : Play}
        title={
          playing
            ? "Pause timeline"
            : count === total
              ? "Play timeline"
              : "Resume timeline"
        }
        onClick={() => {
          show(true);
          if (count === total) seek(1);
          run(!playing);
        }}
      />
      <Btn
        icon={RotateCcw}
        title="Replay timeline"
        onClick={() => {
          show(true);
          seek(1);
          run(true);
        }}
      />
      <input
        aria-label="Graph timeline"
        type="range"
        min={1}
        max={total}
        value={count}
        onChange={(e) => {
          run(false);
          show(true);
          seek(+e.target.value);
        }}
      />
      <output>
        {count} / {total}
      </output>
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => setSpeed(+e.target.value)}
      >
        {[0.25, 0.5, 1, 2, 4].map((x) => (
          <option key={x} value={x}>
            {x}×
          </option>
        ))}
      </select>
      <Btn
        icon={SkipForward}
        title="Show all notes"
        onClick={() => {
          run(false);
          show(false);
          seek(total);
        }}
      />
      <small title="Note creation order with current links">
        {count === total
          ? "All notes"
          : new Date(last.created).toLocaleDateString() + " · " + last.title}
      </small>
    </div>
  );
}
