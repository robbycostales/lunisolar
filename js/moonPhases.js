// moonPhases.js — Renders moon phase markers and illumination track

const MoonPhases = {
  config: null,

  init(svg, data, calendarConfig) {
    this.config = calendarConfig;
    this.renderPhaseMarkers(svg, data);
  },

  // Derive visual phase (0-1) from phase name and illumination
  // 0 = new moon, 0.5 = full moon, 1 = next new moon
  phaseValue(phaseName, illumination) {
    const isWaxing = phaseName.startsWith('waxing') ||
                     phaseName === 'new_moon' ||
                     phaseName === 'first_quarter';
    if (isWaxing) {
      // Phase 0 to 0.5: illumination goes 0 -> 1
      return illumination / 2;
    } else {
      // Phase 0.5 to 1: illumination goes 1 -> 0
      return 1 - illumination / 2;
    }
  },

  // Build an SVG path string for the illuminated portion of the moon
  // phase: 0=new, 0.25=first quarter, 0.5=full, 0.75=last quarter
  moonPath(r, phase) {
    // At phase 0 (new moon): nothing lit
    // At phase 0.5 (full moon): everything lit
    // The terminator is an ellipse whose x-radius varies with phase

    // Normalize: how much of the visible face is lit (0 to 1)
    let lit;
    if (phase <= 0.5) {
      lit = phase * 2; // 0 -> 0, 0.5 -> 1
    } else {
      lit = (1 - phase) * 2; // 0.5 -> 1, 1 -> 0
    }

    if (lit < 0.01) return ''; // effectively new moon, nothing to draw
    if (lit > 0.99) {
      // Full circle
      return `M 0,${-r} A ${r},${r} 0 1,1 0,${r} A ${r},${r} 0 1,1 0,${-r} Z`;
    }

    // The terminator x-radius: at quarter (lit=0.5), terminator is at center (x=0)
    // We map lit to the x-position of the terminator ellipse
    const tx = r * Math.abs(2 * lit - 1); // 0 at quarter, r at full/new
    const sweep = lit > 0.5; // which way the terminator bulges

    if (phase <= 0.5) {
      // Waxing: right side is lit
      // Right semicircle arc (always lit for waxing)
      // Top to bottom via right side
      let d = `M 0,${-r} A ${r},${r} 0 0,1 0,${r}`;
      // Terminator from bottom back to top
      if (lit > 0.5) {
        // Gibbous: terminator bulges left (larger sweep)
        d += ` A ${tx},${r} 0 0,1 0,${-r}`;
      } else {
        // Crescent: terminator curves right (into the lit area)
        d += ` A ${tx},${r} 0 0,0 0,${-r}`;
      }
      d += ' Z';
      return d;
    } else {
      // Waning: left side is lit
      // Left semicircle arc
      // Top to bottom via left side
      let d = `M 0,${-r} A ${r},${r} 0 0,0 0,${r}`;
      // Terminator from bottom back to top
      if (lit > 0.5) {
        // Gibbous: terminator bulges right
        d += ` A ${tx},${r} 0 0,0 0,${-r}`;
      } else {
        // Crescent: terminator curves left
        d += ` A ${tx},${r} 0 0,1 0,${-r}`;
      }
      d += ' Z';
      return d;
    }
  },

  // Draw a moon symbol at the given position
  drawMoonSymbol(parent, cx, cy, radius, illumination, phase) {
    const g = parent.append('g')
      .attr('transform', `translate(${cx}, ${cy})`);

    // Background circle (dark side)
    g.append('circle')
      .attr('r', radius)
      .attr('fill', '#1a1a1a')
      .attr('stroke', '#555')
      .attr('stroke-width', 0.5);

    // Illuminated portion
    const litPath = this.moonPath(radius, phase);
    if (litPath) {
      g.append('path')
        .attr('d', litPath)
        .attr('fill', '#e8e4d9');
    }

    return g;
  },

  // Find the single best day index for each key phase within an act's day list
  findKeyDays(dayNodes) {
    const days = [];
    dayNodes.each(function(d, i) {
      const box = d3.select(this);
      days.push({
        index: i,
        phase: box.attr('data-phase'),
        illumination: +box.attr('data-illumination')
      });
    });

    const keyIndices = new Set();

    // New moon: day with lowest illumination among new_moon-phase days
    const newMoonDays = days.filter(d => d.phase === 'new_moon');
    if (newMoonDays.length) {
      const best = newMoonDays.reduce((a, b) => a.illumination < b.illumination ? a : b);
      keyIndices.add(best.index);
    }

    // Full moon: day with highest illumination among full_moon-phase days
    const fullMoonDays = days.filter(d => d.phase === 'full_moon');
    if (fullMoonDays.length) {
      const best = fullMoonDays.reduce((a, b) => a.illumination > b.illumination ? a : b);
      keyIndices.add(best.index);
    }

    // First quarter: day closest to 0.5 illumination among first_quarter-phase days
    const fqDays = days.filter(d => d.phase === 'first_quarter');
    if (fqDays.length) {
      const best = fqDays.reduce((a, b) =>
        Math.abs(a.illumination - 0.5) < Math.abs(b.illumination - 0.5) ? a : b);
      keyIndices.add(best.index);
    }

    // Last quarter: day closest to 0.5 illumination among last_quarter-phase days
    const lqDays = days.filter(d => d.phase === 'last_quarter');
    if (lqDays.length) {
      const best = lqDays.reduce((a, b) =>
        Math.abs(a.illumination - 0.5) < Math.abs(b.illumination - 0.5) ? a : b);
      keyIndices.add(best.index);
    }

    return keyIndices;
  },

  renderPhaseMarkers(svg, data) {
    const daySize = this.config.dayBoxSize;
    const gap = this.config.dayBoxGap;
    const marginLeft = this.config.margin.left;
    const trackRadius = Math.max(2.5, Math.floor(daySize * 0.13));
    const markerRadius = Math.max(5, Math.floor(daySize * 0.3));

    svg.selectAll('.act').each(function() {
      const actG = d3.select(this);
      const trackG = actG.select('.moon-track');
      const dayBoxes = actG.selectAll('.day-box');

      // Pre-compute which indices get the large marker (exactly one per key phase)
      const keyIndices = MoonPhases.findKeyDays(dayBoxes);

      dayBoxes.each(function(d, i) {
        const box = d3.select(this);
        const phase = box.attr('data-phase');
        const illumination = +box.attr('data-illumination');
        const x = marginLeft + i * (daySize + gap) + daySize / 2;
        const cy = trackRadius + 1;

        const phaseVal = MoonPhases.phaseValue(phase, illumination);
        const isKeyPhase = keyIndices.has(i);

        const r = isKeyPhase ? markerRadius : trackRadius;
        const yCy = isKeyPhase ? markerRadius + 1 : cy;

        MoonPhases.drawMoonSymbol(trackG, x, yCy, r, illumination, phaseVal);
      });
    });
  }
};
