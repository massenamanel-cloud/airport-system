import type { AirportState, Passenger, Point } from "./types";

export const MINUTES_PER_UNIT = 0.25; // demo scale: 40 map units ≈ 10 min walk

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function walkMinutes(a: Point, b: Point) {
  return Math.max(1, Math.round(distance(a, b) * MINUTES_PER_UNIT));
}

// Rough spoken direction for wayfinding ("straight ahead and then left").
export function direction(from: Point, to: Point, lang: "de" | "en") {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const horiz = Math.abs(dx) < 5 ? "" : dx > 0 ? (lang === "de" ? "rechts" : "right") : lang === "de" ? "links" : "left";
  const vert = dy < -5 ? (lang === "de" ? "geradeaus" : "straight ahead") : dy > 5 ? (lang === "de" ? "zurück" : "back") : "";
  if (lang === "de") return [vert, horiz && `dann ${horiz}`].filter(Boolean).join(", ") || "direkt hier";
  return [vert, horiz && `then ${horiz}`].filter(Boolean).join(", ") || "right here";
}

export function gateOf(state: AirportState, p: Passenger) {
  const flight = state.flights.find((f) => f.id === p.flightId);
  return flight ? state.gates.find((g) => g.id === flight.gate) : undefined;
}

export function firstName(p: Passenger) {
  return p.name.split(" ")[0];
}

// children currently further than childMaxDistance from their guardian (same rule as the server alert)
export function childrenTooFar(state: AirportState) {
  return state.passengers
    .filter((c) => c.isChild && c.guardianId)
    .filter((c) => {
      const g = state.passengers.find((p) => p.id === c.guardianId);
      return g && distance(c, g) > state.childMaxDistance;
    })
    .map((c) => c.id);
}
