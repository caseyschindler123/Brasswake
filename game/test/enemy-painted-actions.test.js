const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const view = require('../src/painted_character_view');

test('enemy attacks and idle place the shield on the same anatomical arm as painted walking', () => {
  const box = vm.createContext({ArtData:{},atob});
  for (const name of ['artpainted','artpaintedtwo','artpaintedcuts','painted_two_body']) {
    vm.runInContext(fs.readFileSync(require.resolve('../src/'+name+'.js'),'utf8'),box);
  }
  const motion = vm.runInContext('PaintedTwoBody',box);
  const body = box.ArtData.painted.combos[1];
  const look = {combo:1,hairstyle:'shoulder'};
  for(const [direction,side] of [[0,1],[4,-1]]) {
    const art = box.ArtData.twoBodyMovement;
    const walk = motion.motion(art,look,'walk',direction,0,body.states.walk.frames[direction][0]);
    assert.equal(view.enemyHands(walk,'walk'),walk.sockets);
    const sign = sockets => Math.sign(sockets.leftPalm.p[0]-sockets.rightPalm.p[0]);
    assert.equal(sign(walk.sockets),side);
    for(const state of ['idle','swing','thrust','cast']) {
      const gear = view.enemyHands(body.states[state].frames[direction][0],state);
      assert.equal(sign(gear),side,state);
    }
  }
});
