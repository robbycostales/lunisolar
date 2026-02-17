const SunCalc = require('suncalc');
const fs = require('fs');
const path = require('path');

// --- Configuration ---
const YEAR_START = new Date(2026, 1, 17); // Feb 17, 2026 (Lunar New Year)
const YEAR_END = new Date(2027, 1, 5);    // Feb 5, 2027 (eve of next Lunar New Year)

// --- Helpers ---
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function daysBetween(a, b) {
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

// Get moon illumination for noon UTC on a given date
function getMoonInfo(date) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  return SunCalc.getMoonIllumination(noon);
}

// --- Find all new moons in range by finding local minima of illumination ---
function findNewMoons(start, end) {
  const newMoons = [];
  let d = new Date(start);

  // Collect all days with illumination data
  const days = [];
  while (d <= end) {
    const info = getMoonInfo(d);
    days.push({ date: new Date(d), fraction: info.fraction, phase: info.phase });
    d = addDays(d, 1);
  }

  // Find local minima of fraction (illumination) - these are new moons
  for (let i = 1; i < days.length - 1; i++) {
    if (days[i].fraction < days[i-1].fraction &&
        days[i].fraction < days[i+1].fraction &&
        days[i].fraction < 0.05) {
      newMoons.push(days[i].date);
    }
  }

  return newMoons;
}

// Find full moon between two dates (phase closest to 0.5)
function findFullMoon(start, end) {
  let bestDate = null;
  let bestDiff = Infinity;
  let d = new Date(start);

  while (d <= end) {
    const info = getMoonInfo(d);
    const diff = Math.abs(info.phase - 0.5);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestDate = new Date(d);
    }
    d = addDays(d, 1);
  }

  return bestDate;
}

// Classify phase name from suncalc phase value (0-1)
function phaseName(phaseValue) {
  if (phaseValue < 0.0625) return 'new_moon';
  if (phaseValue < 0.1875) return 'waxing_crescent';
  if (phaseValue < 0.3125) return 'first_quarter';
  if (phaseValue < 0.4375) return 'waxing_gibbous';
  if (phaseValue < 0.5625) return 'full_moon';
  if (phaseValue < 0.6875) return 'waning_gibbous';
  if (phaseValue < 0.8125) return 'last_quarter';
  if (phaseValue < 0.9375) return 'waning_crescent';
  return 'new_moon';
}

// --- Main ---

// We need new moons from before the start to capture the first one
const scanStart = addDays(YEAR_START, -5);
const scanEnd = addDays(YEAR_END, 35);

const allNewMoons = findNewMoons(scanStart, scanEnd);

// Filter to get new moons that start our 12 lunar months
// The first new moon should be on or very close to Feb 17, 2026
let lunarMonthStarts = allNewMoons.filter(d => d >= addDays(YEAR_START, -2) && d <= addDays(YEAR_END, 31));

// Ensure we have at least 13 new moons (12 months need 13 boundaries)
console.log('New moons found:');
lunarMonthStarts.forEach((d, i) => console.log(`  ${i + 1}. ${formatDate(d)}`));

// Build acts (12 lunar months)
const acts = [];
for (let i = 0; i < 12; i++) {
  const start = lunarMonthStarts[i];
  const end = addDays(lunarMonthStarts[i + 1], -1);
  const fullMoon = findFullMoon(start, end);
  const quarter = Math.floor(i / 3) + 1;
  const actNum = (i % 3) + 1;

  acts.push({
    quarter,
    act: actNum,
    globalAct: i + 1,
    newMoonDate: start,
    fullMoonDate: fullMoon,
    startDate: start,
    endDate: end,
    label: `Act ${['I', 'II', 'III'][actNum - 1]}`
  });
}

// Build quarters
const quarters = [];
for (let q = 1; q <= 4; q++) {
  const qActs = acts.filter(a => a.quarter === q);
  const labels = ['Q1: Spring', 'Q2: Summer', 'Q3: Autumn', 'Q4: Winter'];
  quarters.push({
    quarter: q,
    start_date: formatDate(qActs[0].startDate),
    end_date: formatDate(qActs[qActs.length - 1].endDate),
    label: labels[q - 1]
  });
}

// Build moon_data.csv - one row per day
const moonDataRows = [];
let current = new Date(YEAR_START);
const yearEnd = acts[acts.length - 1].endDate;

while (current <= yearEnd) {
  const info = getMoonInfo(current);
  // Find which act/quarter this day belongs to
  let dayQuarter = 0;
  let dayAct = 0;
  for (const act of acts) {
    if (current >= act.startDate && current <= act.endDate) {
      dayQuarter = act.quarter;
      dayAct = act.act;
      break;
    }
  }

  moonDataRows.push({
    date: formatDate(current),
    phase: phaseName(info.phase),
    illumination: info.fraction.toFixed(4),
    quarter: dayQuarter,
    act: dayAct
  });

  current = addDays(current, 1);
}

// --- Write CSVs ---
const dataDir = path.join(__dirname, '..', 'data');

// moon_data.csv
const moonCsv = ['date,phase,illumination,quarter,act']
  .concat(moonDataRows.map(r => `${r.date},${r.phase},${r.illumination},${r.quarter},${r.act}`))
  .join('\n');
fs.writeFileSync(path.join(dataDir, 'moon_data.csv'), moonCsv + '\n');
console.log(`\nWrote moon_data.csv (${moonDataRows.length} days)`);

// quarters.csv
const quartersCsv = ['quarter,start_date,end_date,label']
  .concat(quarters.map(q => `${q.quarter},${q.start_date},${q.end_date},${q.label}`))
  .join('\n');
fs.writeFileSync(path.join(dataDir, 'quarters.csv'), quartersCsv + '\n');
console.log(`Wrote quarters.csv (${quarters.length} quarters)`);

// acts.csv
const actsCsv = ['quarter,act,new_moon_date,full_moon_date,end_date,label']
  .concat(acts.map(a => `${a.quarter},${a.act},${formatDate(a.newMoonDate)},${formatDate(a.fullMoonDate)},${formatDate(a.endDate)},${a.label}`))
  .join('\n');
fs.writeFileSync(path.join(dataDir, 'acts.csv'), actsCsv + '\n');
console.log(`Wrote acts.csv (${acts.length} acts)`);

// projects.csv (stub)
const projectsCsv = 'project_name,start_date,end_date,color,notes\n';
fs.writeFileSync(path.join(dataDir, 'projects.csv'), projectsCsv);
console.log('Wrote projects.csv (stub)');

console.log('\nDone!');
