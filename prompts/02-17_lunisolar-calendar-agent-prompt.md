# Lunisolar Calendar Visualization — MVP Spec

## Overview

Build a **single-page D3.js visualization** of a lunisolar calendar for the year starting February 17, 2026 (Lunar New Year). The calendar divides the year into **4 quarters**, each containing **3 lunar "Acts"** (one per lunar month: new moon → full moon → next new moon). The visualization should be data-driven, with a clean separation between data (CSV/JSON) and rendering code.

## Tech Stack

- **D3.js v7** (loaded via CDN) for all rendering
- **suncalc** (or precomputed data) for moon phase calculations
- **PapaParse** (or `d3.csv`) for CSV loading
- Single `index.html` file with embedded JS/CSS for the MVP (no build step)
- All data lives in separate CSV/JSON files loaded at runtime

## Data Layer (files the user can edit)

### `moon_data.csv`
Precompute this for Feb 2026 – Feb 2027. Columns:
- `date` (YYYY-MM-DD)
- `phase` — one of: `new_moon`, `waxing_crescent`, `first_quarter`, `waxing_gibbous`, `full_moon`, `waning_gibbous`, `last_quarter`, `waning_crescent`
- `illumination` — float 0–1
- `quarter` — integer 1–4 (which lunisolar quarter this date belongs to)
- `act` — integer 1–3 (which act within the quarter)

