import { getState } from "@/lib/store";
import { routeAndSend } from "@/lib/feed";
import type { FeedSource } from "@/lib/types";

// POST /api/feed { text, source? = "live_mic" } — free-text announcement (e.g. a gate agent speaking, transcribed).
export async function POST(req: Request) {
  const { text, source = "live_mic" } = (await req.json()) as { text: string; source?: FeedSource };
  if (!text?.trim()) return Response.json({ error: "text is required" }, { status: 400 });
  return Response.json(routeAndSend(getState(), text, source), { status: 201 });
}
