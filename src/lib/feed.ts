// Shared pipeline: an airport announcement (system event or live mic) → router → personal announcements.
import type { AirportFeedItem, AirportState, FeedSource } from "./types";
import { routeFeed, personalise } from "./router";
import { addAnnouncement } from "./store";

export function routeAndSend(state: AirportState, text: string, source: FeedSource): AirportFeedItem {
  const r = routeFeed(state, text);
  for (const p of r.recipients) {
    addAnnouncement({ passengerId: p.id, kind: "airport_feed", text: personalise(p, text), source: text });
  }
  const item: AirportFeedItem = {
    id: crypto.randomUUID(),
    source,
    text,
    matchedFlights: r.matchedFlights,
    matchedGates: r.matchedGates,
    audience: r.audience,
    recipients: r.recipients.map((p) => p.id),
    createdAt: Date.now(),
  };
  state.feed.push(item);
  return item;
}
