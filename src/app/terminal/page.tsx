"use client";
// Overview: the few numbers an operator needs at a glance + what is happening right now.
import Link from "next/link";
import { useTerminal } from "@/components/terminal/TerminalShell";
import { StatsPanel } from "@/components/terminal/StatsPanel";
import { AnnouncementLog } from "@/components/terminal/AnnouncementLog";
import { AirportMap } from "@/components/terminal/AirportMap";
import { Panel } from "@/components/terminal/Panel";
import { childrenTooFar } from "@/lib/geo";

export default function OverviewPage() {
  const { state, post } = useTerminal();
  const alerts = childrenTooFar(state);
  const lastFeed = state.feed[state.feed.length - 1];
  const nameOf = (id: string) => state.passengers.find((p) => p.id === id)?.name ?? id;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <StatsPanel state={state} />
        <Panel title="Active alerts" meta={alerts.length ? `${alerts.length} open` : "none"} accent={alerts.length ? "text-t-red" : "text-t-green"}>
          {alerts.length === 0 ? (
            <p className="text-t-dim">All children are with their families.</p>
          ) : (
            alerts.map((id) => (
              <div key={id} className="flex justify-between text-t-red">
                <span>CHILD AWAY · {nameOf(id)}</span>
                <span className="text-t-dim">child + parent notified</span>
              </div>
            ))
          )}
        </Panel>
        <Panel title="Flights" meta={`${state.flights.filter((f) => f.status !== "closed").length} active`}>
          <table className="w-full">
            <thead className="text-left text-[10px] uppercase text-t-dim">
              <tr><th className="font-normal">Flight</th><th className="font-normal">To</th><th className="font-normal">Gate</th><th className="font-normal">Dep</th><th className="font-normal">Status</th><th className="text-right font-normal">Ears</th></tr>
            </thead>
            <tbody>
              {state.flights.filter((f) => f.status !== "closed").map((f) => (
                <tr key={f.id} className="border-t border-t-line">
                  <td className="py-1 text-t-green">{f.id}</td><td>{f.destination}</td><td>{f.gate}</td><td>{f.departureTime}</td>
                  <td className={f.status === "delayed" ? "text-t-amber" : f.status === "gate_change" ? "text-t-cyan" : "text-t-dim"}>{f.status.replace("_", " ")}</td>
                  <td className="text-right">{state.passengers.filter((p) => p.flightId === f.id).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Live" meta={<Link href="/terminal/map" className="hover:text-t-text">open map →</Link>} accent="text-t-amber">
          <AirportMap state={state} highlight={lastFeed?.recipients ?? []} alerting={alerts} onMove={(passengerId, x, y) => post("/api/move", { passengerId, x, y })} />
        </Panel>
        <AnnouncementLog state={state} limit={8} />
      </div>
    </div>
  );
}
