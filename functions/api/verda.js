// Cloudflare Pages Function. Only public, fixed English sources are fetched.
// Never forward user parameters, headers, or arbitrary HTML to either side.
const origin='https://worldofverda.com';
const limit=2500000;

function plain(input){
  return input.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/gi,' ')
    .replace(/&times;|&#215;/gi,'×').replace(/&ndash;|&#8211;/gi,'–')
    .replace(/&amp;/gi,'&').replace(/&#39;|&apos;|&#x27;/gi,"'")
    .replace(/\s+/g,' ').replace(/\s*×\s*/g,' ×').trim();
}
function rows(html){
  // Strict data-only extraction. A changed table shape uses the bundled snapshot.
  const list=[];
  for (const [row] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr\s*>/gi)){
    const cells=Array.from(row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi),x=>plain(x[1]));
    if(cells.length&&cells.every(c=>c.length>0&&c.length<=200&&!/[<>{}]/.test(c)))list.push(cells);
  }
  return list;
}
function news(html){
  const ids=Array.from(html.matchAll(/href\s*=\s*["'](?:https:\/\/worldofverda\.com)?\/news\/patch-(\d{4}-\d\d-\d\d(?:-\d{1,3})?)\/?["']/gi),m=>m[1]);
  return ids.filter(id=>{
    const date=new Date(id.slice(0,10)+'T00:00:00Z');
    return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===id.slice(0,10);
  }).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))[0]||null;
}
function daily(html){
  const slots=rows(html).filter(row=>row.length===3&&/^Day\s*\d+/i.test(row[0]));
  return slots.length===28&&slots.every(([d,r,v],i)=>
    Number(d.match(/\d+/)[0])===i+1 && /×\d+/.test(r)&&/^Travel Ticket ×\d+$/i.test(v))
      ?slots.map(row=>row.slice(1)):null;
}
function tower(html){
  const floors=rows(html).filter(row=>row.length===3&&/^\d+\s*·\s*Lv\s*\d+$/i.test(row[0]));
  return floors.length===10&&floors.every(([d,name,reward],i)=>
    parseInt(d)===(i+1)*10&&/^[a-z' -]+$/i.test(name)&&/×\d+/.test(reward))?floors:null;
}
function prices(html){
  const items=[];
  for(const row of rows(html)){
    if(row.length!==4||!/^×\d+$/.test(row[1]))continue;
    const m=row[2].match(/^([\d,]+)\s*[–-]\s*([\d,]+)\s+Gold$/i);
    if(!m||/card\b.*random/i.test(row[0]))continue;
    const lo=Number(m[1].replaceAll(',','')),hi=Number(m[2].replaceAll(',',''));
    if(lo>0&&hi>=lo&&hi<=1e9)items.push([row[0].replace(': ',' · '),row[1],m[1]+'–'+m[2]]);
  }
  return items.slice(0,100);
}
async function pull(path,parse){
  try{
    const r=await fetch(origin+path,{redirect:'manual',headers:{Accept:'text/html','Accept-Language':'en'},signal:AbortSignal.timeout(6000)});
    if(r.status!==200||!r.headers.get('content-type')?.includes('text/html')||Number(r.headers.get('content-length'))>limit)return null;
    const text=await r.text();
    if(!text||text.length>limit)return null;
    return parse(text);
  }catch{return null}
}
async function refresh(){
  const [patch,login,towerRows,ranges]=await Promise.all([
    pull('/news',news),pull('/wiki/guide/daily',daily),
    pull('/wiki/dungeons/tower',tower),pull('/wiki/guide/wanderer',prices)
  ]);
  return {patch,login,tower:towerRows,prices:ranges||[],checkedAt:Date.now()};
}
export async function onRequestGet({request,waitUntil}){
  const cache=globalThis.caches?.default;
  // Rotate the key at 00:00 server time even if the old TTL has not expired.
  const serverDay=Math.floor((Date.now()+25200000)/86400000);
  const key=new Request(new URL('/api/verda?day='+serverDay+'&v=14',request.url));
  let data=null;
  if(cache)try{data=await (await cache.match(key))?.json()}catch{}
  if(!data){
    data=await refresh();
    const ttl=data.patch&&data.login&&data.tower&&data.prices.length?1800:600;
    if(cache)waitUntil(cache.put(key,Response.json(data,{headers:{'cache-control':'public, max-age='+ttl}})).catch(()=>{}));
  }
  return Response.json({...data,version:1,now:Date.now()},{headers:{
    'cache-control':'no-store','x-content-type-options':'nosniff'
  }});
}
