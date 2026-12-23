"use client";
// OWNER: Marcel — Feature 2: Child location alert.
// Alerts fire on the server (POST /api/move) when you drag a child or parent too far apart on the map.
// Build here: family overview, live distance, alert status, "bring back" button, etc.
import type { AirportState } from "@/lib/types";
import { distance } from "@/lib/geo";

export function FamilyPanel({ state }: { state: AirportState }) {
  const children = state.passengers.filter((p) => p.isChild && p.guardianId);
  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2">
      <h2 className="font-semibold">Families</h2>
      {children.map((c) => {
        const parent = state.passengers.find((p) => p.id === c.guardianId);
        if (!parent) return null;
        const d = Math.round(distance(c, parent));
        const far = d > state.childMaxDistance;
        return (
          <div key={c.id} className={`text-sm rounded-lg p-2 ${far ? "bg-pink-900" : "bg-slate-800"}`}>
            {c.name} ↔ {parent.name}: {d} m-units {far ? "⚠️ too far" : "✅ close"}
          </div>
        );
      })}
      <p className="text-xs text-slate-400">Tip: drag Max away from Anna on the map. TODO Marcel</p>
    </section>
  );
}
