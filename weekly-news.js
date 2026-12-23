(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const root=$('verda'), slides=[$('weekly-verda'),$('weekly-ark')];
 if(!root||slides.some(s=>!s))return;
 const tabs=Array.from(root.querySelectorAll('[data-story]')),pause=$('weekly-pause');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=0,paused=reduced.matches,hover=false,focused=false,timer;
 function show(next){
   active=(next+slides.length)%slides.length;
   slides.forEach((s,i)=>{s.hidden=i!==active});
   tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===active)));
 }
 function schedule(){clearInterval(timer);if(!paused&&!hover&&!focused&&!document.hidden)timer=setInterval(()=>show(active+1),12000)}
 function toggle(){pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume automatic rotation':'Pause automatic rotation');schedule()}
 tabs.forEach((t,i)=>t.addEventListener('click',()=>{show(i);schedule()}));
 $('weekly-prev').addEventListener('click',()=>{show(active-1);schedule()});
 $('weekly-next').addEventListener('click',()=>{show(active+1);schedule()});
 pause.addEventListener('click',()=>{paused=!paused;toggle()});
 root.addEventListener('mouseenter',()=>{hover=true;schedule()});
 root.addEventListener('mouseleave',()=>{hover=false;schedule()});
 root.addEventListener('focusin',()=>{focused=true;schedule()});
 root.addEventListener('focusout',event=>{focused=root.contains(event.relatedTarget);schedule()});
 document.addEventListener('visibilitychange',schedule);
 toggle();
 const newsImage=$('ark-news-image');
 newsImage.addEventListener('error',()=>{if(!newsImage.src.endsWith('/ark-cover.jpg'))newsImage.src='ark-cover.jpg'});
 function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&['survivetheark.com','store.steampowered.com','steamstore-a.akamaihd.net','steamcommunity.com'].includes(u.hostname)?u.href:null}catch{return null}}
 async function news(){
   try{
     const r=await fetch('/api/ark-news',{signal:AbortSignal.timeout(12000)});
     if(!r.ok)throw Error('news unavailable');
     const n=await r.json(),url=safeUrl(n.url);
     if(n.version!==1||!Number.isSafeInteger(n.number)||n.number<536||typeof n.title!=='string'||!Number.isFinite(n.publishedAt)||!url||!Array.isArray(n.highlights))throw Error('invalid news');
     $('ark-news-title').textContent='Community Crunch '+n.number;
     $('ark-news-subtitle').textContent=n.title.replace(/^Community Crunch\s+\d+\s*:\s*/i,'');
     $('ark-news-date').textContent=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'America/Sao_Paulo'}).format(n.publishedAt);
     $('ark-news-highlights').replaceChildren(...n.highlights.filter(h=>typeof h==='string').slice(0,5).map(h=>{const li=document.createElement('li');li.textContent=h;return li}));
     $('ark-news-link').href=url;
     const pic=$('ark-news-image');
     if(n.number!==536){pic.src='ark-cover.jpg';}
     $('ark-news-status').textContent='Studio Wildcard · '+(n.kind==='automatic'?'Automated highlights':'Editorial recap')+' · '+(n.automationConfigured?'Checked '+new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'America/Sao_Paulo'}).format(n.checkedAt):'Weekly sync not configured');
   }catch{$('ark-news-status').textContent='Studio Wildcard · Last verified edition (live sync unavailable)';}
 }
 news();
})();
