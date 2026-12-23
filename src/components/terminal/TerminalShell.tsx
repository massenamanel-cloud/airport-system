"use client";
// SHARED: polls the airport state once for all terminal pages and draws the status bar + page tabs.
import { createContext, useContext } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAirportState } from "@/lib/useAirportState";
import { childrenTooFar } from "@/lib/geo";
import type { AirportState } from "@/lib/types";

type Ctx = { state: AirportState; post: <T = unknown>(path: string, body: unknown) => Promise<T> };
const TerminalCtx = createContext<Ctx | null>(null);

export function useTerminal() {
  const c = useContext(TerminalCtx);
  if (!c) throw new Error("useTerminal must be used inside TerminalShell");
  return c;
}

const TABS = [
  { href: "/terminal", label: "Overview", key: "1" },
  { href: "/terminal/map", label: "Map", key: "2" },
  { href: "/terminal/passengers", label: "Passengers", key: "3" },
  { href: "/terminal/announcements", label: "Announcements", key: "4" },
  { href: "/terminal/devices", label: "Devices", key: "5" },
];

export function TerminalShell({ children }: { children: React.ReactNode }) {
  const { state, post } = useAirportState();
  const path = usePathname();
  if (!state) return <main className="min-h-screen bg-t-bg p-8 font-mono text-sm text-t-dim">connecting to terminal…</main>;

  const alerts = childrenTooFar(state).length;
  const clips = state.devices.filter((d) => d.state === "in_use").length;
  const reset = () => fetch("/api/state", { method: "DELETE" });

  return (
    <TerminalCtx.Provider value={{ state, post }}>
      <main className="min-h-screen bg-t-bg p-3 font-mono text-[12px] text-t-text">
        <div className="mb-1 flex flex-wrap items-center gap-x-3">
          <span className="text-t-amber">⚡ Aside</span>
          <span className="text-t-dim">feed:</span><span className="text-t-green">connected</span>
          <span className="text-t-dim">│ ears:</span><span>{state.passengers.length}</span>
          <span className="text-t-dim">│ clips:</span><span>{clips}</span>
          <span className="text-t-dim">│ alerts:</span><span className={alerts ? "text-t-red" : "text-t-green"}>{alerts}</span>
          <span className="text-t-dim">│ loudspeakers:</span><span className="text-t-red">OFF</span>
          <button onClick={reset} className="ml-auto text-t-dim hover:text-t-text">[reset demo]</button>
        </div>
        <nav className="mb-4 flex gap-1 border-b border-t-line pb-1">
          {TABS.map((t) => {
            const active = path === t.href;
            return (
              <Link key={t.href} href={t.href} className={`px-2 ${active ? "bg-t-magenta text-t-bg" : "text-t-dim hover:text-t-text"}`}>
                <span className={active ? "" : "text-t-line"}>{t.key}</span> {t.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </main>
    </TerminalCtx.Provider>
  );
}
