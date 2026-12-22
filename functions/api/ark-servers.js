// Public ASA directory adapter. No user-supplied URL, tracking, credentials or raw data export.
export const SOURCE = 'https://cdn2.arkdedicated.com/servers/asa/officialserverlist.json';
export const REFRESH_MS = 120_000;
export const ROW_STALE_MS = 300_000;
export const RETAIN_MS = 1_800_000;
const LIMIT = 5_000_000;
const MAX_ROWS = 8000;
const MAPS = {TheIsland_WP:'The Island',ScorchedEarth_WP:'Scorched Earth',Aberration_WP:'Aberration',TheCenter_WP:'The Center',Extinction_WP:'Extinction',Ragnarok_WP:'Ragnarok',Valguero_WP:'Valguero',Astraeos_WP:'Astraeos',Genesis_WP:'Genesis Part 1',LostColony_WP:'Lost Colony',Dragontopia_WP:'Dragontopia',BobsMissions_WP:'Club ARK'};
const safe = (s,max=120) => typeof s==='string' && s.length<=max && /^[A-Za-z0-9 _().+\-]+$/.test(s) ? s.trim():null;
const num = (n,max=10000) => Number.isInteger(n)&&n>=0&&n<=max?n:null;
const boolMode = n => n===1||n===true?'PvE':n===0||n===false?'PvP':null;
export function normalizeDirectory(raw, now=Date.now(), modified=null){
  if(!Array.isArray(raw)||!raw.length||raw.length>MAX_ROWS)throw Error('Invalid directory');
  const seen=new Map();
  let duplicates=0;
  for(const r of raw){
    if(!r||typeof r!=='object'||!(r.IsOfficial===1||r.IsOfficial==='1'||r.IsOfficial===true))continue;
    const name=safe(r.Name) || safe(r.SessionName)?.replace(/ - \(v[0-9.]+\)$/i,'');
    // Include ordinary public regions and announced expiring networks, not QA/diagnostic/private names.
    const region=name?.match(/^(?:Expires[A-Za-z0-9]+-)?(NA|EU|Asia|OC|SA)-/i)?.[1];
    if(!region||!/\d/.test(name))continue;
    const mapCode=safe(r.MapName,80); if(!mapCode)continue;
    const capacity=num(r.MaxPlayers),players=num(r.NumPlayers);
    const id=name.toLowerCase();
    const updatedAt=Number.isSafeInteger(r.LastUpdated)&&r.LastUpdated>=Date.UTC(2020,0,1)&&r.LastUpdated<=now+60_000?r.LastUpdated:null;
    const networkMode=name.match(/^(?:Expires[A-Za-z0-9]+-)?(?:NA|EU|Asia|OC|SA)-(PVE|PVP)(?:-|\d)/i)?.[1];
    const sessionMode=boolMode(r.SessionIsPve);
    const mode=networkMode?(networkMode.toUpperCase()==='PVE'?'PvE':'PvP'):sessionMode;
    const item={id,name,map:Object.hasOwn(MAPS,mapCode)?MAPS[mapCode]:mapCode.replace(/_WP$/,''),region:region.toUpperCase()==='ASIA'?'Asia':region.toUpperCase(),mode:mode||'Unknown',
      sessionMode,players,capacity:capacity>0?capacity:null,ping:num(r.ServerPing,60000)>0?num(r.ServerPing,60000):null,updatedAt};
    const old=seen.get(id);
    if(old){duplicates++;if((old.updatedAt??0)>=(updatedAt??0))continue;}
    seen.set(id,item);
  }
  if(!seen.size)throw Error('No valid public servers');
  const servers=Array.from(seen.values());
  return {version:1,source:'Studio Wildcard public ASA directory',fetchedAt:now,sourceModifiedAt:modified,refreshMs:REFRESH_MS,rowStaleMs:ROW_STALE_MS,retentionMs:RETAIN_MS,excluded:raw.length-servers.length,duplicates,servers};
}
export async function boundedJSON(response){
  if(!response.ok||!response.headers.get('content-type')?.toLowerCase().includes('application/json')||Number(response.headers.get('content-length'))>LIMIT||!response.body)throw Error('Invalid upstream response');
  const reader=response.body.getReader(),decoder=new TextDecoder();let n=0,text='';
  try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>LIMIT)throw Error('Response too large');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}
  finally{await reader.cancel().catch(()=>{});}
}
const json = (obj,status=200,cache='no-store') => new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache,'X-Content-Type-Options':'nosniff'}});
const cacheKey = request => new Request(new URL('/api/ark-servers/__snapshot-v1',request.url),{method:'GET'});
const retryKey = request => new Request(new URL('/api/ark-servers/__retry-v1',request.url),{method:'GET'});
export function createHandler({fetcher=fetch,getCache=()=>globalThis.caches?.default,clock=()=>Date.now()}={}){
  // In-flight coalescing within isolate; server-side Cache API shared within edge location.
  let inflight=null, memory=null, retryUntil=0;
  async function cached(cache,key){try{return await cache?.match(key)}catch{return null}}
  async function put(cache,key,response){try{await cache?.put(key,response)}catch{/* Safe fallback: no cache available */}}
  function age(snapshot,now){return now-snapshot.fetchedAt}
  function serve(snapshot,now,failed=false){return json({...snapshot,state:failed||age(snapshot,now)>=REFRESH_MS?'stale':'fresh'},200,'private, max-age=15')}
  async function collect(cache,key,retry,now){
    try{
      const upstream=await fetcher(SOURCE,{redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
      const raw=await boundedJSON(upstream);
      const stamp=Date.parse(upstream.headers.get('last-modified')||'');
      const fetched=clock(),modified=Number.isFinite(stamp)&&stamp<=fetched+60000?stamp:null;
      const result=normalizeDirectory(raw,fetched,modified);
      memory=result;
      const stored=json({...result,state:'fresh'},200,'public, max-age=1800');
      stored.headers.set('X-GameCycle-Fetched-At',String(result.fetchedAt));
      await put(cache,key,stored);
      return result;
    }catch{
      retryUntil=clock()+60_000;
      await put(cache,retry,json({retry:true},200,'public, max-age=60'));
      return null;
    }
  }
  return async function handle(request,env={}){
    // Explicit opt-in only after source permission / production review. No public preview by default.
    if(env.ARK_SERVER_BROWSER_ENABLED!=='true'||env.ARK_SOURCE_AUTHORIZED!=='true')return json({version:1,state:'disabled',message:'Live directory awaiting source authorization.'},503);
    const now=clock(),cache=getCache(),key=cacheKey(request),retry=retryKey(request);
    let snapshot=memory;
    try{
      const old=await cached(cache,key);
      if(old){
        const stamp=Number(old.headers.get('X-GameCycle-Fetched-At'));
        if(Number.isSafeInteger(stamp)&&now-stamp>=0&&now-stamp<REFRESH_MS&&(!snapshot||stamp>=snapshot.fetchedAt)){
          const headers=new Headers(old.headers);headers.set('Cache-Control','private, max-age=15');
          return new Response(old.body,{status:200,headers});
        }
        const saved=await old.json();if(!snapshot||saved.fetchedAt>snapshot.fetchedAt)snapshot=saved;
      }
    }catch{}
    if(snapshot&&age(snapshot,now)<REFRESH_MS&&age(snapshot,now)>=0)return serve(snapshot,now);
    if(now>=retryUntil&&!(await cached(cache,retry))){
      if(!inflight)inflight=collect(cache,key,retry,now).finally(()=>{inflight=null;});
      const fresh=await inflight;
      if(fresh)return serve(fresh,clock());
    }
    if(snapshot&&age(snapshot,now)>=0&&age(snapshot,now)<RETAIN_MS)return serve(snapshot,now,true);
    return json({version:1,state:'unavailable',message:'No recent directory snapshot. Please retry later.'},503);
  };
}
const handler=createHandler();
export async function onRequestGet({request,env}){return handler(request,env)}
