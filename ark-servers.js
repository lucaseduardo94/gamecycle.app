(function(){
'use strict';
const KEY='gamecycle.ark.servers.favorites.v1',PAGE=25,INTERVAL=120000,STALE=300000,RETENTION=1800000;
function status(row,now,forceStale=false){
  if(!Number.isSafeInteger(row.updatedAt)||row.updatedAt>now+60000)return 'unknown';
  return forceStale||now-row.updatedAt>=STALE?'stale':'recent';
}
function validate(data,now=Date.now()){
  return data?.version===1&&['fresh','stale'].includes(data.state)&&Number.isSafeInteger(data.fetchedAt)&&data.fetchedAt<=now+60000&&now-data.fetchedAt<RETENTION&&Array.isArray(data.servers)&&data.servers.length>0&&data.servers.length<=8000&&data.servers.every(r=>r&&['id','name','map','region','mode'].every(k=>typeof r[k]==='string'&&r[k].length<=120)&&['players','capacity','ping','updatedAt'].every(k=>r[k]===null||(Number.isSafeInteger(r[k])&&r[k]>=0)));
}
function readFavorites(storage){try{const a=JSON.parse(storage.getItem(KEY)||'[]');return new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.length<=120).slice(0,500):[])}catch{return new Set()}}
function saveFavorites(storage,favs){try{storage.setItem(KEY,JSON.stringify([...favs]));return true}catch{return false}}
function selectRows(rows,filters,favorites,now,stale=false){
  const q=(filters.search||'').trim().toLowerCase();
  const selected=rows.filter(r=>(!q||r.name.toLowerCase().includes(q))&&(!filters.map||filters.map===r.map)&&(!filters.region||filters.region===r.region)&&(!filters.mode||filters.mode===r.mode)&&(!filters.status||filters.status===status(r,now,stale))&&(!filters.favorites||favorites.has(r.id)));
  const compare=filters.sort==='ping'?(a,b)=>(a.ping??Infinity)-(b.ping??Infinity):filters.sort==='name'?()=>0:(a,b)=>(b.players??-1)-(a.players??-1);
  return selected.sort((a,b)=>compare(a,b)||a.name.localeCompare(b.name,'en',{numeric:true}));
}
if(typeof module!=='undefined'&&module.exports)module.exports={status,validate,selectRows,readFavorites,saveFavorites,PAGE};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);
if(!$('server-filters'))return;
const form=$('server-filters'),list=$('server-list'),refresh=$('server-refresh');
let storage;try{storage=localStorage}catch{}
let favorites=readFavorites(storage),snapshot=null,failed=false,page=0,busy=false,lastAttempt=0,nextRefresh=0,disabled=false;
const n=v=>Number.isInteger(v)?v.toLocaleString('en-US'):'—';
const time=v=>Number.isSafeInteger(v)?new Date(v).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Unknown';
const el=(tag,cls,content)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(content!==undefined)node.textContent=content;return node};
function options(name,values){
  const select=form.elements[name],previous=select.value;
  select.replaceChildren(new Option(name==='map'?'All maps':'All regions',''),...values.sort((a,b)=>a.localeCompare(b)).map(v=>new Option(v,v)));
  if(values.includes(previous))select.value=previous;
}
function filters(){return Object.fromEntries(new FormData(form))}
function rowNode(r,now,stale){
  const row=el('article','server-row');
  const star=el('button','server-fav',favorites.has(r.id)?'★':'☆');star.type='button';
  star.setAttribute('aria-label',(favorites.has(r.id)?'Remove favorite: ':'Add favorite: ')+r.name);star.setAttribute('aria-pressed',String(favorites.has(r.id)));star.dataset.favorite=r.id;row.append(star);
  const name=el('div');name.append(el('strong','server-name',r.name),el('small','',r.map+' · '+r.region+' · '+r.mode+(r.sessionMode&&r.sessionMode!==r.mode?' (session '+r.sessionMode+')':'')));const history=el('a','server-history-link','View history →');history.href='ark-history.html?server='+encodeURIComponent(r.id);name.append(history);row.append(name);
  const pop=el('div','server-pop');pop.append(el('strong','',n(r.players)+' / '+n(r.capacity)),el('small','','Players'));
  if(r.players!==null&&r.capacity>0){const p=el('progress');p.max=r.capacity;p.value=Math.min(r.players,r.capacity);p.setAttribute('aria-label','Reported player capacity');pop.append(p)}row.append(pop);
  const state=status(r,now,stale),st=el('div','server-status '+state,({recent:'Recent report',stale:'Stale report',unknown:'Unknown'})[state]);st.append(el('small','',time(r.updatedAt)));row.append(st);
  const ping=el('div','server-ping');ping.append(el('strong','',r.ping==null?'—':n(r.ping)+' ms'),el('small','','Source ping'));row.append(ping);
  return row;
}
function render(){
  const now=Date.now(),active=!!snapshot&&now-snapshot.fetchedAt<RETENTION;
  if(!active){if(snapshot){$('server-status').textContent='Directory unavailable';$('server-updated').textContent='The retained snapshot expired. Retry for current data.';}snapshot=null;form.hidden=true;$('server-results').hidden=true;document.querySelector('.server-stats').hidden=true;return}
  form.hidden=false;$('server-results').hidden=false;document.querySelector('.server-stats').hidden=false;
  const stale=failed||snapshot.state==='stale'||now-snapshot.fetchedAt>=INTERVAL+15000;
  const rows=snapshot.servers, f=filters();
  $('server-total').textContent=n(rows.length);$('server-players').textContent=n(rows.reduce((a,r)=>a+(r.players??0),0));$('server-recent').textContent=n(rows.filter(r=>status(r,now,stale)==='recent').length);$('server-favorites').textContent=n(favorites.size);
  $('server-status').textContent=stale?'Last available snapshot · stale':'Directory connected';
  $('server-updated').textContent='Fetched '+time(snapshot.fetchedAt)+(stale?' · updates delayed':' · refresh every 2 minutes')+' · '+(snapshot.excluded??0)+' non-public or invalid entries excluded.'+(Number.isSafeInteger(snapshot.sourceModifiedAt)?' Source file: '+time(snapshot.sourceModifiedAt)+'.':'');
  const chosen=selectRows(rows,f,favorites,now,stale),total=Math.max(1,Math.ceil(chosen.length/PAGE));page=Math.min(page,total-1);
  list.replaceChildren(...chosen.slice(page*PAGE,(page+1)*PAGE).map(r=>rowNode(r,now,stale)));
  if(!chosen.length)list.append(el('p','server-empty','No servers match these filters.'));
  if(f.favorites){
    const known=new Set(rows.map(r=>r.id)),missing=[...favorites].filter(id=>!known.has(id));
    for(const id of missing){const p=el('p','server-empty',id+' · Unknown — not present in this snapshot. ');const b=el('button','server-button','Remove favorite');b.type='button';b.dataset.favorite=id;p.append(b);list.append(p);}
  }
  $('server-count').textContent=n(chosen.length)+(chosen.length===1?' matching server':' matching servers');$('server-page').textContent='Page '+(page+1)+' of '+total;
  $('server-prev').disabled=page===0;$('server-next').disabled=page>=total-1;
}
async function load(){
  if(busy||Date.now()-lastAttempt<15000)return;
  busy=true;lastAttempt=Date.now();refresh.disabled=true;refresh.textContent='Refreshing…';
  try{
    const response=await fetch('/api/ark-servers',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
    const data=await response.json();
    if(!response.ok||!validate(data)){
      if(data.state==='disabled'){disabled=true;snapshot=null;$('server-status').textContent='Live directory awaiting authorization';$('server-updated').textContent='The browser is prepared, but live public access is disabled.'}
      else throw Error('Unavailable');
    }else{disabled=false;snapshot=data;failed=false;options('map',[...new Set(data.servers.map(r=>r.map))]);options('region',[...new Set(data.servers.map(r=>r.region))]);}
  }catch{failed=true;if(!snapshot||Date.now()-snapshot.fetchedAt>=RETENTION){$('server-status').textContent='Directory unavailable';$('server-updated').textContent='No recent data. Please retry later.'}}
  finally{busy=false;nextRefresh=disabled?Infinity:Date.now()+INTERVAL;refresh.textContent='Refresh';render();setTimeout(()=>{if(!busy)refresh.disabled=false},15000);}
}
form.addEventListener('input',()=>{page=0;render()});
form.addEventListener('reset',e=>{e.preventDefault();for(const item of form.elements){if(item.type==='checkbox')item.checked=false;else if(item.name)item.value=item.name==='sort'?'players':''}page=0;render()});
list.addEventListener('click',e=>{const button=e.target.closest('[data-favorite]');if(!button)return;const id=button.dataset.favorite;if(favorites.has(id))favorites.delete(id);else if(favorites.size<500)favorites.add(id);const saved=saveFavorites(storage,favorites);render();[...list.querySelectorAll('[data-favorite]')].find(b=>b.dataset.favorite===id)?.focus();if(!saved)$('server-updated').textContent+=' Favorites could not be saved on this device.'});
$('server-prev').addEventListener('click',()=>{if(page>0){page--;render()}});$('server-next').addEventListener('click',()=>{page++;render()});
refresh.addEventListener('click',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()>=nextRefresh)load()});
setInterval(()=>{if(!document.hidden){if(Date.now()>=nextRefresh)load();else if(snapshot)render()}},30000);
load();
})();
