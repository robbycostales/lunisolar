// calendar.js — Core D3 rendering: act rows, day boxes, quarter separators

const Calendar = {
  // Layout constants — designed to fit ~30 day boxes in viewport width
  config: {
    margin: { top: 40, right: 20, bottom: 20, left: 100 },
    dayBoxSize: 20,       // will be recalculated to fit viewport
    dayBoxGap: 2,
    actRowGap: 12,
    quarterGap: 28,
    moonTrackHeight: 20,
    labelWidth: 90,
  },

  today: null,
  svg: null,
  data: null,

  init(container, data) {
    this.data = data;
    this.today = new Date();
    this.today.setHours(12, 0, 0, 0);

    const y = this.today.getFullYear();
    const m = String(this.today.getMonth() + 1).padStart(2, '0');
    const dd = String(this.today.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${dd}`;

    // Calculate day box size to fit viewport
    const maxDaysInAct = Math.max(...data.quarters.flatMap(q => q.acts.map(a => a.days.length)));
    const availableWidth = window.innerWidth - this.config.margin.left - this.config.margin.right - 20;
    this.config.dayBoxSize = Math.floor((availableWidth - (maxDaysInAct - 1) * this.config.dayBoxGap) / maxDaysInAct);
    this.config.dayBoxSize = Math.max(14, Math.min(22, this.config.dayBoxSize));

    // Calculate total height
    const totalActs = data.quarters.reduce((sum, q) => sum + q.acts.length, 0);
    const actRowHeight = this.config.dayBoxSize + this.config.moonTrackHeight + this.config.actRowGap;
    const totalHeight = this.config.margin.top + this.config.margin.bottom
      + totalActs * actRowHeight
      + (data.quarters.length - 1) * this.config.quarterGap
      + data.quarters.length * 28; // quarter label height

    const totalWidth = this.config.margin.left + this.config.margin.right
      + maxDaysInAct * (this.config.dayBoxSize + this.config.dayBoxGap);

    this.svg = d3.select(container)
      .append('svg')
      .attr('width', '100%')
      .attr('viewBox', `0 0 ${totalWidth} ${totalHeight}`)
      .attr('class', 'calendar-svg');

    let yOffset = this.config.margin.top;

    data.quarters.forEach((quarter, qi) => {
      yOffset = this.renderQuarter(quarter, qi, yOffset, todayStr);
    });

    return this.svg;
  },

  renderQuarter(quarter, qi, yOffset, todayStr) {
    const g = this.svg.append('g')
      .attr('class', `quarter quarter-${quarter.quarter}`)
      .attr('transform', `translate(0, ${yOffset})`);

    // Quarter label (rendered first to measure, then position line after it)
    const label = g.append('text')
      .attr('x', 16)
      .attr('y', 0)
      .attr('class', 'quarter-label')
      .text(quarter.label);

    // Quarter separator line — starts after the label with a small gap
    const labelWidth = label.node().getBBox().width;
    const lineX1 = 16 + labelWidth + 12;
    g.append('line')
      .attr('x1', lineX1)
      .attr('y1', -1)
      .attr('x2', this.config.margin.left + 30 * (this.config.dayBoxSize + this.config.dayBoxGap))
      .attr('y2', -1)
      .attr('class', 'quarter-separator');

    let localY = 20;
    let weekendNum = 0; // reset per quarter

    quarter.acts.forEach((act, ai) => {
      weekendNum = this.renderAct(g, act, localY, todayStr, weekendNum);
      localY += this.config.dayBoxSize + this.config.moonTrackHeight + this.config.actRowGap;
    });

    return yOffset + localY + this.config.quarterGap;
  },

  renderAct(parentG, act, yOffset, todayStr, weekendNum) {
    const g = parentG.append('g')
      .attr('class', `act act-${act.act}`)
      .attr('transform', `translate(0, ${yOffset})`);

    // Act label
    g.append('text')
      .attr('x', this.config.margin.left - 10)
      .attr('y', this.config.dayBoxSize / 2 + 4)
      .attr('class', 'act-label')
      .attr('text-anchor', 'end')
      .text(act.label);

    // Pre-compute which day indices are the 1st of their month (for month-start highlighting)
    // and which indices have a month label above them (for weekend number collision avoidance)
    const monthLabelIndices = new Set();
    let prevMonth = null;
    act.days.forEach((day, i) => {
      const month = day.dateObj.getMonth();
      if (month !== prevMonth) {
        monthLabelIndices.add(i);
        prevMonth = month;
      }
    });

    // Day boxes
    prevMonth = null;
    act.days.forEach((day, i) => {
      const x = this.config.margin.left + i * (this.config.dayBoxSize + this.config.dayBoxGap);
      const dayDate = day.dateObj;
      const dayOfWeek = dayDate.getDay(); // 0=Sun, 6=Sat
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday = day.date === todayStr;
      const isPast = dayDate < this.today && !isToday;
      const dayNum = dayDate.getDate();
      const month = dayDate.getMonth();
      const isMonthStart = dayNum === 1;

      // Day box rectangle
      g.append('rect')
        .attr('x', x)
        .attr('y', 0)
        .attr('width', this.config.dayBoxSize)
        .attr('height', this.config.dayBoxSize)
        .attr('rx', 2)
        .attr('class', 'day-box'
          + (isWeekend ? ' weekend' : '')
          + (isToday ? ' today' : '')
          + (isPast ? ' past' : ''))
        .attr('data-date', day.date)
        .attr('data-phase', day.phase)
        .attr('data-illumination', day.illumination);

      // Day number text
      g.append('text')
        .attr('x', x + this.config.dayBoxSize / 2)
        .attr('y', this.config.dayBoxSize / 2 + 4)
        .attr('class', 'day-number'
          + (isPast ? ' past' : '')
          + (isToday ? ' today' : '')
          + (isMonthStart ? ' month-start' : ''))
        .attr('text-anchor', 'middle')
        .text(dayNum);

      // Month label at start of new month
      if (month !== prevMonth) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        g.append('text')
          .attr('x', x)
          .attr('y', -4)
          .attr('class', 'month-label' + (isMonthStart ? ' month-start' : ''))
          .text(monthNames[month]);
        prevMonth = month;
      }
    });

    // Weekend numbers — count by Saturday, label centered between Sat-Sun
    act.days.forEach((day, i) => {
      const dayDate = day.dateObj;
      const dayOfWeek = dayDate.getDay();

      if (dayOfWeek === 6) { // Saturday — starts a weekend
        const satIdx = i;
        const sunIdx = (i + 1 < act.days.length && act.days[i + 1].dateObj.getDay() === 0) ? i + 1 : null;

        const satX = this.config.margin.left + satIdx * (this.config.dayBoxSize + this.config.dayBoxGap);
        const satHasMonthLabel = monthLabelIndices.has(satIdx);
        const sunHasMonthLabel = sunIdx !== null && monthLabelIndices.has(sunIdx);

        let labelX;
        if (sunIdx !== null) {
          const sunX = this.config.margin.left + sunIdx * (this.config.dayBoxSize + this.config.dayBoxGap);
          if (satHasMonthLabel && !sunHasMonthLabel) {
            // Month label on Sat, put weekend num above Sun
            labelX = sunX + this.config.dayBoxSize / 2;
          } else if (sunHasMonthLabel && !satHasMonthLabel) {
            // Month label on Sun, put weekend num above Sat
            labelX = satX + this.config.dayBoxSize / 2;
          } else if (satHasMonthLabel && sunHasMonthLabel) {
            // Both have month labels (unlikely), skip
            weekendNum++;
            return;
          } else {
            // No conflict — center between Sat and Sun
            labelX = (satX + sunX + this.config.dayBoxSize) / 2;
          }
        } else {
          // Sat only (Sun is in next act)
          if (satHasMonthLabel) {
            weekendNum++;
            return;
          }
          labelX = satX + this.config.dayBoxSize / 2;
        }

        g.append('text')
          .attr('x', labelX)
          .attr('y', -4)
          .attr('text-anchor', 'middle')
          .attr('class', 'weekend-number')
          .text(weekendNum);

        weekendNum++;
      }
    });

    // Moon phase track (rendered by moonPhases.js, but we set up the container)
    g.append('g')
      .attr('class', 'moon-track')
      .attr('transform', `translate(0, ${this.config.dayBoxSize + 3})`);

    return weekendNum;
  }
};
