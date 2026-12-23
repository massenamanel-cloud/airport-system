"use client";
// SHARED: every personal announcement Aside sent, newest first.
import type { AirportState } from "@/lib/types";
import { Panel } from "./Panel";

const ALERT_KINDS = new Set(["child_too_far", "guardian_alert", "general"]);

export function AnnouncementLog({ state, limit = 60 }: { state: AirportState; limit?: number }) {
  const items = [...state.announcements].reverse().slice(0, limit);
  const nameOf = (id: string) => (id === "all" ? "ALL" : state.passengers.find((p) => p.id === id)?.name ?? id);
  const time = (ms: number) => new Date(ms).toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return (
    <Panel title="Sent to ears" meta={`${state.announcements.length} total`}>
      {items.length === 0 && <p className="text-sm text-t-dim">Nothing sent yet. The terminal is silent.</p>}
      <table className="w-full text-[13px]">
        <tbody>
          {items.map((a) => (
            <tr key={a.id} className="border-t border-t-line align-top first:border-t-0">
              <td className="py-1.5 pr-2 font-mono text-[11px] text-t-dim whitespace-nowrap">{time(a.createdAt)}</td>
              <td className={`py-1.5 pr-2 font-mono text-[11px] uppercase whitespace-nowrap ${ALERT_KINDS.has(a.kind) ? "text-t-red" : "text-t-green"}`}>{a.kind.replace(/_/g, " ")}</td>
              <td className="py-1.5 pr-2 whitespace-nowrap font-medium">{nameOf(a.passengerId)}</td>
              <td className="py-1.5 text-t-text">{a.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
