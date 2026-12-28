/* Activity state determines the Circle only. Supply a fresh, independent seed. */
const FarmTasks = (() => {
  function at(circle, seed) {
    const course = typeof Learning === 'undefined' ? require('./learning') : Learning;
    return course.business(circle,seed);
  }
  return {at, taming:(_species,circle,seed)=>at(circle,seed)};
})();
if (typeof module!=='undefined') module.exports=FarmTasks;
