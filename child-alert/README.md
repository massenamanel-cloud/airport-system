# Child alert (feature 2) - standalone source

Source of the child location alert as built for the earlier terminal (branch `child-alert`).
It is kept here as its own folder because the terminal in `pitch/` was redesigned afterwards
(its own Child alert panel is already wired in). To reuse this version, copy these files into
`pitch/src/console/` and wire the tab into `Simple.tsx` by hand.

Rule: metres = hypot(child - guardian) * 1.3; above 80 m the child and the guardian are both alerted.
Languages: EN, DE, PT, ES, FR, IT, JA.
