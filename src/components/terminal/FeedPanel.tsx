"use client";
// OWNER: Kaya — Feature 1: Airport feed router.
// The airport's own announcement goes in, Aside shows who it was routed to.
import { useState } from "react";
import type { AirportFeedItem, AirportState } from "@/lib/types";
import { Panel } from "./Panel";

type Post = <T = unknown>(path: string, body: unknown) => Promise<T>;

const PRESETS = [
  "Flight OS901 to London, gate change to gate B33.",
  "Passengers at gate B33, boarding starts now.",
  "Emergency: please evacuate terminal 3 via the nearest exit.",
];

const EVENTS = [
  { id: "gate_change", label: "Gate change", needs: "gate" },
  { id: "delay", label: "Delay", needs: "time" },
  { id: "boarding", label: "Boarding" },
  { id: "final_call", label: "Final call" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export function FeedPanel({ state, post }: { state: AirportState; post: Post }) {
  const [text, setText] = useState("");
  const active = state.flights.filter((f) => f.status !== "closed");
  const [flightId, setFlightId] = useState(active[0]?.id ?? "");
  const [event, setEvent] = useState<(typeof EVENTS)[number]["id"]>("gate_change");
  const [value, setValue] = useState("B33");
  const needs = EVENTS.find((e) => e.id === event) as { needs?: string } | undefined;

  const sendEvent = () => post("/api/aodb", { flightId, event, value });
  const last: AirportFeedItem | undefined = state.feed[state.feed.length - 1];

  const send = async (t: string) => {
    if (!t.trim()) return;
    await post("/api/feed", { text: t });
    setText("");
  };

  return (
    <Panel title="Airport feed → router" meta={`${state.feed.length} routed`}>
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase text-t-dim">Airport system event (AODB) · today this triggers the automatic loudspeaker</p>
        <div className="flex flex-wrap gap-1 text-sm">
          <select value={flightId} onChange={(e) => setFlightId(e.target.value)} className="border border-t-line bg-t-bg px-1 py-1 font-mono text-[12px]">
            {active.map((f) => <option key={f.id} value={f.id}>{f.id} · {f.destination} · {f.gate}</option>)}
          </select>
          <select value={event} onChange={(e) => setEvent(e.target.value as typeof event)} className="border border-t-line bg-t-bg px-1 py-1 font-mono text-[12px]">
            {EVENTS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
          {needs?.needs === "gate" && (
            <select value={value} onChange={(e) => setValue(e.target.value)} className="border border-t-line bg-t-bg px-1 py-1 font-mono text-[12px]">
              {state.gates.map((g) => <option key={g.id}>{g.id}</option>)}
            </select>
          )}
          {needs?.needs === "time" && (
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="14:30" className="w-16 border border-t-line bg-t-bg px-1 py-1 font-mono text-[12px]" />
          )}
          <button onClick={sendEvent} className="bg-t-green px-3 py-1 text-sm text-t-bg">Send event</button>
        </div>
        <p className="pt-1 font-mono text-[10px] uppercase text-t-dim">Live mic · what a gate agent says (transcribed)</p>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send(text)}
            placeholder="Airport announcement, as it would go over the loudspeaker…"
            className="flex-1 border border-t-line bg-t-bg px-2 py-1.5 text-sm outline-none focus:border-t-green"
          />
          <button onClick={() => send(text)} className="bg-t-green px-3 py-1.5 text-sm text-t-bg">Route</button>
        </div>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button key={p} onClick={() => send(p)} className="border border-t-line px-2 py-0.5 font-mono text-[11px] text-t-dim hover:border-t-green hover:text-t-text">
              {p.slice(0, 34)}…
            </button>
          ))}
        </div>
        {last && (
          <dl className="grid grid-cols-[90px_1fr] gap-y-1 border-t border-t-line pt-2 text-[13px]">
            <dt className="font-mono text-[11px] uppercase text-t-dim">Source</dt><dd><span className="font-mono text-[11px] text-t-dim">{last.source === "aodb" ? "AODB" : "MIC"}</span> “{last.text}”</dd>
            <dt className="font-mono text-[11px] uppercase text-t-dim">Audience</dt><dd className={last.audience === "all" ? "text-t-red" : ""}>{last.audience === "all" ? "Everyone" : "Targeted"}</dd>
            <dt className="font-mono text-[11px] uppercase text-t-dim">Matched</dt><dd className="font-mono">flight {last.matchedFlights.join(", ") || "–"} · gate {last.matchedGates.join(", ") || "–"}</dd>
            <dt className="font-mono text-[11px] uppercase text-t-dim">Heard by</dt><dd><b>{last.recipients.length}</b> / {state.passengers.length} · {last.recipients.join(", ") || "nobody"}</dd>
          </dl>
        )}
      </div>
    </Panel>
  );
}
