// main.js — Entry point: loads data, initializes visualization

(async function() {
  try {
    const data = await DataLoader.loadAll();
    const svg = Calendar.init('#calendar', data);
    MoonPhases.init(svg, data, Calendar.config);
    Tooltip.init(data);

    // Auto-scroll to current date
    const todayEl = document.querySelector('.day-box.today');
    if (todayEl) {
      todayEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } catch (err) {
    console.error('Failed to initialize calendar:', err);
    document.getElementById('calendar').innerHTML =
      '<p style="color: #900; padding: 2em;">Error loading calendar data. Make sure CSV files exist in data/.</p>';
  }
})();
