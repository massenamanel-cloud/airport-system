// In-memory state for the demo. Lives in the dev server process (survives hot reload via globalThis).
// Demo runs from our own laptop: terminal + passenger windows hit the same server.
import type { AirportState, Announcement } from "./types";
import { seedState } from "./seed";
import { tick, resetSim } from "./sim";

const g = globalThis as unknown as { __aside?: AirportState };

export function getState(): AirportState {
  if (!g.__aside) g.__aside = seedState();
  return g.__aside;
}

// state for the live view: advances the crowd simulation first
export function getLiveState(): AirportState {
  const s = getState();
  tick(s);
  return s;
}

export function resetState(): AirportState {
  resetSim();
  g.__aside = seedState();
  return g.__aside;
}

export function addAnnouncement(a: Omit<Announcement, "id" | "createdAt">): Announcement {
  const ann: Announcement = { ...a, id: crypto.randomUUID(), createdAt: Date.now() };
  getState().announcements.push(ann);
  return ann;
}
