import { getLiveState, resetState } from "@/lib/store";

// GET /api/state -> full AirportState (terminal + passenger poll this every ~1s)
export async function GET() {
  return Response.json(getLiveState());
}

// DELETE /api/state -> reset demo to seed
export async function DELETE() {
  return Response.json(resetState());
}
