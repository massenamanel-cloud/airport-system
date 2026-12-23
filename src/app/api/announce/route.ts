import { addAnnouncement, getState } from "@/lib/store";
import type { AnnouncementKind } from "@/lib/types";

// POST /api/announce { passengerId | "all", kind, text }
export async function POST(req: Request) {
  const body = (await req.json()) as { passengerId: string; kind: AnnouncementKind; text: string };
  if (!body?.passengerId || !body?.kind || !body?.text) {
    return Response.json({ error: "passengerId, kind and text are required" }, { status: 400 });
  }
  if (body.passengerId !== "all" && !getState().passengers.some((p) => p.id === body.passengerId)) {
    return Response.json({ error: "unknown passenger" }, { status: 404 });
  }
  return Response.json(addAnnouncement(body), { status: 201 });
}
