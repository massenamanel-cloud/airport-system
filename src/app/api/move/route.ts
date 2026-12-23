import { getState, addAnnouncement } from "@/lib/store";
import { distance, firstName } from "@/lib/geo";

const alerted = new Set<string>(); // children currently flagged as too far

// POST /api/move { passengerId, x, y } — moves a dot; fires child/guardian alerts when a child drifts too far.
export async function POST(req: Request) {
  const { passengerId, x, y } = (await req.json()) as { passengerId: string; x: number; y: number };
  const state = getState();
  const p = state.passengers.find((q) => q.id === passengerId);
  if (!p) return Response.json({ error: "unknown passenger" }, { status: 404 });
  p.x = x;
  p.y = y;

  // check every child (moving either the child or the parent can trigger it)
  for (const child of state.passengers.filter((c) => c.isChild && c.guardianId)) {
    const parent = state.passengers.find((q) => q.id === child.guardianId);
    if (!parent) continue;
    const far = distance(child, parent) > state.childMaxDistance;
    if (far && !alerted.has(child.id)) {
      alerted.add(child.id);
      addAnnouncement({
        passengerId: child.id,
        kind: "child_too_far",
        text: child.language === "de"
          ? `Hey ${firstName(child)}, du bist ein bisschen weit weg von deiner Familie. Willst du wieder zurückgehen? Weißt du, wo du hingehst?`
          : `Hey ${firstName(child)}, you're a bit far from your family. Do you want to go back? Do you know where you're going?`,
      });
      addAnnouncement({
        passengerId: parent.id,
        kind: "guardian_alert",
        text: parent.language === "de"
          ? `${firstName(parent)}, ${firstName(child)} hat sich etwas entfernt. Ich zeige dir, wo, und führe dich hin, wenn du willst.`
          : `${firstName(parent)}, ${firstName(child)} has wandered off a little. I can guide you to them if you like.`,
      });
    } else if (!far) {
      alerted.delete(child.id);
    }
  }
  return Response.json(p);
}
