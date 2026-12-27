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
  return {status,plate,history,progress,detail,row};
})();
if(typeof module!=='undefined')module.exports=FieldGuideView;
