// Public Steam publisher announcements. Weekly refresh (Saturday 08:00 Brasília).
// Only the title, source link, and concise factual highlights are published.
export const SOURCE='https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2399830&count=20&maxlength=0&feeds=steam_community_announcements';
export const CRON='0 11 * * SAT';
export const KEY='community-crunch-v1';
const SEED={version:1,number:536,title:'Community Crunch 536: ’Tis the Season for Loot!',publishedAt:1797648029000,checkedAt:1798034242247,url:'https://survivetheark.com/index.php?/articles.html/community-crunch-536-tis-the-season-for-loot-r2573/',image:'https://clan.fastly.steamstatic.com/images/44719856/890e1c5a43ce5598901911c63182a3a2d4.jpg',highlights:[
'Winter Wonderland runs on official servers Dec 22–Jan 11.',
'Official PvE/PvP: 2× rates; Small Tribes: 4.5× XP, harvesting and taming, 4× breeding.',
'Titanosaur won the fifth creature TLC; holiday rewards include new Chibis and gingerbread building pieces.',
'Survival of the Fittest playtest continues through Dec 29.'
],kind:'editorial'};
const months='January|February|March|April|May|June|July|August|September|October|November|December';
const clean=s=>s.replace(/\[(?:img|previewyoutube|url)(?:=[^\]]*)?\][\s\S]*?\[\/(?:img|previewyoutube|url)\]/gi,' ').replace(/\[[^\]]+\]/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const dates=s=>{const r=s.match(new RegExp('(?:'+months+') \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d{2})?','gi'));return [...new Set((r||[]).map(v=>v.replace(/(\d)(st|nd|rd|th)\b/gi,'$1')))].slice(0,2)};
export function summarize(post,now=Date.now()){
 const number=Number(post.title.match(/^Community Crunch\s+(\d+)/i)?.[1]);
 if(number===SEED.number)return {...SEED,checkedAt:now};
 const body=clean(post.contents),highlights=[];
 const add=(s)=>{if(highlights.length<5&&!highlights.includes(s))highlights.push(s)};
 // Conservative, template-based factual recap; do not republish the article or invent details.
 const event=body.match(/\b(Winter Wonderland|Fear Ascended|Love Ascended|Turkey Trial|Eggcellent Adventure|Summer Bash|ARK Anniversary|Evolution Event)\b/i);
 if(event){
   const nearby=body.slice(Math.max(0,event.index-80),event.index+500),d=dates(nearby);
   add('Event coverage: '+event[0]+(d.length?' · dates mentioned: '+d.join(' / '):'')+'.');
 }
 const rates=body.matchAll(/\b(Official PvE\/PvP|PVP\/PVE|PVE\/PVP|Small Tribes|ARKpocalypse)\b\s*[:–-]?\s*(\d+(?:\.\d+)?)\s*x/gi);
 for(const m of rates)add(m[1]+': '+m[2]+'× rate mentioned (see announcement for affected activities).');
 const maps=[...new Set((body.match(/\b(?:Dragontopia|Lost Colony|Genesis Part [12]|Astraeos|Ragnarok|Valguero|Extinction|Aberration|Scorched Earth)\b/gi)||[]))].slice(0,4);
 if(maps.length)add('Map coverage: '+maps.join(', ')+'.');
 if(/\bTLC\b/i.test(body))add('Creature TLC progress or voting is covered.');
 if(/\b(?:playtest|public test)\b/i.test(body))add('Playtest details are included.');
 if(/\b(?:patch notes|bug fixes|performance improvements|hotfix)\b/i.test(body))add('Includes technical update or patch information.');
 if(/\b(?:mod spotlight|modding contest|arkathon)\b/i.test(body))add('Includes community mods or modding news.');
 if(/\b(?:community corner|community showcase|fan art|contest)\b/i.test(body))add('Includes community creations or contests.');
 if(!highlights.length)add('New publisher announcement available; open the full post for details.');
 return {version:1,number,title:post.title.slice(0,170),publishedAt:post.date*1000,checkedAt:now,url:'https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/'+post.gid,image:null,highlights,kind:'automatic'};
}
export function selectCrunch(payload,now=Date.now()){
 const rows=payload?.appnews?.newsitems;
 if(!Array.isArray(rows)||payload.appnews.appid!==2399830)throw Error('Invalid ARK news feed');
 const post=rows.filter(p=>p.appid===2399830&&p.feedname==='steam_community_announcements'&&typeof p.title==='string'&&/^Community Crunch\s+\d+\b/i.test(p.title)&&/^\d+$/.test(p.gid)&&typeof p.contents==='string'&&Number.isSafeInteger(p.date)&&p.date>0&&p.date*1000<=now+60000).sort((a,b)=>b.date-a.date)[0];
 if(!post)throw Error('No Community Crunch found');
 return summarize(post,now);
}
async function load(kv){try{const v=await kv?.get(KEY,'json');return v?.version===1&&v.number>=SEED.number&&Array.isArray(v.highlights)?v:SEED}catch{return SEED}}
export async function refresh(env,{fetcher=fetch,now=Date.now()}={}){
 if(!env.ARK_NEWS)throw Error('ARK_NEWS KV binding missing');
 const old=await load(env.ARK_NEWS);
 const response=await fetcher(SOURCE,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{Accept:'application/json'}});
 if(!response.ok)throw Error('News feed unavailable');
 const body=await response.text();
 if(body.length>2_000_000)throw Error('News response too large');
 const next=selectCrunch(JSON.parse(body),now);
 const record=next.number>old.number?next:{...old,checkedAt:now};
 await env.ARK_NEWS.put(KEY,JSON.stringify(record));
 return record;
}
export async function onRequestGet({env={}}){
 const record=await load(env.ARK_NEWS);
 return new Response(JSON.stringify({...record,automationConfigured:!!env.ARK_NEWS}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}
