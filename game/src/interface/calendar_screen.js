const CalendarScreen = (() => {
  const phases = { dawn: 'Dawn', day: 'Daylight', dusk: 'Dusk', night: 'Night' };
  const capitalize = text => text[0].toUpperCase() + text.slice(1);
  function date(snapshot) {
    const { minuteOfDay, year, season, day } = snapshot;
    const hour = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
    const minute = String(minuteOfDay % 60).padStart(2, '0');
    return `Year ${year}, ${capitalize(season)}, day ${day} of 10 · ${hour}:${minute}`;
  }
  function phase(snapshot) { return phases[snapshot.phase]; }
  function describeWeather(weather) { return weather.label || capitalize(weather.kind); }
  function mapDetails(document, details) {
    const panel = document.createElement('details');
    panel.className = 'calendar-details';
    const title = document.createElement('summary');
    title.textContent = 'Calendar and local forecast';
    const body = document.createElement('div');
    panel.append(title, body);
    function update() {
      if (!panel.open) return;
      const data = details();
      const lines = [
        date(data.now) + ' · ' + phase(data.now),
        'Next daylight · ' + date(data.daylight),
        'Weather · ' + describeWeather(data.weather),
        ...data.forecast,
        ...data.opportunities,
        data.sleep
      ];
      const signature = lines.join('\n');
      if (signature === body.dataset.signature) return;
      body.dataset.signature = signature;
      body.replaceChildren(...lines.map(line => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }));
    }
    panel.addEventListener('toggle', update);
    return { panel, update };
  }
  return { date, phase, describeWeather, mapDetails };
})();
