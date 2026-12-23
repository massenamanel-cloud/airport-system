"use client";
// SHARED map of the terminal (TUI look). Passengers are draggable (POST /api/move).
// `detailed` shows place names and gate info (map page); the compact version is for small panels.
import { useRef, useState } from "react";
import type { AirportState, Passenger } from "@/lib/types";

const POI_TAG: Record<string, string> = {
  coffee: "CAF", food: "EAT", toilet: "WC", luggage: "LUG", pharmacy: "PHA", lounge: "LNG", shop: "SHP",
  security: "SEC", passport: "PSP", kids: "KID", info: "INF", prayer: "PRY",
};
const C = { line: "#3a4450", fill: "#11161b", dim: "#6b7682", text: "#d7dde3", green: "#7ee787", cyan: "#56d4dd", amber: "#f2cc60", red: "#ff6b6b", magenta: "#d2a8ff" };

export type MapLine = { from: { x: number; y: number }; to: { x: number; y: number }; color?: string; dashed?: boolean };

export function AirportMap({
  state,
  highlight = [],
  alerting = [],
  lines = [],
  detailed = false,
  layers = { people: true, places: true },
  selected,
  onSelect,
  onMove,
}: {
  state: AirportState;
  highlight?: string[];
  alerting?: string[];
  lines?: MapLine[];
  detailed?: boolean;
  layers?: { people: boolean; places: boolean };
  selected?: string;
  onSelect?: (passengerId: string) => void;
  onMove: (passengerId: string, x: number, y: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  const toMap = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    };
  };
  const pos = (p: Passenger) => (drag?.id === p.id ? drag : p);
  const hl = new Set(highlight);
  const showLabel = (p: Passenger) =>
    p.demo && (detailed || hl.has(p.id) || alerting.includes(p.id) || p.id === selected);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 100 100"
      className="w-full aspect-square bg-t-panel touch-none select-none"
      onPointerMove={(e) => drag && setDrag({ id: drag.id, moved: true, ...toMap(e) })}
      onPointerUp={() => {
        if (drag?.moved) onMove(drag.id, Math.round(drag.x), Math.round(drag.y));
        else if (drag) onSelect?.(drag.id);
        setDrag(null);
      }}
      onPointerLeave={() => setDrag(null)}
    >
      <defs>
        <pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M4 0H0V4" fill="none" stroke="#161b21" strokeWidth="0.12" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="url(#grid)" />

      {/* apron markings */}
      <g stroke="#1f262e" strokeWidth="0.3" strokeDasharray="2 1.5">
        <line x1="1" y1="2" x2="1" y2="48" /><line x1="31" y1="2" x2="31" y2="48" /><line x1="69" y1="2" x2="69" y2="48" /><line x1="99" y1="2" x2="99" y2="48" />
      </g>

      {/* building */}
      <g fill={C.fill} stroke={C.line} strokeWidth="0.35">
        <rect x="4" y="4" width="16" height="47" />
        <rect x="42" y="2.5" width="16" height="48.5" />
        <rect x="80" y="4" width="16" height="47" />
        <rect x="2" y="50" width="96" height="26" />
        <rect x="30" y="76" width="40" height="21" />
      </g>
      {/* corridors inside piers */}
      <g stroke="#1f262e" strokeWidth="0.25">
        <line x1="13" y1="6" x2="13" y2="50" /><line x1="50" y1="4" x2="50" y2="50" /><line x1="87" y1="6" x2="87" y2="50" />
      </g>
      {/* security lanes + boundaries */}
      <g stroke={C.amber} strokeWidth="0.2">
        {[38, 42, 46, 54, 58, 62].map((x) => <line key={x} x1={x} y1="77" x2={x} y2="82" />)}
      </g>
      <line x1="30" y1="82.5" x2="70" y2="82.5" stroke={C.amber} strokeWidth="0.25" strokeDasharray="1 0.8" />
      <line x1="72" y1="50" x2="72" y2="76" stroke={C.magenta} strokeWidth="0.25" strokeDasharray="1 0.8" />
      {/* check-in rows */}
      <g fill="#151b21" stroke={C.line} strokeWidth="0.2">
        {[44, 52, 60].map((x) => <rect key={x} x={x} y="86" width="5" height="7" />)}
      </g>

      <g fontSize="1.6" fill={C.dim}>
        <text x="31" y="96">LANDSIDE</text>
        {detailed && <text x="49" y="95.5">CHECK-IN 1–3</text>}
        <text x="3.5" y="75">AIRSIDE · SCHENGEN</text>
        <text x="73" y="75" fill={C.magenta}>NON-SCHENGEN</text>
        <text x="12" y="3" textAnchor="middle">PIER A</text>
        <text x="50" y="1.8" textAnchor="middle">PIER B</text>
        <text x="88" y="3" textAnchor="middle">PIER C</text>
      </g>

      {lines.map((l, i) => (
        <line key={i} x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} stroke={l.color ?? C.cyan} strokeWidth="0.45" strokeDasharray={l.dashed ? "1.5 1" : undefined} />
      ))}

      {/* gates with jet bridges and seating */}
      {state.gates.map((g) => {
        const flight = state.flights.find((f) => f.gate === g.id && f.status !== "closed");
        const out = g.x < 30 ? -1 : g.x > 70 ? 1 : -1; // jet bridge direction
        const bridgeX = out < 0 ? g.x - 4 : g.x + 4;
        const seatX = out < 0 ? g.x + 3.2 : g.x - 6.4;
        const col = flight ? C.green : C.dim;
        return (
          <g key={g.id}>
            <line x1={bridgeX} y1={g.y} x2={bridgeX + out * 5} y2={g.y} stroke={col} strokeWidth="0.6" />
            <rect x={g.x - 3.4} y={g.y - 2} width="6.8" height="4" fill={flight ? "#0f2a1a" : "#151a20"} stroke={col} strokeWidth="0.25" />
            <text x={g.x} y={g.y + 0.6} textAnchor="middle" fontSize="1.8" fill={col}>{g.id}</text>
            <rect x={seatX} y={g.y - 2.6} width="3.2" height="5.2" fill="none" stroke="#1f262e" strokeWidth="0.2" />
            {detailed && flight && (
              <text x={g.x} y={g.y + 3.6} textAnchor="middle" fontSize="1.15" fill={C.dim}>
                {flight.id} {flight.destination.toUpperCase()} {flight.departureTime}
              </text>
            )}
          </g>
        );
      })}

      {layers.places && state.pois.map((p) => (
        <g key={p.id}>
          <rect x={p.x - 0.6} y={p.y - 0.6} width="1.2" height="1.2" fill={C.cyan} />
          <text x={p.x + 1.1} y={p.y + 0.55} fontSize={detailed ? 1.35 : 1.5} fill={C.cyan}>
            {detailed ? p.name : POI_TAG[p.kind]}
          </text>
          <title>{p.name}</title>
        </g>
      ))}

      {layers.people && state.passengers.map((p) => {
        const { x, y } = pos(p);
        const isHl = hl.has(p.id);
        const isAlert = alerting.includes(p.id);
        const isSel = p.id === selected;
        const fill = isAlert ? C.red : isHl ? C.amber : p.isChild ? C.magenta : p.demo ? C.text : "#5d6873";
        return (
          <g key={p.id} className="cursor-pointer" onPointerDown={(e) => { e.preventDefault(); setDrag({ id: p.id, x, y, moved: false }); }}>
            {isHl && <circle cx={x} cy={y} r="2.2" fill="none" stroke={C.amber} strokeWidth="0.25" className="animate-pulse" />}
            {isAlert && <circle cx={x} cy={y} r="3.2" fill="none" stroke={C.red} strokeWidth="0.4" className="animate-pulse" />}
            {isSel && <circle cx={x} cy={y} r="2" fill="none" stroke={C.cyan} strokeWidth="0.35" />}
            <circle cx={x} cy={y} r={p.demo ? 1 : 0.65} fill={fill} />
            {showLabel(p) && (
              <text x={x} y={y - 1.7} textAnchor="middle" fontSize="1.6" fill={fill}>{p.name.split(" ")[0].toUpperCase()}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
