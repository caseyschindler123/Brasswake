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

  const symbols = {
    sun: '<circle cx="12" cy="12" r="6.5" fill="#ffda62" stroke="#ffac34"/>' +
      '<path stroke="#ffdf79" stroke-width="2" stroke-linecap="round" d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    moon: '<path fill="#fff2bd" d="M16 1a11 11 0 1 0 7 15A10 10 0 0 1 16 1"/><path fill="#cbeafb" d="m19 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
    spring: '<path fill="#94dd73" d="M13 23Q-1 22 1 13q10-1 12 10m0 0q0-8 10-8-1 8-10 8"/>' +
      '<path fill="#ffaeb9" d="M8 6a4 4 0 1 1 8 0 4 4 0 1 1 2 7 4 4 0 1 1-6 4 4 4 0 1 1-6-4 4 4 0 1 1 2-7"/><circle fill="#ffe387" cx="12" cy="10.5" r="3.6"/>',
    summer: '<path d="M2 22Q1 2 22 2 21 23 2 22" fill="#bde56a"/><path stroke="#45773e" stroke-width="1.9" d="M2 22 17 7m-7 7v-4m0 4h6"/>',
    autumn: '<path d="m11 23 1-6-10 2 2-4-4-6 7 1L6 5l4 1 3-6 3 7 4-2-2 6 6-1-4 6 1 4-7-3-1 6Z" fill="#ff9951"/><path stroke="#b04018" d="M13 6v11l-6-5m6 5 5-5"/>',
    winter: '<path stroke="#bcf1ff" stroke-width="2.1" stroke-linecap="round" fill="none" d="M12 1v22M2.5 6.5l19 11m0-11-19 11M9 2l3 3 3-3M9 22l3-3 3 3M2 10l4-1-1-4m14 0-1 4 4 1M2 14l4 1-1 4m14 0-1-4 4-1"/>'
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24">${symbols[key]}</svg>`;
  function paintHud(button, now) {
    const {hour, sky, progress} = dial(now);
    const label = date(now) + ' · ' + hour + ' · ' + phases[now.phase];
    if (button.title !== label) {
      button.title = label;
      button.setAttribute('aria-label', label + '. Open Almanac');
      button.dataset.season = now.season;
      button.innerHTML = `<span class="clock-face" aria-hidden="true">
        <span class="clock-hour" data-sky="${sky}">${icon(sky)}${hour}</span>
        <span>${icon(now.season)}${capitalize(now.season)}</span>
        <i class="clock-track"></i></span>`;
    }
    const fill = (progress * 100).toFixed(2) + '%';
    if (button.style.getPropertyValue('--elapsed') !== fill) button.style.setProperty('--elapsed', fill);
  }

  // Small woodcut views, drawn directly at card scale.
  const scenes = {
    spring: `<path fill="#a4d9cf" d="M0 0h104v58H0z"/><circle cx="78" cy="17" r="11" fill="#fff4bc"/>
      <path fill="#689c75" d="M0 32 36 15l26 13 22-6 20 9v27H0z"/>
      <path fill="#b5cf68" d="M0 32q40 15 104-1v27H0z"/>
      <path fill="#739ab0" d="M59 33q33 1 12 8T82 58H53q-14-12 9-17t-3-8"/>
      <path fill="#593934" d="M18 51q14-14 5-25L9 15l15 7 4-10 1 15 13-9-11 14-3 19"/>
      <path fill="#e47f88" d="M0 14Q1 5 10 8 16-1 30 5q11-5 13 7 15 7 4 15l-15 3-13-3Q0 34 0 14"/>
      <path fill="#ffc8ba" d="M0 14Q1 5 10 8 16-1 30 5q11-5 13 7 8 4 7 7l-17-3-8 5-10-4-15 4"/>
      <path stroke="#fff8c8" stroke-width="3" stroke-dasharray="3 6" d="m0 43 18 5m14-1 12-3m36-1 25-5"/>`,
    summer: `<path fill="#6ac2d9" d="M0 0h104v58H0z"/><circle cx="27" cy="17" r="12" fill="#ffde69"/>
      <path fill="#ffedc0" d="M52 16q4-6 10-5 8-12 19-2 9-1 12 7Z"/>
      <path fill="#347d70" d="M0 23q22 3 39 13l32-12 33-4v33H0z"/>
      <path fill="#238b99" d="M0 34h104v24H0z"/>
      <path stroke="#bff4ec" stroke-width="1.5" d="M0 39h24m-11 7h27m29-6h32M45 50h36M7 54h21"/>
      <path fill="#753f24" d="M37 41h37l-8 6H45zM56 11h2v33h-2z"/>
      <path fill="#fff5d1" d="M54 14 38 38h16zm6 1 11 21H60z"/><path fill="#ae3a20" d="M57 10 46 13l11 2"/>`,
    autumn: `<path fill="#f9cca0" d="M0 0h104v58H0z"/><circle cx="50" cy="18" r="11" fill="#fff2bc"/>
      <path fill="#9b5a46" d="M0 24 14 17l27 9 34-9 29 14v27H0z"/>
      <path fill="#df903f" d="M0 29q24 10 104 0v29H0z"/>
      <path fill="#f7bf59" d="M0 51 42 34 21 51zm24 7 24-23-8 23zm30 0-1-23 17 23z"/>
      <path fill="#fff0c7" d="M12 24h21v14H12z"/><path fill="#7c3225" d="m6 26 17-12 15 12zm14 3h5v9h-5z"/>
      <path fill="#633321" d="M74 48 72 15l9 3-1 30"/>
      <path fill="#ad3924" d="M58 24q-5-10 6-12Q76-3 90 10q9 0 10 13-16 15-42 1"/>
      <path fill="#fa7925" d="M56 20q-2-8 8-8Q76-3 90 10l-7 8-8-1-6 6Z"/>
      <path fill="#833321" d="M37 58q34-13 67-20v20Z"/>`,
    winter: `<path fill="#8dacc9" d="M0 0h104v58H0z"/><path fill="#45647d" d="m0 38 32-32 15 19 19-16 38 29v20H0z"/>
      <path fill="#f8fcff" d="M18 20 32 6l12 15-8-3-6 5-4-6zm35 0L66 9l15 12-15-4-5 5Z"/>
      <path fill="#d7edf5" d="M0 32q49 13 104-3v29H0z"/>
      <path fill="#734636" d="M47 31h20v12H47z"/><path fill="#ffc858" d="M51 34h5v6h-5zm8 0h4v6h-4z"/>
      <path fill="#fff" d="m40 32 17-11 16 11zM0 48q40 8 104-7v17H0z"/>
      <path fill="#204559" d="m3 48 9-15H8l10-19 10 19h-4l9 15zm70-6 9-16h-5l11-17 11 17h-5l10 16z"/>
      <path fill="#d2ebf3" d="m12 26 6-12 6 12-6-3zm69-6 7-11 7 11-7-2z"/>`
  };

  function skyView(now) {
    const {rise, set, sunrise, sunset} = daylight(now.absoluteDay);
    const {hour, sky} = dial(now);
    const sun = sky === 'sun';
    const fraction = sun ? (now.elapsedMs - rise) / (set - rise) : 0.5;
    const x = 16 + 140 * fraction, y = 46 - 128 * fraction * (1 - fraction);
    return `<div class="almanac-sky" data-phase="${now.phase}">
      <div><b>${hour}</b>${phases[now.phase]}</div>
      <svg viewBox="0 0 172 59" aria-hidden="true">
        <path fill="none" stroke="#ffe8b2" stroke-width="1.5" stroke-dasharray="3 3" d="M16 46Q86-18 156 46"/>
        <path fill="#112e35" d="M0 53 32 41l18 6 26-8 12 5 25-7 29 9 30-4v17H0z"/>
        <path stroke="#8dbbb8" stroke-width="1.3" d="M41 51h57m-23 4h44m-8-5h20"/>
        <circle cx="16" cy="46" r="3" fill="#ffda85"/><circle cx="156" cy="46" r="3" fill="#ffda85"/>
        <g transform="translate(${x-12} ${y-12})">${symbols[sky]}</g>
      </svg>
      <div>Sunrise<strong>${sunrise}</strong> Sunset<strong>${sunset}</strong></div>
    </div>`;
  }
  const days = Array.from({ length: 10 }, (_, index) => index + 1);
  function workspace(id, snapshot, details, observers, meetingDays) {
    let root, selected, last;
    function paint(force = false) {
      const now = snapshot();
      if (!force && last?.absoluteDay === now.absoluteDay && last.minuteOfDay === now.minuteOfDay &&
          last.phase === now.phase) return;
      if (last?.year !== now.year || selected === last?.absoluteDay) selected = now.absoluteDay;
      last = now;
      const chosen = Clock.snapshot({ elapsedMs: selected * Clock.DAY });
      const today = selected === now.absoluteDay;
      const query = selector => root.querySelector('.almanac-' + selector);
      const data = details(now, chosen);
      query('date').textContent = date(now);
      query('horizon').innerHTML = skyView(now);
      for (const button of root.querySelectorAll('[data-season-index]')) {
        const season = seasons[button.dataset.seasonIndex];
        button.setAttribute('aria-pressed', String(season === chosen.season));
        button.setAttribute('aria-current', String(season === now.season));
      }
      for (const button of root.querySelectorAll('[data-day]')) {
        const number = Number(button.dataset.day);
        const isToday = chosen.season === now.season && number === now.day;
        button.setAttribute('aria-label', capitalize(chosen.season) + ' day ' + number +
          (isToday ? ', today' : '') + (meetingDays.includes(number) ? ', official meeting' : ''));
        button.setAttribute('aria-pressed', String(number === chosen.day));
        button.setAttribute('aria-current', isToday ? 'date' : 'false');
      }
      const choice = capitalize(chosen.season) + ' · Day ' + chosen.day + (today ? ' · Today' : '');
      if (query('choice').textContent !== choice) query('choice').textContent = choice;
      query('marked').textContent = data.reminder;
      const {sunrise, sunset} = daylight(selected);
      query('hours').textContent = (meetingDays.includes(chosen.day) ? 'Official meeting' : 'Daylight') +
        ' · ' + sunrise + ' – ' + sunset;
      query('fishing').textContent = data.opportunities.join(' · ') || 'No further fish runs this season.';
      query('place').textContent = data.place;
      query('weather').textContent = 'Now · ' + describeWeather(data.weather);
      query('forecast').textContent = data.forecast.join('\n') || 'No changes forecast through the next three days.';
      query('sleep').textContent = data.sleep;
    }
    function select(event) {
      const control = event.target.closest('button');
      if (!control || !root.contains(control)) return;
      const {seasonIndex, day} = control.dataset;
      if (seasonIndex !== undefined) selected = (last.year - 1) * 40 + Number(seasonIndex) * 10;
      else if (day !== undefined) selected = Math.floor(selected / 10) * 10 + Number(day) - 1;
      else selected = last.absoluteDay;
      paint(true);
    }
    function mount(node) {
      root = node;
      root.innerHTML = `<div class="almanac">
        <section>
          <div class="almanac-date"></div>
          <div class="almanac-horizon"></div>
          <div class="almanac-seasons" role="group" aria-label="Choose a season">
            ${seasons.map((key, index) => `<button type="button" data-season-index="${index}">
              <svg viewBox="0 0 104 58" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenes[key]}</svg>${capitalize(key)}</button>`).join('')}
          </div>
          <div class="almanac-days" role="group" aria-label="Choose a day">
            ${days.map(n => `<button type="button" data-day="${n}">${n}${meetingDays.includes(n) ?
              '<i aria-hidden="true"></i>' : ''}</button>`).join('')}
          </div>
          <div class="almanac-key"><span><i aria-hidden="true"></i> Official meeting</span>
            <button type="button">Today</button></div>
        </section>
        <section>
          <div class="almanac-reading">
            <h3 class="almanac-choice" aria-live="polite"></h3>
            <p class="almanac-hours"></p><p class="almanac-marked"></p>
            <p class="almanac-fishing"></p>
          </div>
          <div class="almanac-reading">
            <h3>Local forecast · <span class="almanac-place"></span></h3>
            <p class="almanac-weather"></p><p class="almanac-forecast"></p>
          </div>
          <div class="almanac-reading">
            <h3>Sleep</h3><p class="almanac-sleep"></p>
          </div>
        </section>
      </div>`;
      paint();
      root.addEventListener('click', select);
      observers.add(paint);
    }
    function dispose() {
      observers.delete(paint);
      root.removeEventListener('click', select);
    }
    return {id, mount, dispose};
  }
  return { dial, daylight, time, shortDate, describeWeather, paintHud, workspace };
})();
if (typeof module !== 'undefined') module.exports = CalendarScreen;
