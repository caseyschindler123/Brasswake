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
      text:'The stairs behind you lead back up. If you need to rest, I left a seat here. I’ve used it a few times myself.' },
    lift:{ title:'Relief grate', action:'Lift the grate',
      text:'There’s room to stop here before the grate.' },
    tablet:{ title:'Sister Mera’s tablet',
      text:'The crew at the lower trough used this bench. After they checked the water level, they turned the cup upside down so the next shift would know they’d done it.',
      reread:'The cup’s still upside down. It looks like they stopped work before the next shift.' },
    repair:{ title:'Relief gears',
      text:'The catch drops as soon as I let go. If I fix it, nobody will have to stand here holding it.' },
    books:{ title:'Ledger exercise', action:'Compare the two books',
      text:'I wrote a query to divide the work equally among everyone in the shift book. The water level hadn’t changed since noon. I thought it had worked. Then the night porter came to see me about his hands.',
      extra:'He’d covered his sister’s shift, so his name wasn’t in the book. He was holding the far crank when I ran the query. It took more of his strength than I’d intended. I kept the shift book and his account of what happened.' },
    bench:{ title:'Recovery bench', action:'Rest on the bench',
      text:'There’s room for me to sit down and rest.' },
    warning:{ title:'Warning plate',
      text:'Stay clear of the crank when the bell rings. If you’re holding it, the old query can use your strength to finish the job.' },
    court:{ title:'Measure court', action:'Enter the measure court',
      text:'There’s a gap in the rail where someone else could put a hand.' },
    case:{ title:'The keeper’s case', action:'Open the keeper’s case' },
    accounts:{ title:'Read the unfinished result', action:'Set the small spill',
      paragraphs:[
        'The water level held steady. The porter told me he couldn’t lift his cup. All that time I’d been checking my numbers, he’d been standing there with his hand on the crank. I asked someone to bring him water and sat down beside him.',
        'I wanted to fix everything before I signed my report. He asked me to sit still for a minute and listen. When he’d finished telling me what happened, we shut the works down together. His account is below mine.',
        'I worked the far crank that day. They paid me for covering my sister’s shift. When I told her, she said I’d put her name in the wrong place. She wrote this down for me while my hands were getting better.',
      ] },
  });

  function exercise(draft = '') {
    return {
      id:'pw-depths-exercise', kind:'read', title:'Ledger exercise',
      prompt:'The handover lists everyone who worked. Show the names in handover that don’t appear in shifts, the table for the shift book.',
      readScript:"CREATE TABLE handover(name TEXT); CREATE TABLE shifts(name TEXT); INSERT INTO handover VALUES ('Mera'), ('Vale'), ('Cenn'); INSERT INTO shifts VALUES ('Mera'), ('Cenn'), (NULL);",
      sql:'SELECT h.name FROM handover AS h WHERE NOT EXISTS (SELECT 1 FROM shifts AS s WHERE s.name = h.name)',
      tables:['handover','shifts'], draft,
    };
  }

  function closureReason(query, result) {
    if (result?.ok || result?.got?.rows?.length !== 0 || !/\bNOT\s+IN\b/i.test(query)) return null;
    return 'One name in shifts is NULL. With NOT IN, SQL can’t rule out a match with that unknown name. Try NOT EXISTS to check for a matching row instead.';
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
