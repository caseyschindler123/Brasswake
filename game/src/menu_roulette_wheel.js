/* The wheel animates a supplied settlement from House. */
const MenuRouletteWheel = (() => {
  'use strict';
  const house = typeof module !== 'undefined' && module.exports ? require('./casino') : House;
  const order = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
    5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const colors = { green: '#176341', red: '#912e2c', black: '#221e1e' };
  const step = 360 / order.length;
  const duration = 3300;
  const trackRadius = 171;
  const pocketRadius = 127;
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const wrap = angle => ((angle % 360) + 360) % 360;
  let nextWheel = 0;

  function point(radius, angle) {
    const radians = angle * Math.PI / 180;
    return [radius * Math.sin(radians), -radius * Math.cos(radians)];
  }

  function segment(inner, outer, angle) {
    const start = angle - step / 2, end = angle + step / 2;
    return 'M' + point(outer, start).join(' ') + ' A' + outer + ' ' + outer + ' 0 0 1 ' +
      point(outer, end).join(' ') + ' L' + point(inner, end).join(' ') + ' A' +
      inner + ' ' + inner + ' 0 0 0 ' + point(inner, start).join(' ') + ' Z';
  }

  function mount(slot) {
    const doc = slot.ownerDocument, win = doc.defaultView;
    const svg = create('svg', { viewBox: '0 0 420 420', 'aria-hidden': 'true', focusable: 'false' }, slot);
    const defs = create('defs', {}, svg);
    const center = create('g', { transform: 'translate(210 210)' }, svg);
    const prefix = 'roulette-wheel-' + ++nextWheel + '-';

    function create(tag, attributes, parent) {
      const element = doc.createElementNS(svgNamespace, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      parent.append(element);
      return element;
    }

    function gradient(name, stops, attributes = {}, type = 'radialGradient') {
      const id = prefix + name;
      const fill = create(type, { id, ...attributes }, defs);
      for (const [offset, color] of stops) create('stop', { offset, 'stop-color': color }, fill);
      return 'url(#' + id + ')';
    }

    function circle(parent, r, fill, attributes = {}) {
      return create('circle', { r, fill, ...attributes }, parent);
    }

    const timber = gradient('timber', [['0%', '#190e09'], ['73%', '#24120b'], ['88%', '#442011'],
      ['94%', '#975831'], ['97%', '#4e2515'], ['100%', '#24120d']]);
    const brass = gradient('brass', [['0%', '#7d4928'], ['25%', '#c18642'], ['44%', '#fff0ae'],
      ['58%', '#c88a45'], ['82%', '#66401f'], ['100%', '#c48841']],
    { x1: '22%', x2: '87%', y1: '5%', y2: '100%' }, 'linearGradient');
    const track = gradient('track', [['0%', '#8e5933'], ['85%', '#3a2317'], ['94%', '#795132'],
      ['98%', '#392117'], ['100%', '#1a100c']]);
    const dish = gradient('dish', [['0%', '#332117'], ['45%', '#251812'], ['80%', '#734429'],
      ['95%', '#af7244'], ['100%', '#3a2014']]);
    const ivory = gradient('ivory', [['0%', '#fffef7'], ['56%', '#fff6de'], ['100%', '#ad9271']],
      { cx: '32%', cy: '24%', r: '78%' });

    circle(center, 206, '#130c09', { cy: 2 });
    circle(center, 203, timber, { stroke: '#be8952', 'stroke-width': 2 });
    for (const radius of [198, 194, 189]) circle(center, radius, 'none', { stroke: '#edb97a', opacity: .19 });
    circle(center, 184, brass);
    circle(center, 181, track, { stroke: '#302015', 'stroke-width': 2 });
    circle(center, 171, 'none', { stroke: '#bc8856', opacity: .56 });
    circle(center, 165, 'none', { stroke: '#110c08', opacity: .78 });

    const rotor = create('g', {}, center);
    circle(rotor, 162, brass);
    const pockets = order.map((number, index) => {
      const angle = index * step;
      const group = create('g', { 'data-roulette-pocket': number }, rotor);
      create('path', { d: segment(111, 159, angle), fill: colors[house.rouletteColor(number)],
        stroke: '#ddae6e', 'stroke-width': .9 }, group);
      const [x, y] = point(145, angle);
      const label = create('text', { x, y, transform: 'rotate(' + angle + ' ' + x + ' ' + y + ')',
        'text-anchor': 'middle', 'dominant-baseline': 'central' }, group);
      label.textContent = String(number);
      return create('path', { class: 'roulette-pocket-highlight', d: segment(113, 157, angle),
        fill: 'none', stroke: '#fff1ac', 'stroke-width': 2.8, visibility: 'hidden' }, group);
    });
    circle(rotor, 111, brass);
    circle(rotor, 107, dish, { stroke: '#3d2616', 'stroke-width': 1.5 });
    for (const radius of [97, 87, 73]) circle(rotor, radius, 'none', { stroke: '#f7c089', opacity: .14 });
    for (let angle = 0; angle < 360; angle += 90) {
      create('path', { d: 'M-9 -16 L-5 -59 Q0 -70 5 -59 L9 -16 Z', fill: brass,
        stroke: '#69401f', 'stroke-width': 1.5, transform: 'rotate(' + angle + ')' }, rotor);
    }
    circle(rotor, 25, brass, { stroke: '#502f1b', 'stroke-width': 2 });
    circle(rotor, 16, brass, { stroke: '#ffe6a5' });
    circle(rotor, 6, '#ffe8a8');
    const ball = create('g', { visibility: 'hidden' }, center);
    circle(ball, 7.5, '#190f08', { cx: 1, cy: 1.8, opacity: .55 });
    circle(ball, 6.5, ivory, { stroke: '#fff3dc', 'stroke-width': .5 });

    let rotorAngle = 0, ballAngle = 0, ballRadius = trackRadius;
    let spinId, pocket, activeSpin, frame = null, suspended = false, disposed = false, marked = null;

    function draw() {
      rotor.setAttribute('transform', 'rotate(' + rotorAngle + ')');
      ball.setAttribute('transform', 'translate(' + point(ballRadius, ballAngle).join(' ') + ')');
      ball.setAttribute('visibility', pocket == null ? 'hidden' : 'visible');
    }

    function highlight(index) {
      if (marked != null) pockets[marked].setAttribute('visibility', 'hidden');
      marked = index;
      if (index != null) pockets[index].setAttribute('visibility', 'visible');
    }

    function stopFrame() {
      if (frame != null) win.cancelAnimationFrame(frame);
      frame = null;
    }

    function finish() {
      const { index, endRotor, onFinish } = activeSpin;
      activeSpin = null;
      rotorAngle = wrap(endRotor);
      ballAngle = wrap(rotorAngle + index * step);
      ballRadius = pocketRadius;
      draw();
      highlight(index);
      onFinish?.();
    }

    function tick(time) {
      frame = null;
      if (disposed || suspended || !activeSpin) return;
      const spin = activeSpin;
      if (spin.lastTime != null) spin.elapsed += time - spin.lastTime;
      spin.lastTime = time;
      const t = Math.min(1, spin.elapsed / duration);
      if (t === 1) {
        finish();
        return;
      }
      const eased = 1 - (1 - t) ** 3;
      const descent = Math.min(1, Math.max(0, (t - .42) / .44));
      const bounce = Math.max(0, (t - .82) / .18);
      rotorAngle = spin.startRotor + (spin.endRotor - spin.startRotor) * eased;
      ballAngle = spin.startBall + (spin.endBall - spin.startBall) * eased;
      ballRadius = trackRadius + (pocketRadius - trackRadius) * descent ** 1.6 +
        Math.sin(bounce * 4 * Math.PI) * (1 - bounce) * 3;
      draw();
      frame = win.requestAnimationFrame(tick);
    }

    function schedule() {
      if (disposed || suspended || !activeSpin || frame != null) return;
      if (!win?.requestAnimationFrame || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) finish();
      else frame = win.requestAnimationFrame(tick);
    }

    function update(next) {
      if (disposed || !next || (next.pocket != null && !order.includes(next.pocket))) return;
      if (next.spinId === spinId && next.pocket === pocket) return;
      stopFrame();
      activeSpin = null;
      highlight(null);
      const newSpin = next.spinId != null && next.spinId !== spinId;
      spinId = next.spinId;
      pocket = next.pocket;
      if (pocket == null) {
        ballRadius = trackRadius;
        draw();
        return;
      }
      const index = order.indexOf(pocket);
      if (!next.animate || !newSpin) {
        ballAngle = wrap(rotorAngle + index * step);
        ballRadius = pocketRadius;
        draw();
        highlight(index);
        return;
      }
      const endRotor = rotorAngle + 1170;
      const endBall = ballAngle - 1440 - wrap(ballAngle - endRotor - index * step);
      activeSpin = { index, startRotor: rotorAngle, startBall: ballAngle, endRotor, endBall,
        elapsed: 0, lastTime: null, onFinish: next.onFinish };
      ballRadius = trackRadius;
      draw();
      schedule();
    }

    draw();
    return {
      update,
      suspend() {
        suspended = true;
        stopFrame();
        if (activeSpin) activeSpin.lastTime = null;
      },
      resume() {
        suspended = false;
        schedule();
      },
      dispose() {
        disposed = true;
        stopFrame();
        activeSpin = null;
        svg.remove();
      }
    };
  }

  return { mount };
})();
if (typeof module !== 'undefined') module.exports = MenuRouletteWheel;
