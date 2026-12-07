/* The landmark anchor is the visible ground contact. Group homes are offsets from that point. */
const WildernessCamps = (() => {
  const sites = {
    H1: {name:"The Split Weir", terrain:"water", width:6, base:[[-2,2,-2],[-3,-3,-1],[3,3,-1]], groups:[
      ["b103",2,-5,3],["b103",1,5,2],["b102",2,4,-4]]},
    L1a: {terrain:"water", width:8, base:[[-3,3,0],[-3,3,-1],[-3,3,-2]],
      radius:16, exits:[[-12,7],[12,7]], props:[
      ["crates",-5,1],["rowboat",-4,7],["fire",5,-3],
      ["rowboat",-11,10],["crates",9,2],["hull",10,-4],["rack",-9,-5]], groups:[
      ["l04",2,-4,7],["l04",2,5,3],["l06",1,6,-5],["l05",1,-8,-9,2],
      ["cove-sentry",2,-11,2],["cove-sentry",1,10,7],["wreck-hook",2,11,-6]]},
    L1b: {terrain:"water", width:4, base:[[-1,1,0],[-1,1,-1]], props:[
      ["hull",-3,6],["crates",-1,7],["bones",3,-2]], groups:[
      ["l04",2,-5,6],["l04",1,3,5],["l07",1,2,-7,3],["wreck-hook",1,7,1]]},
    H2: {name:"The Bog-Iron Wash", terrain:"water", width:6, base:[[-2,2,0],[-2,1,-1]], groups:[
      ["b201",2,-4,4],["b201",1,3,2],["b205",2,6,-4],["reedback-leech",2,-5,-4]]},
    L2a: {terrain:"water", width:6, base:[[-2,2,0],[-2,2,-1],[-2,2,-2]], props:[
      ["cauldron",4,-6],["cage",5,4],["stones",-4,1]], groups:[
      ["l09",1,-6,5],["l09",1,2,7],["l09",1,6,4],["l08",1,4,-7,4]]},
    L2b: {terrain:"water", width:7, base:[[-3,3,0],[-2,3,-1]], props:[
      ["stones",-5,3],["bones",4,-2]], groups:[
      ["l09",2,-6,3],["l09",2,4,6],["l09",1,6,-3],["l09",1,0,-6,3]]},
    H3: {name:"The Crooked Dovecote", terrain:"ridge", width:5, base:[[-2,2,0],[-1,1,-1]], groups:[
      ["b301",2,-4,3],["b301",1,3,4],["b303",2,4,-5]]},
    L3a: {terrain:"ridge", width:9, base:[[-4,4,0],[-4,4,-1],[-3,3,-2]], props:[
      ["palisade",-6,-2],["palisade",6,-2],["fire",-2,-5],["rack",-5,-6]], groups:[
      ["l06",1,-7,2],["l06",1,6,1],["l06",1,5,-5],["l01",1,0,4],["l07",1,-2,-7,4]]},
    L3b: {terrain:"ridge", width:7, base:[[-3,3,0],[-2,2,-1],[-2,2,-2]], props:[
      ["lbanner",4,0],["fire",-2,-4],["rack",5,5]], groups:[
      ["l01",2,-4,5],["l02",1,-5,-3],["l02",1,6,-4],["l03",1,2,-7,4]]},
    H4: {name:"The Lantern Ferry", terrain:"water", width:7, base:[[-3,3,0],[-2,3,-1]], groups:[
      ["b404",2,-5,4],["b404",1,3,5],["b402",2,5,-4]]},
    L4a: {terrain:"field", width:8, base:[[-3,3,0],[-3,3,-1],[-2,2,-2]], props:[
      ["ltent",-5,1],["lbanner",4,0],["cage",5,-5],["fire",-5,5]], groups:[
      ["l01",2,-5,5],["l01",2,5,6],["l02",2,6,0],["l02",1,-6,-4],["l03",1,0,-7,6],
      ["hedge-stalker",2,-8,2]]},
    L4b: {terrain:"water", width:6, base:[[-2,2,0],[-2,2,-1]], props:[
      ["cage",4,-2],["fire",-4,2],["crates",-4,-4]], groups:[
      ["l01",2,-3,5],["l06",1,-6,-2],["l06",1,5,0],["l07",1,1,-7,5]]},
    H5: {name:"The Cracked Kiln", terrain:"ridge", width:5, base:[[-2,2,0],[-2,2,-1],[-1,1,-2]], groups:[
      ["b504",2,-4,4],["b504",1,-4,-3],["b503",2,4,3],["b501",1,4,-4],
      ["slag-ram",2,-8,0],["kiln-sentinel",2,6,7],["foundry-juggernaut",2,6,-8]]},
    L5a: {terrain:"ridge", width:10, base:[[-3,3,0],[-4,4,-1],[-4,4,-2]],
      radius:17, exits:[[-13,6],[12,13]], props:[
      ["eggs",5,4],["bones",-5,3],["hoard",4,-8],
      ["eggs",10,7],["bones",-10,-4],["bones",9,-5],["stones",-11,7]], groups:[
      ["l13",1,-6,6],["l13",1,4,7],["l13",1,7,1],["l14",1,2,-12,8],
      ["cinder-drake",2,-11,1],["cinder-drake",1,10,9],
      ["ashwing-wyvern",2,-7,-7],["ashwing-dragon",1,11,-9],["ashwing-dragon",1,12,2]]},
    L5b: {terrain:"ridge", width:6, base:[[-2,2,0],[-1,2,-1]], props:[
      ["eggs",4,-6],["bones",-4,1]], groups:[
      ["l13",2,-5,5],["l13",1,6,3],["l13",1,-5,-4],["l13",1,3,-7,6],
      ["cinder-drake",1,-7,0],["ashwing-wyvern",1,7,-2]]},
    H6: {name:"The Bell Sink", terrain:"ridge", width:5, base:[[-2,2,0],[-1,1,-1]], groups:[
      ["b601",1,-4,3],["b602",2,4,-3],["b603",1,5,3],["b604",1,7,2]]},
    L6a: {terrain:"ridge", width:9, base:[[-4,-3,0],[3,4,0],[-4,-3,-1],[3,4,-1]], props:[
      ["cocoon",-5,-3],["webs",5,-2],["bones",1,5]], groups:[
      ["l10",2,-6,2],["l10",2,6,3],["l10",1,-4,6],["l11",1,0,-7,7]]},
    L6b: {terrain:"ridge", width:8, base:[[-3,3,0],[-3,3,-1]], props:[
      ["stones",-5,1],["rack",5,-1],["fire",6,3]], groups:[
      ["l17",2,-5,5],["l17",1,-5,0],["l18",2,6,2],["l19",1,4,-4],["l20",1,-1,-7,8]]},
    H7: {name:"The Fallen Weather Spire", terrain:"ridge", width:7, base:[[-3,3,0],[-3,2,-1]], groups:[
      ["b701",2,-5,4],["b701",1,-5,-3],["b703",2,4,-4]]},
    L7a: {terrain:"ridge", width:8, base:[[-3,3,0],[-3,3,-1],[-3,3,-2]], props:[
      ["ltent",-5,5],["fire",5,1],["ice",-5,-4]], groups:[
      ["l02",2,-6,6],["l12",1,5,4],["l12",1,-5,-2],["l12",1,3,-7,8]]},
    L7b: {terrain:"ridge", width:8, base:[[-3,3,0],[-3,3,-1],[-2,2,-2]], props:[
      ["bones",-4,4],["ice",5,-2]], groups:[
      ["l21",2,-5,6],["l21",1,2,7],["l22",2,6,0],["l23",1,-5,-6],["l24",1,3,-7,8]]},
    H8: {name:"The Spoiled Paper Mill", terrain:"water", width:7, base:[[-3,3,0],[-3,3,-1],[-2,2,-2]], groups:[
      ["b801",2,-4,5],["b801",1,3,5],["b802",2,5,0],["b804",1,4,-5]]},
    L8a: {terrain:"field", width:9, base:[[-4,4,0],[-4,4,-1],[-3,3,-2]], props:[
      ["wallbroken",-6,-2],["rack",5,0],["lbanner",-4,3]], groups:[
      ["l25",2,-5,5],["l25",1,5,6],["l26",1,6,-3],["l26",1,-6,-3],["l27",1,5,1],["l28",1,0,-7,8],
      ["charter-enforcer",2,-8,1]]},
    L8b: {terrain:"field", width:8, base:[[-3,3,0],[-3,3,-1],[-3,3,-2]], props:[
      ["cage",-5,4],["altar",4,-6],["wallbroken",-5,-1]], groups:[
      ["l29",2,-4,6],["l31",2,5,3],["l30",1,-5,-4],["l30",1,5,-4],["l32",1,1,-8,8],
      ["vault-tome-golem",2,-7,1]]},
  };
  const huntingGrounds = Object.entries(sites).filter(([id])=>id[0]==="H")
    .map(([id, site])=>({id, name:site.name, r:Number(id[1])}));
  return {sites, huntingGrounds};
})();

if (typeof module !== "undefined") module.exports = WildernessCamps;
