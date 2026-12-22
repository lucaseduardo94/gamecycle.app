(function(){
'use strict';
const $=id=>document.getElementById(id), form=$('history-form');
if(!form)return;
const number=v=>v===null||v===undefined?'—':Number(v).toLocaleString('en-US');
const date=t=>Number.isSafeInteger(t)?new Date(t).toLocaleString():'—';
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let sequence=0;
function clear(){ $('history-data').hidden=true;$('history-ranking').hidden=true;$('history-plot').replaceChildren();$('history-table').replaceChildren();$('history-ranking-list').replaceChildren(); }
async function load(server,range){
  const seq=++sequence;clear();$('history-state').textContent='Loading history…';$('history-message').textContent='Checking recorded samples.';
  const params=new URLSearchParams({range});if(server)params.set('server',server);
  try{
    const r=await fetch('/api/ark-history?'+params,{signal:AbortSignal.timeout(10000)}),d=await r.json();
    if(seq!==sequence)return;
    if(d.version!==1||!['ready','empty','disabled','invalid','unavailable'].includes(d.state))throw Error();
    if(d.state==='disabled'){$('history-state').textContent='Collection awaiting authorization';$('history-message').textContent='History will start only after approval and activation. No historical data has been created.';return}
    if(d.state==='invalid'){$('history-state').textContent='Invalid server name';$('history-message').textContent='Enter the exact server name or ID.';return}
    if(!r.ok)throw Error();
    $('history-state').textContent=d.state==='empty'?'No collected history yet':server||'Latest collected snapshot';
    $('history-message').textContent=d.latest?'Last recorded snapshot: '+date(d.latest.capturedAt):'No collected report is available.';
    if(d.latest&&Array.isArray(d.latest.leaderboard)){
      $('history-ranking').hidden=false;$('history-ranking-date').textContent='Ranking by reported players in the snapshot of '+date(d.latest.capturedAt)+'. Not a historical average.';
      d.latest.leaderboard.slice(0,20).forEach((v,i)=>{const li=node('li'),a=node('a','',String(i+1)+'. '+v.name);a.href='ark-history.html?server='+encodeURIComponent(v.id);li.append(a,node('strong','',number(v.players)+' / '+number(v.capacity)));$('history-ranking-list').append(li)});
    }
    if(!server||!Array.isArray(d.points)||!d.points.length||d.points.length>360)return;
    $('history-data').hidden=false;$('history-peak').textContent=number(d.peak);$('history-avg').textContent=number(d.average);$('history-observed').textContent=number(d.observed)+' / '+number(d.expected);$('history-coverage').textContent=d.coverage===null?'—':number(d.coverage)+'%';
    $('history-period').textContent='Recorded slots in '+d.range+' · coverage is not uptime.';
    $('history-drops').textContent='Population decreases between consecutive reported samples: '+number(d.observedDrops)+'. Largest decrease: '+number(d.largestDrop)+'. Not server outages.';
    const max=Math.max(1,...d.points.map(p=>Math.max(p.players??0,p.capacity??0)));
    $('history-plot').classList.toggle('dense',d.points.length>120);
    $('history-plot').setAttribute('aria-label','Population chart: '+number(d.observed)+' reported slots out of '+number(d.expected)+'; peak '+number(d.peak));
    for(const p of d.points){const bar=node('div','history-bar'+(p.players===null?' unknown':''));if(p.players!==null)bar.style.height=Math.max(1.5,p.players/max*100)+'%';bar.title=date(p.slot)+' · '+(p.players===null?'Unknown':number(p.players)+' players');$('history-plot').append(bar);
      const row=node('div','history-table-row');row.append(node('span','',date(p.slot)),node('strong','',p.players===null?'Unknown':number(p.players)+' / '+number(p.capacity)));$('history-table').append(row)}
    $('history-start').textContent=date(d.points[0].slot);$('history-end').textContent=date(d.points.at(-1).slot);
  }catch{if(seq!==sequence)return;clear();$('history-state').textContent='History unavailable';$('history-message').textContent='Please try again later.';}
}
const params=new URLSearchParams(location.search);
form.elements.server.value=(params.get('server')||'').slice(0,120);
if(['24h','7d','30d'].includes(params.get('range')))form.elements.range.value=params.get('range');
form.addEventListener('submit',e=>{e.preventDefault();const server=form.elements.server.value.trim().toLowerCase();if(!server)return;history.replaceState(null,'','?'+new URLSearchParams({server,range:form.elements.range.value}));load(server,form.elements.range.value)});
load(form.elements.server.value.trim().toLowerCase(),form.elements.range.value);
})();
