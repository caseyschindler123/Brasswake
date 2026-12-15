/* Player controls for the household farm. All actions revalidate their scene session. */
const FarmScreen = (() => {
  const {crops,animals,seed,sample}=Farm;
  const {books,price:bookPrice,dockCat}=FieldJournal;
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
    const {esc,sheet,toast,weightMeta}=host;
    const f=host.farm, s=host.character;
    const button=(label,op,key='',off=false)=>{
      const work=!off&&host.workState?.(op,page,key);
      return `<button class="btn sm${work?.armed?' sql-boost-ready':''}" data-a="farmcmd" data-token="${serial}" data-op="${op}" data-key="${esc(key)}"${off?' disabled':''}${work?' data-work-eligible="true"':''}${work?.armed?' data-sql-bonus="'+work.bonus+'" aria-label="'+esc(label)+' · SQL boost +'+work.bonus+'% '+work.effect+'"':''}>${esc(label)}</button>`;
    };
    const guideBack=()=>MenuFrame.back('Back',`data-a="farmcmd" data-token="${serial}" data-op="return"`);
    const list=rows=>rows.length?`<ul class="goods farm-goods">${rows.map(row=>`<li>${row}</li>`).join('')}</ul>`:'<p>Nothing here yet.</p>';
    const count=key=>s().farmGoods?.[key]||0;
    const quantity=()=>Number(document.querySelector('#farm-quantity')?.value);
    const price=()=>Number(document.querySelector('#farm-price')?.value);
    const input=(id,label,value=1,min=1)=>`<label>${label} <input id="farm-${id}" type="number" min="${min}" step="1" value="${value}"></label>`;
    function heading(title,body,back='') {
      const {view}=page;
      const guide=['books','fieldreports','creatures','creature','plants','plant','fishing','fishpage'].includes(view);
      const creatureBook=view==='creatures'||view==='creature'||parentCreature&&view==='plant';
      const household=view==='books'||(!guide&&view!=='bag');
      const frame=guide&&view!=='books'?{layout:'field-guide',title,back}:undefined;
      sheet(`<section class="farm-sheet${creatureBook?' creature-book':''}">${frame?'':`<header><h2>${esc(title)}</h2>${household?`<p>Household gold ${f().gold} · Workday ${Farm.currentDay(f())+1}</p>`:''}</header>`}${body.includes('data-work-eligible')?`<button class="btn sm work-sql-toggle" data-a="farmcmd" data-token="${serial}" data-op="workToggle" aria-label="SQL boost for your next work action" aria-pressed="${host.workArmed()}">SQL Boost</button>`:''}${body}</section>`,frame);
    }
    const wallet=()=>`<details><summary>Household funds</summary><p>Carried ${s().gold} · Personal bank ${s().bank.gold}</p>${input('gold','Gold')}<div class="row">${button('Deposit cash','cashin')}${button('Deposit from bank','bankin')}${button('Withdraw to bag','cashout')}${button('Withdraw to bank','bankout')}</div></details>`;
    function open(view,entity,key) {
      if(entity?.homeId)entity.hid=entity.homeId;
      page={view,entity,key,owner:s(),world:host.world()};
      draw();
    }
    function bagCount(key) {
      const total=count(key);
      return Farm.good(key)&&Number.isSafeInteger(total)&&total>0?total:0;
    }
    function openBagItem(key) {
      if(bagCount(key))return open('bag',undefined,key);
    }
    function bagStacks() {
      return Object.entries(Farm.stack(s().farmGoods)).map(([key,count])=>
        ({key,count,name:bagName(key),icon:bagIcon(key)}));
    }
    function bagItem(key) {
      const total=bagCount(key);
      if(!total)return host.close();
      let actions='';
      if(OutdoorEcology.item(key))actions=host.specimenControls(key,button);
      else if(['crop:oats','crop:carrot','crop:barley','crop:glassbell'].includes(key))
        actions=button(key==='crop:glassbell'?'Reveal tracks · 90 seconds':'Eat','use',key);
      else if(key===sample('duskflower')||key===sample('silverthorn')){
        const dye=key===sample('duskflower');
        const choices=s().inv.filter(it=>dye?['cloak','armor'].includes(it.slot):
          !it.bless&&['weapon','armor','shield','head','hands','feet','cloak'].includes(it.slot));
        actions=list(choices.map(it=>esc(it.name)+' '+(dye?button('Dye violet','dye',it.id):
          button('Protect for one death or 12 minutes','resin',it.id))));
      }
      return heading(bagName(key),`<p>${total} in bag · ${weightMeta({store:'farmGoods',key},total)}</p>${actions}`);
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
      return open(view,entity,key);
    }
    function book(view,entity,id) {
      if(!host.reading(view))return;
      if(!FieldJournal.owned(f(),view,id))return toast(books[view]+' · '+bookPrice+' gold at a field bookseller.');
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
      } else if(view==='market'){
        const stand=farm.stands[entity.r], paid=stand?.paid>farm.time;
        const lease=paid?`Paid for ${Math.ceil((stand.paid-farm.time)/1000)} more seconds`:'Stand closed. You can recover unsold stock.';
        heading(host.region(entity.r)+' farmers’ market',wallet()+`<div class="row">${button('Buy oat seed · 3 gold','seed','',farm.gold<3)}${weightMeta({store:'farmGoods',key:seed('oats')})}${button('Sell oats to baker · 2 gold each','baker','',!count(sample('oats')))}<button class="btn sm" data-a="fieldsupplier">Field supplies</button>${button('Bookseller','books')}${button('Profession practice','practice')}</div>
          <p>${lease}. Rent paid ${stand?.rent||0} gold. Town budget left ${80-(stand?.day===Farm.currentDay(farm)?stand.spent:0)} gold.</p>
          ${paid?button(stand.renew?'Stop renewal':'Renew when due','renew'):button('Rent · 8 gold','rent','',farm.gold<8)}
          ${input('quantity','Units')}${input('price','Ask per unit')}
          ${list(holderKeys(s().farmGoods,stand?.listings).map(k=>{
            const l=stand?.listings[k], ask=l?.price||0,ref=Farm.reference(entity.r,k);
            return `<b>${esc(name(k))}</b><p>Bag ${count(k)} · Stand ${l?.stock||0} · Sold ${l?.sold||0} · Receipts ${l?.gross||0} gold</p><p>Local rate ${ref}. ${ask?`Ask ${ask} · about ${Farm.demand(entity.r,k,ask).toFixed(1)} per day`:'Set an asking price.'}</p><div class="row">${button('Stock','stock',k,!paid||!count(k))}${button('Reprice','price',k,!l)}${button('Withdraw','withdraw',k,!l?.stock)}${button('Preview ask','estimate',k)}</div>`;
          }))}`);
      } else if(view==='practice'){
        heading('Nursery and stable practice',`<p>The venue supplies the materials. Each profession has two jobs per household workday.</p>`+Object.entries(skills).map(([id,label])=>`<h3>${label}</h3><div class="row">${Farm.bands.map((gate,i)=>button('Circle '+(i+1),'job',id+':'+i,host.skill(id)<gate)).join('')}</div>`).join('')+button('Market','market'));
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
        const a=animals[entity.species], sight=farm.sightings[entity.species];
        if(sight?.attempt?.owner!==s().uid)return open('tame',entity);
        heading('End the attempt?',`<p>Frees the stall. Spent food stays spent.</p>
          <div class="row">${button('End attempt','endTame')}${button('Keep attempt','tameInspect')}</div>`);
      } else if(view==='tame'){
        const a=animals[entity.species], sight=farm.sightings[entity.species];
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
      } else if(view==='books'){
        if(entity&&host.reach(entity))return host.openFieldBookStock(entity,
          button('Dock Cat · free','dockcat')+(entity.r?button('Ask for a field report','fieldreports'):''));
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
      } else if(view==='bag'){
        bagItem(key);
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
    function cropStatus(t){
      if(!t.crop)return t.soil==='rough'?'Needs clearing':t.soil==='clear'?'Needs tilling':'Ready for seed';
      const p=t.crop,c=crops[p.id],due=Farm.chore(p);
      if(Farm.ripe(p))return c.name+' · Ready to harvest';
      if(due&&p.elapsed>=due.at)return c.name+' · '+due.kind+' now';
      return c.name+' · '+Math.floor(p.elapsed/60000)+' of '+c.time+' growing minutes';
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
      if(view==='bag'&&!bagCount(page.key))return host.close();
      if(op==='tameEnd'&&view==='tame'&&host.closeEnough(entity))return open('tameEnd',entity);
      if(op==='tameInspect'&&view==='tameEnd')return open('tame',entity);
      if(['books','fieldreports'].includes(op)&&(!entity||!['farmmarket','farmbookseller'].includes(entity.kind)))return;
      if(['home','workers','stable','market','books','fieldreports','practice','chest'].includes(op))return open(op,entity);
      if(op==='plot')return contact('plot',entity,key);
      if(['cargo','all','releaseAsk','nameAsk'].includes(op))return open(({all:'home',releaseAsk:'release',nameAsk:'rename'})[op]||op,entity,key||'all');
      if(op==='dockcat'&&view==='books')return host.freeCat();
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
        if(['creatures','plants','fishing'].includes(view)||title&&!f().books[title])return host.returnKit();
        if(view==='creature'){

          open('creatures',entity);
          restoreGuideFocus('entry',currentKey,listScroll);
          return;
        }
        if(view==='plant'||view==='fishpage'){
          const index=view==='plant'?'plants':'fishing';
          if(!f().books[index])return host.close();
          open(index,entity);
          restoreGuideFocus('entry',currentKey,listScroll);
        }
        return;
      }
      if(op==='fieldoffer'&&view==='tame'&&host.closeEnough(entity)){
        const food=Farm.foodKey(animals[entity.species]);
        const chosen=host.offerings(food).find(row=>JSON.stringify(row.ref)===key);
        if(chosen)return host.query('offer',page,food,undefined,chosen.ref);
        return toast('That offering is no longer available.');
      }
      if(['harvest','job','offer','masterystudy'].includes(op))return host.query(op,page,key);
      if(op==='estimate'&&Farm.good(key))return toast(`At ${p} gold, about ${Farm.demand(entity.r,key,p).toFixed(2)} units per paid day.`);
      const newName=document.querySelector('#farm-name')?.value.trim();
      const result=host.commit(()=>mutate(op,key,n,p,newName));
      if(result===true){
        if(op==='release'||op==='name')return open('stable',entity);
        if(op==='ride'||op==='endTame')return host.close();
        if(view==='chest')page.key=undefined;
        if(view==='bag')host.refreshBag();
        draw();
      }
      else if(typeof result==='string')toast(result);
    }
    function mutate(op,key,n,price,newName) {
      const farm=f(),actor=s(),bag=actor.farmGoods ||= {},{view,entity}=page;
      const fail='That action is unavailable. Check the balance, quantity and requirements.';
      const spend=amount=>{if(farm.gold<amount)return false;farm.gold-=amount;return true;};
      if(['cashin','cashout','bankin','bankout'].includes(op)){
        const holder=op.startsWith('bank')?actor.bank:actor, dep=op.endsWith('in');
        if(!Number.isSafeInteger(n)||n<1||(dep?holder.gold:farm.gold)<n)return fail;
        const delta=dep?n:-n;
        if(!Number.isSafeInteger(farm.gold+delta)||!Number.isSafeInteger(holder.gold-delta))return fail;
        farm.gold+=delta;holder.gold-=delta;return true;
      }
      if(view==='plot'){
        const t=plot(), parcel=farm.parcels[entity.hid];
        if(op==='clear'&&!t.crop&&t.soil==='rough'){t.soil='clear';return true;}
        if(op==='till'&&!t.crop&&t.soil==='clear'){t.soil='tilled';return true;}
        if(op==='sow')return Farm.sow(farm,t,bag,key,host.skill('farming'))||fail;
        if(op==='tend'&&t.crop)return Farm.tend(t.crop,actor.uid)||fail;
        if(op==='row'&&host.skill('farming')>=30){
          const group=Object.entries(parcel.tiles).filter(([cell,t])=>distance(cell,page.key)<=1&&t.crop&&t.crop.elapsed>=(Farm.chore(t.crop)?.at??Infinity)).slice(0,4);
          for(const [,tile] of group)Farm.tend(tile.crop,actor.uid);
          return group.length>0||fail;
        }
        if(op==='furrow'&&host.skill('farming')>=60&&parcel.tiles[key]&&distance(key,page.key)===1){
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
        if(op==='pay'&&worker.paid<=farm.time&&spend(12)){worker.paid=farm.time+Farm.day;return true;}
      }
      if(view==='chest'){
        const chest=farm.chests[entity.hid] ||= {};
        if(!Farm.good(key)||OutdoorEcology.bound(key)||(page.chestSource==='bag'?op!=='store':op!=='take'))return fail;
        return (op==='store'?Farm.transfer(bag,chest,key,n):op==='take'&&Farm.transfer(chest,bag,key,n,host.bagLimit))||fail;
      }
      if(view==='market'){
        if(op==='seed'&&Farm.size(bag)<host.bagLimit&&spend(3))return Farm.change(bag,seed('oats'),1);
        if(op==='baker'){
          const day=Farm.currentDay(farm);
          if(farm.baker.day!==day)farm.baker={day,sold:0};
          const qty=Math.min(count(sample('oats')),5-farm.baker.sold);
          if(qty<1)return 'The baker has filled today’s oat order.';
          Farm.change(bag,sample('oats'),-qty);farm.baker.sold+=qty;farm.gold+=qty*2;return true;
        }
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
      }
      if(view==='stable'&&op==='restall'){
        const [id,stall]=key.split(':');
        const moving=farm.stable.animals[id];
        if(moving&&!moving.rider&&Farm.freeStalls(farm).includes(stall)){
          moving.stall=stall;return true;
        }
        return 'Choose an empty stall for an animal that is at home.';
      }
      const animal=farm.stable.animals[view==='cargo'?page.key:key];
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
      if(view==='tameEnd'&&op==='endTame'&&host.closeEnough(entity)){
        const current=FarmField.tameState(farm,actor,page);
        const req=current?.own&&{page,epoch:current.sight.epoch||0,rev:current.attempt.rev};
        return req&&FarmField.abandon(farm,actor,req)||fail;
      }
      if(view==='bag')return host.use(op,key);
      return fail;
    }
    return {open,contact,book,act,draw,name,bagStacks,openBagItem,plotIntent,clear:()=>{page=null;parentCreature=planting=null;serial++;}};
  }
  return {create};
})();
