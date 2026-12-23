// POST /api/aodb { flightId, event, value? }
// Simulates the airport operational database (AODB / flight info system). Today such events trigger the automatic
// loudspeaker announcement; with Aside they update the flight and go through the router to the affected passengers only.
import { getState } from "@/lib/store";
import { routeAndSend } from "@/lib/feed";

type AodbEvent = "gate_change" | "delay" | "boarding" | "final_call" | "cancelled";

export async function POST(req: Request) {
  const { flightId, event, value } = (await req.json()) as { flightId: string; event: AodbEvent; value?: string };
  const state = getState();
  const f = state.flights.find((x) => x.id === flightId);
  if (!f) return Response.json({ error: "unknown flight" }, { status: 404 });

  let text: string;
  switch (event) {
    case "gate_change": {
      if (!value || !state.gates.some((g) => g.id === value)) return Response.json({ error: "value must be a gate id" }, { status: 400 });
      f.gate = value;
      f.status = "gate_change";
      text = `Flight ${f.id} to ${f.destination}, gate change. Your new gate is ${value}.`;
      break;
    }
    case "delay": {
      if (!value) return Response.json({ error: "value must be the new time, e.g. 14:30" }, { status: 400 });
      f.departureTime = value;
      f.status = "delayed";
      text = `Flight ${f.id} to ${f.destination} is delayed. New departure time ${value}.`;
      break;
    }
    case "boarding":
      f.status = "boarding";
      text = `Flight ${f.id} to ${f.destination} is now boarding at gate ${f.gate}.`;
      break;
    case "final_call":
      text = `Final call for flight ${f.id} to ${f.destination}. Please proceed to gate ${f.gate} immediately.`;
      break;
    case "cancelled":
      f.status = "closed";
      text = `Flight ${f.id} to ${f.destination} has been cancelled. Please contact the transfer desk.`;
      break;
    default:
      return Response.json({ error: "unknown event" }, { status: 400 });
  }
  return Response.json(routeAndSend(state, text, "aodb"), { status: 201 });
}
