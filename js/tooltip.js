// tooltip.js — Hover tooltip logic

const Tooltip = {
  tooltipEl: null,
  data: null,

  init(data) {
    this.data = data;

    // Create tooltip element
    this.tooltipEl = d3.select('body')
      .append('div')
      .attr('class', 'tooltip')
      .style('opacity', 0);

    // Attach listeners to all day boxes
    d3.selectAll('.day-box')
      .on('mouseenter', (event) => this.show(event))
      .on('mousemove', (event) => this.move(event))
      .on('mouseleave', () => this.hide());
  },

  show(event) {
    const el = d3.select(event.target);
    const date = el.attr('data-date');
    const phase = el.attr('data-phase');
    const illumination = (+el.attr('data-illumination') * 100).toFixed(1);

    // Find the day data
    const dayData = this.data.allDays.find(d => d.date === date);
    if (!dayData) return;

    const dateObj = dayData.dateObj;
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];

    const phasePretty = phase.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

    const html = `
      <strong>${dayNames[dateObj.getDay()]}, ${monthNames[dateObj.getMonth()]} ${dateObj.getDate()}, ${dateObj.getFullYear()}</strong><br>
      Phase: ${phasePretty}<br>
      Illumination: ${illumination}%<br>
      Q${dayData.quarter} / Act ${dayData.act}
    `;

    this.tooltipEl
      .html(html)
      .style('opacity', 1);

    this.move(event);
  },

  move(event) {
    this.tooltipEl
      .style('left', (event.pageX + 12) + 'px')
      .style('top', (event.pageY - 10) + 'px');
  },

  hide() {
    this.tooltipEl.style('opacity', 0);
  }
};
