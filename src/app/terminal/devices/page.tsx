"use client";
// Devices page: clips in use and returned clips per flight; staff can make low-battery clips beep.
import { useState } from "react";
import { useTerminal } from "@/components/terminal/TerminalShell";
import { Panel, Meter } from "@/components/terminal/Panel";

export default function DevicesPage() {
  const { state, post } = useTerminal();
  const groups = [...new Set(state.devices.map((d) => d.flightGroup))];
  const [threshold, setThreshold] = useState(25);

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {groups.map((g) => {
        const devs = state.devices.filter((d) => d.flightGroup === g);
        const returned = devs.filter((d) => d.state === "returned");
        const low = returned.filter((d) => d.battery < threshold).length;
        const beeping = returned.some((d) => d.signal !== "none");
        return (
          <Panel key={g} title={`Flight ${g}`} meta={`${devs.length - returned.length} in use · ${returned.length} returned`} accent={beeping ? "text-t-red" : "text-t-cyan"}>
            {returned.length > 0 && (
              <div className="mb-2 flex items-center gap-2">
                <button onClick={() => post("/api/devices/find", { flightGroup: g, maxBattery: threshold })} className="bg-t-green px-2 text-t-bg">find below {threshold}%</button>
                <button onClick={() => post("/api/devices/find", { flightGroup: g, signal: "none" })} className="border border-t-line px-2 text-t-dim hover:text-t-text">stop</button>
                <span className="text-t-dim">{low} low</span>
              </div>
            )}
            <div className="space-y-0.5">
              {devs.map((d) => (
                <div key={d.id} className={`flex justify-between gap-2 ${d.signal !== "none" ? "animate-pulse text-t-red" : ""}`}>
                  <span className="w-28">{d.id}</span>
                  <span className="text-t-dim">{d.state.replace("_", " ")}</span>
                  <span><Meter value={d.battery} width={12} /> {String(d.battery).padStart(3)}%</span>
                  <span className="w-20 text-right">{d.signal !== "none" ? "BEEP+VIB" : ""}</span>
                </div>
              ))}
            </div>
          </Panel>
        );
      })}
      <Panel title="Threshold">
        <input type="range" min={10} max={50} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />{" "}
        <span>{threshold}%</span>
      </Panel>
    </div>
  );
}
