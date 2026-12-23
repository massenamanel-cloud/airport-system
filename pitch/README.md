# Aside — Talk to the Future (START Innsbruck AI Hackathon, 12.12.2026)

Team: Kaya + Matteo

**Aside** ist ein Open-Ear-Empfänger für Flughäfen: Statt Durchsagen an alle bekommt jede Person nur das zu hören, was sie betrifft – in ihrer Sprache. Diese Website ist gleichzeitig unser Pitch und der technische Proof of Concept.

## Starten

```bash
cd pitch
npm install
npm run dev
```

Dann http://localhost:5173 im Browser öffnen (Chrome, Vollbild). Läuft komplett offline – Modell, Fonts und alle Stimmen liegen lokal im Repo.

## Präsentieren (Pitch-Website, `index.html`)

Die Seite bewegt sich immer genau einen Stop weiter – egal wie kurz oder schnell gescrollt wird.

- Weiter: Scrollen, `↓` / `→`, Leertaste oder PageDown vom Klicker. Zurück: `↑` / `←`, Shift+Leertaste, PageUp.
- **Vor dem Start einmal eine Taste drücken oder klicken**, sonst darf der Browser keinen Ton abspielen.

Ablauf nach Skript (15 Stops, ca. 3 Minuten):

| # | Folie | Was passiert |
|---|---|---|
| 1 | Flughafen von oben | Low-Poly-Menschen in Weiß/Beige, einer in Rot |
| 2 | Zoom | Kamera fährt zum roten Menschen („You.") |
| 3 | „Close your eyes." | Bildschirm dunkel; zwei laute Durchsagen mit Terminal-Lärm starten von selbst |
| 4 | „Open your eyes." | „Two announcements. Neither was for you." |
| 5 | Problem | „Why should everyone hear everything?" |
| 6 | Aside | Titel mit dem Gerät in der Überschrift |
| 7 | Gerät | „Meet Aside." – mit der Maus drehbar |
| 8–10 | Benutzung | Check in (Gerät oder eigene Kopfhörer) → Connect → Hear what matters |
| 11 | Use Case | „It speaks to you. By name." – drei Versionen derselben Durchsage; „Hear all three" spielt sie ab |
| 12 | Lösung | „Only the announcements you need." – Live-Prototyp (Tipp: *Gate change* bei AZ 133) |
| 13 | Funktionen | Child alert, Wayfinding, Ask Aside – Karte anklicken zum Anhören |
| 14 | Fazit | Weniger Fragen, weniger Warten; geringere Personalkosten |
| 15 | Schluss | „Imagine a quieter world." mit Knopf **Open the airport software** |

## Die Software für den Flughafen

**Pitch und Software sind zwei getrennte Dinge.** Die Pitch-Website ist `index.html`; die Software ist `terminal.html`.

### Aside · Airport link – http://localhost:5173/terminal.html

Ein Bildschirm, der nur zeigt, was Aside tut: sich an die Flugdatenbank des Flughafens hängen und aus jeder Durchsage eine persönliche machen.

- **Oben, die Zahlen:** „5.056 von 6.000 Passagieren verbunden", geroutete Durchsagen, zugestellte Nachrichten, nicht gestörte Personen, Lautsprecher-Status.
- **Links, Flugdatenbank des Flughafens:** sechs Flüge; einen wählen und etwas ändern (Gate change, Delay, Boarding, Final call) oder eine freie Durchsage tippen – vor dem Senden steht da, wen sie erreicht. Roter Knopf: Emergency.
- **Mitte:** Terminal mit den verbundenen Passagieren (wer informiert wird, leuchtet) und darunter der Kern in drei Feldern: *Was der Flughafen gesagt hat → wer es hört → wie sie es hören.*
- **Rechts, Functions:** Personal announcements, Language matching, Wayfinding, Family mode (läuft automatisch; „Test" simuliert, dass Max sich entfernt), Own earbuds or Aside clip, Emergency override. Darunter die persönlichen Nachrichten zum Anhören.

Zahlen: Ein simulierter Passagier steht für 28 Reisende, damit die Werte wie in einem echten Terminal aussehen. Das steht auch in der Fußzeile.

### Airport Link, Live-Betrieb – http://localhost:5173/link.html

Zweite Variante der Software (Dateien `src/console/Link.tsx`, `LinkMap.tsx`, `live.ts`, `link.css`):
Routine-Ansagen aus der Flugdatenbank gehen automatisch raus; die Software erkennt Probleme
(Passagiere, die zu spät kommen, am Gate fehlen, Hilfe brauchen; Gedränge; leere Geräte) und legt
eine fertige persönliche Ansage zur Bestätigung vor. Drehbare 3D-Karte, Vorschau vor dem Senden.
Daten sind simuliert, Wegzeiten und Empfängerauswahl werden berechnet.

### Volle Operations-Suite – http://localhost:5173/aoc.html

Die ausführliche Leitstellen-Ansicht mit sieben Modulen (F1–F7: Operations, Flights, Terminal plan, Passengers, Communication, Devices, Reports). Nicht für den Pitch gedacht, nur als Reserve für Rückfragen.

Code: Routing `src/console/world.ts`, Simulation und Karte `src/console/sim.ts`, einfache Oberfläche `src/console/Simple.tsx`, volle Suite `src/console/Aoc.tsx`.

## Was ist echt, was ist Konzept?

- **Echt (Software-Prototyp):** Routing-Logik (`src/lib/routing.ts`) entscheidet pro Event, welche Geräte betroffen sind, und rendert die Nachricht pro Person in Sprache und Tonfall; Proximity-Erkennung im Family Mode; Audio-Wiedergabe.
- **Mock:** Passagierdaten, Positionen, Flüge.
- **Konzept:** die Hardware (3D-Modell `public/models/aside.glb`) und die individuelle In-Ear-Zustellung.

## Struktur

- `src/lib/engine.ts` – ein Loop für Smooth Scroll (Lenis), Scroll-Fortschritt und den WebGL-Frame
- `src/three/` – 3D-Szene (React Three Fiber) und die Scroll-Posen des Geräts (`poses.ts`)
- `src/sections/` – die sieben Kapitel
- `src/console/` – die Flughafen-Software (`terminal.html` einfach, `aoc.html` voll)
- `src/lib/voice.ts` – spielt ausschließlich vorgerenderte ElevenLabs-Clips (`public/audio/voice`, Zuordnung in `src/lib/clips.json`). Es gibt keine Browser-Stimme als Ersatz: Ein Satz ohne Clip bleibt stumm und wird nur als Text gezeigt.
- `scripts/` – Hilfsskripte, um die Sprachclips neu zu erzeugen (`clips.ts` → Liste, `assemble.mjs` → Encoding + Manifest)
