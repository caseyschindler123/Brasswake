/* Player controls for the household farm. All actions revalidate their scene session. */
const FarmScreen = (() => {
  const {crops,animals,seed,sample}=Farm;
  const skills={farming:'Farming',harvesting:'Harvesting',taming:'Animal Taming'};
  const name=key=>key.startsWith('seed:')?crops[key.slice(5)].name+' seed':crops[key.slice(5)].sample;
  function create(host) {
    let page, serial=0, guidePage=0, listScroll=0, creatureScroll=0, parentCreature=null, lastCreature=null;
    const {esc,sheet,toast}=host;
    const f=host.farm, s=host.character;
    const button=(label,op,key='',off=false)=>`<button class="btn sm" data-a="farmcmd" data-token="${serial}" data-op="${op}" data-key="${esc(key)}"${off?' disabled':''}>${esc(label)}</button>`;
    const list=rows=>rows.length?`<ul class="goods farm-goods">${rows.map(row=>`<li>${row}</li>`).join('')}</ul>`:'<p>Nothing here yet.</p>';
    const count=key=>s().farmGoods?.[key]||0;
    const quantity=()=>Number(document.querySelector('#farm-quantity')?.value);
    const price=()=>Number(document.querySelector('#farm-price')?.value);
    const input=(id,label,value=1,min=1)=>`<label>${label} <input id="farm-${id}" type="number" min="${min}" step="1" value="${value}"></label>`;
    const heading=(title,body)=>sheet(`<section class="farm-sheet${page.view==='creatures'||page.view==='creature'||parentCreature&&page.view==='plant'?' creature-book':''}"><header><h2>${esc(title)}</h2>${['plants','creatures','plant','creature'].includes(page.view)?'':`<p>Household gold ${f().gold} · Workday ${Farm.currentDay(f())+1}</p>`}</header>${body}<div class="row end">${button('Done','close')}</div></section>`);
    const wallet=()=>`<details><summary>Household funds</summary><p>Carried ${s().gold} · Personal bank ${s().bank.gold}</p>${input('gold','Gold')}<div class="row">${button('Deposit cash','cashin')}${button('Deposit from bank','bankin')}${button('Withdraw to bag','cashout')}${button('Withdraw to bank','bankout')}</div></details>`;
    function open(view,entity,key) {
      if(entity?.homeId)entity.hid=entity.homeId;
      page={view,entity,key,owner:s(),world:host.world()};
      draw();
    }
    function book(view,entity) {
      parentCreature=lastCreature=null;
      guidePage=listScroll=creatureScroll=0;
      return open(view,entity);
    }
    function guideList() {
      const {entries,current,pages}=TamingCatalog.index(animals,guidePage);
      const rows=entries.map(([id,a])=>`<button type="button" class="creature-book-row" aria-label="${esc(a.name)}" aria-describedby="creature-entry-${id}"${lastCreature===id?' aria-current="true"':''} data-a="farmcmd" data-token="${serial}" data-op="entry" data-key="${id}">${portrait(a)}
        <span><span class="creature-book-id"><strong>${esc(a.name)}</strong><b>Taming ${a.gate}</b></span><small id="creature-entry-${id}">${TamingView.rarity(a)}<span class="vh"> · Taming ${a.gate}</span></small></span></button>`).join('');
      const arrow=(label,glyph,target)=>`<button type="button" class="btn sm" aria-label="${label}" data-a="farmcmd" data-op="guidepage" data-token="${serial}" data-key="${target}"${target<0||target>=pages?' disabled':''}>${glyph}</button>`;
      const navigation=pages===1?'':`<nav class="creature-book-pages" aria-label="Creature guide pages">${arrow('Previous page','‹',current-1)}<span>Page ${current+1} of ${pages}</span>${arrow('Next page','›',current+1)}</nav>`;
      heading('Field Guide to Creatures',`<div class="creature-book-index">${rows}</div>`+navigation);
    }
    function draw() {
      serial++;
      const farm=f(), {view,entity,key}=page;
      if(view==='home'){
        const parcel=farm.parcels[entity.hid], choices=Farm.adjacent(farm,entity.hid);
        const quote=Farm.landPrice(Farm.tileCount(farm));
        const show=key==='all'?choices:choices.slice(0,5);
        const h=host.estate?.(entity);
        const land=h?.blueprint?`<div class="row"><button class="btn sm" data-a="estateexpand" data-id="${esc(h.id)}">Expand property</button><button class="btn sm" data-a="estateplot" data-id="${esc(h.id)}">Till ground</button></div>`:
          `<p>Choose an adjoining plot. The farm entrance stays with this house.</p><div class="row">${show.map(cell=>button(`Buy plot ${cell} · ${quote} gold`,'land',JSON.stringify([cell,quote]),farm.gold<quote)).join('')}${choices.length>show.length?button('More plots','all'):''}</div>`;
        heading('Household farm',wallet()+land+
          `<div class="farm-plot-grid">${Object.entries(parcel?.tiles||{}).map(([cell,t])=>button(`Plot ${cell} · ${cropStatus(t)}`,'plot',cell)).join('')}</div>`+
          `<div class="row">${button('Farm chest','chest')}${button('Farmhands','workers')}${button('Farm stable','stable')}</div>`);
      } else if(view==='plot'){
        const t=plot(),p= t.crop,c=p&&crops[p.id],due=p&&Farm.chore(p);
        let actions=p?(Farm.ripe(p)?risk(c)+button('Harvest','harvest','',host.skill('harvesting')<c.gate)
          : due&&p.elapsed>=due.at?button(due.kind,'tend')+(host.skill('farming')>=30?button('Tend adjoining plots','row'):''):'')
          : t.soil==='rough'?button('Clear plot','clear'):t.soil==='clear'?button('Till','till'):
          Object.entries(crops).filter(([id])=>count(seed(id))).map(([id,c])=>button('Sow '+c.name+' · 1 gold','sow',id,host.skill('farming')<c.gate)).join('')||'<p>Buy seed at the town market or gather it in the wild.</p>';
        const parcel=farm.parcels[entity.hid];
        const neighbors=Object.keys(parcel.tiles).filter(cell=>cell!==key&&distance(cell,key)===1);
        if(host.skill('farming')>=60)actions+=neighbors.map(cell=>button('Irrigate with '+cell+' · 40 gold','furrow',cell)).join('');
        heading('Plot '+key,`${c?portrait(c):''}<p>${esc(cropStatus(t))}</p>${c?`<p>Harvesting ${c.gate} · SQL Circle ${c.circle}</p>`:''}<div class="row">${actions}</div>${button('Farm','home')}`);
      } else if(view==='chest'){
        const chest=farm.chests[entity.hid]||{};
        heading('Farm chest',input('quantity','Units')+list(holderKeys(s().farmGoods,chest).map(k=>`${esc(name(k))} · bag ${count(k)} · chest ${chest[k]||0} ${button('Store','store',k,!count(k))}${button('Take','take',k,!chest[k])}`))+button('Farm','home'));
      } else if(view==='workers'){
        heading('Farmhands',`<p>A hand tends two assigned plots for 12 gold per workday.</p>`+button('Hire · 12 gold','hire','',farm.gold<12)+list(Object.entries(farm.workers).map(([id,w])=>`<h3>Farmhand ${id}</h3><p>${w.paid>farm.time?`Paid for ${Math.ceil((w.paid-farm.time)/1000)} more seconds`:'Off duty. You can tend these plots yourself.'}</p>
          <div class="row">${Object.entries(farm.parcels[entity.hid]?.tiles||{}).map(([cell,t])=>button((w.tiles.includes(t.id)?'Unassign ':'Assign ')+cell,'assign',JSON.stringify([id,t.id]))).join('')}${w.paid<=farm.time?button('Pay new shift · 12 gold','pay',id):''}${button('Dismiss','dismiss',id)}</div>`))+button('Farm','home'));
      } else if(view==='market'){
        const stand=farm.stands[entity.r], paid=stand?.paid>farm.time;
        const lease=paid?`Paid for ${Math.ceil((stand.paid-farm.time)/1000)} more seconds`:'Stand closed. You can recover unsold stock.';
        heading(host.region(entity.r)+' farmers’ market',wallet()+`<div class="row">${button('Buy oat seed · 3 gold','seed','',farm.gold<3)}${button('Sell oats to baker · 2 gold each','baker','',!count(sample('oats')))}${button('Bookseller','books')}${button('Profession practice','practice')}</div>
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
        const build=h?.blueprint?`<button class="btn sm" data-a="estatestall" data-id="${esc(h.id)}">Place stall · 400 gold</button>`:
          button(stable.capacity?'Add a stall · 60 gold':'Build with one stall · 90 gold','stall','',farm.gold<(stable.capacity?60:90));
        const assignments=Object.entries(stable.animals).filter(([,a])=>!entity.stallId||a.stall===entity.stallId);
        heading('Farm stable',`<p>${occupied} of ${stable.capacity} stalls reserved or occupied.</p>`+
          (entity.stallId?'':build)+
          list(assignments.map(([id,a])=>`${portrait(animals[a.species])}<b>${esc(a.name)}</b> · ${esc(animals[a.species].name)}
            <div class="row">${animals[a.species].speed||a.rider?button(a.rider?'Return to stall':'Ride','ride',id):'<span>Farm companion</span>'}${animals[a.species].cargo?button('Cargo','cargo',id):''}${button('Release','releaseAsk',id)}${button('Name','nameAsk',id)}
            ${a.rider?'':Farm.freeStalls(farm).map(stall=>button('Move to '+stall.replace('-',' '),'restall',id+':'+stall)).join('')}</div>`))+button('Farm','home'));
      } else if(view==='release'||view==='rename'||view==='cargo'){
        const a=farm.stable.animals[key];if(!a)return open('stable',entity);
        if(view==='release')heading('Release '+a.name,`<p>Release ${esc(a.name)} into the wild? Their stall will open and their species will stay in your guide.</p>`+button('Release '+a.name,'release',key)+button('Cancel','stable'));
        if(view==='rename')heading('Name '+a.name,`<label>Name <input maxlength="32" id="farm-name" value="${esc(a.name)}"></label>`+button('Save name','name',key)+button('Cancel','stable'));
        if(view==='cargo')heading(a.name+'’s cargo',`<p>${Farm.size(a.cargo)} of ${animals[a.species].cargo} units</p>`+input('quantity','Units')+list(holderKeys(s().farmGoods,a.cargo).map(k=>`${esc(name(k))} · bag ${count(k)} · cargo ${a.cargo[k]||0} ${button('Load','load',k,!count(k))}${button('Unload','unload',k,!a.cargo[k])}`))+button('Stable','stable'));
      } else if(view==='wild'){
        const patch=farm.patches[entity.farmKey],c=patch&&crops[patch.id];
        if(!c)return host.close();
        heading(c.name,`<p>${c.habitat} · Harvesting ${c.gate} · SQL Circle ${c.circle}</p>`+risk(c)+button('Harvest','harvest','',host.skill('harvesting')<c.gate));
      } else if(view==='tameEnd'){
        const a=animals[entity.species], sight=farm.sightings[entity.species];
        if(sight?.attempt?.owner!==s().uid)return open('tame',entity);
        heading('End the attempt?',`<p>${esc(a.name)} will retreat for two active minutes. Food already offered stays spent and the stall becomes free.</p>
          <div class="row">${button('End attempt','endTame')}${button('Keep attempt','tameInspect')}</div>`);
      } else if(view==='tame'){
        const a=animals[entity.species], sight=farm.sightings[entity.species];
        if(!sight||sight.life!==entity.life)return host.close();
        const food=Farm.foodKey(a),skill=host.skill('taming'),near=host.closeEnough(entity);
        const foods=[food,...Object.keys(s().farmGoods||{}).filter(k=>k.startsWith('crop:')&&k!==food)];
        const note=skill<a.gate?'It will shy away when you approach.':!near?'Move closer to offer food.':
          sight.attempt?.owner===s().uid?'Your offering is paid and a stall is reserved.':
          sight.attempt?'Another member of your household has begun this attempt.':
          Farm.stallFree(farm)?'A stall is available.':'The stable needs a free stall before you offer food.';
        heading(a.name,portrait(a)+`<p>${TamingView.rarity(a)} · Taming ${a.gate} · SQL Circle ${a.circle}. Your Taming is ${skill.toFixed(1)}.</p>
          <p>Preferred food: ${esc(Farm.foodInfo(food).name)} · ${Farm.foodCount(s(),food)} in your bag.</p><p>${note}</p>`+
          (sight.attempt?.owner===s().uid&&near?button('Continue tame','offer',food,skill<a.gate)+button('End attempt','tameEnd'):
            skill<a.gate||!near?'':
            sight.attempt?'':foods.map(k=>button('Offer '+Farm.foodInfo(k).name,'offer',k,!Farm.foodCount(s(),k))).join('')));
      } else if(view==='books'){
        const books=[['plants','Herbalist’s Atlas',40],['creatures','Field Guide to Creatures',60]];
        heading('Field books',wallet()+books.map(([id,label,cost])=>button(farm.books[id]?label:label+' · '+cost+' gold',farm.books[id]?'book':'buybook',id)).join(''));
      } else if(view==='plants'||view==='creatures'){
        if(view==='creatures')return guideList();
        heading('Herbalist’s Atlas',`<div class="farm-guide-grid">${Object.entries(crops).map(([id,c])=>`<div>${portrait(c)}${button(c.name,'entry',id)}</div>`).join('')}</div>`);
      } else if(view==='plant'||view==='creature'){
        const plant=view==='plant', c=plant?crops[key]:animals[key], food=plant?null:Farm.foodInfo(Farm.foodKey(c));
        const carrier=plant?c.carrier:food.carrier;
        const source=carrier?'Seed carrier '+host.carrier(carrier):plant||food.crop?'Seed sold at town markets':food.source;
        const regions=plant?c.regions:[c.region];
        heading(c.name,`<div class="farm-guide-detail"><div>${host.range(regions)}<p>${regions.map(host.region).join(', ')}</p></div><div>${portrait(c)}<ul>
          <li>${plant?Farm.rarities[c.band]:TamingView.rarity(c)}</li>
          <li>${c.habitat}</li><li>SQL Circle ${c.circle} · ${plant?'Harvesting':'Animal Taming'} ${c.gate}</li>
          <li>${plant?'Yields seed and '+esc(c.sample.toLowerCase()):'Food '+esc(food.name.toLowerCase())}</li>
          <li>${esc(source)}</li>
          ${plant?`<li>${{oats:'Food, baker orders, market, pony feed',clover:'Marsh hart offering',carrot:'Food and hill ram offering',pear:'Cinder courser offering',barley:'Food and snow elk offering',silverthorn:'Protect a piece of equipment',duskflower:'Dye a garment violet',glassbell:'Reveal nearby tracks or feed a glasshorn'}[key]}</li>`:''}
          ${plant?`<li>Water after sowing. ${c===crops.clover?'Water and weed at halfway.':'Weed at halfway.'} ${c.gate>=45?'Water again at three quarters.':''}</li>`:`<li>${farm.discoveries[key]?'Tamed in this household':'Wild sighting'}</li>`}</ul></div></div>`+
          (plant?risk(c)+button('Back','return'):farm.books.plants&&food.crop?button('Open food entry','food',food.crop)+button('Back','return'):button('Back','return')));
      } else if(view==='bag'){
        heading('Farm goods',list(Object.entries(s().farmGoods||{}).map(([k,n])=>`${esc(name(k))} × ${n} ${['crop:oats','crop:carrot','crop:barley','crop:glassbell'].includes(k)?button(k==='crop:glassbell'?'Reveal tracks · 90 seconds':'Eat','use',k):''}`))+
          (count(sample('duskflower'))||count(sample('silverthorn'))?list(s().inv.map(it=>`${esc(it.name)} ${count(sample('duskflower'))&&['cloak','armor'].includes(it.slot)?button('Dye violet','dye',it.id):''}${count(sample('silverthorn'))&&!it.bless&&['weapon','armor','shield','head','hands','feet','cloak'].includes(it.slot)?button('Protect for one death or 12 minutes','resin',it.id):''}`)):''));
      }
    }
    const portrait=c=>c.sprite?host.portrait(c):`<img class="farm-portrait" alt="" src="${FarmArt.render(Object.keys(crops).find(id=>crops[id]===c)).toDataURL()}">`;
    const risk=c=>c.poison?`<p class="farm-risk">A failed harvest has a ${c.poison[0]*100}% chance to deal ${c.poison[1]} poison damage. It can kill you.</p>`:'';
    const holderKeys=(...holders)=>[...new Set(holders.flatMap(o=>Object.keys(o||{})))];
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
    function act(d) {
      if(!page||+d.token!==serial||page.owner!==s()||page.world!==host.world()||!host.reach(page.entity))return;
      const {op,key}=d, {view,entity}=page, n=/^(cash|bank)(in|out)$/.test(op)?Number(document.querySelector('#farm-gold')?.value):quantity(), p=price();
      if(op==='close')return host.close();
      if(op==='tameEnd'&&view==='tame'&&host.closeEnough(entity))return open('tameEnd',entity);
      if(op==='tameInspect'&&view==='tameEnd')return open('tame',entity);
      if(['home','workers','stable','market','books','practice','chest'].includes(op))return open(op,entity);
      if(['plot','cargo','all','releaseAsk','nameAsk'].includes(op))return open(({all:'home',releaseAsk:'release',nameAsk:'rename'})[op]||op,entity,key||'all');
      if(op==='book'&&f().books[key])return book(key,entity);
      if(op==='guidepage'&&view==='creatures'){
        guidePage=TamingCatalog.index(animals,Number(key)).current;listScroll=0;return open('creatures',entity);
      }
      if(op==='entry'&&view==='plants'&&Object.hasOwn(crops,key))return open('plant',entity,key);
      if(op==='entry'&&view==='creatures'&&Object.hasOwn(animals,key)){
        lastCreature=key;listScroll=sheetCard().scrollTop;
        return open('creature',entity,key);
      }
      if(op==='food'&&view==='creature'&&f().books.plants&&Object.hasOwn(crops,key)){
        parentCreature=page.key;creatureScroll=sheetCard().scrollTop;return open('plant',entity,key);
      }
      if(op==='return'){
        if(view==='plant'&&parentCreature){
          const c=parentCreature;parentCreature=null;open('creature',entity,c);sheetCard().scrollTop=creatureScroll;return;
        }
        if(view==='creature'){
          open('creatures',entity);
          const token=serial, scroll=listScroll;
          sheetCard().scrollTop=scroll;
          requestAnimationFrame(()=>{
            if(serial!==token||document.querySelector('#sheet').hidden)return;
            document.querySelector(`.creature-book-row[data-key="${key}"]`)?.focus({preventScroll:true});
            sheetCard().scrollTop=scroll;
          });
          return;
        }
        if(view==='plant')return open('plants',entity);
        return;
      }
      if(['harvest','job','offer'].includes(op))return host.query(op,page,key);
      if(op==='estimate'&&Farm.good(key))return toast(`At ${p} gold, about ${Farm.demand(entity.r,key,p).toFixed(2)} units per paid day.`);
      const newName=document.querySelector('#farm-name')?.value.trim();
      const result=host.commit(()=>mutate(op,key,n,p,newName));
      if(result===true){
        if(op==='buybook')return book(key,entity);
        if(op==='release'||op==='name')return open('stable',entity);
        if(op==='ride'||op==='endTame')return host.close();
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
      if(op==='land'&&view==='home'&&!host.estate?.(entity)?.blueprint){
        const [cell,quote]=JSON.parse(key);
        return Farm.buyTile(farm,entity.hid,cell,quote)||fail;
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
        if(!Farm.good(key))return fail;
        const listing=stand.listings[key] ||= Farm.shelf();
        const validAsk=Number.isSafeInteger(price)&&price>=1;
        if(op==='price'&&validAsk){listing.price=price;return true;}
        if(op==='stock'&&stand.paid>farm.time&&(listing.price||validAsk)&&Number.isSafeInteger(n)&&n>0&&Farm.change(bag,key,-n)){
          listing.stock+=n;if(!listing.price)listing.price=price;return true;
        }
        if(op==='withdraw'&&Number.isSafeInteger(n)&&n>0&&listing.stock>=n&&Farm.size(bag)+n<=host.bagLimit){
          Farm.change(bag,key,n);listing.stock-=n;
          if(!listing.stock)listing.progress=0;
          return true;
        }
      }
      if(view==='books'&&op==='buybook'&&['plants','creatures'].includes(key)&&!farm.books[key]&&spend(key==='plants'?40:60)){farm.books[key]=true;return true;}
      if(view==='stable'&&op==='stall'&&!farm.stable.stalls&&!host.estate?.(entity)?.blueprint&&spend(farm.stable.capacity?60:90)){
        farm.stable.capacity++;return true;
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
    return {open,book,act,draw,name,clear:()=>{page=null;parentCreature=null;serial++;}};
  }
  return {create};
})();
