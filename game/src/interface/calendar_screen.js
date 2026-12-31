/* Read-only presentation for the shared world clock. The planner never changes play time. */
const CalendarScreen = (() => {
  const Clock = typeof WorldCalendar === 'undefined' ? require('../world_calendar') : WorldCalendar;
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const phases = { dawn: 'Dawn', day: 'Daylight', dusk: 'Dusk', night: 'Night' };
  const capitalize = text => text[0].toUpperCase() + text.slice(1);
  const shortDate = (when, year) => capitalize(when.season) + ' day ' + when.day +
    (when.year === year ? '' : ', year ' + when.year);
  const date = now => capitalize(now.season) + ' · Day ' + now.day + ' of 10 · Year ' + now.year;
  const describeWeather = weather => weather.label || capitalize(weather.kind);
  const time = (minute, precise = false) => {
    const hour = Math.floor(minute / 60);
    return (hour % 12 || 12) + (precise ? ':' + String(minute % 60).padStart(2, '0') : '') +
      (hour < 12 ? ' AM' : ' PM');
  };
  function dial(now) {
    return { hour: time(now.minuteOfDay), sky: now.phase === 'day' ? 'sun' : 'moon',
      progress: (now.day - 1 + now.fraction) / 10 };
  }
  function daylight(day) {
    const rise = Clock.phaseStart(day, 'day'), set = Clock.phaseStart(day, 'dusk');
    const label = at => time(Math.round((at / Clock.DAY - day) * 1440), true);
    return { rise, set, sunrise: label(rise), sunset: label(set) };
  }

  // Approved four-column sheet: seasons, skies and the four phases of the day.
  const phaseCells = {dawn:12, day:13, dusk:14, night:15};
  function skyCell(phase, kind) {
    if (kind === 'cloud') return phase === 'night' ? 11 : 6;
    if (kind === 'rain') return 7;
    if (kind === 'snow') return 8;
    if (kind === 'mist') return 9;
    if (kind === 'ash') return 10;
    return phase === 'night' ? 5 : 4;
  }
  const position = cell => (cell % 4) * 100 / 3 + '% ' + Math.floor(cell / 4) * 100 / 3 + '%';
  const icon = cell => '<span aria-hidden="true" class="calendar-paint" style="background-position:' +
    position(cell) + '"></span>';
  const hud = new WeakMap();
  function paintHud(button, now, weather) {
    const sky = skyCell(now.phase, weather?.kind);
    const prev = hud.get(button);
    if (prev?.day === now.absoluteDay && prev.minute === now.minuteOfDay &&
        prev.phase === now.phase && prev.sky === sky && prev.label === weather?.label) return;
    hud.set(button, {day:now.absoluteDay, minute:now.minuteOfDay, phase:now.phase, sky, label:weather?.label});
    const stamp = time(now.minuteOfDay, true);
    const label = date(now) + ' · ' + stamp + ' · ' + phases[now.phase] + ' · ' +
      (weather ? describeWeather(weather) : 'Clear');
    button.title = label;
    button.setAttribute('aria-label', label + '. Open Almanac');
    button.dataset.season = now.season;
    button.dataset.weather = weather?.kind || 'clear';
    button.innerHTML = '<span class="clock-face" aria-hidden="true"><time>' + stamp + '</time>' +
      icon(sky) + icon(seasons.indexOf(now.season)) + '</span>';
  }

  // Only today's live reading uses the exact current instant. A preview is a
  // scratch projection within this year, never a mutation of the world clock.
  function preview(now, absoluteDay, minute) {
    if (!Number.isSafeInteger(absoluteDay) || absoluteDay < 0 ||
        Math.floor(absoluteDay / 40) !== now.year - 1 ||
        !Number.isInteger(minute) || minute < 0 || minute >= 1440) return null;
    const elapsedMs = absoluteDay * Clock.DAY + minute * (Clock.DAY / 1440);
    const chosen = Clock.snapshot({elapsedMs});
    return chosen.elapsedMs === elapsedMs ? chosen : null;
  }
  function conditions(when, events) {
    const current = events.find(e => e.atMs <= when.elapsedMs && when.elapsedMs < e.endMs);
    const next = events.find(e => e.atMs > when.elapsedMs);
    const stamp = ms => time(Math.ceil(ms / (Clock.DAY / 1440)) % 1440, true);
    if (current) return describeWeather(current) + ' until ' + stamp(current.endMs);
    return next ? 'Clear · ' + describeWeather(next) + ' at ' + stamp(next.atMs) : 'Clear for the rest of the day';
  }

  const days = Array.from({length:10}, (_, i) => i + 1);
  function workspace(id, snapshot, details, observers, meetingDays) {
    let root, selected, minute, last, data;
    const query = key => root.querySelector('.almanac-' + key);
    function readTime() {
      const live = selected === last.absoluteDay && minute === undefined;
      const chosen = live ? last : preview(last, selected, minute ?? last.minuteOfDay);
      if (!chosen) return;
      const stamp = time(chosen.minuteOfDay, true);
      query('moment').textContent = stamp + ' · ' + phases[chosen.phase] + (live ? '' : ' · Preview');
      query('phase').style.backgroundPosition = position(phaseCells[chosen.phase]);
      query('conditions').textContent = conditions(chosen, data.events);
      query('slider').value = chosen.minuteOfDay;
      query('slider').setAttribute('aria-valuetext', stamp);
    }
    function paint(force = false) {
      const now = snapshot();
      // Some fronts clear within the displayed minute. Follow the same
      // half-open boundaries as the scene, including the special winter snow.
      if (!force && last?.absoluteDay === now.absoluteDay && last.minuteOfDay === now.minuteOfDay &&
          last.phase === now.phase && now.elapsedMs < data.nextChange) return;
      if (last?.year !== now.year || (selected === last?.absoluteDay && minute === undefined))
        selected = now.absoluteDay;
      if (last?.year !== now.year) minute = undefined;
      last = now;
      const chosen = preview(now, selected, minute ?? now.minuteOfDay);
      if (!chosen) return;
      const today = selected === now.absoluteDay;
      data = details(now, chosen);
      query('place').textContent = data.place + ' · Year ' + now.year;
      query('date').textContent = date(now);
      query('progress').style.setProperty('--elapsed', (dial(now).progress * 100).toFixed(2) + '%');
      for (const button of root.querySelectorAll('[data-season-index]')) {
        const season = seasons[button.dataset.seasonIndex];
        button.setAttribute('aria-pressed', String(season === chosen.season));
        button.setAttribute('aria-current', String(season === now.season));
      }
      for (const button of root.querySelectorAll('[data-day]')) {
        const number = Number(button.dataset.day);
        const isToday = chosen.season === now.season && number === now.day;
        button.setAttribute('aria-label', capitalize(chosen.season) + ' day ' + number +
          (isToday ? ', today' : '') + (meetingDays.includes(number) ? ', tournament' : ''));
        button.setAttribute('aria-pressed', String(number === chosen.day));
        button.setAttribute('aria-current', isToday ? 'date' : 'false');
      }
      const choice = capitalize(chosen.season) + ' · Day ' + chosen.day + (today ? ' · Today' : ' of 10');
      if (query('choice').textContent !== choice) query('choice').textContent = choice;
      query('marked').textContent = data.reminder;
      const {sunrise, sunset} = daylight(selected);
      query('hours').textContent = 'Sunrise ' + sunrise + '   ·   Sunset ' + sunset;
      query('fishing').textContent = data.opportunities.join(' · ') || 'No further fish runs this season.';
      query('weather').textContent = 'Now · ' + time(now.minuteOfDay, true) + ' · ' + describeWeather(data.weather);
      query('forecast').textContent = data.forecast.join('\n') || 'No changes forecast through the next three days.';
      query('sleep').textContent = data.sleep;
      readTime();
    }
    function select(event) {
      const control = event.target.closest('button');
      if (!control || !root.contains(control)) return;
      if (control.hasAttribute('data-notes')) {
        const notes = query('notes');
        notes.hidden = !notes.hidden;
        control.setAttribute('aria-expanded', String(!notes.hidden));
        if (!notes.hidden) notes.scrollIntoView({block:'nearest'});
        return;
      }
      const {seasonIndex, day} = control.dataset;
      if (seasonIndex !== undefined && /^[0-3]$/.test(seasonIndex))
        selected = (last.year - 1) * 40 + Number(seasonIndex) * 10;
      else if (day !== undefined && /^(?:[1-9]|10)$/.test(day))
        selected = Math.floor(selected / 10) * 10 + Number(day) - 1;
      else if (control.hasAttribute('data-today')) {
        selected = last.absoluteDay;
        minute = undefined;
      } else return;
      paint(true);
    }
    function slide(event) {
      const value = event.target.valueAsNumber;
      if (event.target !== query('slider') || !preview(last, selected, value)) return;
      minute = value;
      readTime();
    }
    function mount(node) {
      root = node;
      root.innerHTML = `<div class="almanac">
        <div class="almanac-place"></div>
        <div class="almanac-seasons" role="group" aria-label="Choose a season">
          ${seasons.map((key, index) => `<button type="button" data-season-index="${index}">${icon(index)}${capitalize(key)}</button>`).join('')}
        </div>
        <div class="almanac-line"><strong class="almanac-choice" aria-live="polite"></strong>
          <span><i aria-hidden="true"></i> Tournament</span></div>
        <div class="almanac-days" role="group" aria-label="Choose a day">
          ${days.map(n => `<button type="button" data-day="${n}">${n}${meetingDays.includes(n) ?
            '<i aria-hidden="true"></i>' : ''}</button>`).join('')}
        </div>
        <div class="almanac-sky">
          <span class="calendar-paint almanac-phase" aria-hidden="true"></span>
          <div><strong class="almanac-moment"></strong><div class="almanac-conditions"></div></div>
        </div>
        <div class="almanac-hours"></div>
        <label class="almanac-time">Preview time
          <input class="almanac-slider" type="range" min="0" max="1439" step="1">
        </label>
        <div class="almanac-key">
          <button type="button" data-today>Today</button>
          <button type="button" data-notes aria-expanded="false" aria-controls="${id}-notes">Details</button>
        </div>
        <section id="${id}-notes" class="almanac-notes" hidden>
          <h3>Fishing · Selected day</h3><p class="almanac-fishing"></p>
          <h3 class="almanac-date"></h3>
          <div class="almanac-progress" aria-hidden="true"></div>
          <p class="almanac-marked"></p>
          <h3>Local forecast</h3>
          <p class="almanac-weather"></p><p class="almanac-forecast"></p>
          <h3>Sleep</h3><p class="almanac-sleep"></p>
        </section>
      </div>`;
      paint();
      root.addEventListener('click', select);
      root.addEventListener('input', slide);
      observers.add(paint);
    }
    function dispose() {
      observers.delete(paint);
      root.removeEventListener('click', select);
      root.removeEventListener('input', slide);
    }
    return {id, mount, dispose};
  }
  return { dial, daylight, time, shortDate, describeWeather, paintHud, preview, conditions, skyCell, workspace };
})();
if (typeof module !== 'undefined') module.exports = CalendarScreen;
