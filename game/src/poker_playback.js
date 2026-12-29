// Transient views of a single committed action. No deck draws, bot decisions or
// transfers take place during playback, even when a player skips the reveal.
const PokerPlayback = (() => {
  const inventory = typeof PokerChips !== 'undefined' ? PokerChips : require('./poker_chips');
  const lengths = [0,3,4,5];
  function frames({h, chips, last, log}, placed, street, type) {
    const list=[];
    const closing=h.over || street!==h.street;
    let hand={...h, street, board:h.board.slice(0,lengths[street]), to:-1,
      over:false, shown:false, won:h.won.map(()=>0), score:undefined,
      stack:placed.stacks.map(inventory.total), in:placed.wagers.map(inventory.total)};
    let view=placed;
    function add(phase,ms,fast) {
      list.push({phase,hand,chips:view,last,log:log.slice(),ms,fast});
    }
    const hold=type==='call' && closing ? 1000 : type==='raise' ? 650 : type==='call' ? 550 : 400;
    add('action',hold,90);
    if(closing){
      last=last.map((_,i)=>h.out[i]?'folded':'');
      const sweep=chips.events.filter(e=>e.kind==='sweep');
      const center=placed.center.map((n,i)=>n+placed.wagers.reduce((sum,pile)=>sum+pile[i],0));
      view={...placed,center,events:sweep,wagers:placed.wagers.map(pile=>pile.map(()=>0))};
      hand={...hand,in:hand.in.map(()=>0)};
      if(sweep.length)add('collect',300,70);
      view={...view,events:[]};
      for(let next=street+1;next<=h.street;next++){
        hand={...hand,street:next,board:h.board.slice(0,lengths[next])};
        add('deal',h.over?700:380,90);
      }
    }
    if(h.over){
      if(h.shown){
        hand={...hand,shown:true};
        add('showdown',1400,1400);
      }
      // The award finishes the three seconds of face-up cards in both modes.
      list.push({phase:'award',hand:h,chips:{...chips,events:chips.events.filter(e=>e.kind==='award')},
        ms:h.shown?1600:180,fast:h.shown?1600:60});
    }
    return list;
  }
  return {frames};
})();
if(typeof module!=='undefined' && module.exports)module.exports=PokerPlayback;
