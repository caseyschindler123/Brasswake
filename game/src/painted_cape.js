/* A continuous travelling cloak. Character depth determines arm occlusion. */
const PaintedCape = (() => {
  const file='painted-two-body/travelling-cape.webp';
  const frame={r:[0,0,160,200],m:[0,200,160,200]};
  const isFitted=slot=>slot.id===10 && slot.bank?.doll?.file?.includes('-cloak-travelling.');
  function draw(g,image,pose,direction=0,state='idle',phase=0,paper=false) {
    const [top,cx,head]=pose.head;
    const side=[0,-.71,-1,-.71,0,.71,1,.71][direction];
    const rear=direction>=3 && direction<=5;
    const speed=state==='run'?1:state==='walk'?.38:0;
    const width=head*(paper?3.82:3.58)*(1-.52*Math.abs(side));
    const height=head*(paper?4.7:4.25)*(state==='sit'?.68:1);
    const ripple=Math.sin(phase*2*Math.PI)*speed;
    const y=top+head*(paper?1.75:rear?1.32:1.53);
    const x=cx-side*head*(paper?0:.42);
    const rows=Math.max(1,Math.round(height));
    for(let row=0;row<rows;row++){
      const t=(row+.5)/rows,trail=-side*head*(.45+speed*1.15)*t*t;
      const sway=head*ripple*.16*t*t;
      const sy=row*image.height/rows;
      g.drawImage(image,0,sy,image.width,image.height/rows,x+trail+sway-width/2,y+row,width,1.03);
    }
  }
  return {file,frame,isFitted,draw};
})();
