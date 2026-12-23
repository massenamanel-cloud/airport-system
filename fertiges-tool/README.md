# Fertiges Tool – Aside Terminal (final, 2026-12-12)

Ready-built operator terminal. Static files, no server code, no keys.

- Open locally: `cd fertiges-tool && python3 -m http.server 8000` → http://localhost:8000
  (it must be served from a site root; opening index.html by double-click will not load).
- Host: drag this folder onto Netlify Drop – the root URL opens the terminal.
- Source: `pitch/src/console/` (dev: `cd pitch && npm run dev` → /terminal.html).
