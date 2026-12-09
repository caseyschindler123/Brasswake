const FieldGuideView = (() => {
  function status(page) {
    const label=page.status==='confirmed'?'Personally confirmed · '+page.total:
      page.status==='reported'?'Reported · awaiting your confirmation':'No personal record';
    return '<p class="field-status">'+label+'</p>';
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
  return {status,plate,history};
})();
if(typeof module!=='undefined')module.exports=FieldGuideView;
