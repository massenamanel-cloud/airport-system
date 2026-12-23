"use client";
// SHARED: live KPIs — what the loudspeaker would have done vs. what Aside did.
import type { AirportState } from "@/lib/types";
import { Panel, Spark, Meter } from "./Panel";

export function StatsPanel({ state }: { state: AirportState }) {
  const pax = state.passengers.length;
  const feed = state.feed.slice(-40);
  const reached = state.feed.reduce((n, f) => n + f.recipients.length, 0);
  const spared = state.feed.reduce((n, f) => n + (pax - f.recipients.length), 0);
  const targeted = state.feed.filter((f) => f.audience === "targeted").length;
  const precision = state.feed.length ? Math.round((reached / (state.feed.length * pax)) * 100) : 0;
  const clips = state.devices.filter((d) => d.state === "in_use");
  const avgBattery = clips.length ? Math.round(clips.reduce((n, d) => n + d.battery, 0) / clips.length) : 0;

  const row = (k: string, v: React.ReactNode, c = "text-t-text") => (
    <div className="flex justify-between gap-2"><span className="text-t-dim">{k}</span><span className={c}>{v}</span></div>
  );

  return (
    <Panel title="Loudspeaker vs Aside" meta={`${state.feed.length} announcements`} accent="text-t-green">
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[12px]">
        <div className="space-y-1">
          {row("Loudspeaker would reach", `${state.feed.length * pax} ears`, "text-t-red")}
          {row("Aside reached", `${reached} ears`, "text-t-green")}
          {row("People not disturbed", spared, "text-t-green")}
          {row("Targeted / broadcast", `${targeted} / ${state.feed.length - targeted}`)}
          {row("Share of terminal reached", `${precision}%`, "text-t-amber")}
        </div>
        <div className="space-y-1">
          <div className="text-t-dim">Recipients per announcement</div>
          <Spark values={feed.length ? feed.map((f) => f.recipients.length) : [0, 0, 0, 0, 0, 0, 0, 0]} color="bg-t-green" />
          {row("Clips in use", clips.length)}
          <div className="flex justify-between gap-2"><span className="text-t-dim">Avg battery</span><span><Meter value={avgBattery} width={12} /> {avgBattery}%</span></div>
        </div>
      </div>
    </Panel>
  );
}
