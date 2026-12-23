// POST /api/tts { text, voiceId? } -> audio/mpeg (ElevenLabs). Key stays server-side in .env.local.
export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return Response.json({ error: "ELEVENLABS_API_KEY missing in .env.local" }, { status: 501 });
  const { text, voiceId } = (await req.json()) as { text: string; voiceId?: string };
  const voice = voiceId || process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2" }),
  });
  if (!r.ok) return Response.json({ error: `ElevenLabs ${r.status}`, detail: await r.text() }, { status: 502 });
  return new Response(r.body, { headers: { "Content-Type": "audio/mpeg" } });
}
