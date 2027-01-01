/* Player controls for the household farm. All actions revalidate their scene session. */
const FarmScreen = (() => {
  const {crops,animals,seed,sample,seasons:FarmSeasonRules}=Farm;
  const FarmCareerRules=FarmField.careers;
  const {books}=FieldJournal;
  const skills={farming:'Farming',harvesting:'Foraging',taming:'Animal Taming'};
  const numerals=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
  const circle=c=>numerals[c]||c;
  const cropUses={oats:'Food, baker orders, market, pony feed',clover:'Marsh hart offering',
    carrot:'Food and hill ram offering',pear:'Cinder courser offering',barley:'Food and snow elk offering',
    silverthorn:'Protect a piece of equipment',duskflower:'Dye a garment violet',
    glassbell:'Reveal nearby tracks or feed a glasshorn'};
  const name=key=>OutdoorEcology.item(key)?.name||(key.startsWith('seed:')?crops[key.slice(5)].name+' seed':crops[key.slice(5)].sample);
  const bagName=key=>key==='seed:oats'?'Oat Seeds':key.startsWith('seed:')?name(key)+'s':name(key);
  function bagIcon(key) {
    if(key.startsWith('seed:'))return 'seed';
    return OutdoorEcology.item(key)?.category==='fish'?'fish':'herbbundle';
  }
  function create(host) {
    let page, serial=0, guidePage=0, listScroll=0, creatureScroll=0, parentCreature=null, lastCreature=null, planting=null;
    let boostLock='';
    const {esc,sheet,toast,weightMeta}=host;
    const f=host.farm, s=host.character;
    const button=(label,op,key='',off=false)=>{
      const work=!off&&host.workState?.(op,page,key);
      if(work?.locked&&!boostLock)boostLock=work.locked;
      return `<button class="btn sm${work?.armed?' sql-boost-ready':''}" data-a="farmcmd" data-token="${serial}" data-op="${op}" data-key="${esc(key)}"${off?' disabled':''}${work?.bonus?' data-work-eligible="true"':''}${work?.armed?' data-sql-bonus="'+work.bonus+'" aria-label="'+esc(label)+' · Work bonus +'+work.bonus+'% '+work.effect+'"':''}>${esc(label)}</button>`;
    };
    const guideBack=()=>MenuFrame.back('Back',`data-a="farmcmd" data-token="${serial}" data-op="return"`);
    const list=rows=>rows.length?`<ul class="goods farm-goods">${rows.map(row=>`<li>${row}</li>`).join('')}</ul>`:'<p>Nothing here yet.</p>';
    const count=key=>s().farmGoods?.[key]||0;
    const quantity=()=>Number(document.querySelector('#farm-quantity')?.value);
    const price=()=>Number(document.querySelector('#farm-price')?.value);
    const input=(id,label,value=1,min=1)=>`<label>${label} <input id="farm-${id}" type="number" min="${min}" step="1" value="${value}"></label>`;
    function heading(title,body,back='') {
      const {view}=page;
      const guide=['fieldreports','creatures','creature','plants','plant','fishing','fishpage'].includes(view);
      const creatureBook=view==='creatures'||view==='creature'||parentCreature&&view==='plant';
      const household=!guide;
      const frame=guide?{layout:'field-guide',title,back}:undefined;
      const boosts=body.includes('data-work-eligible');
      const armed=host.workArmed?.();
      const workControls=boosts||armed&&boostLock?`<button class="btn sm work-sql-toggle" data-a="farmcmd" data-token="${serial}" data-op="workToggle" aria-label="Work bonus for your next work action" aria-pressed="${armed}">Optional SQL</button>`:'';
      const workNotice=boosts?host.workNotice?.():boostLock?'Optional SQL · '+boostLock:'';
      boostLock='';
      sheet(`<section class="farm-sheet${creatureBook?' creature-book':''}">${frame?'':`<header><h2>${esc(title)}</h2>${household?`<p>Household gold ${f().gold} · Workday ${Farm.currentDay(f())+1}</p>`:''}</header>`}${workControls}${workNotice?`<p>${esc(workNotice)}</p>`:''}${body}</section>`,frame);
    }
    const wallet=()=>`<details><summary>Household funds</summary><p>Carried ${s().gold} · Personal bank ${s().bank.gold}</p>${input('gold','Gold')}<div class="row">${button('Deposit cash','cashin')}${button('Deposit from bank','bankin')}${button('Withdraw to bag','cashout')}${button('Withdraw to bank','bankout')}</div></details>`;
    function open(view,entity,key) {
      if(entity?.homeId)entity.hid=entity.homeId;
      page={view,entity,key,owner:s(),world:host.world()};
      draw();
    }
    function bagStacks() {
      return Object.entries(Farm.stack(s().farmGoods)).map(([key,count])=>
        ({key,count,name:bagName(key),icon:bagIcon(key)}));
    }
    const offerings=(actor,food)=>[food,...Object.keys(actor.farmGoods||{}).filter(key=>key.startsWith('crop:')&&key!==food)];
    function plotWork(entity, actor=s(), world=host.world()) {
      if(entity?.kind!=='farmplot'||!(host.tool?.('hoe')??FarmField.hasTool(actor,'hoe'))||!host.reach(entity))return null;
      const hid=entity.homeId||entity.hid, cell=entity.cell;
      if(!hid||host.estate?.(entity)?.id!==hid)return null;
      const farm=f(), tile=farm.parcels[hid]?.tiles[cell];
      if(!tile||tile.id!==entity.tileId||tile.crop)return null;
      // Rough and clear entries already belong to a paid parcel. New claims
      // receive their separate terrain quote in the scene before settlement.
      if(tile.soil==='rough'||tile.soil==='clear')return {intent:'till',hid,cell};
      if(tile.soil!=='tilled'||planting?.owner!==actor||planting.world!==world)return null;
      const id=planting.id, stock=actor.farmGoods?.[seed(id)], crop=crops[id];
      if(!crop||!Number.isSafeInteger(stock)||stock<1||!(host.skill('farming')>=crop.gate)||
        !Number.isSafeInteger(farm.gold)||farm.gold<1)return null;
      return {intent:'plant',hid,cell,seed:id};
    }
    const plotIntent=entity=>plotWork(entity)?.intent||null;

    function contact(view,entity,key) {
      if(!host.reach(entity))return;
      if(entity.homeId)entity.hid=entity.homeId;
      const farm=f(),actor=s(),target={view,entity,key,owner:actor,world:host.world()};
      if(view==='wild')return host.query('harvest',target);
      if(view==='plot'){
        const crop=farm.parcels[entity.hid]?.tiles[key]?.crop;
        if(crop&&Farm.ripe(crop))return host.query('harvest',target);
        const work=key===entity.cell&&plotWork(entity,actor,target.world);
        if(work){
          const worked=host.commit(()=>{
            if(s()!==actor||host.world()!==target.world)return 'The active farm has changed.';
            const live=plotWork(entity,actor,target.world);
            return live?.intent===work.intent&&live.hid===work.hid&&live.cell===work.cell&&live.seed===work.seed&&
              FarmField.workPlot(f(),actor,live.hid,live.cell,live.seed,host.skill('farming'),host.fieldContext?.())||
              'Check the plot, seed and farm wallet.';
          });
          return worked===true?host.refreshField?.():toast(worked);
        }
      }
      if(view==='tame' && !host.offerings && host.closeEnough(entity)){
        const state=FarmField.tameState(farm,actor,target);
        if(state&&FarmField.hasTool(actor,'crook')){
          const request=FarmField.taskRequest(farm,actor,'offer',target,state.food);
          if(typeof request==='string')return toast(request);
          if(request)return host.query('offer',target,state.food);
        } else if(state&&!state.attempt){
          const available=offerings(actor,state.food).filter(food=>Farm.foodCount(actor,food)>0);
          const request=available.length===1&&available[0]===state.food&&FarmField.taskRequest(farm,actor,'offer',target,state.food);
          if(request&&typeof request!=='string')return host.query('offer',target,state.food);
        }
      }
      return host.openRegistered ? host.openRegistered(entity, view, { key }) : open(view,entity,key);
    }
    function book(view,entity,id) {
      if(!host.reading(view))return;
      if(!FieldJournal.owned(f(),view,id,s()))return;
      parentCreature=lastCreature=null;
      guidePage=listScroll=creatureScroll=0;
      return id?open({plants:'plant',creatures:'creature',fishing:'fishpage'}[view],entity,id):open(view,entity);
    }
    function guideList() {
      const {entries,current,pages}=TamingCatalog.index(animals,guidePage);
      const rows=entries.map(([id,a])=>FieldJournal.sealed(s(),'creatures',id)?missingPage:`<button type="button" class="creature-book-row" aria-label="${esc(a.name)}"${lastCreature===id?' aria-current="true"':''} data-a="farmcmd" data-token="${serial}" data-op="entry" data-key="${id}">${guideRow('creatures',id,a,portrait(a),TamingView.rarity(a))}</button>`).join('');
      const arrow=(label,glyph,target)=>`<button type="button" class="btn sm" aria-label="${label}" data-a="farmcmd" data-op="guidepage" data-token="${serial}" data-key="${target}"${target<0||target>=pages?' disabled':''}>${glyph}</button>`;
      const navigation=pages===1?'':`<nav class="creature-book-pages" aria-label="Creature guide pages">${arrow('Previous page','‹',current-1)}<span>Page ${current+1} of ${pages}</span>${arrow('Next page','›',current+1)}</nav>`;
      heading('Field Guide to Creatures',`<div class="creature-book-index">${rows}</div>`+navigation,guideBack());
    }
    function draw() {
      serial++;
      const farm=f(), {view,entity,key}=page;
      if(view==='home'){
        const parcel=farm.parcels[entity.hid],h=host.estate?.(entity);
        const land=h?`<div class="row"><button class="btn sm" data-a="estateplot" data-id="${esc(h.id)}">Till ground · ${Farm.tillPrice} gold</button></div>`:'';
        const harvest=host.harvestBatch&&FarmField.harvestBatch(farm,s(),page,host.fieldContext?.());
        const batches=harvest?.groups.map(group=>{
          const label=harvest.groups.length>1?'Harvest Circle '+group.circle+' crops':'Harvest ready crops';
          return button(label+' · '+group.plots.length,'harvestBatch',String(group.circle));
        }).join('')||'';
        const blocked=harvest?.excluded?'<p>'+harvest.excluded+' ready plots need more Foraging skill or bag room.</p>':'';
        heading('Household farm',wallet()+land+batches+blocked+
          `<div class="farm-plot-grid">${Object.entries(parcel?.tiles||{}).map(([cell,t])=>button(`Plot ${cell} · ${cropStatus(t)}`,'plot',cell)).join('')}</div>`+
          `<div class="row">${button('Farm chest','chest')}${button('Farmhands','workers')}${button('Farm stable','stable')}</div>`);
      } else if(view==='plot'){
        const t=plot(),p= t.crop,c=p&&crops[p.id],due=p&&Farm.chore(p);
        let actions=p?(Farm.ripe(p)?risk(c)+button('Harvest','harvest','',host.skill('harvesting')<c.gate)
          : due&&p.elapsed>=due.at?button(due.kind,'tend')+(host.skill('farming')>=30?button('Tend adjoining plots','row'):''):'')
          : t.soil==='rough'?button('Clear plot','clear'):t.soil==='clear'?button('Till','till'):
          Object.entries(crops).filter(([id])=>count(seed(id))).map(([id,c])=>(host.tool?.('hoe')??FarmField.hasTool(s(),'hoe'))
            ? button('Select '+c.name+' seed · 1 gold per plot','chooseSeed',id,host.skill('farming')<c.gate)
            : button('Sow '+c.name+' · 1 gold','sow',id,host.skill('farming')<c.gate)).join('')||'<p>Buy seed at the town market or gather it in the wild.</p>';
        const parcel=farm.parcels[entity.hid];
        const neighbors=Object.keys(parcel.tiles).filter(cell=>cell!==key&&distance(cell,key)===1);
        if(host.skill('farming')>=60)actions+=neighbors.map(cell=>button('Irrigate with '+cell+' · 40 gold','furrow',cell)).join('');
        heading('Plot '+key,`${p?cropPortrait(p):''}<p>${esc(cropStatus(t))}</p>${c?`<p>Foraging ${c.gate} · SQL Circle ${c.circle}</p>`:''}<div class="row">${actions}</div>${button('Back to farm','home')}`);
      } else if(view==='chest'){
        const chest=farm.chests[entity.hid]||{}, fromBag=page.chestSource==='bag';
        const source=fromBag?s().farmGoods:chest, action=fromBag?'Store':'Take', command=fromBag?'store':'take';
        const row=k=>({name:bagName(k),quantity:source[k],
          iconHTML:host.fieldIcon?.(bagIcon(k))||'',detailsHTML:weightMeta({store:'farmGoods',key:k},source[k]),
          actionLabel:action,command:{action:'farmcmd',data:{token:serial,key:k,
            op:source[k]===1?command:'chestpick',units:source[k]===1?'one':undefined}}});
        const selectors=['chest','bag'].map(id=>`<button data-a="farmcmd" data-token="${serial}" data-op="chestsource"
          data-key="${id}" aria-pressed="${fromBag===(id==='bag')}">${id==='bag'?'Bag':'Chest'}</button>`).join('');
        const eligible=holderKeys(source).filter(k=>Farm.good(k)&&source[k]>0);
        if(eligible.includes(key)){
          const choice=InventoryPresentation.quantityChooser({id:'farm-quantity',max:source[key],
            actionLabel:action,command:{action:'farmcmd',data:{token:serial,op:command,key}}});
          sheet(`${weightMeta({store:'farmGoods',key},source[key])}${choice}${button('Back','chestsource',fromBag?'bag':'chest')}`,
            {layout:'inventory',title:bagName(key)});
        }else sheet(`<div class="compact-tabs" role="group" aria-label="Farm storage source">${selectors}</div>
          <div class="storage-grid">${InventoryPresentation.slotGrid(eligible.map(row),{
            label:fromBag?'Bag goods':'Farm chest goods',emptyText:fromBag?'No goods to store.':'Chest empty.'})}</div>
          ${button('Back to farm','home')}`,{layout:'inventory',title:'Farm chest'});
      } else if(view==='workers'){
        heading('Farmhands',`<p>A hand tends two assigned plots for 12 gold per workday.</p>`+button('Hire · 12 gold','hire','',farm.gold<12)+list(Object.entries(farm.workers).map(([id,w])=>`<h3>Farmhand ${id}</h3><p>${w.paid>farm.time?`Paid for ${Math.ceil((w.paid-farm.time)/1000)} more seconds`:'Off duty. You can tend these plots yourself.'}</p>
          <div class="row">${Object.entries(farm.parcels[entity.hid]?.tiles||{}).map(([cell,t])=>button((w.tiles.includes(t.id)?'Unassign ':'Assign ')+cell,'assign',JSON.stringify([id,t.id]))).join('')}${w.paid<=farm.time?button('Pay new shift · 12 gold','pay',id):''}${button('Dismiss','dismiss',id)}</div>`))+button('Back to farm','home'));
      } else if(view==='stable') {
        const stable=farm.stable, occupied=Farm.occupied(farm);
        const h=host.estate?.(entity);
        const build=h?`<button class="btn sm" data-a="estatestall" data-id="${esc(h.id)}">Place stall · 400 gold</button>`:'';
        const assignments=Object.entries(stable.animals).filter(([,a])=>!entity.stallId||a.stall===entity.stallId);
        heading('Farm stable',`<p>${occupied} / ${stable.capacity} stalls in use</p>`+
          (entity.stallId?'':build)+
          list(assignments.map(([id,a])=>`${portrait(animals[a.species])}<b>${esc(a.name)}</b> · ${esc(animals[a.species].name)}
            <div class="row">${animals[a.species].speed||a.rider?button(a.rider?'Return to stall':'Ride','ride',id):'<span>Farm companion</span>'}${animals[a.species].cargo?button('Cargo','cargo',id):''}${button('Release','releaseAsk',id)}${button('Name','nameAsk',id)}
            ${a.rider?'':Farm.freeStalls(farm).map(stall=>button('Move to '+stall.replace('-',' '),'restall',id+':'+stall)).join('')}</div>`))+button('Back to farm','home'));
      } else if(view==='release'||view==='rename'||view==='cargo'){
        const a=farm.stable.animals[key];if(!a)return open('stable',entity);
        if(view==='release')heading('Release '+a.name,`<p>This frees the stall.</p>`+button('Release '+a.name,'release',key)+button('Cancel','stable'));
        if(view==='rename')heading('Name '+a.name,`<label>Name <input maxlength="32" id="farm-name" value="${esc(a.name)}"></label>`+button('Save name','name',key)+button('Cancel','stable'));
        if(view==='cargo')heading(a.name+'’s cargo',`<p>${Farm.size(a.cargo)} of ${animals[a.species].cargo} units</p>`+input('quantity','Units')+list(holderKeys(s().farmGoods,a.cargo).map(k=>`${esc(name(k))} · bag ${count(k)} · cargo ${a.cargo[k]||0} ${button('Load','load',k,!count(k))}${button('Unload','unload',k,!a.cargo[k])}`))+button('Stable','stable'));
      } else if(view==='tameEnd'){
        const a=animals[entity.wildSpecies||entity.species], sight=farm.sightings[FarmField.sightingKey(entity)];
        if(sight?.attempt?.owner!==s().uid)return open('tame',entity);
        heading('End the attempt?',`<p>Frees the stall. Spent food stays spent.</p>
          <div class="row">${button('End attempt','endTame')}${button('Keep attempt','tameInspect')}</div>`);
      } else if(view==='tame'){
        const a=animals[entity.wildSpecies||entity.species], sight=farm.sightings[FarmField.sightingKey(entity)];
        if(!sight||sight.life!==entity.life)return host.close();
        const food=Farm.foodKey(a),skill=host.skill('taming'),near=host.closeEnough(entity);
        const foods=offerings(s(),food);
        const liveOffers=host.offerings?.(food);
        const note=skill<a.gate?'Requires Taming '+a.gate+'. Your Taming is '+skill.toFixed(1)+'.':!near?'Move closer.':
          sight.attempt?.owner===s().uid?'Food offered · Stall reserved':
          sight.attempt?'Another member of your household is taming this animal.':
          Farm.stallFree(farm)?'':'Requires a free stall.';
        heading(a.name,portrait(a)+`<p>${TamingView.rarity(a)} · SQL Circle ${a.circle}</p>
          <p>${esc(Farm.foodInfo(food).name)} · ${liveOffers?liveOffers.reduce((n,row)=>n+row.count,0):Farm.foodCount(s(),food)} available</p>${note?`<p>${note}</p>`:''}`+
          (sight.attempt?.owner===s().uid&&near?button('Continue tame','offer',food,skill<a.gate)+button('End attempt','tameEnd'):
            skill<a.gate||!near?'':
            sight.attempt?'':liveOffers?liveOffers.map(row=>button('Offer '+row.name,'fieldoffer',JSON.stringify(row.ref))).join(''):
            foods.map(k=>button('Offer '+Farm.foodInfo(k).name,'offer',k,!Farm.foodCount(s(),k))).join('')));
      } else if(view==='fieldreports'){
        const waters=host.guideWaters(entity.r);
        heading(host.region(entity.r)+' field reports',FieldJournal.hints(entity.r).map(h=>{
          const clue=host.hint(h,entity,waters);
          return clue?`<div class="field-report"><div class="creature-book-row">${guideRow(h.book,h.id,h.entry,host.guidePortrait(h.book,h.id,h.entry,true),clue)}</div>${button('Record '+h.entry.name,'fieldreport',h.id)}</div>`:'';
        }).join(''));
      } else if(view==='fishing'){
        heading(books.fishing,fieldIndex('fishing'),guideBack());
      } else if(view==='fishpage'){
        const c=FieldJournal.species('fishing',key), best=host.fishBest(key);
        heading(c.name,guideDetail('fishing',key,c,c.regions,[
          ['Rarity',Farm.rarities[c.rarity]], ...FishingCatalog.entryFacts(key).map(([label,value])=>[label==='Fishing skill'?'Required Fishing':label,value]), ['SQL Circle',circle(c.sqlCircle)], ['Personal best',best||null]
        ]),guideBack());
      } else if(view==='plants'||view==='creatures'){
        if(view==='creatures')return guideList();
        heading('Herbalist’s Atlas',fieldIndex('plants'),guideBack());
      } else if(view==='plant'||view==='creature'){
        const plant=view==='plant', c=FieldJournal.species(plant?'plants':'creatures',key), food=plant?null:Farm.foodInfo(Farm.foodKey(c));
        const cropId=key.replace(/^plant\./,'');
        const crop=plant&&crops[cropId];
        const regions=plant?c.regions:[c.region];
        const facts=[['Rarity',plant?Farm.rarities[crop?.band??c.rarity]:TamingView.rarity(c)], ['Habitat',c.habitat],
          ['SQL Circle',circle(c.circle)], [plant?'Required Foraging':'Required Animal Taming',c.gate]];
        if(plant){
          facts.push(['Uses',crop?cropUses[cropId]:c.use]);
          if(crop){
            const care=Farm.chores(crop).map(({at,kind})=>kind+(at?' at '+(at/Farm.minute)+' min':' at sowing'));
            facts.push(['Yield','Seed and '+crop.sample.toLowerCase()],['Grow time',crop.time+' min'],['Care',care.join(' · ')]);
          }
          if(c.poison)facts.push(['Harvest risk',(c.poison[0]*100)+'% chance of '+c.poison[1]+' poison damage after failure. Can be fatal.']);
        } else {
          facts.push(['Preferred food',food.name], ['Classification','Wild animal']);
          if(farm.discoveries[key])facts.push(['Household record','Tamed']);
        }
        const foodEntry=food?.crop?'<p>Look up the crop in your Field Satchel.</p>':'';
        heading(c.name,guideDetail(plant?'plants':'creatures',key,c,regions,facts,foodEntry),guideBack());
      }
    }
    const missingPage='<div class="creature-book-row field-missing">Missing page · Ask a traveler or explore the world.</div>';
    function guideDetail(book,id,entry,regions,facts,actions='') {
      const info=FieldJournal.knowledge(s(),book,id);
      // General habitat descriptions are basic facts. Hide specific waters and regional sites.
      if(info.status==='unrecorded'&&(book==='fishing'||book==='plants'&&!crops[id.replace(/^plant\./,'')]))facts=facts.filter(([label])=>label!=='Habitat');
      facts.unshift(['Knowledge',info.rank]);
      if(info.gathered)facts.push(['Gathered',info.gathered]);
      if(info.tamed)facts.push(['Tamed',info.tamed]);
      const notes=info.notes.map(n=>'<li>'+esc([n.speaker,host.region(n.region),n.date].filter(Boolean).join(' · '))+'<br>'+esc(n.clue)+'</li>').join('');
      return FieldGuideView.detail({book,page:info,
        portrait:host.guidePortrait(book,id,entry),facts,actions:actions+button('View Map','fieldmap',id),host,regions})+
        (notes?'<h3>Field notes</h3><ul>'+notes+'</ul>':'');
    }
    const currentView=()=>page.view;
    function guideRow(book,id,entry,portrait,location){
      const skill={plants:'Foraging',creatures:'Taming',fishing:'Fishing'}[book];
      const page=FieldJournal.knowledge(s(),book,id);
      if(page.status==='unrecorded'&&['plants','fishing','creatures'].includes(currentView()))location='';
      return FieldGuideView.row({book,name:entry.name,portrait,page,
        skill:Number.isFinite(entry.gate)?skill+' '+entry.gate:'',location,
        bestWeight:book==='fishing'?host.fishBest(id):undefined,esc});
    }
    function fieldIndex(book){
      const all=FieldJournal.entries(book);
      const known=all.filter(([id])=>FieldJournal.page(s(),book,id).total).length;
      return '<p>'+known+' of '+all.length+' discovered</p><label>Find a species <input type="search" data-guide-filter></label><div class="creature-book-index">'+all.map(([id,entry])=>FieldJournal.sealed(s(),book,id)?missingPage:
        `<button type="button" class="creature-book-row" aria-label="${esc(entry.name)}" data-a="farmcmd" data-token="${serial}" data-op="entry" data-key="${esc(id)}">${guideRow(book,id,entry,host.guidePortrait(book,id,entry,true),entry.habitat)}</button>`).join('')+'</div>';
    }
    const portrait=c=>host.portrait(c);
    function cropPortrait(crop){
      const image=FarmArt.render(crop.id,FarmArt.stage(crop));
      return image?`<img class="farm-portrait" alt="" src="${image.toDataURL()}">`:'';
    }
    const risk=c=>c.poison?`<p class="farm-risk">A failed harvest has a ${c.poison[0]*100}% chance to deal ${c.poison[1]} poison damage. It can kill you.</p>`:'';
    const holderKeys=(...holders)=>[...new Set(holders.flatMap(o=>Object.keys(o||{})))].filter(key=>!OutdoorEcology.bound(key));
    const distance=(a,b)=>{const [x,y]=a.split(',').map(Number),[u,v]=b.split(',').map(Number);return Math.abs(x-u)+Math.abs(y-v);};
    const plot=()=>f().parcels[page.entity.hid]?.tiles[page.key];
    function cropStatus(t,environment){
      if(!t.crop)return t.soil==='rough'?'Needs clearing':t.soil==='clear'?'Needs tilling':'Ready for seed';
      const p=t.crop,c=crops[p.id],due=Farm.chore(p);
      if(Farm.ripe(p))return c.name+' · Ready to harvest';
      if(FarmSeasonRules.conditions(p.id,t,environment).dormant)return c.name+' · Dormant';
      const rain=p.wateredBy==='rain'?' · Watered by rain':'';
      const blossom=FarmSeasonRules.preview(p.id,t,environment,c).blossom?' · In blossom':'';
      if(due&&p.elapsed>=due.at)return c.name+' · '+due.kind+' now'+rain;
      const next=due?' · '+due.kind+' at '+due.at/Farm.minute+' min':'';
      return c.name+' · '+Math.floor(p.elapsed/60000)+' of '+c.time+' growing minutes'+rain+blossom+next;
    }
    const sheetCard=()=>document.querySelector('#sheet .sheet-card');
    function restoreGuideFocus(op, key, scroll) {
      const token=serial;
      sheetCard().scrollTop=scroll;
      requestAnimationFrame(()=>{
        if(serial!==token||document.querySelector('#sheet').hidden)return;
        const entry=[...document.querySelectorAll('.farm-sheet [data-op]')]
          .find(control=>control.dataset.op===op&&control.dataset.key===key);
        entry?.focus({preventScroll:true});
        sheetCard().scrollTop=scroll;
      });
    }
    function act(d) {
      if(!page||+d.token!==serial||page.owner!==s()||page.world!==host.world()||!host.reach(page.entity))return;
      const {op,key}=d, {view,entity,key:currentKey}=page;
      const n= /^(cash|bank)(in|out)$/.test(op)?Number(document.querySelector('#farm-gold')?.value):
        view==='chest'&&d.units==='one'?1:quantity(),p=price();
      if(op==='close')return host.close();
      if(op==='workToggle'){host.toggleWork?.();return draw();}
      if(op==='chooseSeed'&&view==='plot'&&(host.tool?.('hoe')??FarmField.hasTool(s(),'hoe'))&&count(seed(key))&&crops[key]&&host.skill('farming')>=crops[key].gate){
        planting={id:key,owner:s(),world:host.world()};
        host.close();
        return toast('Tap a tilled plot to plant '+crops[key].name.toLowerCase()+'.');
      }
      if(op==='harvestBatch'&&view==='home'){
        const group=FarmField.harvestBatch(f(),s(),page,host.fieldContext?.()).groups.find(group=>group.circle===Number(key));
        if(group)return host.harvestBatch?.(group);
        return;
      }
      if(op==='chestsource'&&view==='chest'&&['bag','chest'].includes(key)){
        page.chestSource=key;page.key=undefined;return draw();
      }
      if(op==='chestpick'&&view==='chest'){
        const source=page.chestSource==='bag'?s().farmGoods:f().chests[entity.hid];
        if(holderKeys(source).includes(key)&&Farm.good(key)&&source[key]>1){page.key=key;draw();}
        return;
      }
      if(op==='tameEnd'&&view==='tame'&&host.closeEnough(entity))return open('tameEnd',entity);
      if(op==='tameInspect'&&view==='tameEnd')return open('tame',entity);
      if(op==='fieldreports'&&(!entity||entity.kind!=='farmmarket'&&entity.tradeRole!=='bookseller'))return;
      if(['home','workers','stable','fieldreports','chest'].includes(op))return open(op,entity);
      if(op==='plot')return contact('plot',entity,key);
      if(['cargo','all','releaseAsk','nameAsk'].includes(op))return open(({all:'home',releaseAsk:'release',nameAsk:'rename'})[op]||op,entity,key||'all');
      if(op==='fieldreport'&&view==='fieldreports'){
        const hint=FieldJournal.hints(entity.r).find(h=>h.id===key);
        if(!hint||!host.hint(hint,entity,host.guideWaters(entity.r)))return;
        return host.report(hint,entity,host.hint(hint,entity,host.guideWaters(entity.r)));
      }
      const title={plant:'plants',creature:'creatures',fishpage:'fishing'}[view];
      if(op==='fieldmap'&&title&&currentKey===key&&host.reading(title)){
        const scroll=sheetCard().scrollTop,origin=page;
        return host.showFieldMap(title,key,()=>{
          if(page!==origin||!host.reading(title))return;
          draw();restoreGuideFocus('fieldmap',key,scroll);
        });
      }
      if(op==='entry'&&(FieldJournal.sealed(s(),view,key)||!host.reading(view)))return;
      if(op==='entry'&&['fishing','plants'].includes(view)&&FieldJournal.species(view,key)){
        listScroll=sheetCard().scrollTop;
        return open(view==='fishing'?'fishpage':'plant',entity,key);
      }
      if(op==='guidepage'&&view==='creatures'){
        const direction=Number(key)>guidePage?'Next page':'Previous page';
        guidePage=TamingCatalog.index(animals,Number(key)).current;
        listScroll=0;
        open('creatures',entity);
        const pager=document.querySelector(`.creature-book-pages button[aria-label="${direction}"]:enabled`);
        (pager || document.querySelector('.creature-book-pages button:enabled'))?.focus();
        return;
      }
      if(op==='entry'&&view==='creatures'&&Object.hasOwn(animals,key)){
        lastCreature=key;listScroll=sheetCard().scrollTop;
        return open('creature',entity,key);
      }
      if(op==='return'){
        if(['creatures','plants','fishing'].includes(view)||title&&!FieldJournal.owned(f(),title,null,s()))return host.returnKit();
        if(view==='creature'){

          open('creatures',entity);
          restoreGuideFocus('entry',currentKey,listScroll);
          return;
        }
        if(view==='plant'||view==='fishpage'){
          const index=view==='plant'?'plants':'fishing';
          if(!FieldJournal.owned(f(),index,null,s()))return host.close();
          open(index,entity);
          restoreGuideFocus('entry',currentKey,listScroll);
        }
        return;
      }
      if(op==='fieldoffer'&&view==='tame'&&host.closeEnough(entity)){
        const food=Farm.foodKey(animals[entity.wildSpecies||entity.species]);
        const chosen=host.offerings(food).find(row=>JSON.stringify(row.ref)===key);
        if(chosen)return host.query('offer',page,food,undefined,chosen.ref);
        return toast('That offering is no longer available.');
      }
      if(['harvest','job','offer'].includes(op))return host.query(op,page,key);
      if(op==='estimate'&&Farm.good(key))return toast(`At ${p} gold, about ${Farm.demand(entity.r,key,p).toFixed(2)} units per paid day.`);
      const newName=document.querySelector('#farm-name')?.value.trim();
      const result=host.commit(()=>mutate(op,key,n,p,newName));
      if(result===true){
        if(op==='release'||op==='name')return open('stable',entity);
        if(op==='ride'||op==='endTame')return host.close();
        if(view==='chest')page.key=undefined;
        draw();
      }
      else if(typeof result==='string')toast(result);
    }
    const marketFailure = 'That action is unavailable. Check the balance, quantity and requirements.';
    const marketReach = entity => entity?.kind==='farmmarket' && host.reach(entity);
    function buyerOptions(entity,key) {
      const base = key==='crop:oats'&&entity.r===1 ? 2 : Math.max(1,Farm.reference(entity.r,key)*0.7);
      const group=Farm.marketGroup(key), calendar=host.commerceCalendar();
      const price=RegionalMarkets.price(base,group,calendar);
      const demand=Farm.demand(entity.r,key,price,calendar);
      return {buyer:'produce:'+entity.r,product:key,time:f().time,budget:RegionalMarkets.directProduceBudget,
        max:RegionalMarkets.produceLimit(key,group,demand),base,group,calendar};
    }
    function marketSnapshot(entity) {
      if(!marketReach(entity))return null;
      const farm=f(), day=Farm.currentDay(farm);
      const allowance = Math.max(0,5-(farm.baker.day===day?farm.baker.sold:0));
      const buyer = host.buyerSnapshot && typeof RegionalMarkets!=='undefined' ?
        {offers:holderKeys(s().farmGoods).filter(key=>Farm.good(key)&&!OutdoorEcology.bound(key)&&
          (!OutdoorEcology.item(key)||OutdoorEcology.item(key).use==='Trade')).map(key=>{
          const quote=RegionalMarkets.quote(host.buyerSnapshot(),buyerOptions(entity,key));
          const max=key==='crop:oats'?Math.min(allowance,quote.max):quote.max;
          return {...quote,id:key==='crop:oats'?'oats':key,label:name(key),icon:bagIcon(key),
            count:count(key),max:Math.min(max,count(key))};
        }),gold:RegionalMarkets.balance(host.buyerSnapshot(),'produce:'+entity.r,farm.time,RegionalMarkets.directProduceBudget).gold} : null;
      return {buyer,balance:farm.gold,day,oats:count(sample('oats')),seeds:count(seed('oats')),
        allowance:Math.max(0,5-(farm.baker.day===day?farm.baker.sold:0)),
        farmSpace:Math.max(0,host.bagLimit-Farm.size(s().farmGoods||{}))};
    }
    function applyMarketTrade(entity,order,direction) {
      const snapshot=marketSnapshot(entity), line=order.lines[0];
      if(snapshot?.buyer&&direction==='sell'){
        if(order.balance!==snapshot.balance+order.total||order.total>snapshot.buyer.gold)return marketFailure;
        const saved=f(), bag=s().farmGoods ||= {};
        for(const item of order.lines){
          const reviewed=snapshot.buyer.offers.find(row=>row.id===item.id);
          if(!reviewed||reviewed.price!==item.price||item.quantity>reviewed.max||
            !RegionalMarkets.charge(host.buyerState(),buyerOptions(entity,reviewed.product),item.quantity,reviewed)||
            !Farm.change(bag,reviewed.product,-item.quantity))return marketFailure;
          if(reviewed.product==='crop:oats'){
            if(saved.baker.day!==snapshot.day)saved.baker={day:snapshot.day,sold:0};
            saved.baker.sold+=item.quantity;
          }
        }
        saved.gold=order.balance;
        return true;
      }
      if(!snapshot||order.lines.length!==1||!line||!Number.isSafeInteger(line.quantity)||line.quantity<1)return marketFailure;
      const buying=direction==='buy', price=buying?3:2, n=line.quantity;
      if(direction!=='buy'&&direction!=='sell'||line.id!==(buying?'oat-seed':'oats')||
        line.price!==price||order.total!==n*price||order.balance!==snapshot.balance+(buying?-1:1)*order.total||
        !Number.isSafeInteger(order.balance)||order.balance<0||
        n>(buying?snapshot.farmSpace:Math.min(snapshot.oats,snapshot.allowance)))return marketFailure;
      const farm=f(),bag=s().farmGoods ||= {};
      if(!Farm.change(bag,buying?seed('oats'):sample('oats'),buying?n:-n))return marketFailure;
      if(!buying){
        if(farm.baker.day!==snapshot.day)farm.baker={day:snapshot.day,sold:0};
        farm.baker.sold+=n;
      }
      farm.gold=order.balance;
      return true;
    }
    function standSnapshot(entity) {
      if(!marketReach(entity))return null;
      const farm=f(), stand=farm.stands[entity.r], day=Farm.currentDay(farm);
      const paid=Boolean(stand&&stand.paid>farm.time), budget=80-(stand?.day===day?stand.spent:0);
      const calendar=host.environment?.(entity)?.calendar;
      return {paid,renew:stand?.renew??false,rent:stand?.rent??0,seconds:paid?Math.ceil((stand.paid-farm.time)/1000):0,budget,
        listings:holderKeys(s().farmGoods,stand?.listings).filter(Farm.good).map(key=>{
          const entry=stand?.listings[key], ask=entry?.price??0;
          const tradeable=!OutdoorEcology.item(key)||OutdoorEcology.item(key).use==='Trade';
          return {key,label:name(key),icon:bagIcon(key),held:count(key),stock:entry?.stock??0,
            sold:entry?.sold??0,gross:entry?.gross??0,ask,tradeable,
            reference:Farm.reference(entity.r,key,host.environment?.(entity)?.calendar),
            forecast:ask?Farm.demand(entity.r,key,ask,host.environment?.(entity)?.calendar):null};
        })};
    }
    function applyStand(entity,op,{key,units:n,ask:price}={}) {
      const fail=marketFailure;
      if(!marketReach(entity)||!['rent','renew','stock','price','withdraw','estimate'].includes(op))return fail;
      if(op==='estimate'){
        return Farm.good(key)&&!OutdoorEcology.bound(key)&&Number.isSafeInteger(price)&&price>=1 ?
          {forecast:Farm.demand(entity.r,key,price,host.environment?.(entity)?.calendar)} : fail;
      }
      const farm=f(), bag=s().farmGoods ||= {};
      const stand=farm.stands[entity.r] ||= Farm.stand();
      if(op==='rent')return Farm.rent(farm,stand)||fail;
      if(op==='renew'&&stand.paid>farm.time){stand.renew=!stand.renew;return true;}
      if(!Farm.good(key)||OutdoorEcology.bound(key))return fail;
      const listing=stand.listings[key] ||= Farm.shelf();
      const validAsk=Number.isSafeInteger(price)&&price>=1;
      if(op==='price'&&validAsk){listing.price=price;return true;}
      if(op==='stock'&&(!OutdoorEcology.item(key)||OutdoorEcology.item(key).use==='Trade')&&stand.paid>farm.time&&(listing.price||validAsk)&&Number.isSafeInteger(n)&&n>0&&Farm.change(bag,key,-n)){
        listing.stock+=n;if(!listing.price)listing.price=price;return true;
      }
      if(op==='withdraw'&&Number.isSafeInteger(n)&&n>0&&listing.stock>=n&&Farm.size(bag)+n<=host.bagLimit){
        Farm.change(bag,key,n);listing.stock-=n;
        if(!listing.stock)listing.progress=0;
        return true;
      }
      return fail;
    }
    const walletOperations=['cashin','cashout','bankin','bankout'];
    function moveWallet(op,n) {
      const farm=f(),actor=s(),fail=marketFailure;
      if(walletOperations.includes(op)){
        const holder=op.startsWith('bank')?actor.bank:actor, dep=op.endsWith('in');
        if(!Number.isSafeInteger(n)||n<1||(dep?holder.gold:farm.gold)<n)return fail;
        const delta=dep?n:-n;
        if(!Number.isSafeInteger(farm.gold+delta)||!Number.isSafeInteger(holder.gold-delta))return fail;
        farm.gold+=delta;holder.gold-=delta;return true;
      }
      return fail;
    }
    function applyMarketWallet(entity,op,amount) {
      return marketReach(entity)?moveWallet(op,amount):marketFailure;
    }
    const leaseId=(entity,actor)=>'lease:'+entity.r+':'+actor.uid;
    function registeredFrame(entity, view, params = {}) {
      if (!entity || !host.reach(entity)) return null;
      const rental=entity.kind==='farmnursery'&&(view==='plot'&&params.key==='0,0'||view==='animal');
      const estate = rental?leaseId(entity,s()):entity.homeId || entity.hid;
      const farmViews = ['home', 'plot', 'funds', 'workers', 'chest', 'stable', 'animal', 'cargo'];
      if (farmViews.includes(view) && !rental && host.estate?.(entity)?.id !== estate) return null;
      if (view === 'practice' && !['farmnursery', 'farmmarket'].includes(entity.kind)) return null;
      if (view === 'deliveries' && entity.kind!=='farmmarket')return null;
      if (view === 'tame' && entity.kind !== 'farmwild' &&
          !(entity.kind==='mon' && entity.wildSpecies && FarmField.tameState(f(),s(),{entity}))) return null;
      return { view, entity: { ...entity, hid: estate, cell: view==='plot' ? params.key ?? entity.cell : entity.cell }, liveEntity: entity,
        key: params.key ?? entity.cell, ...(rental?{parcelId:estate}:{}), params, owner: s(), world: host.world(),
        chestSource: params.source === 'chest' ? 'chest' : 'bag' };
    }

    const liveBinding = (id, label, op, key, values = {}) => ({
      id, label, icon: values.icon, reason: values.reason, confirm: values.confirm,
      command: { op, key, kind: values.kind ?? 'mutation', form: values.form }
    });
    const farmLink = (id, label, view, params = {}) => ({ id, label, destination: { view, params } });
    // The registered plot and animal pages use bindings, not the legacy sheet.
    // Rebuild every offer from its live food reference on display and dispatch.
    function fieldChoices(frame, actions) {
      const rates = new Map();
      for (const item of actions) {
        if (item.reason || !item.command) continue;
        const { op, key, kind, form } = item.command;
        if (op!=='harvest' && op!=='offer') continue;
        const state = host.workState(op,frame,key,kind==='offering' ? JSON.parse(form) : undefined);
        if (state) rates.set(item,state);
      }
      if (!rates.size) return {actions};
      const armed=host.workArmed(), available=[...rates.values()].some(rate=>rate.bonus);
      const info=available ? host.workNotice() : rates.values().next().value.locked;
      const toggle=liveBinding('work-boost',armed?'Cancel Optional SQL':'Optional SQL','workToggle',armed,
        {reason:available||armed ? undefined : info});
      const rows=[{...toggle,note:available?info:undefined,selected:armed}];
      if (armed) for (const [item,rate] of rates) {
        if (rate.bonus) rows.push({...item,sqlBonus:rate.bonus,
          accessibleLabel:item.label+' · Work bonus +'+rate.bonus+'% '+rate.effect});
      }
      return {rows,actions:actions.filter(item=>!armed||!rates.get(item)?.bonus)};
    }
    function registeredFarm(entity, view, params) {
      const frame = registeredFrame(entity, view, params);
      if (!frame) return null;
      const farm = f(), actor = s(), bag = actor.farmGoods ?? {};
      const { key, entity: target, chestSource } = frame;
      const parcel = farm.parcels[target.hid];
      const actions = [], rows = [];
      const environment=host.environment?.(target);
      const balance = { label: 'Household', amount: farm.gold };
      if (view === 'home') {
        const batch = FarmField.harvestBatch(farm, actor, frame, host.fieldContext?.());
        actions.push(liveBinding('till-ground', 'Till ground', 'estateplot', target.hid, { kind: 'placement' }));
        for (const group of batch?.groups ?? []) actions.push(liveBinding('harvest-' + group.circle,
          'Harvest Circle ' + group.circle + ' crops', 'harvestBatch', String(group.circle), { kind: 'batch' }));
        rows.push(...Object.entries(parcel?.tiles ?? {}).map(([cell, tile]) =>
          ({ ...farmLink(cell, 'Plot ' + cell, 'plot', { key: cell }), note: cropStatus(tile) })));
        actions.push(farmLink('funds', 'Household funds', 'funds'), farmLink('chest', 'Farm chest', 'chest'),
          farmLink('workers', 'Farmhands', 'workers'),
          farmLink('stable', 'Farm stable', 'stable'));
        return { title: 'Household farm', balance, rows, actions,
          note: batch?.excluded ? batch.excluded + ' ready plots need more skill or bag room.' : undefined };
      }
      if (view === 'plot') {
        const tile = parcel?.tiles[key];
        if (!tile || entity.tileId && entity.tileId !== tile.id) return null;
        const rental=entity.kind==='farmnursery';
        if(rental&&parcel.leaseUntil<=farm.time) return {title:'Nursery plot',note:'Renew to tend your crop.',
          actions:[liveBinding('rent-bed','Rent covered bed · 5 gold','rent-bed')]};
        if(!rental&&!tile.greenhouse&&host.skill('farming')>=45)
          actions.push(liveBinding('greenhouse','Cover plot · 160 gold','greenhouse',undefined,{confirm:true}));
        const crop = tile.crop, species = crop && crops[crop.id], due = crop && Farm.chore(crop);
        const details=[cropStatus(tile,environment)];
        if(rental)details.push('Lease · '+Math.ceil((parcel.leaseUntil-farm.time)/Farm.minute)+' productive minutes remaining');
        if (crop && Farm.ripe(crop)) actions.push(liveBinding('harvest', 'Harvest', 'harvest', undefined,
          { kind: 'query', reason: host.skill(environment?.calendar?'farming':'harvesting') < species.gate ?
            'Requires '+(environment?.calendar?'Farming ':'Foraging ')+species.gate : null }));
        else if(crop&&FarmSeasonRules.conditions(crop.id,tile,environment).dormant){
          actions.push(liveBinding('lift-dormant','Lift dormant '+species.name+' for one seed','lift-dormant',undefined,{confirm:true}));
        } else if (due && crop.elapsed >= due.at) {
          actions.push(liveBinding('tend', due.kind, 'tend'));
          if (host.skill('farming') >= 30) actions.push(liveBinding('row', 'Tend adjoining plots', 'row'));
        } else if (!crop && tile.soil !== 'tilled') {
          const op = tile.soil === 'rough' ? 'clear' : 'till';
          actions.push(liveBinding(op, op === 'clear' ? 'Clear plot' : 'Till', op));
        } else if (!crop) {
          const hoe = !rental&&(host.tool?.('hoe') ?? FarmField.hasTool(actor, 'hoe'));
          for (const [id, seedCrop] of Object.entries(crops).filter(([id]) => bag[seed(id)] > 0)) {
            const forecast=FarmSeasonRules.preview(id,tile,environment,seedCrop);
            const price=rental?'':' · 1 gold';
            const yieldNote=environment?.calendar?' · '+forecast.samples+' samples at full grade':'';
            if(environment?.calendar)details.push(seedCrop.name+yieldNote+' · '+forecast.minutes+
              ' growing minutes · Starts with water · 1 seed on success, '+forecast.seedRecovery+'% chance of a second on a full result');
            actions.push(liveBinding(id, (hoe ? 'Select ' : 'Sow ') + seedCrop.name + price,
              hoe ? 'chooseSeed' : 'sow', id, { reason: host.skill('farming') < seedCrop.gate ?
                'Requires Farming ' + seedCrop.gate : !forecast.canSow?
                  forecast.frost?'Frost risk':'Wait for suitable local growing conditions':null }));
          }
        }
        if (host.skill('farming') >= 60) for (const cell of Object.keys(parcel.tiles).filter(cell => distance(cell, key) === 1)) {
          actions.push(liveBinding('furrow-' + cell, 'Irrigate with ' + cell + ' · 40 gold', 'furrow', cell));
        }
        return { title: tile.greenhouse?'Greenhouse plot '+key:'Plot '+key, details:details.join('\n'), balance:rental?{label:'Purse',amount:actor.gold}:balance, ...fieldChoices(frame, actions),
          note: species?.poison ? 'Failed harvest has a ' + species.poison[0] * 100 + '% chance of ' +
            species.poison[1] + ' poison damage. It can be fatal.' : undefined };
      }
      if(view==='deliveries'){
        for(const lot of FarmCareerRules.cropLots(farm,actor.uid)){
          const offer=FarmCareerRules.cropOffer(farm,actor,entity.r,lot.life,environment?.calendar,crops,Farm.reference);
          if(!offer)continue;
          const label='Deliver '+lot.quantity+' '+crops[lot.crop].sample.toLowerCase()+
            (lot.quantity===1?'':'s')+' · '+offer.price+' gold';
          const reason=offer.available?null:(actor.farmGoods?.[offer.product]||0)<lot.quantity?
            'Bring the full lot.':'The buyer’s budget is spent for this interval.';
          rows.push({...liveBinding('deliver-'+lot.life,label,'deliver-crop',
            JSON.stringify({life:lot.life,price:offer.price,period:offer.period}),{reason,confirm:true}),
            group:'Recent local harvests'});
        }
        return {title:'Crop deliveries',balance,rows,
          note:rows.length?'Buyer budget · '+FarmCareerRules.remaining(farm)+' gold left this work interval.':
            'Bring a recent local harvest from a tended plot. The buyer takes the full lot.'};
      }
      if (view === 'funds') {
        const labels = { cashin:'Deposit cash', bankin:'Deposit from bank', cashout:'Withdraw to bag', bankout:'Withdraw to bank' };
        for (const [op,label] of Object.entries(labels)) actions.push(liveBinding(op,label,op,undefined,
          { kind:'form', form:'quantity', icon:'coin' }));
        return { title:'Household funds', balance, note:'Purse '+actor.gold+' gold · Bank '+(actor.bank?.gold??0)+' gold', actions };
      }
      if (view === 'workers') {
        actions.push(liveBinding('hire', 'Hire · 12 gold', 'hire', undefined,
          { reason: farm.gold < 12 ? 'Need 12 household gold.' : null }));
        for (const [id, worker] of Object.entries(farm.workers)) {
          const group = 'Farmhand ' + id;
          if (worker.paid <= farm.time) rows.push({ ...liveBinding(id + '-pay', 'Pay new shift · 12 gold', 'pay', id), group });
          rows.push({...liveBinding(id+'-renew',worker.renew===false?'Resume renewals':'Pause renewals','renew-worker',id),
            group,note:worker.renew===false?'Assigned plots are kept.':'The current paid shift continues.'});
          rows.push({ ...liveBinding(id + '-dismiss', 'Dismiss', 'dismiss', id, { confirm: true }), group });
          for (const [cell, tile] of Object.entries(parcel?.tiles ?? {})) rows.push({
            ...liveBinding(id + '-' + cell, (worker.tiles.includes(tile.id) ? 'Unassign ' : 'Assign ') + cell,
              'assign', JSON.stringify([id, tile.id])), group
          });
        }
        return { title: 'Farmhands', balance, note: 'Each farmhand tends two assigned plots.', rows, actions };
      }
      if (view === 'chest' || view === 'cargo') {
        const animal = view === 'cargo' ? farm.stable.animals[key] : null;
        if (view === 'cargo' && !animal) return null;
        const store = chestSource === 'bag', other = animal ? animal.cargo : farm.chests[target.hid];
        const origin = store ? bag : other;
        const op = animal ? (store ? 'load' : 'unload') : (store ? 'store' : 'take');
        for (const k of holderKeys(origin).filter(k => Farm.good(k) && origin[k] > 0)) rows.push({
          ...liveBinding(k, name(k), op, k, { icon: bagIcon(k), form: 'quantity', kind: 'form' }),
          count: origin[k]
        });
        actions.push(farmLink('source', store ? (animal ? 'View cargo' : 'View chest') : 'View bag', view,
          { key, source: store ? 'chest' : 'bag' }));
        return { title: animal ? animal.name + ' cargo' : 'Farm chest', subtitle: store ? 'Bag' : 'Stored goods', rows, actions };
      }
      if (view === 'stable') {
        for (const [id, animal] of Object.entries(farm.stable.animals)) {
          if (animal.foster&&animal.foster!==actor.uid||entity.stallId&&entity.stallId!==animal.stall) continue;
          rows.push({ ...farmLink(id, animal.name, 'animal', { key: id }), note: animals[animal.species].name });
        }
        if (!entity.stallId) actions.push(liveBinding('place-stall', 'Place stall · 400 gold', 'estatestall',
          target.hid, { kind: 'placement' }));
        return { title: 'Farm stable', balance, summary: Farm.occupied(farm) + ' / ' + farm.stable.capacity + ' stalls in use',
          rows, actions };
      }
      if (view === 'animal') {
        const animal = farm.stable.animals[key], species = animal && animals[animal.species];
        if (!species||animal.foster&&animal.foster!==actor.uid||entity.kind==='farmnursery'&&!animal.foster) return null;
        if (!animal.foster&&(species.speed||animal.rider)) actions.push(liveBinding('ride', animal.rider ? 'Return to stall' : 'Ride', 'ride', key));
        const sale=FarmCareerRules.quote(farm,environment?.region??target.r,animal,environment?.calendar,species);
        if(sale)actions.push(liveBinding('place-animal','Place with buyer · '+sale+' gold','place-animal',JSON.stringify([key,sale,FarmCareerRules.period(farm)]),{confirm:true}));
        if(!animal.rider&&(animal.training||0)<3)
          actions.push(liveBinding('train-animal','Train with '+Farm.foodInfo(Farm.foodKey(species)).name,'train-animal',key,
            {reason:FarmCareerRules.canTrain(farm,actor,animal)?null:'Let the animal settle before training again.'}));
        if (species.cargo) actions.push(farmLink('cargo', 'Cargo', 'cargo', { key }));
        actions.push(liveBinding('name', 'Name', 'name', key, { kind: 'form', form: 'name' }),
          liveBinding('release', 'Release ' + animal.name, 'release', key, { confirm: true }));
        if (!animal.rider) for (const stall of Farm.freeStalls(farm)) {
          actions.push(liveBinding(stall, 'Move to ' + stall.replace('-', ' '), 'restall', key + ':' + stall));
        }
        const training=animal.earned?' · Training '+(animal.training||0)+'/3. Two lessons qualify for a local placement premium.':'';
        return { title: animal.name, note: species.name+training, icon: species.sprite === 's4' ? 'farm-mount-' + animal.species : undefined, actions };
      }
      if (view === 'practice') {
        if (frame.params.teaching && host.teachingRows) {
          const lesson = host.teachingRows(entity);
          if (!lesson) return null;
          for (const row of lesson.rows) rows.push(row.empty?
            {...liveBinding('sow','Row '+row.row+' · Plant oats','teaching-sow',row.row,{kind:'sow'}),note:row.note}:
            { ...liveBinding(String(row.row), 'Row ' + row.row + ' · Oats',
            'teaching-water', row.row, { kind: 'teaching', reason: lesson.done ? (row.damp ? 'Watered' : 'Lesson complete') : null }), note: row.note });
          actions.push(farmLink('practice', 'Other nursery jobs', 'practice'));
          return { title: 'Teaching bed care sheet', note: lesson.note, rows, actions };
        }
        if(entity.kind==='farmnursery'){
          const feed=new Set(Object.values(animals).filter(animal=>animal.region===target.r).map(Farm.foodKey));
          const lease=farm.parcels[leaseId(entity,actor)];
          const foster=Object.entries(farm.stable.animals).find(([,animal])=>animal.foster===actor.uid);
          const fosterLease=farm.rural?.foster?.[actor.uid];
          if(foster&&fosterLease?.region===entity.r)rows.push({...farmLink('foster-animal',foster[1].name,'animal',{key:foster[0]}),group:'Foster stall'});
          else if(fosterLease?.until<=farm.time||!fosterLease)actions.push(liveBinding('rent-foster','Rent foster stall · 12 gold','rent-foster'));
          actions.push(lease?farmLink('nursery-bed','Nursery plot','plot',{key:'0,0'}):
            liveBinding('rent-bed','Rent covered bed · 5 gold','rent-bed'));
          const careerActive=host.careerActive?.();
          for(const [id,label] of [['farming','Farm employment'],['taming','Stable employment']]){
            const work=FarmCareerRules.work(farm,actor,target.r,id,environment?.calendar,careerActive);
            const reason=work?null:FarmCareerRules.workReason(farm,actor,target.r,id,careerActive)||'Work unavailable';
            rows.push({...liveBinding('employment-'+id,work?.label||label,'rural-work',id,
              {kind:'query',reason}),group:label,note:work?'Supplied materials · '+work.wage+' gold at completion · Wild finds earn sample value only':null});
          }
          const active=FarmCareerRules.activeWork(farm,actor.uid);
          if(active)actions.push(liveBinding('cancel-nursery-job','Cancel nursery job','cancel-rural-work',
            JSON.stringify([active.skill,active.record.id]),{confirm:true}));
          for(const key of feed)rows.push({...liveBinding('feed-'+key,
            'Buy '+Farm.foodInfo(key).name+' · '+FarmCareerRules.feedOffer(key,crops)+' gold','nursery-feed',key),group:'Animal feed'});
          for(const [id,crop] of Object.entries(crops)){
            const quote=Farm.replacementSeed(farm,actor,target.r,id,host.skill('farming'));
            if(!quote)continue;
            const reason=quote.reason||(Farm.size(bag)>=host.bagLimit?'Make room in your Field Satchel.':null);
            rows.push({...liveBinding('nursery-seed-'+id,'Buy '+crop.name+' seed · '+quote.price+' household gold',
              'nursery-seed',id,{reason,confirm:true}),group:'Replacement seed',
              note:'One per household workday · Household gold '+farm.gold});
          }
        }
        for (const [id, label] of Object.entries(skills)) {
          Farm.bands.forEach((gate, i) => rows.push({ ...liveBinding(id + '-' + i, 'Circle ' + (i + 1),
            'job', id + ':' + i, { kind: 'query', reason: host.skill(id) < gate ? 'Requires ' + label + ' ' + gate : null }),
            group: label }));
        }
        return { title: 'Nursery practice', note: 'Free practice supplies materials. Two jobs per profession each workday. Employment pays after the final stage.', rows, actions };
      }
      if (view === 'tame') {
        const species = animals[entity.wildSpecies||entity.species], sight = farm.sightings[FarmField.sightingKey(entity)];
        if (!species || !sight || sight.life !== entity.life) return null;
        const food = Farm.foodKey(species), skill = host.skill('taming'), near = host.closeEnough(entity);
        let note = '';
        if (skill < species.gate) note = 'Requires Taming ' + species.gate + '. Your Taming is ' + skill.toFixed(1) + '.';
        else if (!near) note = 'Move closer.';
        else if (sight.attempt?.owner === actor.uid) actions.push(
          liveBinding('continue', 'Continue tame', 'offer', food, { kind: 'query' }),
          liveBinding('end', 'End attempt', 'endTame', undefined, { confirm: true }));
        else if (sight.attempt) note = 'Another household member is taming this animal.';
        else if (!Farm.stallFree(farm)&&!FarmCareerRules.fosterFree(farm,actor,entity.r)) note = 'Add or free a stall before taming.';
        else {
          const available = host.offerings?.(food);
          if (available) available.forEach(row => actions.push(liveBinding(JSON.stringify(row.ref),
            'Offer ' + row.name, 'offer', food, { kind: 'offering', form: JSON.stringify(row.ref) })));
          else for (const k of offerings(actor, food)) actions.push(liveBinding(k, 'Offer ' + Farm.foodInfo(k).name,
            'offer', k, { kind: 'query', reason: Farm.foodCount(actor, k) ? null : 'No food available.' }));
        }
        return { title: species.name, summary: ['SQL Circle ' + species.circle, entity.young?'Young':null,
          entity.winterCoat?'Winter coat':null].filter(Boolean).join(' · '), note,
          icon: species.sprite === 's4' ? 'farm-mount-' + entity.species : undefined, ...fieldChoices(frame, actions) };
      }
      if (view === 'lesson') {
        const lesson = host.lesson?.(entity, key);
        return lesson && { title: lesson.title, note: lesson.note, details: lesson.details, icon: lesson.icon,
          actions: lesson.options.map(option => liveBinding(option.id, option.label, option.id, key, { kind: 'lesson' })) };
      }
      if (view === 'guide') {
        const book = frame.params.book;
        if (!book) return { title: 'Field guide', actions: Object.keys(books).filter(id => FieldJournal.owned(farm, id,null,actor))
          .map(id => farmLink(id, books[id], 'guide', { book: id })) };
        if (!FieldJournal.owned(farm, book,null,actor) || !(host.reading?.(book) ?? true)) return null;
        if (!key) return { title: books[book], rows: FieldJournal.entries(book).map(([id, species]) => ({
          ...farmLink(id, species.name, 'guide', { book, key: id }),
          reason: FieldJournal.sealed(actor, book, id) ? 'This entry is sealed.' : null
        })) };
        const entry = FieldJournal.species(book, key);
        if (!entry || FieldJournal.sealed(actor, book, key)) return null;
        const actions = [liveBinding('fieldmap', 'Show on map', 'fieldmap', key, { kind: 'map' })];
        return { title: entry.name, actions, details: [entry.habitat, Number.isFinite(entry.gate) ?
          'Required skill ' + entry.gate : null, Number.isFinite(entry.circle ?? entry.sqlCircle) ?
          'SQL Circle ' + (entry.circle ?? entry.sqlCircle) : null].filter(Boolean).join(' · ') };
      }
      if (view === 'reports') {
        const waters = host.guideWaters(entity.r);
        for (const hint of FieldJournal.hints(entity.r)) {
          const clue = host.hint(hint, entity, waters);
          if (clue) rows.push({ ...liveBinding(hint.id, 'Record ' + hint.entry.name, 'fieldreport', hint.id,
            { kind: 'report', form: clue }), note: clue });
        }
        return { title: host.region(entity.r) + ' field reports', rows };
      }
      return null;
    }

    function registeredCommand(entity, view, params, command, value) {
      const source = registeredFarm(entity, view, params);
      const matches = binding => !binding.reason && JSON.stringify(binding.command) === JSON.stringify(command);
      if (!source || ![...(source.actions ?? []), ...(source.rows ?? [])].some(matches)) {
        return 'This farm action is no longer available.';
      }
      const frame = registeredFrame(entity, view, params);
      if (command.op === 'workToggle') {
        if (host.workArmed()!==command.key || host.toggleWork()===command.key)
          return 'Optional SQL is unavailable. Check the current action.';
        return true;
      }
      if (command.op === 'chooseSeed') {
        planting={id:command.key,owner:frame.owner,world:frame.world};
        return { command: { ...command, kind: 'seed-ready' }, frame,
          message: 'Tap a tilled plot to plant ' + crops[command.key].name.toLowerCase() + '.' };
      }
      if (command.kind !== 'mutation' && command.kind !== 'form') {
        return { command, frame: { ...frame, entity } };
      }
      const { op, key, form } = command;
      const count = form === 'quantity' ? value : 1;
      if (form === 'quantity' && (!Number.isSafeInteger(count) || count < 1)) return 'Choose a valid quantity.';
      if (form === 'name' && (typeof value !== 'string' || !value.trim() || value.trim().length > 32)) return 'Choose a valid name.';
      const result = host.commit(() => {
        if (s() !== frame.owner || host.world() !== frame.world || !host.reach(entity)) return 'The active farm changed.';
        const latest = registeredFarm(entity, view, params);
        if (!latest || ![...(latest.actions ?? []), ...(latest.rows ?? [])].some(matches)) return 'The farm action changed.';
        return mutate(op, key, count, undefined, typeof value === 'string' ? value.trim() : undefined, frame);
      });
      return result;
    }
    function mutate(op,key,n,price,newName,frame=page) {
      const farm=f(),actor=s(),bag=actor.farmGoods ||= {},{view,entity}=frame;
      if(view==='practice'&&entity.kind==='farmnursery'&&op==='cancel-rural-work'){
        const [skill,id]=JSON.parse(key);
        return FarmCareerRules.cancel(farm,actor.uid,skill,id);
      }
      if(view==='deliveries'&&op==='deliver-crop')return FarmCareerRules.deliverCrop(farm,actor,entity.r,
        JSON.parse(key),host.environment?.(entity)?.calendar,crops,Farm.reference,Farm.change);
      if(op==='nursery-feed'&&entity.kind==='farmnursery'){
        if(key.startsWith('crop:')&&Farm.size(bag)>=host.bagLimit)return 'Make room in your Field Satchel.';
        return FarmCareerRules.buyFeed(actor,key,Farm.foodCount,Farm.change,crops)||'Check your purse and feed stock.';
      }
      if(op==='rent-foster'&&entity.kind==='farmnursery')
        return FarmCareerRules.rentFoster(farm,actor,entity.r,4*Farm.day)||'Check your gold and existing foster stall.';
      if(op==='rent-bed'&&entity.kind==='farmnursery'){
        const id=leaseId(entity,actor), lease=farm.parcels[id];
        if(lease?.leaseUntil>farm.time||actor.gold<5)return 'Rent is 5 carried gold.';
        actor.gold-=5;
        const bed=lease||{tiles:{'0,0':{id:Farm.tileId(id,'0,0'),soil:'tilled',crop:null}},furrows:[]};
        bed.tiles['0,0'].greenhouse=true;
        bed.leaseUntil=farm.time+4*Farm.day;
        farm.parcels[id]=bed;
        return true;
      }
      if(op==='nursery-seed'&&entity.kind==='farmnursery'){
        const quote=Farm.replacementSeed(farm,actor,entity.r,key,host.skill('farming'));
        if(!quote||quote.reason||Farm.size(bag)>=host.bagLimit||!Farm.change(bag,seed(key),1))
          return 'Check the replacement requirements and Field Satchel.';
        farm.gold-=quote.price;
        (farm.seedOrders ||= {})[key]=Farm.currentDay(farm);
        return true;
      }
      const fail='That action is unavailable. Check the balance, quantity and requirements.';
      const spend=amount=>{if(farm.gold<amount)return false;farm.gold-=amount;return true;};
      if(walletOperations.includes(op))return moveWallet(op,n);
      if(view==='plot'){
        const parcel=farm.parcels[entity.hid], t=parcel?.tiles[frame.key];
        if(op==='clear'&&!t.crop&&t.soil==='rough'){t.soil='clear';return true;}
        if(op==='till'&&!t.crop&&t.soil==='clear'){t.soil='tilled';return true;}
        if(op==='sow')return Farm.sow(farm,t,bag,key,host.skill('farming'),host.environment?.(entity))||fail;
        if(op==='lift-dormant')return Farm.liftDormant(t,bag,host.environment?.(entity),host.bagLimit)||fail;
        if(op==='greenhouse'&&!t.greenhouse&&host.skill('farming')>=45&&spend(160)){t.greenhouse=true;return true;}
        if(op==='tend'&&t.crop)return Farm.tend(t.crop,actor.uid)||fail;
        if(op==='row'&&host.skill('farming')>=30){
          const group=Object.entries(parcel.tiles).filter(([cell,t])=>distance(cell,frame.key)<=1&&t.crop&&t.crop.elapsed>=(Farm.chore(t.crop)?.at??Infinity)).slice(0,4);
          for(const [,tile] of group)Farm.tend(tile.crop,actor.uid);
          return group.length>0||fail;
        }
        if(op==='furrow'&&host.skill('farming')>=60&&parcel.tiles[key]&&distance(key,frame.key)===1){
          const other=parcel.tiles[key].id;
          if(parcel.furrows.some(pair=>pair.includes(t.id)||pair.includes(other))||!spend(40))return fail;
          parcel.furrows.push([t.id,other]);return true;
        }
      }
      if(view==='workers'){
        if(op==='hire')return Farm.hire(farm)||fail;
        const [id,tile]=op==='assign'?JSON.parse(key):[key,null],worker=farm.workers[id];
        if(!worker)return fail;
        if(op==='assign')return Farm.assign(farm,id,tile)||'A plot can have one worker. Each worker can tend two plots.';
        if(op==='dismiss'){delete farm.workers[id];return true;}
        if(op==='renew-worker'){
          if(worker.renew===false&&worker.paid<=farm.time){
            if(!spend(12))return fail;
            worker.paid=farm.time+Farm.day;
          }
          worker.renew=worker.renew===false;
          return true;
        }
        if(op==='pay'&&worker.paid<=farm.time&&spend(12)){worker.paid=farm.time+Farm.day;return true;}
      }
      if(view==='chest'){
        const chest=farm.chests[entity.hid] ||= {};
        if(!Farm.good(key)||OutdoorEcology.bound(key)||(frame.chestSource==='bag'?op!=='store':op!=='take'))return fail;
        return (op==='store'?Farm.transfer(bag,chest,key,n):op==='take'&&Farm.transfer(chest,bag,key,n,host.bagLimit))||fail;
      }
      if(['stable','animal'].includes(view)&&op==='restall'){
        const [id,stall]=key.split(':');
        const moving=farm.stable.animals[id];
        if(moving&&!moving.rider&&Farm.freeStalls(farm).includes(stall)){
          moving.stall=stall;delete moving.foster;return true;
        }
        return 'Choose an empty stall for an animal that is at home.';
      }
      if(view==='animal'&&op==='place-animal') {
        const [id,price,period]=JSON.parse(key), entry=farm.stable.animals[id];
        return FarmCareerRules.place(farm,host.environment?.(entity)?.region??entity.r,id,price,host.environment?.(entity)?.calendar,animals[entry?.species],Farm.day,period)||fail;
      }
      const animal=farm.stable.animals[view==='cargo'?frame.key:key];
      if(animal&&view==='animal'&&op==='train-animal'&&!animal.rider&&(animal.training||0)<3){
        const food=Farm.foodKey(animals[animal.species]);
        return FarmCareerRules.train(farm,actor,animal,()=>Farm.spendFood(actor,food))||
          'Bring '+Farm.foodInfo(food).name+' and let the animal settle between lessons.';
      }
      if(animal&&view==='cargo'){
        if(op==='load')return Farm.transfer(bag,animal.cargo,key,n,animals[animal.species].cargo)||fail;
        if(op==='unload')return Farm.transfer(animal.cargo,bag,key,n,host.bagLimit)||fail;
      }
      if(animal&&op==='release'){
        if(animal.rider||Farm.size(animal.cargo))return 'Return the animal to its stall and unload its cargo first.';
        delete farm.stable.animals[key];if(!farm.sightings[animal.species])FarmField.retire(farm,animal.species);return true;
      }
      if(animal&&op==='name'&&newName&&newName.length<=32){animal.name=newName;return true;}
      if(animal&&op==='ride')return host.ride(animal);
      if((view==='tameEnd'||view==='tame')&&op==='endTame'&&host.closeEnough(entity)){
        const current=FarmField.tameState(farm,actor,frame);
        const req=current?.own&&{page:frame,epoch:current.sight.epoch||0,rev:current.attempt.rev};
        return req&&FarmField.abandon(farm,actor,req)||fail;
      }
      return fail;
    }
    return {open,contact,book,act,draw,name,bagStacks,plotIntent,marketSnapshot,applyMarketTrade,standSnapshot,applyStand,applyMarketWallet,registeredFarm,registeredCommand,clear:()=>{page=null;parentCreature=planting=null;serial++;}};
  }
  return {create};
})();
