# Asish Panda — portfolio

A career map you can click through, in a sunny retro platformer style:
**NIT Rourkela → UiPath internships → UiPath → side projects → Retape.AI → contact**, in date order.
Click a stop to read it. Every stop also has a one-minute playable level: walking up to a signpost shows that highlight's card,
and each gem is one technology used at that stop. `/resume` serves the same content as a plain, printable page.

No game engine and no image assets: the renderer, physics, pixel art, font and music are all code.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # what Vercel runs
```

## Where things live

| Change… | Edit |
| --- | --- |
| Any text, date, metric, link or tech stack | `src/content/profile.ts` (`stops` in date order, `logs` for each highlight, `techColors`) |
| A level's layout (ledges, bugs, signs, gems) | `src/game/world.ts` → `LEVELS[stopId].build` (gems take the stop's `stack` in order) |
| The career map (stop positions, buildings, scenery) | `src/game/map.ts` |
| Ground, clouds, hills | `src/game/background.ts` |
| Player feel (speed, jump, gravity) | `src/game/constants.ts` |
| Sprites | `src/game/sprites.ts` (pixel maps, one character per pixel) |
| Map page, panel, level overlay | `src/components/*`, styles in `src/app/globals.css` |

Level rows count from the top (0–19); the ground surface is row 17. One jump clears about 3 rows and 4 tiles,
a double jump about 5 rows.

## Controls (in a level)

← → / A D run · Space / W jump (again in the air) · ↓ drop through a ledge · X slash · Esc pause · M sound.
On the map: ← → move between stops, Enter plays the selected one. Touch devices get an on-screen pad.
