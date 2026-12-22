import {SOURCE,boundedJSON,normalizeDirectory,ROW_STALE_MS} from './ark-servers.js';
// One centrally scheduled sample per two-hour UTC slot. No history prior to collection.
export const STEP=7200000, RETENTION=30*86400000, SHARDS=16;
const MAX_ENCODED=512000, MAX_DELAY=600000;
const ranges={'24h':86400000,'7d':604800000,'30d':RETENTION};
const validId=id=>typeof id==='string'&&/^[a-z0-9 _().+\-]{1,120}$/.test(id);
export const slotOf=t=>Math.floor(t/STEP)*STEP;
export function shardFor(id){let hash=2166136261;for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);return (hash>>>0)%SHARDS;}
const enabled=env=>env.ARK_ANALYTICS_ENABLED==='true'&&env.ARK_SERVER_BROWSER_ENABLED==='true'&&env.ARK_SOURCE_AUTHORIZED==='true'&&!!env.ARK_HISTORY;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function pack(snapshot,now){
  if(!snapshot||!Array.isArray(snapshot.servers)||snapshot.servers.length>8000||!Number.isSafeInteger(snapshot.fetchedAt)||snapshot.fetchedAt>now+60000||now-snapshot.fetchedAt>ROW_STALE_MS)throw Error('Invalid snapshot');
  const shards=Array.from({length:SHARDS},()=>Object.create(null)),top=[];let population=0,reported=0;
  const seen=new Set();
  for(const row of snapshot.servers){
    if(!row||!validId(row.id)||seen.has(row.id)||!Number.isInteger(row.players)||row.players<0||row.players>10000||!Number.isSafeInteger(row.updatedAt)||row.updatedAt>now+60000||now-row.updatedAt>=ROW_STALE_MS)continue;
    seen.add(row.id);
    const capacity=Number.isInteger(row.capacity)&&row.capacity>0&&row.capacity<=10000?row.capacity:null;
    shards[shardFor(row.id)][row.id]=[row.players,capacity,row.updatedAt];
    population+=row.players;reported++;
    top.push({id:row.id,name:row.name,players:row.players,capacity});
  }
  if(!reported)throw Error('No recent valid reports');
  const payloads=shards.map(s=>JSON.stringify(s));
  if(payloads.reduce((sum,p)=>sum+new TextEncoder().encode(p).length,0)>MAX_ENCODED)throw Error('Snapshot storage budget exceeded');
  top.sort((a,b)=>b.players-a.players||a.id.localeCompare(b.id));
  return {payloads,reported,population,leaderboard:top.slice(0,20)};
}
export async function collect(env,scheduledTime,{clock=()=>Date.now(),fetcher=fetch}={}){
  if(!enabled(env))return {state:'disabled'};
  const now=clock();
  if(!Number.isSafeInteger(scheduledTime)||scheduledTime>now+60000||now-scheduledTime>MAX_DELAY||slotOf(scheduledTime)!==slotOf(now))return {state:'skipped-delay'};
  const slot=slotOf(scheduledTime),db=env.ARK_HISTORY;
  if(await db.prepare('SELECT slot FROM ark_history_runs WHERE slot=?').bind(slot).first())return {state:'duplicate'};
  // Fixed source, no historic backfill, no user trigger, no extra origin calls on retry.
  const response=await fetcher(SOURCE,{redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  const raw=await boundedJSON(response),captured=clock();
  if(slotOf(captured)!==slot||captured-now>MAX_DELAY)return {state:'skipped-delay'};
  const result=pack(normalizeDirectory(raw,captured),captured);
  const statements=result.payloads.map((p,i)=>db.prepare('INSERT OR IGNORE INTO ark_history_shards(shard,slot,payload) VALUES(?,?,?)').bind(i,slot,p));
  statements.push(db.prepare('INSERT OR IGNORE INTO ark_history_runs(slot,captured_at,reported,population,leaderboard) VALUES(?,?,?,?,?)').bind(slot,captured,result.reported,result.population,JSON.stringify(result.leaderboard)));
  // Atomic batch and aligned pruning. A failed batch has no fabricated run.
  statements.push(db.prepare('DELETE FROM ark_history_shards WHERE slot<=?').bind(slot-RETENTION),db.prepare('DELETE FROM ark_history_runs WHERE slot<=?').bind(slot-RETENTION));
  await db.batch(statements);
  return {state:'stored',slot,reported:result.reported};
}
export function aggregate(rows,start,end){
  if(!rows.length)return {points:[],observed:0,expected:0,coverage:null,peak:null,average:null,observedDrops:0,largestDrop:null};
  const bySlot=new Map(rows.map(r=>[r.slot,r])),first=Math.max(start,rows[0].slot);
  const points=[];let count=0,sum=0,peak=null,previous=null,observedDrops=0,largestDrop=null;
  for(let slot=first;slot<=end;slot+=STEP){
    const r=bySlot.get(slot),parsed=r?.sample?JSON.parse(r.sample):null;
    const players=Array.isArray(parsed)&&Number.isInteger(parsed[0])&&parsed[0]>=0?parsed[0]:null;
    if(players!==null){count++;sum+=players;peak=peak===null?players:Math.max(peak,players);}
    if(previous!==null&&players!==null&&players<previous){observedDrops++;largestDrop=Math.max(largestDrop??0,previous-players);}
    previous=players;
    points.push({slot,capturedAt:r?.captured_at??null,players,capacity:players===null?null:parsed[1],reportedAt:players===null?null:parsed[2],state:players===null?'unknown':'reported'});
  }
  return {points,observed:count,expected:points.length,coverage:Math.round(count/points.length*100),peak,average:count?Math.round(sum/count*10)/10:null,observedDrops,largestDrop};
}
export async function onRequestGet({request,env}){
  if(!enabled(env))return json({version:1,state:'disabled',message:'History collection is not enabled.'},503);
  const url=new URL(request.url),id=url.searchParams.get('server'),range=url.searchParams.get('range')||'24h';
  if((id!==null&&!validId(id))||!Object.hasOwn(ranges,range))return json({version:1,state:'invalid'},400);
  const db=env.ARK_HISTORY,end=slotOf(Date.now()),start=end-ranges[range]+STEP;
  try{
    const summary=await db.prepare('SELECT slot,captured_at,reported,population,leaderboard FROM ark_history_runs WHERE slot>? ORDER BY slot DESC LIMIT 1').bind(end-RETENTION).first();
    const latest=summary?{slot:summary.slot,capturedAt:summary.captured_at,reported:summary.reported,population:summary.population,leaderboard:JSON.parse(summary.leaderboard)}:null;
    if(id===null)return json({version:1,state:latest?'ready':'empty',stepMs:STEP,latest});
    const rows=(await db.prepare('SELECT r.slot,r.captured_at,json_extract(s.payload,?) AS sample FROM ark_history_runs r LEFT JOIN ark_history_shards s ON s.slot=r.slot AND s.shard=? WHERE r.slot BETWEEN ? AND ? ORDER BY r.slot').bind('$."'+id+'"',shardFor(id),start,end).all()).results;
    // An earlier collection before the range means missing slots at the beginning of the window count as unknown.
    const earliest=await db.prepare('SELECT MIN(slot) AS slot FROM ark_history_runs WHERE slot>?').bind(end-RETENTION).first();
    if(earliest?.slot!==null&&earliest?.slot!==undefined&&earliest.slot<start&&(!rows.length||rows[0].slot>start))rows.unshift({slot:start,captured_at:null,sample:null});
    return json({version:1,state:rows.length?'ready':'empty',server:id,range,stepMs:STEP,latest,...aggregate(rows,start,end)});
  }catch{return json({version:1,state:'unavailable'},503);}
}
