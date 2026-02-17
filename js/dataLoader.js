// dataLoader.js — loads all CSV files and returns structured data

const DataLoader = {
  async loadAll() {
    const [moonData, quarters, acts, projects] = await Promise.all([
      d3.csv('data/moon_data.csv'),
      d3.csv('data/quarters.csv'),
      d3.csv('data/acts.csv'),
      d3.csv('data/projects.csv')
    ]);

    // Parse and type-coerce
    const parsedMoonData = moonData.map(d => ({
      date: d.date,
      dateObj: new Date(d.date + 'T12:00:00'),
      phase: d.phase,
      illumination: +d.illumination,
      quarter: +d.quarter,
      act: +d.act
    }));

    const parsedQuarters = quarters.map(d => ({
      quarter: +d.quarter,
      startDate: d.start_date,
      endDate: d.end_date,
      startDateObj: new Date(d.start_date + 'T12:00:00'),
      endDateObj: new Date(d.end_date + 'T12:00:00'),
      label: d.label
    }));

    const parsedActs = acts.map(d => ({
      quarter: +d.quarter,
      act: +d.act,
      newMoonDate: d.new_moon_date,
      fullMoonDate: d.full_moon_date,
      endDate: d.end_date,
      newMoonDateObj: new Date(d.new_moon_date + 'T12:00:00'),
      fullMoonDateObj: new Date(d.full_moon_date + 'T12:00:00'),
      endDateObj: new Date(d.end_date + 'T12:00:00'),
      label: d.label
    }));

    const parsedProjects = projects.map(d => ({
      projectName: d.project_name,
      startDate: d.start_date,
      endDate: d.end_date,
      color: d.color,
      notes: d.notes
    }));

    // Build nested structure: quarters[] -> acts[] -> days[]
    return this.buildStructure(parsedQuarters, parsedActs, parsedMoonData, parsedProjects);
  },

  buildStructure(quarters, acts, moonData, projects) {
    // Create a lookup for moon data by date string
    const moonByDate = new Map();
    moonData.forEach(d => moonByDate.set(d.date, d));

    const structured = quarters.map(q => {
      const qActs = acts
        .filter(a => a.quarter === q.quarter)
        .map(a => {
          // Get all days for this act
          const days = moonData.filter(d => d.quarter === a.quarter && d.act === a.act);
          return { ...a, days };
        });

      return { ...q, acts: qActs };
    });

    return { quarters: structured, projects, allDays: moonData };
  }
};
