const KellArchive = (() => {
  const motif = 'white-stag-bell';
  const species = Object.freeze(['dreamveil', 'ghostcap', 'starspore', 'dragons-eye', 'liberty-cap', 'wavy-cap']);
  const specimenKey = id => 'specimen:fungus-' + id;
  const choices = Object.freeze({
    bell: 'The stag wore a bell.',
    silent: 'I saw the stag, but I didn’t hear anything.',
    unsure: 'I remember the stag, but I’m not sure about the bell.'
  });
  const voices = Object.freeze({
    weaver: '“I wove a little bell into the border. People who’ve seen the stag usually spot it right away.”',
    cutter: '“I saw a crack in the crystal in a dream. When I checked the next morning, the crack was there.”',
    apprentice: '“He’d just got new glasses that week. Maybe he’d already noticed the crack.”'
  });
  const available = (actor, effects) => species.filter(id =>
    Number(actor?.farmGoods?.[specimenKey(id)]) > 0 && effects?.info(id));
  function account(actor, effects, choice) {
    if (!Object.hasOwn(choices, choice) || !effects?.experienced(actor, motif) || Object.hasOwn(choices, actor.kellVisionAccount)) return false;
    actor.kellVisionAccount = choice;
    return true;
  }
  function gathering(phase, weather) {
    if (phase !== 'dusk' && phase !== 'night') return 'day';
    return !weather?.intensity || ['clear', 'cloud', 'cloudy', 'overcast', 'fog', 'mist'].includes(weather.kind)
      ? 'court' : 'shelter';
  }
  const sketches = Object.freeze({
    dreamveil: {shape:'A violet, translucent cap', ink:'#87629b', rise:24, width:18},
    ghostcap: {shape:'A low, pale blue cap', ink:'#80a6b3', rise:15, width:25},
    starspore: {shape:'A dark cap flecked with pale speckles', ink:'#565473', rise:18, width:22},
    'dragons-eye': {shape:'A deep red cap with amber rings', ink:'#a4484e', rise:12, width:25}
  });

  function sketch(id, doc) {
    const entry = sketches[id];
    if (!entry) return null;
    const canvas = doc.createElement('canvas');
    canvas.width = canvas.height = 160;
    canvas.className = 'field-plate';
    canvas.style.maxInlineSize = 'min(7rem, 25vh)';
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',entry.shape);
    const g = canvas.getContext('2d');
    if (!g) return null;
    g.scale(2,2);
    g.fillStyle = '#f0e1c6';g.fillRect(0,0,80,80);
    g.strokeStyle = '#65524d';g.lineWidth = 1.5;
    g.beginPath();g.moveTo(37,40);g.quadraticCurveTo(39,53,34,66);
    g.quadraticCurveTo(39,70,46,66);g.quadraticCurveTo(43,50,44,40);g.stroke();
    const {width,rise,ink} = entry;
    g.fillStyle = ink;
    g.beginPath();g.moveTo(40-width,41);g.quadraticCurveTo(24,41-rise,40,36-rise);
    g.quadraticCurveTo(55,41-rise,40+width,41);
    g.quadraticCurveTo(40,50,40-width,41);g.fill();g.stroke();
    g.fillStyle = '#ecd5a7';
    if (id === 'starspore') for (const [x,y] of [[27,37],[36,29],[42,34],[48,38],[51,32]]) {
      g.beginPath();g.arc(x,y,1,0,Math.PI*2);g.fill();
    }
    if (id === 'dragons-eye') {
      g.strokeStyle = '#e3ad58';
      for (const n of [8,14]) {g.beginPath();g.ellipse(40,37,n,2,0,0,Math.PI*2);g.stroke();}
    }
    return canvas;
  }

  function facts(info) {
    if (!info) return [];
    const duration = info.durationMs / 60000;
    return [info.detail, info.restrictions, Number.isFinite(duration) && duration > 0 ? duration + ' minutes of active play' : null,
      'One mushroom effect at a time.']
      .filter(Boolean);
  }
  return {motif, species, specimenKey, choices, voices, available, account, gathering, facts, sketch};
})();
if (typeof module !== 'undefined') module.exports = KellArchive;
