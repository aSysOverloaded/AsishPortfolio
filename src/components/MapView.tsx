"use client";

import { useEffect, useRef } from "react";
import { stops, type Stop } from "@/content/profile";
import { MAP_H, MAP_W, MapRenderer, STOP_POS } from "@/game/map";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function short(d: string) {
  if (d === "now") return "NOW";
  const m = d.match(/^([A-Za-z]{3}) (\d{4})$/);
  if (m && MONTHS.includes(m[1])) return `${m[1].toUpperCase()} '${m[2].slice(2)}`;
  return d.toUpperCase();
}
export function mapDates(s: Stop) {
  if (!s.start) return "SAY HI";
  return `${short(s.start)} – ${short(s.end)}`;
}

interface Props {
  selected: number;
  completed: string[];
  onSelect: (i: number) => void;
}

export default function MapView({ selected, completed, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<MapRenderer | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const m = new MapRenderer(c);
    mapRef.current = m;
    return () => {
      m.destroy();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    m.selected = selected;
    m.goTo(Math.max(0, selected));
  }, [selected]);

  useEffect(() => {
    if (mapRef.current) mapRef.current.completed = new Set(completed);
  }, [completed]);

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * MAP_W;
    const y = ((e.clientY - r.top) / r.height) * MAP_H;
    let best = -1;
    let bestD = 26;
    STOP_POS.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - 12 - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) onSelect(best);
  };

  return (
    <div className="map-frame">
      <canvas ref={canvasRef} width={MAP_W} height={MAP_H} onClick={onCanvasClick} aria-hidden />
      {stops.map((s, i) => {
        const p = STOP_POS[i];
        const done = completed.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            className={done ? "stop-label done" : "stop-label"}
            style={{ left: `${(p.x / MAP_W) * 100}%`, top: `${((p.y + 11) / MAP_H) * 100}%` }}
            aria-pressed={selected === i}
            aria-label={`${s.name}${s.start ? `, ${s.start} to ${s.end}` : ""}${done ? ", level cleared" : ""}`}
            onClick={() => onSelect(i)}
          >
            <b>{s.label}</b>
            <span>{mapDates(s)}</span>
          </button>
        );
      })}
    </div>
  );
}
