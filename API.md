# Aside – API & team split

**Aside** = the airport without loudspeakers. Everyone gets an ear clip at the entrance (like 3D glasses at the cinema) or connects their own earbuds. The airport then speaks only to *you*: your name, your gate, when to get up, and if your kid wanders off.

## Who owns what (only edit your own files → no merge conflicts)
| Person | Files | What |
|---|---|---|
| Matteo | `src/app/page.tsx` (+ own components in `src/components/site/`) | B2B website for airports |
| Kaya | `src/app/terminal/**` (pages: overview, map, passengers, announcements, devices), `src/components/terminal/**` | Airport terminal software |
| Marcel | `src/app/passenger/**`, `src/components/passenger/**`, `src/app/api/tts/` | Passenger view = simulated clip / earbuds + voice (brief: `briefs/MARCEL_passenger_view.md`) |
| shared – ask first | `src/lib/types.ts`, `src/lib/seed.ts`, `src/lib/store.ts`, `src/app/api/{state,announce,move}` | data model + demo server |

## Live simulation
`GET /api/state` advances a small simulation (`src/lib/sim.ts`): the background crowd walks around, clip batteries drain slowly. Named demo characters (`demo: true`) never move on their own, so the stage demo is predictable.

## How the demo runs
One laptop runs `npm run dev`. Window 1: `/terminal`. Windows 2–3: `/passenger?p=markus`, `/passenger?p=max` (or phones on the same Wi-Fi via the laptop IP). State lives in memory on that server; everything polls `/api/state` every ~1 s. No accounts needed.

## Features (priority order – build top to bottom)
| # | Feature | Server side (done) | UI owner |
|---|---|---|---|
| 1 | **Airport feed router (our core hook)**: the airport keeps producing its own announcements; Aside reads each one, filters who it concerns (flight no. → that flight; only a gate → that gate; emergency/none → everyone) and sends a personalised version only to them | `POST /api/feed` | Kaya: input box "Airport announcement" + log showing who received it |
| 2 | **Child location alert**: child drifts more than `childMaxDistance` from the guardian → child hears "Hey Max, you're a bit far from your family…", parent gets a calm alert | auto in `POST /api/move` | Kaya: drag dots on the map · Marcel: speak it |
| 3 | **Wayfinding / leave now**: walking time + spoken direction to gate or POI | `src/lib/geo.ts` | Kaya: route line on map + "Leave now" button (`POST /api/announce`) |
| 4 | **Voice assistant**: "Where's the next coffee / where can I leave my luggage?" answered from the airport map (POIs) | `POST /api/assistant` | Marcel: mic/text input on passenger view |
| 5 | **Device fleet (staff)**: returned clips are grouped per flight; staff taps "find low battery" → every clip under 25 % beeps + vibrates | `POST /api/devices/find` | whoever is free: small `/staff` page + device grid in terminal |
| – | Own earbuds or Aside clip: same announcements, `Passenger.device` only changes the icon | – | Kaya + Marcel |

## Where the airport's information comes from (our hook)
Today two sources drive the loudspeaker: (1) the **airport operational database (AODB / flight information system)**, whose events (gate change, delay, boarding, final call) trigger automatic, often pre-recorded or TTS announcements, and (2) **gate agents speaking live** into the PA. Aside plugs into both: `/api/aodb` for system events, `/api/feed` for the transcribed live mic. The airport keeps producing the information; Aside only decides who hears it.

## Passenger database
14 demo passengers on 3 active flights with age, language, family, clip/own earbuds and assistance needs (wheelchair, hearing, visual, unaccompanied minor). Terminal panel: `PassengerTable.tsx` (Kaya).

## Briefs per person
`briefs/` holds a short task file per teammate to hand to their Claude (e.g. `briefs/MARCEL_child_alert.md`).

## Example airport
Simplified layout inspired by Vienna Airport (gates A12, B33, C41 + POIs: Café Sacher, Coffee Corner B, Schnitzel Bar, toilets, luggage lockers, pharmacy, security). Edit in `src/lib/seed.ts`. Map coordinates are 0–100 on both axes.

## Data model (`src/lib/types.ts`)
- **Gate** id, x, y · **Poi** id, name, kind, x, y
- **Flight** id, destination, gate, boardingTime, departureTime, status
- **Passenger** id, name, flightId, language (de/en), isChild, familyId?, guardianId?, device (clip | own_earbuds), deviceId?, x, y
- **Device** id, flightGroup, battery, state, signal (none | beep | vibrate | beep_vibrate)
- **AirportFeedItem** text, matchedFlights, matchedGates, audience (targeted | all), recipients
- **Announcement** id, passengerId (or `"all"`), kind, text (personalised), source?, createdAt

## Endpoints
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/state` | – | full `AirportState` (poll every ~1 s) |
| DELETE | `/api/state` | – | reset demo to seed |
| POST | `/api/feed` | `{ text, source?="live_mic" }` | `AirportFeedItem` (who got it) – free text, e.g. a gate agent speaking |
| POST | `/api/aodb` | `{ flightId, event: gate_change\|delay\|boarding\|final_call\|cancelled, value? }` | `AirportFeedItem` – airport system event (updates the flight, then routes) |
| POST | `/api/announce` | `{ passengerId \| "all", kind, text }` | `Announcement` |
| POST | `/api/move` | `{ passengerId, x, y }` | `Passenger` (+ auto child alerts) |
| POST | `/api/assistant` | `{ passengerId, question }` | `Announcement` with the answer |
| POST | `/api/devices/find` | `{ flightGroup, maxBattery?=25, signal?="beep_vibrate" }` (`signal:"none"` stops) | matching devices |
| POST | `/api/tts` | `{ text, voiceId? }` | `audio/mpeg` (ElevenLabs, key in `.env.local`) |

## Demo script (what must work on stage)
1. Type the airport's own text "Flight OS901 to London, gate change to gate B33." → only Markus's window speaks, with his name.
2. Drag Max away from Anna → Max hears the child message, Anna gets the alert.
3. Markus asks "Wo gibt es Kaffee?" → answer from the map.
4. "Emergency: please evacuate…" → every window speaks.
5. (if built) Staff taps "find low battery" for OS044 → those clips beep.

## Rules
- `git pull` before you start, push after each working step. Never `--force`.
- `.env.local` is never committed. Keys only there.
- Freeze features ~16:30. Submission locks at 18:00.
