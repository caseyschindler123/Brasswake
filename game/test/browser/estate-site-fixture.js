// Read the active atlas so estate and visual cases select real terrain after a map revision.
async function installEstateSiteFixture(page) {
  await page.addInitScript(() => {
    window.estateFixtureSites = function* (region, radius=230, step=3) {
      const [cx,cy]=Scene.towns()[region],{world}=Scene.debug();
      for(let distance=24;distance<=radius;distance+=step){
        for(let offset=-distance;offset<=distance;offset+=step){
          for(const [x,y] of [[cx+offset,cy-distance],[cx+offset,cy+distance],
            [cx-distance,cy+offset],[cx+distance,cy+offset]]){
            if(x<8||y<8||x>=world.w-20||y>=world.h-20||Geography.inTown(x,y,4))continue;
            const i=y*world.w+x;
            if(world.t[i]<=1&&world.seen[i]&&Scene.estateRegion(x,y)===region)yield [x,y];
          }
        }
      }
    };
  });
}
module.exports={installEstateSiteFixture};
