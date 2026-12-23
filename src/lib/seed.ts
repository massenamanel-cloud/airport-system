import type { AirportState, Device } from "./types";

// Example airport: simplified layout inspired by Vienna Airport (VIE), piers A/B/C. Coordinates 0..100.
export function seedState(): AirportState {
  const devices: Device[] = Array.from({ length: 12 }, (_, i) => ({
    id: `clip-044-${String(i + 1).padStart(2, "0")}`,
    flightGroup: "OS044",
    battery: [92, 18, 76, 64, 22, 88, 9, 55, 71, 24, 97, 40][i],
    state: "returned",
    signal: "none",
  }));
  const state: AirportState = {
    airportName: "Aside demo airport · Terminal 3 · piers A/B/C",
    gates: [
      // gates sit on the outer wall of each pier (jet bridges go outwards)
      { id: "A10", x: 8, y: 10 }, { id: "A11", x: 8, y: 20 }, { id: "A12", x: 8, y: 30 }, { id: "A14", x: 8, y: 42 },
      { id: "B31", x: 45.5, y: 8 }, { id: "B32", x: 45.5, y: 17 }, { id: "B33", x: 45.5, y: 26 }, { id: "B34", x: 45.5, y: 35 }, { id: "B35", x: 45.5, y: 44 },
      { id: "C40", x: 92, y: 10 }, { id: "C41", x: 92, y: 20 }, { id: "C42", x: 92, y: 30 }, { id: "C43", x: 92, y: 42 },
    ],
    // every place sits inside the building outline drawn in AirportMap.tsx
    pois: [
      { id: "sec", name: "Security", kind: "security", x: 50, y: 79 },
      { id: "pass", name: "Passport control", kind: "passport", x: 74, y: 63 },
      // pier A
      { id: "wc1", name: "Toilets A", kind: "toilet", x: 17, y: 15 },
      { id: "food3", name: "Burger Pier A", kind: "food", x: 17, y: 26 },
      { id: "cafe4", name: "Espresso A", kind: "coffee", x: 17, y: 38 },
      // pier B
      { id: "cafe2", name: "Coffee Corner B", kind: "coffee", x: 54, y: 13 },
      { id: "wc2", name: "Toilets B", kind: "toilet", x: 54, y: 22 },
      { id: "shop2", name: "Newsagent B", kind: "shop", x: 54, y: 31 },
      { id: "wc5", name: "Toilets B South", kind: "toilet", x: 54, y: 40 },
      // pier C (non-Schengen)
      { id: "wc4", name: "WC", kind: "toilet", x: 83, y: 16 },
      { id: "lng", name: "Lounge", kind: "lounge", x: 83, y: 30 },
      { id: "cafe5", name: "Café", kind: "coffee", x: 83, y: 41 },
      // airside hall
      { id: "kids", name: "Kids play area", kind: "kids", x: 28, y: 56 },
      { id: "cafe1", name: "Café Sacher", kind: "coffee", x: 22, y: 63 },
      { id: "food1", name: "Schnitzel Bar", kind: "food", x: 34, y: 70 },
      { id: "duty", name: "Duty Free", kind: "shop", x: 50, y: 60 },
      { id: "wc3", name: "Toilets Hall", kind: "toilet", x: 42, y: 72 },
      { id: "food2", name: "Noodle House", kind: "food", x: 60, y: 56 },
      { id: "info", name: "Info desk", kind: "info", x: 58, y: 70 },
      { id: "ph1", name: "Pharmacy", kind: "pharmacy", x: 66, y: 72 },
      { id: "cafe3", name: "Julius Meinl", kind: "coffee", x: 82, y: 57 },
      { id: "pray", name: "Prayer", kind: "prayer", x: 90, y: 70 },
      { id: "wc6", name: "WC", kind: "toilet", x: 90, y: 60 },
      // landside
      { id: "lug1", name: "Luggage lockers", kind: "luggage", x: 36, y: 92 },
    ],
    flights: [
      { id: "OS901", destination: "London", gate: "A12", boardingTime: "13:40", departureTime: "14:00", status: "on_time" },
      { id: "FR812", destination: "Barcelona", gate: "A10", boardingTime: "13:55", departureTime: "14:20", status: "on_time" },
      { id: "OS117", destination: "Zurich", gate: "B31", boardingTime: "14:00", departureTime: "14:25", status: "on_time" },
      { id: "LH2153", destination: "Frankfurt", gate: "B33", boardingTime: "14:10", departureTime: "14:35", status: "on_time" },
      { id: "EW7731", destination: "Palma", gate: "C41", boardingTime: "14:25", departureTime: "14:50", status: "on_time" },
      { id: "TK1888", destination: "Istanbul", gate: "C43", boardingTime: "14:40", departureTime: "15:10", status: "on_time" },
      { id: "OS044", destination: "Innsbruck", gate: "C40", boardingTime: "12:30", departureTime: "12:55", status: "closed" },
    ],
    passengers: [
      // demo heroes
      { id: "markus", demo: true, name: "Markus Müller", flightId: "OS901", language: "de", age: 41, isChild: false, travelClass: "business", device: "clip", deviceId: "clip-901-01", x: 30, y: 58 },
      { id: "anna", demo: true, name: "Anna Berger", flightId: "LH2153", language: "en", age: 36, isChild: false, familyId: "berger", device: "own_earbuds", x: 55, y: 45 },
      { id: "max", demo: true, name: "Max Berger", flightId: "LH2153", language: "de", age: 7, isChild: true, familyId: "berger", guardianId: "anna", device: "clip", deviceId: "clip-153-01", x: 53, y: 47 },
      // OS901 London
      { id: "sophie", demo: true, name: "Sophie Wagner", flightId: "OS901", language: "de", age: 29, isChild: false, device: "own_earbuds", x: 22, y: 70 },
      { id: "james", demo: true, name: "James Carter", flightId: "OS901", language: "en", age: 52, isChild: false, travelClass: "business", device: "clip", x: 14, y: 40 },
      { id: "helga", demo: true, name: "Helga Steiner", flightId: "OS901", language: "de", age: 78, isChild: false, needs: ["hearing"], device: "clip", x: 35, y: 75 },
      { id: "lukas", demo: true, name: "Lukas Hofer", flightId: "OS901", language: "de", age: 10, isChild: true, needs: ["unaccompanied_minor"], device: "clip", x: 18, y: 62 },
      // LH2153 Frankfurt
      { id: "tom", demo: true, name: "Tom Berger", flightId: "LH2153", language: "en", age: 38, isChild: false, familyId: "berger", device: "own_earbuds", x: 52, y: 47 },
      { id: "elif", demo: true, name: "Elif Yilmaz", flightId: "LH2153", language: "de", age: 24, isChild: false, device: "own_earbuds", x: 62, y: 60 },
      { id: "giulia", demo: true, name: "Giulia Rossi", flightId: "LH2153", language: "en", age: 45, isChild: false, needs: ["wheelchair"], device: "clip", x: 48, y: 72 },
      // EW7731 Palma
      { id: "jonas", demo: true, name: "Jonas Gruber", flightId: "EW7731", language: "de", age: 33, isChild: false, familyId: "gruber", device: "clip", x: 75, y: 62 },
      { id: "lena", demo: true, name: "Lena Gruber", flightId: "EW7731", language: "de", age: 31, isChild: false, familyId: "gruber", device: "own_earbuds", x: 77, y: 64 },
      { id: "mia", demo: true, name: "Mia Gruber", flightId: "EW7731", language: "de", age: 5, isChild: true, familyId: "gruber", guardianId: "lena", device: "clip", x: 79, y: 63 },
      { id: "peter", demo: true, name: "Peter Novak", flightId: "EW7731", language: "en", age: 67, isChild: false, needs: ["visual"], device: "clip", x: 85, y: 72 },
    ],
    devices,
    feed: [],
    announcements: [],
    childMaxDistance: 15,
  };

  // background crowd so the terminal looks like a real airport (deterministic)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const first = ["Lisa", "David", "Sarah", "Felix", "Emma", "Paul", "Hannah", "Noah", "Laura", "Ben", "Julia", "Leon", "Clara", "Omar", "Nina", "Ali", "Eva", "Luca", "Marie", "Jan"];
  const last = ["Huber", "Bauer", "Fischer", "Schmid", "Weber", "Smith", "Brown", "Kovac", "Moser", "Leitner", "Novak", "Rossi", "Garcia", "Öztürk", "Wimmer"];
  const active = state.flights.filter((f) => f.status !== "closed");
  for (let i = 0; i < 46; i++) {
    const f = active[i % active.length];
    const gate = state.gates.find((g) => g.id === f.gate)!;
    const nearGate = rnd() < 0.45;
    const age = Math.round(18 + rnd() * 62);
    state.passengers.push({
      id: `pax${i + 1}`,
      name: `${first[Math.floor(rnd() * first.length)]} ${last[Math.floor(rnd() * last.length)]}`,
      flightId: f.id,
      language: rnd() < 0.55 ? "de" : "en",
      age,
      isChild: false,
      travelClass: rnd() < 0.15 ? "business" : "economy",
      needs: rnd() < 0.06 ? ["wheelchair"] : undefined,
      device: rnd() < 0.5 ? "own_earbuds" : "clip",
      // waiting at the gate's seating area, or somewhere in the airside hall
      x: Math.round(nearGate ? gate.x + (gate.x > 70 ? -4.5 : 4.5) + (rnd() - 0.5) * 2 : 8 + rnd() * 84),
      y: Math.round(nearGate ? gate.y + (rnd() - 0.5) * 6 : 54 + rnd() * 20),
    });
  }

  // every passenger wearing an Aside clip gets an in-use device in their flight group
  state.passengers.forEach((p, i) => {
    if (p.device !== "clip") return;
    p.deviceId ??= `clip-${p.flightId.slice(-3)}-${String(i + 1).padStart(2, "0")}`;
    state.devices.push({ id: p.deviceId, flightGroup: p.flightId, battery: 60 + ((i * 7) % 40), state: "in_use", signal: "none" });
  });
  return state;
}
