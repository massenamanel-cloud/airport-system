// "AI filter": takes the airport's own announcement (what would go over the PA) and decides who needs to hear it.
// Rule-based for the demo; can be swapped for an LLM later without changing the API.
import type { AirportState, Passenger } from "./types";
import { firstName } from "./geo";

const ALL_KEYWORDS = /(evacuat|emergency|notfall|evakuier|all passengers|alle passagiere|security alert|fire|feuer)/i;

export function routeFeed(state: AirportState, text: string) {
  const flightIds = state.flights.map((f) => f.id);
  const matchedFlights = flightIds.filter((id) => new RegExp(`\\b${id}\\b`, "i").test(text.replace(/\s+/g, "")) || new RegExp(`\\b${id}\\b`, "i").test(text));
  const matchedGates = state.gates.map((g) => g.id).filter((id) => new RegExp(`\\b${id}\\b`, "i").test(text));
  const toAll = ALL_KEYWORDS.test(text) || (matchedFlights.length === 0 && matchedGates.length === 0);

  const recipients: Passenger[] = toAll
    ? state.passengers
    : state.passengers.filter((p) => {
        const flight = state.flights.find((f) => f.id === p.flightId);
        // a flight number is the most precise match; gates only count when no flight is named
        // (otherwise "gate change to B33" would also hit everyone already flying from B33)
        if (matchedFlights.length > 0) return matchedFlights.includes(p.flightId);
        return !!flight && matchedGates.includes(flight.gate);
      });

  return { matchedFlights, matchedGates, audience: (toAll ? "all" : "targeted") as "all" | "targeted", recipients };
}

// Personalised wording per passenger. TODO (optional): LLM rewrite + translation.
export function personalise(p: Passenger, text: string) {
  const name = firstName(p);
  if (p.isChild) return p.language === "de" ? `Hey ${name}! Kurze Info für dich und deine Familie: ${text}` : `Hey ${name}! Quick note for you and your family: ${text}`;
  return p.language === "de" ? `${name}, kurze Info zu deinem Flug: ${text}` : `${name}, an update for your flight: ${text}`;
}
