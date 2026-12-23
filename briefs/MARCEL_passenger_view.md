# Brief for Marcel's Claude – Passenger view (the "ear")

Read `API.md` first. This page simulates what one passenger hears through the Aside clip or their own earbuds. In the demo it runs in its own browser window (or a phone) next to the terminal.

## Your files (only edit these)
- `src/app/passenger/page.tsx`
- new files in `src/components/passenger/`
- `src/app/api/tts/route.ts` (ElevenLabs proxy, already works when `ELEVENLABS_API_KEY` is in `.env.local`)

Do not edit `src/lib/*`, `src/components/terminal/*` or other API routes. Ask Kaya.

## Build
1. URL `/passenger?p=markus` (also `max`, `anna`, `mia`, `lena`, `helga`…). Read the id from the query string.
2. Poll `GET /api/state` every second (or reuse `useAirportState()` from `src/lib/useAirportState.ts`).
3. Find announcements where `passengerId === p` or `"all"` that arrived **after the page was opened**. For each new one: show the text big and play it with `POST /api/tts { text }` → audio/mpeg → `new Audio(URL.createObjectURL(blob)).play()`. Queue them, don't overlap.
4. Browsers block audio until the first click, so show a big "Put on Aside" button that unlocks audio.
5. Show: passenger name, flight, gate, departure, device (clip / own earbuds), and the last 5 messages.
6. Child view (`isChild`): bigger, friendlier text. Message kind `child_too_far` should feel calm, not scary.
7. Optional: a mic/text box "Ask Aside" → `POST /api/assistant { passengerId, question }` (the answer comes back as an announcement and is spoken like the others).

## Style
Same terminal look: dark `bg-t-bg`, monospace, `text-t-text`, `text-t-dim`, `border-t-line`, accents `text-t-green`, `text-t-amber`, `text-t-red` (only alerts). You can import `Panel` from `@/components/terminal/Panel`.

## Done when
Terminal → Announcements → "Send event" for OS901 makes `/passenger?p=markus` speak it with his name within ~1 s, and dragging Max away on the map makes `/passenger?p=max` speak the child message. `npx eslint src` passes. Then `git pull`, commit, push.