### `quarters.csv`
- `quarter` (1–4)
- `start_date` (YYYY-MM-DD, the new moon that begins the quarter)
- `end_date` (YYYY-MM-DD, the day before the next quarter's new moon)
- `label` (e.g., "Q1: Spring", "Q2: Summer", etc.)

### `acts.csv`
- `quarter` (1–4)
- `act` (1–3)
- `new_moon_date` (YYYY-MM-DD)
- `full_moon_date` (YYYY-MM-DD)
- `end_date` (YYYY-MM-DD — day before the next new moon)
- `label` (e.g., "Act I", "Act II", "Act III")

### `projects.csv` (stub for now, will be populated later)
- `project_name`
- `start_date`
- `end_date`
- `color`
- `notes`

Generate the moon data programmatically using the `suncalc` library or astronomical tables. The key new moon dates for 2026 are approximately:
- Feb 17, Mar 19, Apr 17, May 16, Jun 15, Jul 14, Aug 12, Sep 11, Oct 10, Nov 9, Dec 8
- Jan 7, 2027; Feb 5, 2027

And full moon dates:
- Mar 3, Apr 2, May 1, May 31, Jun 29, Jul 29, Aug 27, Sep 26, Oct 25, Nov 24, Dec 23
- Jan 22, 2027; Feb 20, 2027

**Verify these against an astronomical source or suncalc output.** These are approximate — use computed values.

## Quarter Structure

The year runs from **Feb 17, 2026** (Lunar New Year) to approximately **Feb 4, 2027** (eve of next Lunar New Year). It contains ~12 lunar months grouped into 4 quarters of 3 acts each:

| Quarter | Acts (lunar months) | Approximate dates |
|---------|--------------------|--------------------|
| Q1 | Acts 1–3 | Feb 17 – ~May 15 |
| Q2 | Acts 4–6 | ~May 16 – ~Aug 11 |
| Q3 | Acts 7–9 | ~Aug 12 – ~Nov 8 |
| Q4 | Acts 10–12 | ~Nov 9 – ~Feb 4 |

## Visualization Layout

### Primary View: Act Rows

Each **act** is rendered as a **horizontal row of day-boxes**:

```
Q1 ─────────────────────────────────────────────────
  Act I   [🌑 Feb17][Feb18][Feb19]...[🌕 Mar3]...[Mar18]
  Act II  [🌑 Mar19][Mar20]...[🌕 Apr2]...[Apr16]
  Act III [🌑 Apr17][Apr18]...[🌕 May1]...[May15]

Q2 ─────────────────────────────────────────────────
  Act I   [🌑 May16]...
  ...
```

### Day Box Specifications

- Each day is a small rectangle (~20×24px, adjust for readability)
- **Weekdays**: light background
- **Weekends (Sat/Sun)**: slightly darker/shaded background
- **Today**: highlighted with a distinct border or accent color
- **Past days** (before today): reduced opacity / greyed out
- **Future days**: full opacity
- **New moon day**: marked with a 🌑 icon or filled black circle above/below the box
- **Full moon day**: marked with a 🌕 icon or filled white circle with border above/below the box
- The date number (1–31) should be visible inside or below each box
- The month should be indicated at the start of each month-segment within a row

### Moon Phase Track

Above or below each act row, show a **continuous moon phase indicator**:
- A subtle curve or series of small moon phase icons showing the progression from new → full → new
- This should use the `illumination` data from `moon_data.csv`
- Can be as simple as a row of tiny circles whose fill fraction corresponds to illumination

### Quarter Separators

- Clear visual separator between quarters (thicker line, label, or color band)
- Quarter label displayed prominently

### Week Numbers / Blog Cadence (optional for MVP, but plan for it)

- Show **week boundaries** (Monday starts) as vertical dashed lines or subtle dividers within each act row
- Label weeks sequentially (Week 1, Week 2, ...) across the year
- This is to track a weekly blogging cadence that runs independently of lunar cycles

### Current Date Indicator

- A vertical line or highlight on today's date, visible at the year level
- The current act and quarter should be visually emphasized (e.g., slightly larger, bolder)

## Visual Design

- Clean, minimal aesthetic — think: Tufte-inspired information density
- Dark text on light background (or offer a dark mode toggle)
- Color palette: use muted, natural tones — think ink-on-paper
  - Quarter backgrounds could have very subtle hue shifts (e.g., cool→warm across the year)
  - Acts within a quarter share a hue family but vary in lightness
- Moon markers should be the most prominent iconographic elements
- The overall layout should fit on a single screen (scrollable if needed) for the full year
- SVG-based rendering (not Canvas) for crispness and inspectability

## Interactivity (MVP)

- **Hover on day**: tooltip showing full date, day of week, moon phase name, illumination %, act/quarter info
- **Current date auto-scroll**: on load, scroll to center the current date in view (if the layout is wider than viewport)

## Code Architecture

```
lunisolar-calendar/
├── index.html          # Single entry point, loads D3 + scripts
├── css/
│   └── styles.css      # All styling (minimal, mostly SVG styling lives in JS)
├── js/
│   ├── main.js         # Entry point: loads data, initializes viz
│   ├── dataLoader.js   # Loads and parses all CSV files, returns structured data
│   ├── calendar.js     # Core D3 rendering: draws act rows, day boxes, separators
│   ├── moonPhases.js   # Renders moon phase track and markers
│   └── tooltip.js      # Hover tooltip logic
├── data/
│   ├── moon_data.csv
│   ├── quarters.csv
│   ├── acts.csv
│   └── projects.csv    # Stub
└── scripts/
    └── generate_moon_data.js  # Node script using suncalc to generate moon_data.csv
```

**Key principle**: The `data/` folder is the single source of truth. The JS code should make **zero assumptions** about specific dates — everything is driven by the CSV data. If I edit `acts.csv` to shift a boundary, the viz should reflect it on reload.

## Implementation Steps

1. **Generate data**: Write `generate_moon_data.js` using suncalc to produce `moon_data.csv`, `quarters.csv`, and `acts.csv` for the full year (Feb 17 2026 – Feb 2027).
2. **Build data loader**: `dataLoader.js` loads all CSVs and returns a nested structure: `quarters[] → acts[] → days[]`.
3. **Render act rows**: `calendar.js` draws SVG with one `<g>` per quarter, one `<g>` per act, one `<rect>` per day.
4. **Add moon markers**: `moonPhases.js` overlays new/full moon indicators and the phase track.
5. **Style and polish**: Weekend shading, today highlight, past-day greying, tooltips.
6. **Test with CSV edits**: Modify a date in `acts.csv`, reload, confirm the viz updates.

## What Success Looks Like

A single HTML page I can open in a browser that shows my entire lunisolar year at a glance. I can see exactly where I am in the current act, how the moon phases flow, and where each quarter/act boundary falls. When I edit a CSV and reload, the changes are reflected. The code is clean enough that I can extend it to overlay project milestones, deadlines, and blog post markers in future iterations.
