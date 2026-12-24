/* The optional expedition has its own identity, three measured maps and a fixed Circle VIII profile. */
const PilgrimageExpeditionDepths = (() => {
  const ID = 'pw-depths';
  const SURFACE = 5;
  const CIRCLE = 8;
  const BOSS_ID = 'pw-depths-keeper';
  const name = 'Common Measure';
  const theme = Object.freeze({
    id:'measure', floor:'#41484b', alternate:'#4c554f', wall:'#25292d',
    water:'#315660', hazard:'#543e39', bridge:'#6b685b', accent:'#e2bc89', gate:'Return catch',
  });
  const specs = [
    { name:'Waiting Steps', w:32, h:26, height:2.4, up:[5,2], down:[25,4],
      floor:[[3,2,9,8], [7,9,4,7], [3,15,13,8], [15,16,6,5], [20,10,9,13],
        [23,4,6,8], [9,5,16,4]],
      cover:[[5,16,2,2], [21,15,2,3]],
      features:[
        ['notice','dlore',8,5], ['grate','dgate',13,5], ['lift','dlore',24,12], ['tablet','dlore',26,10],
        ['ram','dmon',11,19,'iron-ram'], ['weaver','dmon',24,20,'prism-weaver'],
      ],
      gates:{ grate:[[13,5],[13,6],[13,7],[13,8]] },
    },
    { name:'Far Crank', w:32, h:28, height:3, up:[5,3], down:[24,23],
      floor:[[4,3,10,7], [4,8,24,15], [22,21,6,5]],
      water:[[12,10,2,10], [20,10,2,10]],
      bridges:[[12,14,2,3], [20,14,2,3]],
      cover:[[8,9,3,2], [16,11,2,3], [24,17,2,3], [9,17,2,3], [14,19,3,2]],
      features:[
        ['repair','dlore',7,7], ['catch','dgate',12,15], ['books','dlore',22,22],
        ['bench','dlore',22,24], ['shade','dmon',16,16,'pw-depths-shade'],
        ['furnace','dmon',25,13,'walking-furnace'],
      ],
      gates:{ catch:[[12,14],[12,15],[12,16]] },
    },
    { name, w:35, h:29, height:3.45, up:[5,3],
      floor:[[4,3,12,7], [14,7,7,4], [12,10,20,16]],
      cover:[[12,7,2,3], [16,14,2,3], [24,20,2,3], [21,8,3,2]],
      features:[
        ['warning','dlore',8,5], ['court','dlore',17,8], ['case','dlore',9,7],
        ['accounts','dlore',8,7], ['keeper','keeper',25,12,BOSS_ID],
      ],
    },
  ];
  const readings = Object.freeze({
    notice:{ title:'Stay notice',
      text:'There’s a return stair behind you. If the lower work takes the wind from you, come back to this step. I left a seat here because I’ve had to use it.' },
    lift:{ title:'Relief grate', action:'Lift the grate',
      text:'There’s room to stop here before the grate.' },
    tablet:{ title:'Sister Mera’s tablet',
      text:'This was a bench for whoever drew dry shifts at the lower trough. They used to leave the cup sitting upside down so the next person knew the water line had been checked.',
      reread:'The cup’s still on its rim. The work below must have stopped before the next shift.' },
    repair:{ title:'Relief gears',
      text:'The return catch works, but it drops if you take a hand off it. Work I can leave here would save somebody having to stand and hold it.' },
    books:{ title:'Ledger exercise', action:'Compare the two books',
      text:'I asked SQL to draw evenly on everybody whose name was in the shift book. The night porter took a shift for his sister and came to me about his hands. The water had stayed level from noon and I’d written down a very good result.',
      extra:'The work took the porter’s strength for the share I hadn’t allowed. His hand was already on the far crank when I ran it. I kept both the shift book and his word on what it had cost him.' },
    bench:{ title:'Recovery bench', action:'Rest on the bench',
      text:'The extra place on the bench is clear. I can stop here if I need to.' },
    warning:{ title:'Warning plate',
      text:'If the bell rings, the old query will look for a hand to finish the work. Stand clear of the crank unless you mean it to use yours.' },
    court:{ title:'Measure court', action:'Enter the measure court',
      text:'There’s an empty place on the rail. That’s where the other hand went.' },
    case:{ title:'The keeper’s case', action:'Open the keeper’s case' },
    accounts:{ title:'Read the unfinished result', action:'Set the small spill',
      paragraphs:[
        'The new water line held. The porter said he couldn’t lift his cup. I got someone to carry the water and sat on the step with him. He’d been standing there with his hand on the crank while I kept checking my numbers.',
        'I wanted to put the work back in order before I wrote my name to this part. He said it would be quicker if I sat still for a moment and let him say what happened. We shut the works together. I left his account beneath mine.',
        'I worked the far crank. I was paid for covering my sister. When I came round to tell her I’d done it, she said I’d put her name in the wrong place. She wrote this for me while my hands came right.',
      ] },
  });

  function exercise(draft = '') {
    return {
      id:'pw-depths-exercise', kind:'read', title:'Ledger exercise',
      prompt:'Show the names from the handover that have no matching name in the shift book. The handover is the list of who worked.',
      readScript:"CREATE TABLE handover(name TEXT); CREATE TABLE shifts(name TEXT); INSERT INTO handover VALUES ('Mera'), ('Vale'), ('Cenn'); INSERT INTO shifts VALUES ('Mera'), ('Cenn'), (NULL);",
      sql:'SELECT h.name FROM handover AS h WHERE NOT EXISTS (SELECT 1 FROM shifts AS s WHERE s.name = h.name)',
      tables:['handover','shifts'], draft,
    };
  }

  function closureReason(query, result) {
    if (result?.ok || result?.got?.rows?.length !== 0 || !/\bNOT\s+IN\b/i.test(query)) return null;
    return 'The shift book has an unknown name. SQL can’t tell whether it matches, so the test can’t say for certain that a name is absent. Try checking whether a matching row exists instead.';
  }

  const compiled = new Map();
  function build(floor, diagonal) {
    const spec = specs[floor];
    if (!spec) return null;
    if (compiled.has(floor)) return compiled.get(floor);
    const {w,h,height} = spec;
    const tiles = new Uint8Array(w*h);
    const glyphs = Array(w*h).fill(' ');
    function stamp([x,y,width,depth], tile, glyph) {
      for (let row = y; row < y + depth; row++) for (let col = x; col < x + width; col++) {
        tiles[row*w+col] = tile;
        glyphs[row*w+col] = glyph;
      }
    }
    for (const strip of spec.floor) stamp(strip, 1, '+');
    for (const strip of spec.water || []) stamp(strip, 2, '~');
    for (const strip of spec.bridges || []) stamp(strip, 4, '=');
    for (const strip of spec.cover) stamp(strip, 0, 'X');
    stamp([...spec.up, 2, 2], 1, 'A');
    if (spec.down) stamp([...spec.down, 2, 2], 1, 'B');
    const marks = { A:[spec.up], ...(spec.down && {B:[spec.down]}) };
    const plan = { r:SURFACE, f:floor, w, h, height, drop:1.1, bay:2, marks, tiles };
    const up = diagonal.stairs(plan, 'A');
    const down = spec.down ? diagonal.stairs(plan, 'B') : null;
    const flights = [up, down].filter(Boolean);
    const entry = up.landing.map(Math.round);
    const entities = spec.features.map(([key, kind, x, y, species]) => ({
      kind, x, y, species, id:ID+'-'+key, expedition:ID, site:key, r:SURFACE, f:floor,
      room:'measure', name:readings[key]?.title || key,
      ...(spec.gates?.[key] && { cells:spec.gates[key], gateAxis:'vertical' }),
      ...(kind === 'keeper' && { challengeBoss:true }),
    }));
    const addStair = (flight, to, id) => {
      const [x,y] = flight.mouth;
      entities.push({ id:ID+'-'+floor+'-'+id, kind:'dtravel', r:SURFACE, f:floor,
        x,y,to,flight, name:to < 0 ? 'Return outside' : to < floor ? 'Go up' : 'Continue down',
        portal:{label:to < 0 ? 'Surface' : specs[to].name} });
    };
    addStair(up, floor-1, 'up');
    if (down) addStair(down, floor+1, 'down');
    const stairWalls = new Map();
    for (const [flight, mode] of [[up,'lintel'],[down,'rim']]) {
      if (!flight) continue;
      const [x,y,width,depth] = flight.opening;
      const sides = [[0,-1],[0,1],[-1,0],[1,0]];
      for (let row = y; row < y+depth; row++) for (let col = x; col < x+width; col++) {
        sides.forEach(([dx,dy], index) => {
          const address = (row-dy)*w+col-dx;
          if (tiles[address] === 0 && (mode === 'rim' || flight.inward[0] === dx && flight.inward[1] === dy))
            stairWalls.set(address*4+index, mode);
        });
      }
    }
    const cells = Array.from(tiles.keys()).filter(i => [1,4].includes(tiles[i]));
    const roomIndex = new Int16Array(w*h).fill(-1);
    for (const i of cells) roomIndex[i] = 0;
    const rooms = [{ id:'measure', name:spec.name, x:1, y:1, w:w-2, h:h-2,
      cx:Math.floor(w/2), cy:Math.floor(h/2), cells }];
    const cover = spec.cover.map(([x,y,w,h]) => ({x,y,w,h}));
    const result = { ...plan, expedition:ID, id:ID+'-'+floor, name:spec.name, dungeon:name, revision:1,
      diagonal:true, entry, up, down, flights, entities, rooms, roomIndex, theme, cover, fixtures:[],
      glyphs, ledgeDepth:.65, ledges:new Map(), thickness:.3, stairWalls, detailSites:[],
      opaque:Uint8Array.from(tiles, tile => +(tile === 0)) };
    compiled.set(floor, result);
    for (const entity of entities.filter(item => item.kind === 'dtravel' && item.to >= 0)) {
      const destination = build(entity.to, diagonal);
      entity.destinationFlight = entity.to < floor ? destination.down : destination.up;
      entity.arrival = diagonal.arrival(entity.destinationFlight);
    }
    return result;
  }

  const definition = { id:ID, r:SURFACE, circle:CIRCLE, name, theme, deepBoss:BOSS_ID,
    species:['iron-ram','prism-weaver','pw-depths-shade','walking-furnace'],
    floors:specs.map((item, f) => ({ f, r:SURFACE, id:ID+'-'+f, name:item.name, revision:1 })) };
  return { ID, SURFACE, CIRCLE, BOSS_ID, definition, readings, build, exercise, closureReason };
})();
if (typeof module !== 'undefined') module.exports = PilgrimageExpeditionDepths;
