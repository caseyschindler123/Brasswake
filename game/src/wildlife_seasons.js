/* Activity windows apply to uncommitted, ordinary wildlife. */
const WildlifeSeasons = (() => {
  const night=new Set(['a18','a22','a29']);
  const twilight=new Set(['a24','a34','hart','elk']);
  const fox=new Set(['a33','terrace-fox']);
  const cave=new Set(['a29','a30','a31','a32']);
  const waterfowl=new Set(['a10','a13','a16','a23','a39']);
  const daylightBirds=new Set(['a19','a23','a37','a38','a39']);
  function activity(species,environment) {
    const {calendar,space,region}=environment||{};
    const {season,phase}=calendar||{};
    if(space==='cave')return {eligible:cave.has(species),young:false,winterCoat:false};
    if(!calendar||environment.protected)
      return {eligible:true,young:false,winterCoat:false};
    const young=season==='spring'&&calendar.day>=4&&(twilight.has(species)||fox.has(species));
    const winterCoat=season==='winter'&&(fox.has(species)||species==='a34'||species==='elk');
    let eligible=true;
    if(night.has(species))eligible=phase==='night';
    else if(twilight.has(species))eligible=phase==='dawn'||phase==='dusk';
    else if(fox.has(species))eligible=phase==='dusk'||phase==='night';
    else if(species==='hawk')eligible=phase==='day';
    else if(daylightBirds.has(species))eligible=phase!=='night';
    if(season==='winter'&&[4,7,8].includes(region)&&waterfowl.has(species))
      eligible=eligible&&phase==='day'&&calendar.day%2===0;
    return {eligible,young,winterCoat};
  }
  function regionFor(species,home,environment) {
    const {calendar,space,protected:protectedTarget}=environment||{};
    if (space === 'cave' && cave.has(species)) return environment.region || home;
    if(protectedTarget||space||!calendar)return home;
    return species==='a23'&&calendar.season==='winter'?2:home;
  }
  return {activity,regionFor};
})();
if(typeof module!=='undefined')module.exports=WildlifeSeasons;
