/* Buyer limits are charged by productive interval, independently of calendar quotes. */
const RegionalMarkets = (() => {
  const seasons = ['spring','summer','autumn','winter'];
  const curves = {
    grain:[110,100,80,135], vegetables:[115,85,85,145], plants:[90,95,110,140],
    fish:[95,90,85,125], hides:[90,80,115,140], wood:[90,80,110,140], seeds:[130,105,85,95]
  };
  const interval = 12 * 60000;
  const directProduceBudget=120;
  const produceCaps={grain:18,vegetables:16,plants:8,seeds:10,fish:8};
  function produceLimit(product,group,demand) {
    if(product==='crop:oats')return 5;
    const limit=produceCaps[group]||8;
    return Math.min(limit,Math.max(2,Math.ceil(4*demand)));
  }
  const fresh = () => ({buyers:{}});
  function modifier(group, calendar) {
    const curve = curves[group];
    const index = seasons.indexOf(calendar?.season);
    if (!curve || index < 0) return 1;
    const day = Math.min(10,Math.max(1,calendar.day || 1)) + Math.min(1,Math.max(0,calendar.fraction || 0));
    if (day <= 3) return (curve[index] + (curve[(index+3)%4]-curve[index])*(3-day)/4)/100;
    if (day >= 8) return (curve[index] + (curve[(index+1)%4]-curve[index])*(day-8)/6)/100;
    return curve[index]/100;
  }
  const price = (base, group, calendar) => Math.max(1,Math.round(base*modifier(group,calendar)));
  function balance(state, buyer, time, budget) {
    const period = Math.floor(time/interval), saved = state?.buyers[buyer];
    return {period, gold:Math.max(0,budget-(saved?.period===period?saved.gold:0)),
      units:saved?.period===period?saved.units:{}};
  }
  function quote(state, {buyer, product, time, budget, max, base, group, calendar}) {
    const available = balance(state,buyer,time,budget);
    const unit = price(base,group,calendar);
    return {buyer, product, period:available.period, price:unit, max:Math.max(0,
      Math.min(max-(available.units[product]||0),Math.floor(available.gold/unit)))};
  }
  function charge(state, options, quantity, reviewed) {
    const live = quote(state,options);
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > live.max ||
      !reviewed || ['buyer','product','period','price'].some(key => reviewed[key]!==live[key])) return false;
    const old = state.buyers[live.buyer];
    const same = old?.period === live.period;
    const units = {...(same?old.units:{})};
    units[live.product] = (units[live.product]||0)+quantity;
    state.buyers[live.buyer] = {period:live.period, gold:(same?old.gold:0)+quantity*live.price, units};
    return true;
  }
  return Object.freeze({fresh, modifier, price, balance, quote, charge, directProduceBudget, produceLimit});
})();
if (typeof module !== 'undefined') module.exports = RegionalMarkets;
