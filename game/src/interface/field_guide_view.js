const FieldGuideView = (() => {
  function status(page) {
    return '<p class="field-status">'+statusLabel(page)+'</p>';
  }
  function statusLabel(page) {
    return page.status==='confirmed'?'Personally confirmed · '+page.total:
      page.status==='reported'?'Reported · awaiting your confirmation':'No personal record';
  }
  function plate(id,entry,image,esc,thumbnail=false) {
    if(!image)return '';
    return '<img class="'+(thumbnail?'farm-portrait':'field-plate')+'" data-species="'+esc(id)+
      '" src="'+esc(image)+'" alt="'+(thumbnail?'':esc(entry.name+' illustration'))+
      '" decoding="async"'+(thumbnail?' loading="lazy"':'')+'>';
  }
  function history(page, host, regions) {
    const {esc,region,mapSize,range,earlierRange}=host;
    const marksFor=(space,[width,height])=>page.cells.filter(c=>c.space===space&&c.x<width&&c.y<height).map(c=>'<span class="field-heat field-heat-'+Math.min(c.count,3)+
      '" style="left:'+((c.x+12)/width*100)+'%;top:'+((c.y+12)/height*100)+'%">'+c.count+'</span>').join('');
    const marks=marksFor('world',mapSize);
    const earlierMarks=marksFor('earlier-map',[768,1152]);
    const legend=marks?'<p class="cap2">Personal encounters · darker marks show more visits</p>':'';
    const earlier=earlierMarks&&earlierRange?'<details><summary>Earlier map sightings</summary><div class="field-map">'+
      earlierRange(regions)+'<div aria-hidden="true" class="field-map-marks">'+earlierMarks+'</div></div></details>':'';
    const location=c=>c.space==='world'?'map':c.space==='earlier-map'?'earlier map':'offshore';
    const areas=page.cells.length?'<details><summary>Recorded locations</summary><ul>'+page.cells.map(c=>
      '<li>'+esc(region(c.region))+' · '+esc(location(c))+' '+c.x+', '+c.y+' · '+c.count+'</li>').join('')+'</ul></details>':'';
    return '<div class="field-map-section"><div class="field-map">'+range(regions)+
      '<div aria-hidden="true" class="field-map-marks">'+marks+'</div></div>'+
      '<p class="cap2">Known range · '+regions.map(r=>esc(region(r))).join(', ')+'</p>'+legend+
      (page.historical?'<p class="cap2">'+page.historical+' earlier catches with unknown locations</p>':'')+earlier+areas+'</div>';
  }
  function personalHistory(page,host) {
    const older=page.cells.filter(c=>c.space==='earlier-map');
    const text=page.cells.map(c=>'<li>'+host.esc(host.region(c.region))+' · '+
      (c.space==='world'?'map':c.space==='earlier-map'?'earlier map':'offshore')+' '+c.x+', '+c.y+' · '+c.count+'</li>').join('');
    const old=older.length&&host.earlierRange?'<details><summary>Earlier map sightings</summary><div class="field-map">'+
      host.earlierRange([...new Set(older.map(c=>c.region))])+'<div class="field-map-marks">'+older.map(c=>
        '<span class="field-heat" style="left:'+((c.x+12)/768*100)+'%;top:'+((c.y+12)/1152*100)+'%">'+c.count+'</span>').join('')+'</div></div></details>':'';
    return (page.historical?'<p>'+page.historical+' earlier catches with unknown locations</p>':'')+old+
      (text?'<details><summary>Recorded locations · approximate areas</summary><ul>'+text+'</ul></details>':'');
  }
  const activity = { plants:'Plant sightings', creatures:'Creature sightings', fishing:'Fish landed' };
  function progress(book, page) {
    if (!Object.hasOwn(activity,book) || !Number.isSafeInteger(page?.total) || page.total<0) return '';
    const report=page.status==='reported'?' · Reported locally':'';
    return '<span class="field-progress">'+activity[book]+' · '+page.total+report+'</span>';
  }
  function detail({book,page,portrait,facts,actions='',host,regions}) {
    const entries=[...facts];
    if(page.status==='confirmed'||page.status==='reported'){
      entries.push(['Record',statusLabel(page),'field-status']);
    }
    if(Object.hasOwn(activity,book)&&Number.isSafeInteger(page.total)&&page.total>=0){
      entries.push([activity[book],page.total]);
    }
    const rows=entries.filter(([,value])=>value!==undefined&&value!==null&&value!=='').map(([label,value,className])=>
      '<div><dt>'+host.esc(label)+'</dt><dd'+(className?' class="'+className+'"':'')+'>'+host.esc(String(value))+'</dd></div>').join('');
    return '<div class="field-plate-section">'+portrait+
      '<div class="field-plate-facts"><dl class="field-fact-list">'+rows+'</dl>'+actions+'</div></div>'+
      (page.rank?personalHistory(page,host):history(page,host,regions));
  }
  function row({name,portrait,book,page,skill,location,bestWeight,esc}) {
    const facts=[skill,location,bestWeight===undefined?'':bestWeight].filter(Boolean).map(esc);
    return portrait+'<span><span class="creature-book-id"><strong>'+esc(name)+'</strong></span>'+
      '<small>'+facts.join(' · ')+'</small>'+progress(book,page)+'</span>';
  }
  // Materialize just one spread. Other entries retain a stable identity for
  // search, adjacent page turns and returning to the same index.
  const spread = 8;
  function index(records, {all=false, query='', start=0}={}) {
    const term = query.trim().toLowerCase();
    const visible = records.filter(row => (all || row.known) &&
      (!term || row.label.toLowerCase().includes(term) || row.known && row.matches?.(term)));
    const page = Math.max(0, Math.min(Math.floor(start / spread), Math.ceil(visible.length / spread)-1));
    return {page, pages:Math.ceil(visible.length/spread), discovered:records.filter(row=>row.confirmed).length,
      entries:visible.slice(page*spread,(page+1)*spread), order:visible.filter(row=>row.known).map(row=>row.id)};
  }

  function swipe(root) {
    let start;
    const down = event => {
      start = event.isPrimary && event.button===0 && !event.target.closest('input,summary')
        ? [event.pointerId,event.clientX,event.clientY] : null;
    };
    const up = event => {
      if (!start || start[0]!==event.pointerId || event.type==='pointercancel') return;
      const dx=event.clientX-start[1], dy=event.clientY-start[2];
      start=null;
      if (Math.abs(dx)<48 || Math.abs(dx)<1.6*Math.abs(dy)) return;
      const action = dx>0 ? 'guide.previous' : 'guide.next';
      const turn = root.querySelector('[data-menu-action="'+action+'"]:not([aria-disabled="true"])');
      // A browser can synthesize a click on the original row after a swipe.
      const stop = e => { e.stopImmediatePropagation(); e.preventDefault(); };
      turn?.click();
      root.addEventListener('click',stop,{capture:true,once:true});
      setTimeout(()=>root.removeEventListener('click',stop,true),240);
    };
    root.addEventListener('pointerdown',down);
    root.addEventListener('pointerup',up);
    return () => {
      root.removeEventListener('pointerdown',down);
      root.removeEventListener('pointerup',up);
    };
  }

  function controls(doc, state, refresh) {
    const bar=doc.createElement('div');
    bar.className='field-index-controls';
    for (const [title,all] of [['Discovered',false],['Show all',true]]) {
      const button=doc.createElement('button');
      button.type='button';
      button.textContent=title;
      button.className='menu-ui-button';
      button.setAttribute('aria-pressed',String(all===state.all));
      button.onclick=()=>{
        state.all=all;
        state.start=0;
        for (const other of bar.querySelectorAll('button')) other.setAttribute('aria-pressed', String(button===other));
        refresh();
      };
      bar.append(button);
    }
    const search=doc.createElement('input');
    search.type='search';
    search.placeholder='Search';
    search.setAttribute('aria-label','Find a species');
    search.value=state.query;
    search.oninput=()=>{state.query=search.value;state.start=0;refresh();};
    bar.append(search);
    return bar;
  }

  function spreadView(doc,{book,name,rank,image,facts,stats,note}) {
    const root=doc.createElement('div');
    const add=(parent,tag,copy,css)=>{
      const e=doc.createElement(tag);
      if (copy!=null) e.textContent=copy;
      if (css) e.className=css;
      parent.append(e);
      return e;
    };
    root.className='field-study';
    root.dataset.book=book;
    const sheet=add(root,'section',null,'study-book');
    const paper=add(sheet,'img',null,'study-paper');
    paper.alt='';
    paper.draggable=false;
    paper.src='art/ui/open-tome.webp';
    const left=add(sheet,'div',null,'study-left');
    add(left,'h3',name);
    const figure=add(left,'figure',null,book==='creatures'?'creature-paper':'');
    if (image) figure.append(image);
    add(left,'em',rank);
    const right=add(sheet,'div',null,'study-right');
    add(right,'h4',{creatures:'Field notes',plants:'Plant notes',fishing:'Fishing notes',birds:'Bird calls'}[book]);
    if (note) {
      // An identification can precede the first sighting. Keep the range private.
      for (const text of note) add(right,'div',text,'study-identification');
      return root;
    }
    const list=add(right,'dl');
    for (const [key,value] of facts) {
      add(list,'dt',key);
      add(list,'dd',value || '—');
    }
    const counts=add(right,'div',null,'study-records');
    for (const [key,value] of stats) {
      const record=add(counts,'div');
      add(record,'strong',value);
      add(record,'span',key);
    }
    return root;
  }
  return {status,plate,history,progress,detail,row,index,spread,swipe,controls,spreadView};
})();
if(typeof module!=='undefined')module.exports=FieldGuideView;
