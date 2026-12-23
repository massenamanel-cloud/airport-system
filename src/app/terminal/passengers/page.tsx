"use client";
// Passengers page: Obsidian-style tree of groups on the left, members of the chosen group on the right.
import { useMemo, useState } from "react";
import { useTerminal } from "@/components/terminal/TerminalShell";
import { Panel } from "@/components/terminal/Panel";
import { childrenTooFar } from "@/lib/geo";
import type { Passenger } from "@/lib/types";

type Group = { id: string; label: string; members: Passenger[]; tone?: string };

export default function PassengersPage() {
  const { state } = useTerminal();
  const [open, setOpen] = useState<Record<string, boolean>>({ flights: true, families: true, care: true, devices: false, languages: false });
  const [sel, setSel] = useState("flight:OS901");
  const away = childrenTooFar(state);

  const tree = useMemo(() => {
    const P = state.passengers;
    const families = [...new Set(P.map((p) => p.familyId).filter(Boolean))] as string[];
    const sections: { id: string; label: string; groups: Group[] }[] = [
      { id: "flights", label: "Flights", groups: state.flights.filter((f) => f.status !== "closed").map((f) => ({ id: `flight:${f.id}`, label: `${f.id} → ${f.destination} · ${f.gate}`, members: P.filter((p) => p.flightId === f.id) })) },
      {
        id: "families", label: "Families", groups: families.map((fam) => {
          const members = P.filter((p) => p.familyId === fam);
          const alert = members.some((m) => away.includes(m.id));
          return { id: `family:${fam}`, label: `${fam[0].toUpperCase()}${fam.slice(1)}${alert ? " · child away" : ""}`, members, tone: alert ? "text-t-red" : undefined };
        }),
      },
      {
        id: "care", label: "Needs attention", groups: [
          { id: "care:children", label: "Children", members: P.filter((p) => p.isChild) },
          { id: "care:unaccompanied", label: "Unaccompanied minors", members: P.filter((p) => p.needs?.includes("unaccompanied_minor")) },
          { id: "care:wheelchair", label: "Wheelchair", members: P.filter((p) => p.needs?.includes("wheelchair")) },
          { id: "care:hearing", label: "Hearing", members: P.filter((p) => p.needs?.includes("hearing")) },
          { id: "care:visual", label: "Visual", members: P.filter((p) => p.needs?.includes("visual")) },
          { id: "care:seniors", label: "Seniors 70+", members: P.filter((p) => p.age >= 70) },
        ],
      },
      { id: "devices", label: "Connected via", groups: [
        { id: "dev:clip", label: "Aside clip", members: P.filter((p) => p.device === "clip") },
        { id: "dev:own", label: "Own earbuds", members: P.filter((p) => p.device === "own_earbuds") },
      ] },
      { id: "languages", label: "Language", groups: [
        { id: "lang:de", label: "Deutsch", members: P.filter((p) => p.language === "de") },
        { id: "lang:en", label: "English", members: P.filter((p) => p.language === "en") },
      ] },
    ];
    return sections;
  }, [state, away]);

  const group = tree.flatMap((s) => s.groups).find((g) => g.id === sel);
  const flightOf = (p: Passenger) => state.flights.find((f) => f.id === p.flightId);

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Panel title="Groups" meta={`${state.passengers.length} connected`}>
        <ul className="space-y-1">
          {tree.map((s) => (
            <li key={s.id}>
              <button onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))} className="text-t-text hover:text-t-green">
                <span className="text-t-dim">{open[s.id] ? "▾" : "▸"}</span> {s.label} <span className="text-t-dim">({s.groups.length})</span>
              </button>
              {open[s.id] && (
                <ul className="ml-3 border-l border-t-line pl-2">
                  {s.groups.map((g) => (
                    <li key={g.id}>
                      <button onClick={() => setSel(g.id)} className={`flex w-full justify-between px-1 text-left ${sel === g.id ? "bg-t-magenta text-t-bg" : g.tone ?? "text-t-dim hover:text-t-text"}`}>
                        <span>{g.label}</span><span>{g.members.length}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={group?.label ?? "Group"} meta={`${group?.members.length ?? 0} people`} accent="text-t-green">
        <table className="w-full">
          <thead className="text-left text-[10px] uppercase text-t-dim">
            <tr><th className="py-1 font-normal">Name</th><th className="font-normal">Age</th><th className="font-normal">Flight</th><th className="font-normal">Gate</th><th className="font-normal">Lang</th><th className="font-normal">Via</th><th className="font-normal">Note</th></tr>
          </thead>
          <tbody>
            {group?.members.map((p) => (
              <tr key={p.id} className="border-t border-t-line">
                <td className="py-1">{p.name}</td>
                <td>{p.age}</td>
                <td className="text-t-green">{p.flightId}</td>
                <td>{flightOf(p)?.gate}</td>
                <td>{p.language.toUpperCase()}</td>
                <td className="text-t-dim">{p.device === "clip" ? "clip" : "earbuds"}</td>
                <td className={away.includes(p.id) ? "text-t-red" : "text-t-amber"}>
                  {away.includes(p.id) ? "away from family" : p.needs?.join(", ").replace(/_/g, " ") ?? ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
