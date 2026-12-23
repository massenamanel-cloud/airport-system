"use client";
// Map page: the whole terminal, big. Click a person for details, drag to move them.
import { useState } from "react";
import { useTerminal } from "@/components/terminal/TerminalShell";
import { AirportMap } from "@/components/terminal/AirportMap";
import { Panel } from "@/components/terminal/Panel";
import { childrenTooFar, gateOf, walkMinutes } from "@/lib/geo";

export default function MapPage() {
  const { state, post } = useTerminal();
  const [layers, setLayers] = useState({ people: true, places: true });
  const [selected, setSelected] = useState<string | undefined>("markus");
  const lastFeed = state.feed[state.feed.length - 1];
  const p = state.passengers.find((x) => x.id === selected);
  const flight = p && state.flights.find((f) => f.id === p.flightId);
  const gate = p && gateOf(state, p);
  const lastHeard = p && [...state.announcements].reverse().find((a) => a.passengerId === p.id || a.passengerId === "all");

  const toggle = (k: "people" | "places") => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const legend: [string, string][] = [["#d7dde3", "passenger"], ["#d2a8ff", "child"], ["#f2cc60", "just informed"], ["#ff6b6b", "alert"], ["#56d4dd", "place"], ["#7ee787", "active gate"]];

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Panel title="Terminal map" meta={`${state.gates.length} gates · ${state.pois.length} places · ${state.passengers.length} people`} accent="text-t-amber">
        <AirportMap
          state={state}
          detailed
          layers={layers}
          selected={selected}
          onSelect={setSelected}
          highlight={lastFeed?.recipients ?? []}
          alerting={childrenTooFar(state)}
          onMove={(passengerId, x, y) => post("/api/move", { passengerId, x, y })}
        />
      </Panel>
      <div className="space-y-4">
        <Panel title="Layers">
          {(["people", "places"] as const).map((k) => (
            <button key={k} onClick={() => toggle(k)} className="block hover:text-t-text">
              <span className={layers[k] ? "text-t-green" : "text-t-dim"}>[{layers[k] ? "x" : " "}]</span> {k}
            </button>
          ))}
          <div className="mt-2 space-y-0.5 border-t border-t-line pt-2">
            {legend.map(([c, l]) => <div key={l}><span style={{ color: c }}>●</span> <span className="text-t-dim">{l}</span></div>)}
          </div>
        </Panel>
        <Panel title="Selected" meta="click a dot" accent="text-t-cyan">
          {!p ? <p className="text-t-dim">Nobody selected.</p> : (
            <dl className="grid grid-cols-[80px_1fr] gap-y-1">
              <dt className="text-t-dim">Name</dt><dd>{p.name}</dd>
              <dt className="text-t-dim">Age</dt><dd>{p.age}{p.isChild ? " · child" : ""}</dd>
              <dt className="text-t-dim">Flight</dt><dd className="text-t-green">{flight?.id} → {flight?.destination}</dd>
              <dt className="text-t-dim">Gate</dt><dd>{gate?.id} · {gate ? walkMinutes(p, gate) : "–"} min walk</dd>
              <dt className="text-t-dim">Device</dt><dd>{p.device === "clip" ? `Aside clip ${p.deviceId ?? ""}` : "own earbuds"}</dd>
              <dt className="text-t-dim">Language</dt><dd>{p.language.toUpperCase()}</dd>
              {p.needs?.length ? (<><dt className="text-t-dim">Needs</dt><dd className="text-t-amber">{p.needs.join(", ").replace(/_/g, " ")}</dd></>) : null}
              <dt className="text-t-dim">Last heard</dt><dd className="text-t-text">{lastHeard?.text ?? "–"}</dd>
            </dl>
          )}
        </Panel>
      </div>
    </div>
  );
}
