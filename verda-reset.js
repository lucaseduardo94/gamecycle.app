// All game dates are fixed to UTC+7. Display zones never change a reset boundary.
const VerdaReset = (() => {
  const hour = 3600000, day = 24*hour, shift = 7*hour;
  const iso = ms => new Date(ms+shift).toISOString().slice(0,10);
  const festivalStart = Date.parse('2026-12-11T00:00:00+07:00');
  const festivalEnd = Date.parse('2027-01-17T00:00:00+07:00');
  const slots = [[0,'boss'],[12,'boss'],[18,'boss'],[20,'pvp'],[21,'boss'],[22,'pvp']];
  function cycle(ms) {
    const start = Math.floor((ms+shift)/day)*day-shift;
    const monday = start - (new Date(start+shift).getUTCDay()+6)%7*day;
    const week = iso(monday), date=iso(start);
    const events = slots.map(([h,kind]) => {
      const t = start + h*hour;
      return {kind, at:t<=ms ? t+day : t};
    }).sort((a,b)=>a.at-b.at);
    return {date, week, month:date.slice(0,7), start, monday, daily:start+day,
      weekly:monday+7*day, 
      festival:ms>=festivalStart && ms<festivalEnd, events};
  }
  function clock(duration) {
    const s=Math.max(0,Math.ceil(duration/1000)), days=Math.floor(s/86400);
    const hms=[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
    return (days ? days+'d ' : '') + hms.map(n=>String(n).padStart(2,'0')).join(':');
  }
  const sale=(gold,vip)=>gold-Math.ceil(gold*(vip?10:30)/100);
  const chance=(pct,n)=>100*(1-Math.pow(1-pct/100,n));
  return {cycle,clock,day,festivalStart,festivalEnd,sale,chance};
})();
if(typeof module!=='undefined') module.exports=VerdaReset;
