/* Loot presentation from the active corpse or chest claim. */
const MenuActivityLoot = (() => {
  const { queryDisclosure, queryPair } = typeof module !== 'undefined' && module.exports ? require('./query_feedback') : QueryFeedback;
  const pages = [
    { id:'loot.cache', title:'An old chest', family:'inventory', entryPoints:['cache'], states:['collected'],
      fixtures:['loot.surface-cache'], actions:[] },
    { id:'loot.lock', title:'A locked container', family:'activity', entryPoints:['cache', 'dcache'],
      states:['ready', 'blocked'], fixtures:['loot.trapped-cache'],
      actions:[{ id:'loot.unlock', label:'Open the lock', role:'primary', command:'loot.unlock' }] },
    { id: 'loot', title: 'Loot', family: 'inventory', workspace: true, entryPoints: ['corpse', 'combat.victory'],
      states: ['ready', 'empty', 'full'], fixtures: ['loot.corpse', 'loot.overflow'],
      actions: [
        { id: 'loot.take', label: 'Take', role: 'secondary', command: 'loot.take' },
        { id: 'loot.less', label: '−', role: 'secondary', command: 'loot.less' },
        { id: 'loot.amount', label: 'Take amount', role: 'primary', command: 'loot.amount' },
        { id: 'loot.extra', label: '+', role: 'secondary', command: 'loot.extra' },
        { id: 'loot.leave', label: 'Leave', role: 'secondary', command: 'loot.leave' },
        { id: 'loot.more', label: 'Next pile', role: 'secondary', command: 'loot.more' }
      ] }
  ];

  // Positions are ephemeral. The corpse owns the arrangement, never the save or the
  // gameplay random stream. A partial pickup leaves holes until this body expires.
  const bags = new WeakMap();
  let layoutSequence=0;
  function layoutRandom() {
    let state=(Date.now() ^ Math.imul(++layoutSequence,0x9e3779b9))>>>0;
    return ()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  }
  function arrange(parts, random = layoutRandom()) {
    const count = parts.length;
    const size = count <= 4 ? 0 : count <= 10 ? 1 : 2;
    const w = [200, 212, 216][size], h = [76, 111, 145][size];
    const gap = Math.min(size ? 35 : 39, Math.sqrt((w-20)*(h-20)/Math.max(1,count))*.86);
    const radius = Math.min(20, gap*.56);
    const range = (a, b) => a + random()*(b-a);
    const points = parts.map((part,i) => ({
      x:range(radius,w-radius), y:range(radius,h-radius), angle:range(-38,38),
      diameter:Math.min(part.k === 'item' ? 44 : 40, gap*1.17), i
    }));
    // Separate nearly coincident centers without lining the artwork up in rows.
    for (let step=0; step<70; step++) {
      let moved=0;
      for (const p of points) {
        for (let j=p.i+1;j<count;j++) {
          const q=points[j], dx=p.x-q.x, dy=p.y-q.y;
          const distance=Math.hypot(dx,dy);
          if (distance>=gap) continue;
          const push=(gap-distance)*.54;
          const ax=push*(distance?dx/distance:Math.cos(j)), ay=push*(distance?dy/distance:Math.sin(j));
          p.x+=ax; p.y+=ay; q.x-=ax; q.y-=ay;
          moved=Math.max(moved,push);
        }
        p.x=Math.max(radius,Math.min(w-radius,p.x));
        p.y=Math.max(radius,Math.min(h-radius,p.y));
      }
      if (moved<.03) break;
    }
    if (count && !size) {
      for (const [axis,extent] of [['x',w],['y',h]]) {
        const values=points.map(p=>p[axis]);
        const offset=(extent-Math.min(...values)-Math.max(...values))/2;
        for (const point of points) point[axis]+=offset;
      }
    }
    const labels=[];
    for (const p of points) {
      if (!(parts[p.i].n>1)) continue;
      let best=-Infinity;
      for (const [tx,ty] of [[13,12],[-13,12],[14,4],[-14,4],[5,14],[-5,14],[12,-9],[-12,-9]]) {
        const x=p.x+tx, y=p.y+ty;
        if (x<9 || x>w-9 || y<7 || y>h-7) continue;
        let score=ty*.45+tx*.15;
        for (const q of points) if(q!==p) score-=Math.max(0,30-Math.hypot(q.x-x,q.y-y))*2;
        if (labels.some(q=>Math.abs(q.x-x)<22 && Math.abs(q.y-y)<15)) score-=100;
        if (score>best) { best=score; p.tx=tx; p.ty=ty; }
      }
      labels.push({x:p.x+p.tx,y:p.y+p.ty});
    }
    return { size, points:points.map(p=>({
      ...p, x:p.x*100/w, y:p.y*100/h, depth:Math.round(p.y*.1)+1,
      hit:Math.min(44,gap*1.55)
    })) };
  }

  // Personal belongings can fill several bags. Leave empty spaces where a
  // stack was picked up so a second tap never takes its neighbour.
  const pileSize=16;
  function walkedAway([x,y],[px,py]) { return Math.hypot(px-x,py-y)>1; }
  function livePage(parts,page=0,advance=false) {
    const pages=Math.ceil(parts.length/pileSize);
    for(let i=0;i<pages;i++){
      const next=(page+i+Number(advance))%pages;
      if(parts.slice(next*pileSize,(next+1)*pileSize).some(p=>!p.taken))return next;
    }
    return 0;
  }

  function sameDrop(part, other) {
    if(part.entryId!=null)return part.entryId===other.entryId && part.n===other.n;
    return part.k===other.k && part.it===other.it && part.x===other.x && part.id===other.id &&
      part.t===other.t && part.n===other.n;
  }

  function satchelFor(body, parts, random) {
    let bag=bags.get(body);
    const left=bag?.parts.filter(p=>!p.taken);
    if (!left || left.length!==parts.length || !left.every((p,i)=>sameDrop(p,parts[i]))) {
      const layout=arrange(parts.slice(0,pileSize),random);
      bag={parts,...layout};
      bags.set(body,bag);
    }
    return bag;
  }

  function liveParts(claim, parts) {
    const left=claim.L.filter(p=>!p.taken);
    return left.length===parts.length && left.every((p,i)=>sameDrop(p,parts[i]));
  }

  function changeCount(qty,max,step) {
    if (!Number.isSafeInteger(max) || max<2 || !Number.isSafeInteger(qty) ||
        qty<1 || qty>max || ![-1,1].includes(step)) return null;
    // From a full stack one tap on + selects a single item.
    return qty+step > max ? 1 : qty+step < 1 ? max : qty+step;
  }

  // Split before granting so a failed save can leave the original pile intact.
  // Gold bonuses apply to the difference. Repeated single pickups never compound rounding.
  function split(part,source,count,multiplier=1) {
    const {k,id,t,n}=part;
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(count) || count<1 || count>n) return null;
    const key=k==='mat'?t:id;
    const table={food:'food',dye:'dyes',mat:'mats',farm:'farm'}[k];
    const remaining={...source}, grant={};
    const left=n-count;
    if (table) {
      if (source[table]?.[key]!==n) return null;
      remaining[table]={...source[table]};
      if (left) remaining[table][key]=left;
      else delete remaining[table][key];
      grant[table]={[key]:count};
    } else if (k==='gold') {
      if (Math.round(source.gold)!==n) return null;
      remaining.gold=left;
      grant.gold=Math.round(source.gold*multiplier)-Math.round(left*multiplier);
      grant.raw=true;
    } else if (['sigils','meat','hide','runes','bless','gscr','tonics','bandages'].includes(k) && source[k]===n) {
      remaining[k]=left;
      grant[k]=count;
    } else return null;
    return {remaining,grant,left};
  }

  function satchelView({contextId,title,revision,parts,expired,satchel,selected,notice,page,quantity}) {
    const current=livePage(parts,page);
    const more=livePage(parts,current,true)!==current;
    const rows=parts.flatMap((part,index)=>part.taken || Math.floor(index/pileSize)!==current ? [] : [{
      label:part.label, icon:part.icon, coinAmount:part.coinAmount, count:part.count,
      note:part.weight, satchelPoint:satchel.points[index%pileSize], selected:index===selected,
      action:{id:'loot.take', target:index, revision, reason:expired?'This loot has expired.':undefined}
    }]);
    const item=parts[selected];
    const actions=more?[{id:'loot.more',label:'Next pile',revision}]:[];
    if (item?.count>1 && !item.taken && !expired) {
      if (!more) actions.push({id:'loot.amount',label:'Take '+quantity,revision,target:selected});
      actions.unshift({id:'loot.less',revision,target:selected});
      actions.push({id:'loot.extra',revision,target:selected});
    }
    return {contextId,title,rows,listKind:'inventory',surface:'loot',layout:'side-sheet',
      workspaceId:contextId, satchel:true, size:satchel.size, actions,
      message:notice || (item && !item.taken ? [[item.label+(item.count>1?' ×'+quantity:''),item.expiry].filter(Boolean).join(' · '),
        item.takeReason || item.detail || item.weight].filter(Boolean).join('\n') : undefined)};
  }

  function groundView({contextId,revision,parts,expired,selected,notice,quantity}) {
    const item=parts[selected];
    if(!item || item.taken)return null;
    const left=parts.filter(part=>!part.taken).length;
    const actions=[];
    const add=(id,label)=>actions.push({id,label,revision,target:selected});
    if(!expired){
      if(item.count>1)add('loot.less');
      add('loot.amount',item.count>1?'Pick up '+quantity:'Pick up');
      if(item.count>1)add('loot.extra');
    }
    add('loot.leave','Leave');
    if(!expired && left>1)add('loot.more','Next item');
    const preview={icon:item.icon,label:item.label+(item.count>1?' ×'+item.count:''),
      brief:item.brief||item.weight,
      note:[item.weight,item.expiry,item.detail].filter(Boolean).join(' · ')};
    return {contextId,title:item.label,layout:'side-sheet',workspaceId:contextId,
      preview,actions,message:notice||item.takeReason};
  }

  // WebKit may skip a second CSS background paint when a card opens over
  // an identical field marker. Use the Bag's own cell and sheet dimensions.
  function paintGroundIcon(icon,html) {
    icon.innerHTML=html;
    const cell=icon.querySelector('.ico.material-icon');
    const url=/^url\(["']?(.+?)["']?\)$/.exec(cell?.style.backgroundImage)?.[1];
    if(!url)return;
    const image=icon.ownerDocument.createElement('img');
    image.alt='';
    image.draggable=false;
    image.style.width=cell.style.backgroundSize.split(' ')[0];
    image.style.left=cell.style.backgroundPositionX;
    image.style.top=cell.style.backgroundPositionY;
    image.src=url;
    cell.style.backgroundImage='none';
    cell.append(image);
  }

  function groundWorkspace(id,preview,art,marker,leave) {
    let root,page,host,resize,motion,lastTransform;
    function dismiss(event) {
      if(event.target===host && !page.hidden && !page.inert)leave();
    }
    function place() {
      if(!marker?.isConnected || !page.isConnected || page.hidden)return;
      const area=host.getBoundingClientRect(),anchor=marker.getBoundingClientRect();
      const x=anchor.left+anchor.width/2-area.left;
      const y=anchor.top+anchor.height/2-area.top;
      const w=page.offsetWidth,h=page.offsetHeight,gap=anchor.height/2+5;
      const left=Math.max(8,Math.min(area.width-w-8,x-w/2));
      // A drop at the player's feet otherwise puts the card over their body.
      const underfoot=Math.abs(x-area.width/2)<anchor.width && Math.abs(y-area.height/2)<anchor.height;
      const below=(underfoot || y-gap-h<8) && y+gap+h<=area.height-8;
      const top=Math.max(8,Math.min(area.height-h-8,below?y+gap:y-gap-h));
      page.style.left=Math.round(left)+'px';
      page.style.top=Math.round(top)+'px';
      page.style.setProperty('--tip-x',Math.max(14,Math.min(w-14,x-left))+'px');
      page.dataset.dropSide=below?'below':'above';
    }
    return {
      id:'drop:'+id+':'+JSON.stringify(preview),
      mount(slot) {
        const add=(parent,tag,text)=>{
          const node=slot.ownerDocument.createElement(tag);
          if(text)node.textContent=text;
          parent.append(node);
          return node;
        };
        root=add(slot,'div');
        root.className='ground-preview';
        const icon=add(root,'span');
        icon.setAttribute('aria-hidden','true');
        paintGroundIcon(icon,art(preview.icon));
        const caption=add(root,'div');
        add(caption,'strong',preview.label);
        if(preview.brief)add(caption,'div',preview.brief);
        if(preview.note)caption.setAttribute('aria-description',preview.note);
        page=slot.closest('.menu-ui-page');
        host=page.parentElement;
        host.addEventListener('click',dismiss);
        resize=new ResizeObserver(place);
        resize.observe(host);
        resize.observe(page);
        if(marker){
          // Projection may write the same transform every frame. Only read
          // geometry after a real camera change or a change of card size.
          lastTransform=marker.style.transform;
          motion=new MutationObserver(()=>{
            if(lastTransform===marker.style.transform)return;
            lastTransform=marker.style.transform;
            place();
          });
          motion.observe(marker,{attributes:true,attributeFilter:['style']});
        }
      },
      dispose(){
        host?.removeEventListener('click',dismiss);
        resize?.disconnect();
        motion?.disconnect();
        if(page){
          delete page.dataset.dropSide;
          for(const name of ['left','top','--tip-x'])page.style.removeProperty(name);
        }
        root?.remove();
      }
    };
  }

  function readLoot(input) {
    if(input.contextId==null)return null;
    return input.ground ? groundView(input) : input.satchel ? satchelView(input) : null;
  }

  function feedbackWorkspace(id, victory, { collapseForLoot = false, postAction = false, showPower = true } = {}) {
    let node, review;
    return {
      id: 'loot.feedback:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        node = document.createElement('section');
        const model = victory.comparison;
        const percent = Math.round(Math.max(0, Math.min(1, victory.power ?? 0)) * 100);
        node.setAttribute('aria-label', model?.solution ? 'Query comparison' : 'Query feedback');
        const power = document.createElement('p');
        power.className = 'query-power';
        const tier=victory.attackTier||0;
        const share=victory.xpShare;
        const damage=Math.round(percent*(1-tier*.05));
        power.textContent = tier||share<1
          ? [(tier?'Assist '+tier+' · ':'')+damage+'% damage',share<1?Math.round(100*share)+'% kill XP (rounded)':''].filter(Boolean).join(' · ')
          : percent + '% power · ' + (victory.note || (percent === 100 ? 'Full strength' : percent ? 'Reduced strength' : 'No useful effect'));
        const meter = document.createElement('meter');
        meter.min = 0;
        meter.max = 100;
        meter.value = damage;
        meter.setAttribute('aria-label', tier?'Attack damage':'Query power');
        // Combat Details already opened the review. Only corpse loot needs a toggle.
        if (postAction) {
          const answer = victory.review;
          node.className = 'post-action-sql';
          const solution = model?.solution ? model : { solution: answer.sql, correct: true };
          const summary = document.createElement('summary');
          summary.textContent = 'Explain';
          review = document.createElement('details');
          review.className = 'lesson sql-explain';
          review.append(summary);
          const prompt = document.createElement('p');
          prompt.textContent = answer.task.ask;
          review.append(prompt);
          node.append(queryPair(document, solution, true), review);
          if (!model) review.append(queryPair(document, solution, true));
        } else if (collapseForLoot) {
          review = document.createElement('details');
          review.className = 'loot-sql-review';
          const toggle = document.createElement('summary');
          const grade = victory.grade;
          toggle.textContent = grade === 'correct' ? '✓ SQL correct' :
            grade === 'wrong' ? '× SQL incorrect' :
            grade === 'close' || grade === 'partial' ? '◐ Partial SQL' : 'SQL feedback';
          review.append(toggle);
          node.append(review);
        }
        const content = review ?? node;
        if (showPower) content.append(power, meter);
        if (model) {
          const explanation = document.createElement('p');
          explanation.textContent = model.error || model.message || '';
          if (explanation.textContent) content.append(explanation);
          content.append(postAction ? queryPair(document, model) : queryDisclosure(document, model, victory.compareOpen));
          if (model.counts) {
            const counts = document.createElement('p');
            counts.textContent = model.counts;
            content.append(counts);
          }
        }
        if (postAction) {
          const answer = victory.review;
          const list = document.createElement('ul');
          list.className = 'sql-review-steps';
          for (const step of answer.steps) {
            const item = document.createElement('li');
            item.textContent = step;
            list.append(item);
          }
          if (answer.steps.length) content.append(list);
          if (answer.summary) {
            const summary = document.createElement('p');
            summary.textContent = answer.summary;
            content.append(summary);
          }
        }
        slot.append(node);
      },
      reviewSlot: () => review,
      suspend() {},
      resume() {},
      requestExit: () => ({ status: 'allow' }),
      dispose() { node?.remove(); }
    };
  }

  // Worn leather from the approved preview. Cache the grain independently of game state.
  let leatherArt;
  function satchelSkin(output){
   const W=320,H=266,S=2;
   if(!leatherArt){
   const surface=output.ownerDocument.createElement('canvas');surface.width=W*S;surface.height=H*S;
   const g=surface.getContext('2d');g.scale(S,S);g.lineCap='round';g.lineJoin='round';
   let state=473719;
   const rand=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
   const pat=(d)=>new Path2D(d);
   const fill=(d,col)=>{g.fillStyle=col;g.fill(pat(d))},line=(d,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.stroke(pat(d))};
   function lin(x,y,a,b,...s){const l=g.createLinearGradient(x,y,a,b);for(const [t,c] of s) l.addColorStop(t,c);return l}
   const clip=(d,fn)=>{g.save();g.clip(pat(d));fn();g.restore()};
   function mist(x,y,w,h,c,deg=0){g.save();g.translate(x,y);g.rotate(deg);g.scale(w,h);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,c);r.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()}
   function seam(d){line(d,'#220f0966',1.4);g.setLineDash([2.3,2.9]);line(d,'#dcb28496',.82);g.setLineDash([])}
   function scar(x,y,length,rise,w=1){g.save();g.translate(x,y);g.scale(length/20,rise/5);g.globalAlpha=.43*w;fill('M0 0Q9 2 20 5 Q12 4 0 0','#261308');fill('M2 .5Q11 3.6 18 4.6Q9 4 2 .5','#f2c58e');g.restore()}
   // A flattened carry loop, mostly hidden behind the lid.
   const grip='M93 42Q105 9 129 9Q154 6 190 8C220 9 218 16 233 44L218 41Q214 20 186 20Q125 16 118 27L109 43Z';
   fill(grip,lin(0,8,0,32,[0,'#c18c58'],[.16,'#78492d'],[.43,'#4d2b18'],[.65,'#23150e'],[1,'#160c07']));line(grip,'#1a0d07',1.65);
   line('M102 32Q110 12 132 11Q182 7 205 13Q216 16 224 33','#efc08c7f',1.2);
   // Bellows of the satchel, showing an uneven bottom.
   const back='M19 44Q17 32 40 32L289 36Q303 48 302 76Q306 88 306 101C316 120 311 155 314 178C310 197 317 228 299 242Q286 250 255 251Q203 259 166 258Q117 261 88 256C59 251 38 260 16 239Q4 220 7 193Q5 164 9 141Q7 105 17 83Z';
   fill(back,lin(4,0,314,4,[0,'#26130c'],[.02,'#5e321a'],[.05,'#2a160c'],[.15,'#472717'],[.9,'#3c2215'],[.95,'#271509'],[.98,'#6d4126'],[1,'#2c160b']));line(back,'#160d08',2);
   line('M18 89 Q9 107 11 148 T10 205 Q12 234 29 242 M306 106 Q308 121 309 133 M309 193 Q311 218 299 232','#be885165',1.5);
   const body='M23 58C31 45 79 43 116 44L281 46Q300 57 298 89C303 104 300 119 303 134Q302 143 306 167Q308 187 303 204Q304 227 286 240C273 250 253 245 230 250Q200 255 177 252Q149 255 127 253C98 250 95 256 69 251Q50 249 37 245Q18 240 17 217Q13 195 17 176C11 154 15 131 18 117Q18 80 23 58Z';
   fill(body,lin(0,66,2,255,[0,'#30190c'],[.25,'#804c2e'],[.59,'#916044'],[.81,'#825033'],[.92,'#633a22'],[1,'#422214']));
   clip(body,()=>{
    mist(143,153,144,112,'#c68b5252');
    mist(35,148,21,100,'#c8936070',.06);mist(299,135,19,135,'#241209a9');
    mist(284,61,27,134,'#291109a0',-.08);
    mist(156,106,159,67,'#28120894');mist(54,80,48,105,'#2c1a0b7a');
    mist(140,79,166,15,'#160905bc');
    mist(123,172,181,26,'#37190965',-.01);mist(190,190,80,20,'#c08b5730',.07);
    mist(70,227,91,19,'#44230f8b',.18);mist(89,241,81,9,'#d3915596',.02);
    mist(269,193,76,18,'#401e0c60',-1.1);mist(273,211,47,10,'#d0915a83',-.92);
    mist(278,227,50,6,'#2b1407a6',-.6);mist(288,210,36,4,'#2b160d80',-1.05);
    mist(40,216,61,10,'#341808c2',.84);mist(38,222,64,9,'#c5804f8f',.72);
    mist(23,185,47,5,'#29130978',1.31);mist(36,174,54,5,'#48230d61',1.05);
    seam('M24 88Q17 147 22 186 Q19 221 31 235 C40 245 64 244 87 248Q145 251 183 247Q266 248 283 234Q300 222 299 194Q302 165 296 128L292 86');
    for(let n=0;n<65;n++)scar(rand()<.5?rand()*60:259+rand()*38,96+rand()*146,4+rand()*27,rand()*18-9,.3+rand());
   });
   line(body,'#1f0c0790',1.2);
   line('M23 106Q15 157 20 179M23 230Q29 247 70 249M184 251Q281 251 290 232','#ebba7685',1.3);
   // One tired fold. No decorative rails, metalwork or belts.
   const lid='M14 73Q13 55 16 48C13 40 20 29 38 27Q75 21 100 25Q140 22 179 24C210 23 238 29 263 25Q290 24 300 35L306 49Q304 62 307 72Q304 81 295 80C270 76 247 81 224 80Q194 83 174 81C147 85 125 81 102 81Q64 77 45 81Q24 83 16 78Z';
   g.save();g.translate(1,4);g.shadowColor='#170a05';g.shadowBlur=14;fill(lid,'#201006ba');g.restore();
   fill(lid,lin(0,24,0,83,[0,'#664123'],[.07,'#ad7141'],[.16,'#966039'],[.36,'#704024'],[.84,'#58321c'],[1,'#794927']));
   clip(lid,()=>{
    mist(152,49,126,35,'#4f2c1799');mist(37,55,24,49,'#c2845590',.64);mist(290,61,18,39,'#371a0e99',-.58);
    mist(26,47,31,10,'#36160bba',-.67);mist(43,50,26,5,'#331607b8',-.83);
    mist(52,70,42,4,'#230f08a6',-.38);mist(55,67,35,4,'#c3865786',-.39);
    mist(183,36,90,6,'#4f230db1',.04);mist(186,32,63,5,'#dea8778c',.06);
    mist(259,46,41,6,'#371905a3',.51);mist(257,43,34,6,'#d89e655c',.45);
    seam('M21 45 Q16 64 22 74Q36 78 64 75C102 74 135 80 168 76Q216 78 259 74T300 73');
    for(let i=0;i<32;i++)scar(rand()*260+18,rand()*44+31,6+rand()*17,rand()*20-10,.25+rand()*.75);
   });
   line(lid,'#231108',1.4);
   line('M16 76Q20 83 50 79Q76 77 102 80Q153 84 175 80Q233 82 256 78Q284 76 297 79','#d5a06c99',1.2);
   line('M19 38Q24 29 54 27T100 27M129 24Q155 26 167 25M223 27Q260 30 278 27','#eac48d80',1.7);
   // Multiscale leather grain, spot fading, scuffed corners and a slightly irregular cut.
   const px=g.getImageData(0,0,W*S,H*S),v=px.data,out=g.createImageData(W*S,H*S);
   const noise=Float32Array.from({length:65536},()=>rand()-.5);
   function n(x,y){const a=x|0,b=y|0,u=x-a,t=y-b,h=(a+256*b)&65535;return ((1-u)*noise[h]+u*noise[(h+1)&65535])*(1-t)+((1-u)*noise[(h+256)&65535]+u*noise[(h+257)&65535])*t}
   for(let y=0;y<H*S;y++)for(let x=0;x<W*S;x++){
    const k=4*(x+y*W*S);if(!v[k+3])continue;
    const X=x/S,Y=y/S;
    const l=n(X*.15,Y*.14),m=n(X*.5,Y*.43),s=n(X*1.4,Y*1.2),f=rand()-.5;
    const a=4*(x+Math.round(m*1.8+s*1.2)+(y+Math.round(s*.85+n(X*.33,Y*.33)*1.9))*W*S);
    const wear=(Math.min(1,Math.abs(X-156)/142)**3+Math.max(0,(Y-208)/52)**2);
    const shade=(f*10+s*14+m*11+l*15+22*n(X*.034,Y*.053)+14*n(X*.064,Y*.09))+wear*Math.max(0,1.2*l+f*.35+m-.13)*64;
    for(let c=0;c<3;c++)out.data[k+c]=v[a+c]*.94+shade*(1-.09*c);
    out.data[k+3]=v[a+3];
   }
   g.putImageData(out,0,0);leatherArt=surface;
   }
   const height=[206,241,275][Number(output.parentElement.dataset.satchel)];
   output.width=W*S;output.height=height*S;
   const ctx=output.getContext('2d');
   for(const [y,dh,z,sh] of [[0,72,0,81],[72,height-105,81,145],[height-33,33,226,40]])
     ctx.drawImage(leatherArt,0,z*S,W*S,sh*S,0,y*S,W*S,dh*S);
  }

  function satchelWorkspace(id, size) {
    let canvas,root;
    return {
      id:'satchel:'+id,
      mount(slot) {
        root=slot.closest('.menu-ui-page');
        root.dataset.satchel=String(size);
        canvas=slot.ownerDocument.createElement('canvas');
        canvas.className='satchel-leather';
        canvas.setAttribute('aria-hidden','true');
        root.prepend(canvas);
        satchelSkin(canvas);
      },
      dispose() {
        canvas?.remove();
        if(root)delete root.dataset.satchel;
      }
    };
  }

  return { pages, readLoot, groundWorkspace, feedbackWorkspace, queryDisclosure, satchelFor, liveParts, walkedAway, livePage, arrange, satchelWorkspace, changeCount, split };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityLoot;
