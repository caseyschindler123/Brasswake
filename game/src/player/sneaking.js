/* Concealment is an expedition action, never a saved immunity flag. */
const Sneaking = (() => {
  const create = () => ({hidden:false,steps:0,max:0,quiet:false,trained:false,x:null,y:null,sx:null,sy:null,target:null});
  const weight = armor => Number.isFinite(armor)?Math.max(0,Math.min(1,armor)):armor===true?.8:0;
  const budget = (skill,armor=0) => Math.max(1,Math.round((3+Math.floor(Math.max(0,Math.min(120,skill))/6))*(1-.65*weight(armor))));
  const effective=(skill,armor=0)=>skill*(1-.75*weight(armor));
  function extend(state) {
    if(!state.hidden || state.quiet)return false;
    state.quiet=true;state.steps+=2;state.max+=2;
    return true;
  }
  // Heavier gear can only reduce the remaining allowance. Removing it does not refund travel.
  function restrict(state,skill,armor) {
    if(!state.hidden)return false;
    const max=budget(skill,armor)+(state.quiet?2:0);
    if(max<state.max){
      state.steps-=state.max-max;state.max=max;
      if(state.steps<0)return reveal(state);
    }
    return false;
  }
  const chance = (hiding,diff,quality,heavy=false,bonus=0) => Math.max(0,Math.min(95,35+hiding*.7-diff*.25-25*weight(heavy)+(Number.isFinite(bonus)?bonus:0)))*Math.max(0,Math.min(1,quality));
  function conceal(state,options) {
    const ok=(options.random||Math.random)()*100<chance(options.hiding,options.diff,options.quality,options.armor??options.heavy,options.bonus);
    Object.assign(state,create()); if(ok)Object.assign(state,{hidden:true,steps:budget(options.stealth,options.armor??options.heavy),max:budget(options.stealth,options.armor??options.heavy),x:options.x,y:options.y,sx:options.x,sy:options.y});return ok;
  }
  function reveal(state) {const was=state.hidden;Object.assign(state,create());return was;}
  function move(state,x,y,run=false,meteredDistance=null) {
    if(!state.hidden)return {hidden:false,train:false};
    if(state.x==null){state.x=x;state.y=y;return {hidden:true,train:false};}
    const displacement=Math.max(Math.abs(x-state.x),Math.abs(y-state.y));state.x=x;state.y=y;
    const distance=Number.isFinite(meteredDistance)?Math.max(0,meteredDistance):displacement;
    if(run||displacement>2){reveal(state);return {hidden:false,train:false};}
    if(!distance)return {hidden:true,train:false};
    if(distance>2||distance>state.steps){reveal(state);return {hidden:false,train:false};}
    state.steps-=distance;return {hidden:true,train:false};
  }
  function approach(state,target,distance) {if(!state.hidden||state.trained||state.steps===state.max||!Number.isFinite(distance)||distance>2||!target||!Number.isFinite(target.x)||!Number.isFinite(target.y)||Math.hypot(target.x-state.sx,target.y-state.sy)<=distance+.5)return false;state.trained=true;state.target=target.id;return true;}
  function detection(state,stealth,distance,facing,aggressive,ghostcap=false) {
    if(!state.hidden)return (distance<3.2&&facing)||(aggressive&&distance<6.5);
    const range=facing?Math.max(.65,1.7-Math.min(120,stealth)/120):Math.max(.45,.85-Math.min(120,stealth)/300);
    return distance<range*(ghostcap?.8:1);
  }
  return {create,budget,effective,extend,restrict,chance,conceal,reveal,move,approach,detection};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Sneaking;
