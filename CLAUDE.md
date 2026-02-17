# Lunisolar Calendar

A single-page D3.js visualization of a lunisolar calendar (Feb 17, 2026 -- Feb 6, 2027). The year is divided into 4 quarters of 3 lunar "Acts" each (12 lunar months total, new moon to new moon).

## Project structure

- `index.html` — entry point, loads D3 v7 via CDN + all JS/CSS
- `css/styles.css` — dark mode, minimal styling
- `js/main.js` — boots the app: loads data, inits calendar, moon phases, tooltips
- `js/dataLoader.js` — loads CSV files via `d3.csv`, returns nested `quarters[] -> acts[] -> days[]`
- `js/calendar.js` — core D3/SVG rendering: quarter groups, act rows, day boxes
- `js/moonPhases.js` — SVG moon phase symbols (no emojis), drawn with arc paths
- `js/tooltip.js` — hover tooltips on day boxes
- `data/` — CSV files (moon_data, quarters, acts, projects stub). **Single source of truth** — JS makes no date assumptions
- `scripts/generate_moon_data.js` — Node script using `suncalc` to regenerate all CSV data

## Key conventions

- No build step. All browser JS uses global objects (`Calendar`, `MoonPhases`, `Tooltip`, `DataLoader`).
- Day box sizing is dynamic — calculated from viewport width to prevent horizontal scrolling.
- Moon phases are rendered as SVG circle+arc paths, not emojis or unicode. Exactly one enlarged marker per key phase (new, full, first quarter, last quarter) per act.
- All dates in CSVs use `YYYY-MM-DD` format. JS parses them with `T12:00:00` suffix to avoid timezone issues.
- Act labels use Roman numerals (I, II, III) — set in `data/acts.csv` and `scripts/generate_moon_data.js`.
- The 1st of each Gregorian month is highlighted in red (month label + day number).
- Weekend numbers (0-indexed) are shown per quarter above each Sat-Sun pair, avoiding collisions with month labels.
- Dark mode aesthetic with warm tones. No light mode toggle currently.

## Common tasks

- **Regenerate moon data**: `node scripts/generate_moon_data.js`
- **Serve locally**: `python3 -m http.server 8080` (needed for CSV loading; `file://` won't work)
- **Modify calendar structure**: edit CSVs in `data/`, reload browser

## Dependencies

- D3.js v7 (loaded via CDN at runtime)
- `suncalc` (npm, only used by the generation script)
