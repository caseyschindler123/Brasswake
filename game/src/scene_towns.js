  const lakefront = WorldAtlas.lakefront;
  const lakeOffset=([x,y])=>[x-lakefront.map[0],y-lakefront.map[1]];
  const lakeParcel=id=>lakeOffset(lakefront.parcels[id].at);
  const lakeGround=([x,y,right,bottom,tile])=>[
    ...lakeOffset([x,y]),...lakeOffset([right,bottom]),tile
  ];
  // Town plans use tile offsets from their established regional anchors.
  // Buildings use the northwest foundation corner. Roads and courts are inclusive.
  const townPlans = [
    null,
    { // Tallyport: the quay, customs frontage and the card-room bend.
      arrival: [-10, 1], market: [-7, 3],
      lots: { bank: [-22,-8], casino: [-5,6], dojo: [9,-8], civic: [-20,6] },
      services: { guild: [-9,-7], tavern: [-3,19], work: [14,7], shop: [22,-6], healer: [-18,-16] },
      homes: [[-15,-15], [-5,-17], [15,-17], [21,7]],
      courts: [[-25,-2,8,3,3], [9,-1,24,3,3], [-25,12,-21,16,3], [-21,15,-5,17,3], [-5,13,12,17,3]],
      lanes: [[-25,0,-23,22], [10,2,12,20], [21,0,30,2], [27,-23,29,2], [10,16,30,18]],
      edges: [[-25,19,-11,19,'pi_fence',2], [10,21,24,21,'pi_fence',2]],
      gates: { 3: [29,-21], 4: [28,-23] }, harbour: [-24,2],
    },
    { // Brackwater: two plank walks meeting at the reed market.
      arrival: [-11,0], market: [-9,-1], marketApron: [-7,2],
      lots: { bank: [-29,-10], casino: [-2,-14], dojo: [13,-10], civic: [-16,-19] },
      services: { guild: [-11,8], tavern: [-35,-5], work: [-26,9], shop: [2,5], healer: [-21,9] },
      homes: [[-33,6], [-3,8], [10,8], [22,8]],
      courts: [[-17,-7,12,1,6], [-25,-5,-18,3,6], [14,-3,24,1,6], [-17,2,-8,7,6]],
      lanes: [[-36,2,-23,4,6], [-14,-7,-12,8,6], [12,-29,12,1,6], [19,-3,21,13,6]],
      edges: [[-29,6,-19,6,'pi_fence',2], [-7,4,9,4,'pi_fence',2], [23,3,23,13,'pi_reeds',2]],
      ferry: { 'tallyport-brackwater': [-35,3], 'brackwater-haverly': [12,-28] },
    },
    { // Haverly: grass inside the oval cart lane, paddocks on the field side.
      arrival: [-6,3], market: [-11,1], marketApron: [-8,-1],
      lots: { bank: [-19,-9], casino: [7,-15], dojo: [15,3], civic: [-5,-14] },
      services: { guild: [-9,-21], tavern: [-31,-3], work: [14,-5], shop: [-28,8], healer: [14,15] },
      homes: [[-23,8], [-18,12], [-10,17], [1,18]],
      courts: [[-15,-3,5,0,2], [-9,-6,6,-4,2], [9,-8,19,-6,2], [13,10,24,12,2],
        [-10,1,8,7,1], [-8,8,6,9,1]],
      lanes: [[-15,0,-11,7], [-12,7,-9,11], [-10,10,13,12], [9,-6,12,10],
        [-30,5,-14,7], [5,10,7,27], [-22,-24,-20,5], [19,-8,29,-6]],
      edges: [[-11,15,2,15,'pi_fence',2], [9,15,24,15,'pi_fence',2], [-22,15,-13,15,'pi_hay',3]],
      gates: { 1: [-29,6], 4: [-30,6], 6: [-21,-23] }, harbour: [6,26],
    },
    { // Four Fords: fishing quays and independent dry approaches.
      arrival: lakeOffset(lakefront.arrival), market: lakeOffset([1069,1616]), marketApron: lakeOffset([1069,1619]),
      lots: { bank: lakeParcel('bank-4'), casino: lakeParcel('casino-4'), dojo: lakeParcel('dojo-4'),
        civic: lakeParcel('civic-4') },
      services: { guild: lakeParcel('building-4-343-692'), tavern: lakeParcel('building-4-337-711'),
        work: lakeParcel('building-4-363-717'), shop: lakeParcel('building-4-373-694'), healer: lakeParcel('building-4-336-684') },
      homes: ['334-718','331-712','344-683','366-682'].map(id=>lakeParcel('building-4-'+id)),
      courts: [[1059,1626,1074,1631,3],[1095,1664,1107,1669,3],[1132,1620,1149,1622,3]].map(lakeGround),
      lanes: [[1080,1606,1090,1607,3],[1068,1615,1080,1617,3],[1072,1621,1074,1638,2],
        [1072,1653,1074,1662,2],[1072,1662,1095,1664,2],[1089,1650,1090,1663,2],[1088,1666,1090,1670,2],
        [1091,1678,1104,1680,2],[1105,1662,1106,1680,2],[1109,1653,1111,1670,2],
        [1110,1675,1128,1676,2],[1127,1654,1131,1666,2],[1131,1619,1133,1655,2],
        [1134,1641,1149,1642,2],[1134,1654,1146,1655,2],[1124,1622,1133,1623,2]].map(lakeGround),
      edges: [],
      gates: { 1: lakeOffset([1088,1690]), 3: lakeOffset([1155,1665]),
        6: lakeOffset([1153,1629]), 8: lakeOffset([1048,1642]) },
      harbour: lakeOffset([1137,1618]),
    },
    { // Cinderwick: long furnace street with a paved weighing yard.
      arrival: [-6,-2], market: [-15,-5], marketApron: [-10,-2],
      lots: { bank: [-8,-9], casino: [12,2], dojo: [-25,5], civic: [-24,-18] },
      services: { guild: [3,-9], tavern: [13,-1], work: [18,-9], shop: [23,2], healer: [-13,17] },
      homes: [[-18,18], [2,17], [17,17], [-5,17]],
      courts: [[-24,-6,-12,-1,3], [-13,-4,13,0,3], [-23,12,-11,15,3], [10,9,24,12,3]],
      lanes: [[-12,-3,-10,24], [-23,13,-8,15], [8,-3,11,11], [11,10,32,12],
        [13,-5,34,-3], [29,-3,31,12]],
      edges: [[-9,16,5,16,'pi_palisade',2], [13,15,28,15,'pi_palisade',2],
        [-10,0,-10,7,'pi_woodpile',3]],
      ferry: { 'four-fords-cinderwick': [31,11], 'cinderwick-aldermoot': [33,-4] },
    },
    { // Kell: a protected lower court and a ramp that turns up to the Archive.
      arrival: [-6,5], market: [-2,3], marketApron: [-1,5],
      lots: { bank: [-17,-4], casino: [12,-8], dojo: [-15,-19], civic: [0,-20] },
      services: { guild: [0,-3], tavern: [-19,12], work: [10,10], shop: [3,10], healer: [-5,-18] },
      homes: [[-19,-18], [-27,-17], [13,-17], [20,-17]],
      courts: [[-19,2,19,8,3], [14,-1,23,4,3], [-17,-12,-5,-10,3], [-5,-10,-3,-7,3], [-5,-7,11,-5,3]],
      lanes: [[-24,4,-19,6], [-22,-9,-20,5], [-22,-11,-15,-9], [17,4,30,6],
        [28,-28,30,6], [-7,7,-5,25], [26,-9,29,-7]],
      edges: [[-18,-8,-6,-8,'wall',1], [-2,-8,3,-8,'wall',1],
        [-16,10,-8,10,'wall',1], [-4,10,15,10,'wall',1]],
      gates: { 3: [-6,24], 4: [-24,5], 7: [29,-27], 8: [-21,-10] },
    },
    { // Highwatch: a sheltered court at the end of the pass.
      arrival: [-4,3], market: [3,1],
      lots: { bank: [-15,-8], casino: [9,4], dojo: [-25,5], civic: [-3,-14] },
      services: { guild: [-12,15], tavern: [9,-5], work: [-24,-1], shop: [2,9], healer: [-23,-8] },
      homes: [[-11,22], [-3,22], [8,19], [16,19]],
      courts: [[-12,-2,8,7,3], [-14,-3,-10,1,3], [-26,12,-10,15,2], [10,11,22,13,3]],
      lanes: [[-4,6,-1,18], [-25,12,26,15], [-23,14,-21,27], [23,14,25,25]],
      edges: [[-15,8,-6,8,'wall',1], [0,8,8,8,'wall',1],
        [-16,-13,-16,6,'sc_boulders',3], [12,-13,12,2,'sc_boulders',3]],
      gates: { 6: [24,24], 8: [-22,26] },
    },
    { // Aldermoot: the processional avenue and a separate broad exchange.
      arrival: [-8,6], market: [-5,8],
      lots: { bank: [-23,-8], casino: [20,-19], dojo: [18,3] },
      services: { guild: [-13,-8], tavern: [-27,13], work: [24,-7], shop: [20,16], healer: [-26,-13] },
      homes: [[-16,-21], [6,-22], [12,-21], [20,25]],
      courts: [[-23,-2,17,12,3], [20,-4,48,-3,3], [18,10,30,15,3]],
      lanes: [[-2,-40,2,67,3], [15,13,32,15,3], [-82,-1,-22,1,3],
        [17,-1,82,1,3], [-82,48,-75,51,3], [-77,48,-2,50,3]],
      edges: [],
      gates: { 4: [0,66], 6: [81,0], 7: [81,0] }, harbour: [-81,49],
    },
  ];

  function townPoint(r, [dx, dy]) {
    return [TOWN[r][0] + dx, TOWN[r][1] + dy];
  }

  function townArrival(r) {
    return townPoint(r, townPlans[r].arrival);
  }

  function townPublicGround(m, r, rect) {
    const plan = townPlans[r];
    for (const [dx, dy, ex, ey, tile = 2] of [...plan.lanes, ...plan.courts]) {
      const [left, top] = townPoint(r, [dx, dy]), [right, bottom] = townPoint(r, [ex, ey]);
      rect(left, top, right, bottom, tile, 0);
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        const i = y * m.w + x;
        if(r!==4||!Geography.inlandWater(x,y))m.townPublic[i] = r;
        if (r === 8 && tile === 3) m.surface[i] = 3;
      }
    }
  }

  function townEdges(m, r, put) {
    for (const [dx, dy, ex, ey, prop, spacing] of townPlans[r].edges) {
      const length = Math.max(ex - dx, ey - dy);
      for (let step = 0; step <= length; step += spacing) {
        const [x, y] = townPoint(r, [dx + (ex === dx ? 0 : step), dy + (ey === dy ? 0 : step)]);
        const i = y * m.w + x;
        if (m.t[i] >= 2 || m.solid[i] || m.occ.has(i) || m.townPublic[i] ||
          m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
        if (prop === 'wall') worldStamp(m, x, y, x, y, r, 8);
        else put(x, y, prop, r);
      }
    }
  }
