import { getState } from "@/lib/store";
import type { Device } from "@/lib/types";

// POST /api/devices/find { flightGroup, maxBattery = 25, signal = "beep_vibrate" }
// Staff button: all returned clips of that flight group under maxBattery % start beeping/vibrating.
// POST with signal "none" to stop.
export async function POST(req: Request) {
  const { flightGroup, maxBattery = 25, signal = "beep_vibrate" } = (await req.json()) as {
    flightGroup: string; maxBattery?: number; signal?: Device["signal"];
  };
  const hits: Device[] = [];
  for (const d of getState().devices) {
    if (d.flightGroup !== flightGroup) continue;
    if (signal === "none") { d.signal = "none"; continue; }
    if (d.battery < maxBattery) { d.signal = signal; hits.push(d); } else d.signal = "none";
  }
  return Response.json({ flightGroup, maxBattery, signal, devices: hits });
}
