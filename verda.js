(() => {
  'use strict';
  const R=VerdaReset, $=id=>document.getElementById(id), dashboard=!!$('dashboard');
  const D=dashboard ? VERDA : null;
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const nf=n=>n.toLocaleString('en-US');
  const field=(id,min,max)=>{let x=$(id).valueAsNumber;return Number.isInteger(x)&&x>=min&&x<=max?x:null};
  const localCache=new Map();
  function save(k,v){k='gc.verda.'+k;localCache.set(k,v);try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
  function read(k,fallback){k='gc.verda.'+k;try{return JSON.parse(localStorage.getItem(k))??localCache.get(k)??fallback}catch{return localCache.get(k)??fallback}}
  const defaultZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  const zones=new Map([[defaultZone,'Local · '+defaultZone.split('/').pop().replaceAll('_',' ')],
    ['America/Sao_Paulo','Brasília (UTC−3)'],['Asia/Bangkok','Server (UTC+7)'],['UTC','UTC'],
    ['America/New_York','New York'],['America/Los_Angeles','Los Angeles'],['Europe/London','London'],
    ['Europe/Berlin','Berlin'],['Europe/Athens','Athens'],['Asia/Manila','Manila'],['Asia/Tokyo','Tokyo'],['Australia/Sydney','Sydney']]);
  const zone=$('timezone');
  zone.replaceChildren(...[...zones].map(([v,l])=>new Option(l,v)));
  const savedZone=read('zone','');
  zone.value=zones.has(savedZone)?savedZone:defaultZone;
  zone.disabled=false;
  const formats=new Map();
  function stamp(ms,format='time',tz=zone.value){
    const options={time:{hour:'2-digit',minute:'2-digit',hourCycle:'h23'},
      stamp:{weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'},
      day:{month:'short',day:'numeric'}, full:{year:'numeric',month:'short',day:'numeric'},
      server:{weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}}[format];
    const key=format+'|'+tz;
    if(!formats.has(key))formats.set(key,new Intl.DateTimeFormat('en-US',{timeZone:tz,...options}));
    return formats.get(key).format(ms);
  }
  const server='Asia/Bangkok';
  const padWhen=t=>stamp(t,'day')+' · '+stamp(t);
  const timer=t=>`<span class="timer" data-until="${t}">${R.clock(t-now())}</span>`;
  const pageRoute=()=>location.hash.slice(1);
  let offset=0, state, page='', clockOK=false, activity='', newPatch='', newsStamp=0;
  let priceOverrides=new Map(), dailyOverride=null, towerOverride=null;
  const now=()=>Date.now()+offset;
  const routes={overview:'Overview',merchant:'Merchant',boss:'World Boss',cards:'Card Finder',runs:'Dungeons & towers',pvp:'Battlefield',events:'Events',market:'Market & rankings'};
  const topic={boss:'Ancient Dragon',pvp:'War Meadow'};
  function resetHeader(){
    const start=state.monday;
    const dates=stamp(start,'day',server)+' – '+stamp(start+6*R.day,'full',server);
    $('week-of').textContent=dashboard?'Server week   /   '+dates:dates;
    if(!dashboard){
      $('week-of').dateTime=state.week;
      $('featured-home').textContent='Earn up to 230 Tower Coins and reclaim 10 boss chests.';
      for(const [kind,id] of [['boss','dragon-times'],['pvp','battle-times']])
        $(id).textContent=state.events.filter(x=>x.kind===kind).map(x=>stamp(x.at)).sort().join(' · ');
      $('festival-label').textContent=state.festival?'Holiday festival':'Weekly reset';
      $('festival-date').textContent=state.festival?'Ends '+padWhen(R.festivalEnd):stamp(state.weekly,'stamp');
      return;
    }
    $('resets').innerHTML=[['Daily reset',state.daily],['Weekly reset',state.weekly]].map(([name,t])=>`<div><div class="label">${name}</div>${timer(t)}<small>${stamp(t,'stamp')}</small></div>`).join('');
  }
  const link=(path,title)=>`<a href="https://worldofverda.com/${path}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
  const sources=(...items)=>`<div class="sources"><b>Official sources</b>${items.map(([p,t])=>link(p,t)).join('')}</div>`;
  const panel=(title,html,cls='')=>`<section class="panel ${cls}"><h2>${title}</h2>${html}</section>`;
  const cols=(...parts)=>`<div class="cols">${parts.join('')}</div>`;
  const tile=(name,body)=>`<div class="tile"><h3>${name}</h3><p>${body}</p></div>`;
  const fold=(title,body,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${body}</details>`;
  const table=(headers,rows)=>`<div class="table" role="region" aria-label="${esc(headers[0])} table" tabindex="0"><table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  const go=(k,l)=>`<a class="more" href="#${k}">${l} →</a>`;
  const badge=(l)=>`<span class="badge ${l}">${l}</span>`;
  const pick=(id,title,options,val='')=>`<label>${title}<select id="${id}">${options.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(l)}</option>`}).join('')}</select></label>`;
  const search=(id,title)=>`<label class="flex">Search<input type="search" autocomplete="off" id="${id}" placeholder="${title}"></label>`;
  const number=(id,title,min,max,v)=>`<label>${title}<input id="${id}" type="number" min="${min}" max="${max}" value="${v}" inputmode="numeric"></label>`;
  const selectEvents=(...ids)=>ids.slice(1).forEach(id=>$(id).addEventListener('input',ids[0]));
  const nextEvent=kind=>state.events.find(e=>e.kind===kind).at;
  const art=(src)=>`<img class="art" alt="" src="${src}" width="1200" height="900">`;
  const latest=['news/patch-2026-12-21','Dec 21 update'];
  const revision=['news/patch-2026-12-21-2','Dec 21 correction'];
  function featured(){
    const stored=read('tower',{});
    const tier=stored?.week===state.week&&Number.isInteger(stored.floor)&&stored.floor>=0&&stored.floor<10?stored.floor:9;
    const rows=towerOverride||D.tower;
    return `<section class="panel featured"><div class="eyebrow"><span aria-hidden="true">✦</span> Weekly tower chest</div>
      <div class="row tower-title"><h2 id="floor-title">${esc(rows[tier][1])}</h2>
      ${pick('floor','Target',rows.map(([l],i)=>[i,'Floor '+(i+1)*10]),tier)}</div>
      <p id="floor-loot">${esc(rows[tier][2])}</p>
      <div class="line">First clear this week · Up to 230 coins across 100 floors</div>${go('runs','All tower rewards')}</section>`;
  }
  function showFloor(){
    const i=Number($('floor').value),row=(towerOverride||D.tower)[i];
    $('floor-title').textContent=row[1];$('floor-loot').textContent=row[2];
  }
  const tasks=[
    ['daily','Daily checklist',[
      ['Daily login','One claim per account · See your slot below'],
      ['Cursed Wood','Lv 50 · Free entry and a chance at the Ghost Ship Key'],
      ['Endless Tower','Lv 90 · One free solo run per character'],
      ['Quest board','Check your rank for available EXP, Gold and merit'],
      ['Guild activities','Check in, donate and deliver three requests'],
      ['War Meadow','Battle Coins for up to 3 qualifying rounds']]],
    ['weekly','Weekly checklist',[
      ['Tower leaderboard','Start on floor 1 to qualify for the weekly ranking'],
      ['Hundred-Floor Tower','Reclaim floor chests and up to 230 Tower Coins'],
      ['Endless Tower','Compete for your job’s top three and 100 / 60 / 30 coins'],
      ['Battlefield','Wins first, then points · Top three earn a title']]]
  ];
  function checks([kind,title,list]){
    const key=kind==='daily'?state.date:state.week;
    return panel(title+`<small id="${kind}-total"></small>`,`<p>Resets ${stamp(state[kind],'stamp')}</p>`+list.map(([t,desc],i)=>
      `<label class="task"><input type="checkbox" data-kind="${kind}" data-key="${key}" data-i="${i}"><span>${t}<small>${desc}</small></span></label>`).join(''),'tasks')
  }
  function markTasks(){
    for(const [kind,,list] of tasks){
      const fields=document.querySelectorAll('[data-kind="'+kind+'"]');
      let n=0;
      for(const input of fields){
        const k='tasks.'+kind+'.'+input.dataset.i;
        input.checked=read(k,'')===input.dataset.key;
        if(input.checked)n++;
        input.onchange=()=>{save(k,input.checked?input.dataset.key:'');markTasks()};
      }
      $(kind+'-total').textContent=n+' / '+list.length;
    }
  }
  function calendar(){
    const daily=dailyOverride||D.daily;
    let progress=read('login',{});
    if(progress?.month!==state.month || !Number.isInteger(progress.n) || progress.n<0||progress.n>28)
      progress={month:state.month,n:0};
    const n=progress.n, done=progress.last===state.date;
    $('login').innerHTML=`<div class="controls">${pick('slot','Claimed this month',Array.from({length:29},(_,i)=>[i,i+' / 28']),n)}
      <button type="button" id="claim" ${n===28&&!done?'disabled':''}>${done?'Undo today’s claim':n===28?'All claimed':'Mark claimed today'}</button></div>
      <div class="line">${n===28?'Complete · Resets next server month':(done?'Tomorrow':'Next claim')+' · Slot '+(n+1)+' &nbsp; '+esc(daily[n][0])+' · VIP adds '+esc(daily[n][1])}</div>`+
      fold('All 28 standard login rewards',table(['Slot','Reward','VIP bonus'],daily.map((x,i)=>[i+1,...x])));
    $('slot').onchange=()=>{save('login',{month:state.month,n:Number($('slot').value)});calendar()};
    $('claim').onclick=()=>{
      const claimed={month:state.month,n:Math.min(28,Math.max(0,n+(done?-1:1))),last:done?'':state.date};
      save('login',claimed);save('tasks.daily.0',claimed.last);calendar();markTasks();
    };
  }
  function overview(){
    const schedule=state.events.map(({kind,at})=>`<a class="slot" href="#${kind}"><span class="dot ${kind}"></span><b>${topic[kind]}</b><time>${stamp(at,'stamp')}</time>${timer(at)}</a>`).join('');
    $('screen').innerHTML=`<div class="split"><div class="stack">${featured()}
      <a href="#merchant" class="panel merchant-link">${art('verda-market.webp')}<div class="eyebrow">Wandering Merchant</div><h2>What can he sell?</h2><p>6 random offers per visit</p><b>Browse 37 offers →</b></a></div>
      ${panel('Upcoming events',`<p>Next six scheduled starts · ${esc(zones.get(zone.value))}</p>${schedule}<small>Free travel or registration opens 10 minutes before each start. Confirm the round in Events.</small>`,'agenda')}</div>`+
      `<div class="subhead"><h2>My resets</h2><small>Saved on this device when storage is available</small></div>`+
      cols(...tasks.map(checks))+
      panel('Login rewards',`<p>Set the number you’ve collected so far. Missed days keep your place. Slot 1 returns at the start of the server month. Check the game for special monthly calendars.</p><div id="login"></div>`)+
      cols(tile('Daily quest board','Each rank gets 9 notices. Take your rank or a lower one. Each pays EXP, Gold, merit and Guild Coins once per day. Each task after the first adds 10% to the reward.'),
        tile('Guild EXP · Up to 200 per player','A check-in adds 20, a donation up to 150 and three requests 10 each. Each request needs 30 drops at monster Lv 1–30, 15 at Lv 31–60 or 10 at Lv 61+. The guild cap is 55 × guild level.'))+
      fold('Quest rewards by rank & 48 Guild Coin purchases',
        '<p>Base payouts are for a single task. Visit Garreth at the Adventurers’ Guild to spend merit on rank upgrades and Guild Coins on account-bound items.</p>'+
        table(['Rank','Merit to advance','Min level','Merit / Coins'],D.ranks)+
        table(['Rank','Garreth’s shop','Guild Coins'],D.guildShop))+
      sources(['wiki/dungeons/tower','Tower loot'],revision,['wiki/guide/daily','Login'],['wiki/guide/quests','Quests'],['wiki/guide/guild','Guilds'],['wiki/guide/world-boss','World Boss'],['wiki/guide/battlefield','Battlefield'],['wiki/guide/tower','Tower'],['wiki/dungeons/endless','Endless']);
    $('floor').onchange=()=>{save('tower',{week:state.week,floor:Number($('floor').value)});showFloor()};
    markTasks();calendar();
  }

  function merchant(){
    $('screen').innerHTML=`<div class="panel banner">${art('verda-market.webp')}<div class="eyebrow">Random visit · 15 minutes</div><h2>Wandering Merchant</h2>
      <p>Open <b>Events → Wandering Merchant</b> for the channel, map level and time left. Find the NPC on the large map. Six offers are rolled each visit. GameCycle shows possible stock.</p></div>`+
      cols(tile('When to look','Expect the next visit 60–120 minutes after the last one ends. A restart can cut a visit short. While PK is open, it gets 25% of visits.'),
        tile('Boss cards under review','The merchant guide still lists a random boss card. The latest patch limits boss cards to hunting. We’ve left that offer out pending clarification.'))+
      panel('Possible offers',`<p>Each chance applies to a tier in a single slot. Prices are per bundle. Shared stock resets with each visit.</p>
        <div class="filters">${search('good','Item or level')+pick('tier','Tier',['All',...D.tiers.map(t=>t[0])])+pick('channel','Channel',['Normal','PK'])}</div>
        <div id="good-list"></div><small>About 35% of offers ask for local materials instead of Gold. A barter may require up to 60 of each of one or two materials.</small>`)+
      panel('Where to look',pick('band','Map level shown in Events',D.maps.map(([v])=>v))+'<div id="maps"></div>')+
      fold('Compare documented tiers · Legendary excluded',table(['Tier','Normal','PK','% of value','Shared stock','Account cap'],D.tiers)+
        '<p>Refine Stones Lv 2–4 use 70–90% of value. Common monster cards use 10–50%, leader cards 25–100%. Gear uses four times the shop price as its base.</p>')+
      sources(['wiki/guide/wanderer','Merchant guide'],revision,['wiki/guide/pk','PK channel']);
    function refresh(){
      const results=D.goods.filter(([tier,name])=>($('tier').value==='All'||tier===$('tier').value)&&name.toLowerCase().includes($('good').value.toLowerCase().trim()));
      const isPK=$('channel').value==='PK';
      $('good-list').innerHTML=`<small>${results.length} of 37 offers · ${isPK?'PK':'Normal'} channel</small>`+results.map(([tier,name,q,price,cap])=>{
        const t=D.tiers.find(x=>x[0]===tier);
        const range=priceOverrides.get(name)??price;
        return `<div class="offer"><div>${badge(tier)}<b>${esc(name)} ${q}</b></div><div><b class="gold">${esc(range)}${range.includes('%')?'':' Gold'}</b><small>${t[isPK?2:1]} tier chance</small></div><div>${t[4]==='No limit'?'Unlimited stock':t[4].split(' ')[0]+' shared'}<small>${cap==='–'?'No purchase cap':cap+' per visit'}</small></div></div>`;
      }).join('')+(!results.length?'<p>No matching offers. Try a different name or tier.</p>':'');
    }
    function maps(){$('maps').innerHTML=D.maps.find(([v])=>v===$('band').value)[1].split(', ').map(v=>`<span>${esc(v)}</span>`).join('')}
    selectEvents(refresh,'good','tier','channel');$('band').onchange=maps;refresh();maps();
  }
  function boss(){
    const at=nextEvent('boss');
    $('screen').innerHTML=`<div class="panel banner dragon">${art('verda-cover.webp')}<div class="eyebrow">Next scheduled fight · ${stamp(at,'stamp')}</div>
      <h2>Ancient Dragon</h2><strong>${timer(at)}</strong><p>First alert ${stamp(at-1800000,'stamp')} · Free travel ${stamp(at-600000,'stamp')}. Join from any channel except PK. Escapes and restarts pay nothing.</p></div>`+
      cols(panel('Your reward chest','<p>Reach at least <b>0.5% personal contribution</b> on an eligible account. The dragon must fall. The winner earns two extra chests, second and third earn one extra.</p>'+
        table(['Guaranteed contents','Amount'],[['Ancient Dragon Scale',3],['Dragon’s Luck Pouch',1],['Refine Stone Lv 3',2],['Large Recovery Potion',5],['Large SP Potion',3],['Gold','30,000']])+
        '<p>The highest eligible finisher earns the Vanquisher title (+1 to each stat). Participants in the leading guild earn 30 guild EXP and points each.</p>'),
        panel('Dragon’s Luck Pouch','<p>One roll per pouch. The chest and the round drawing are separate rewards.</p>'+table(['Possible item','Per pouch'],D.pouch.map(([n,p])=>[n,p+'%']))))+
      panel('Estimate your loot',`<div class="filters">${number('chests','Chests earned',1,10000,10)+pick('target','Pouch item',D.pouch.map(([l,p])=>[p,l]),0.5)}</div>
        <div id="pouch-estimate" class="line" role="status"></div><small>Assumes independent rolls and one pouch per chest. Extra scales from pouches are excluded from the guaranteed amount.</small>`)+
      cols(panel('Round prize drawing','<p>Each prize spot rolls once per fight. Winners are then weighted by score, capped at 10% of the total score per player. Each player can win one prize.</p>'+table(['Prize','Spots','Per spot'],D.prizes)),
      panel('Scale exchange','<p>Visit Ardan in the City of Verdia. Counts use three guaranteed scales per chest.</p>'+table(['Item','Scales','Chests'],D.scales.map(([n,v])=>[n,v,Math.ceil(v/3)]))+
        '<p>The first-place player also gets the direct drops, including a separate 0.1% roll for the Ancient Dragon Card.</p>'))+
      panel('Check your contribution',`<p>Use raw personal and total contributions from the fight. Damage dealt, half of damage taken, healing others and time holding aggro count. Party placement can differ from personal eligibility.</p>
        <div class="filters">${number('mine','Personal contribution',0,1e15,5000)+number('total','Combined contribution',1,1e15,1000000)}</div><div class="line" id="score" role="status"></div>`)+
      sources(['wiki/guide/world-boss','World Boss rewards']);
    function calc(){
      const n=field('chests',1,10000),p=Number($('target').value);
      const est=R.chance(p,n);
      $('pouch-estimate').textContent=n?`${est>=99.995?'>99.99':est.toFixed(2)}% for at least one · ${nf(n*3)} guaranteed scales · ${nf(n*30000)} Gold`:'Enter 1–10,000 whole chests.';
      const a=field('mine',0,1e15),b=field('total',1,1e15);
      $('score').textContent=a!==null&&b&&a<=b?`${(100*a/b).toFixed(4)}% · ${a>=Math.ceil(b/200)?'Meets the contribution threshold':'Below 0.5% · Need '+nf(Math.ceil(b/200)-a)+' more at this total'}`:'Enter whole contributions with a positive total at least as large as your own.';
    }
    selectEvents(calc,'mine','total','chests','target');calc();
  }
  function cards(){
    const types=['Boss','Epic','Rare','Uncommon','Common','Dungeon','Festival','PvP'];
    $('screen').innerHTML=cols(panel('Boss cards','<p>The Dec 21 follow-up removed all boss cards from the machine and ended the weekly boost. Lucy no longer sells the Boss Card Box. Hunt the bosses to collect their cards.</p>'+go('boss','Ancient Dragon loot')),panel('Card Machine',`<p>1 Capsule Ticket gives 1 card. Spend 10 for 11 cards. Each ticket earns 1 Capsule Coin.</p>
      <div class="row grades">${['Epic 1.5%','Rare 8%','Uncommon 25%','Common 65.5%'].map(x=>'<span>'+x+'</span>').join('')}</div>
      <p>Lucy offers the Leader Card Box for 150 Capsule Coins. The chosen card binds to the account, along with gear while it is slotted.</p>`))+
      panel('Card Finder',`<p>275 cards · 234 from the machine. Chances below are per draw and rounded. The other 41 cards are outside the draw pool.</p>
      <div class="filters">${search('find','Card, effect or stat')+pick('grade','Grade or source',['All',...types])+pick('slot-filter','Equipment',['All',...[...new Set(D.cards.map(c=>c[1]))].sort()])}</div>
      <small id="match" role="status"></small><div id="results"></div><button id="moreCards" type="button">Show more</button>`)+
      sources(['wiki/cards','Card index'],['wiki/odds','Draw odds'],revision);
    let max=20;
    function show(){
      const q=$('find').value.toLowerCase().replace(/\bcard\b/g,'').trim(),type=$('grade').value,slot=$('slot-filter').value;
      const rank=c=>types.indexOf(c[2]);
      const rows=D.cards.filter(c=>(type==='All'||c[2]===type)&&(slot==='All'||c[1]===slot)&&c.join(' ').toLowerCase().includes(q))
        .sort((a,b)=>rank(a)-rank(b)||a[0].localeCompare(b[0]));
      $('match').textContent=rows.length?`Showing ${Math.min(rows.length,max)} of ${rows.length} matches`:'No cards found. Try another stat or clear the filters.';
      $('results').innerHTML=rows.slice(0,max).map(([name,slot,type,lv,desc,rate,kind])=>{
        const odds=rate||'Outside machine';
        return `<article class="card-row"><div class="row">${badge(type)}<b>${esc(name)} Card</b><span class="chance">${odds}</span></div><small>${slot}${lv?' · Lv '+lv:''}${kind?' · '+kind:''}</small><p>${esc(desc)}</p></article>`;
      }).join('');
      $('moreCards').hidden=max>=rows.length;
    }
    $('moreCards').onclick=()=>{max+=30;show()};
    selectEvents(()=>{max=20;show()},'find','grade','slot-filter');show();
  }
  function runs(){
    const names=['Cursed Wood','Ghost Ship','Frozen Abyss'];
    const rules=['Lv 50 · Hollowheart Treant. One free daily entry, then use a Dungeon Reset Ticket. Each participant has a separate 15% chance of a Ghost Ship Key.',
      'Lv 70 · Captain Dreadwake. Spend one Ghost Ship Key per party. A Frozen Abyss Key has a 15% chance per run and goes to one random participant.',
      'Lv 90 · Rime Sovereign. Spend one Frozen Abyss Key per party. A replacement key has a 35% chance per run and goes to one random participant.'];
    $('screen').innerHTML=panel('Dungeon chests','<p>15 minutes per run. Participate and stay for the kill. Each chest awards one item or bundle. For the last two dungeons the leader brings the key and only one character per account can receive a chest. Percentages are the published rounded rates per item.</p>'+
      names.map((v,i)=>fold(v+' · '+D.dungeons[i].at(-1)[0]+' · 0.1%','<p>'+rules[i]+'</p>'+table(['Chest contents','Chance'],D.dungeons[i]),i===0)).join(''))+
      panel('Hundred-Floor Tower',`<p>Lv 40 · Tower Keeper, Verda Harbor. Weekly first clears grant 1 coin per ordinary floor, 5 per leader and 10 per boss. All 100 floors give <b>230 Tower Coins</b>. Reset ${stamp(state.weekly,'stamp')}.</p>
      <p>Only the first boss clear of each floor per character each week can drop gear or cards. In a group the eligible player who dealt the most damage gets the drop. Participate to earn the chest.</p>`+
      table(['Floor · enemy level','Boss','Weekly chest'],towerOverride||D.tower)+fold('Tower Coin shop · Account-bound',table(['Reward','Cost'],D.towerShop)))+
      panel('Endless Tower','<p>Lv 90 · Elwin in Brookwell City. One free solo run per character per day. Extra runs cost a Dungeon Reset Ticket. Tower time moves twice as fast. Each full tower minute pays 2 coins and each boss adds 5.</p>'+
        '<p>Weekly job leaders earn 100, 60 or 30 coins and a title. First place wears the Endless Flame Crown for the week.</p>'+
        table(['First milestone per account','Reward'],D.milestones)+fold('Endless Coin shop · Account-bound',table(['Reward','Cost'],D.endlessShop)))+
      sources(['wiki/dungeons','Keys & rules'],...['cursed_wood','ghost_ship','frozen_abyss'].map((p,i)=>['wiki/dungeons/'+p,names[i]]),['wiki/dungeons/tower','Tower'],['wiki/guide/tower','Reset'],['wiki/dungeons/endless','Endless'],latest);
  }

  function pvp(){
    const t=nextEvent('pvp');
    $('screen').innerHTML=cols(panel('War Meadow',`<div class="eyebrow">Round · ${stamp(t,'stamp')}</div><h2>${timer(t)}</h2><p>Lv 50+ · Sign up from ${stamp(t-600000,'stamp')}. A round needs at least 10 players and lasts up to 15 minutes. Stay to the end and hit or heal to qualify. Leaving early blocks another entry that day.</p>
       <p>There are two scheduled rounds a day. Extra rounds depend on announcements. Only the first three pay coins, up to 85 per day.</p>`+
       table(['Win milestone','Title'],[[10,'Battlefield Brave'],[50,'Battlefield Warlord'],[200,'Battlefield Legend']])+
       '<p>Weekly standings reset '+stamp(state.weekly,'stamp')+'. Wins decide the order, then points. The top three hold a title for the following week.</p>'),
       panel('Battle Coin shop','<p>Karven · City of Verdia. Account-bound purchases. The PK channel also pays coins for eligible kills, capped separately at 60 per account each day.</p>'+table(['Reward','Coins'],D.battleShop)))+
       panel('Battle Coin calculator','<p>Each qualifying finish earns 10. Add 10 for the first round, 10 for a win or 5 for a draw, and 5 for a top-three finish on your team.</p>'+
       '<div class="filters">'+pick('round','Round today',[1,2,3,'4+'])+pick('result','Result',['Win','Draw','Loss'])+pick('place','Team top three',['No','Yes'])+'</div><div id="coins" class="line" role="status"></div>')+
       sources(['wiki/guide/battlefield','Battlefield'],['wiki/guide/pk','PK & shop'],['ranking','Rankings']);
    function coins(){
      const n=$('round').value==='4+'?0:10+($('round').value==='1'?10:0)+({Win:10,Draw:5,Loss:0})[$('result').value]+($('place').value==='Yes'?5:0);
      $('coins').textContent=n+' Battle Coins for this qualifying round';
    }
    selectEvents(coins,'round','result','place');coins();
  }
  function events(){
    const holiday=`<p>Dec 11, 2026 – Jan 16, 2027 · Server dates. Collect WOV2027 with two 2s. A snowflake or ornament can drop from normal monsters (3%), leaders (10%) or bosses (50%). Gift Mimics guarantee 5 snowflakes and roll each letter at 2.8% (5.6% for a 2).</p>
        <p>Every 100,000 snowflakes donated to the tree grants the server +15% EXP and drops for 2 hours. Holly shows current progress and remaining time.</p>`+
      fold('Holly’s 16 exchanges',table(['Reward','Cost','Limit'],D.holiday),state.festival)+
      fold('Holiday shop & stockings','<p>Elf Hat · 990 crystals, +3% EXP and drops. Christmas Value Box · 1,990 crystals once per account. It includes a Santa Suit, ten EXP Books 200%, ten Drop Books 200% and three days of VIP.</p><p>Stockings can include potions, cookies, candy, books, ore, scrolls, tickets and grade stones. Both event cards and the Snowstep Charm remain tradable after the festival.</p>');
    const when=now()<R.festivalStart?'Upcoming':'Archive';
    $('screen').innerHTML=(state.festival?
      panel('Christmas & New Year 2027',`<div class="eyebrow">Scheduled end · ${stamp(R.festivalEnd,'full')} · ${stamp(R.festivalEnd)} · ${timer(R.festivalEnd)}</div>`+holiday):
      fold(when+' · Christmas & New Year 2027',holiday))+
      panel('Boss Hunt Seals',`<p>Eligible field and rift bosses grant up to <b>90 base seals per account per day</b>. The first kill of each kind adds three times its base outside the cap, plus gear or 20 Rift Shards for rift bosses and the Eclipse Sovereign. Check Ardan for your remaining bonuses and personal reset.</p>
        <p>Participating party members on the map each receive the full amount. Bosses over 15 levels below you, leaders, the World Boss and bosses in towers and dungeons give none.</p>`+
        cols(table(['Level','Base','First total'],[['Under 50',1,4],['50–89',2,8],['90–105',3,12],['106+ or rift',4,16]]),table(['Ardan · Account-bound','Seals'],D.seals)))+
      panel('Blood Moon · Canopy Hold',`<p>Lv 100+ · Travel with Liana in Deep Roots for 200,000 Gold. Day monsters are Lv 125–130, night monsters Lv 135–140. Check Liana for nightfall. Exit routes close until dawn.</p>
        <p>Drop multipliers rise from ×1 to ×1.5 and ×2. Cards, top gear and blueprints keep their usual rates. Survive the whole night without falling to earn Bloodmoon Survivor (+3 STR, VIT and INT).</p>
        <p>The Bloodmoon Chieftain drops the Hood, Mask and Wings blueprints at 5% each. Each craft takes 400 Sap, 5 Heartwood and 3 million Gold for a 40% success chance.</p>`+
        fold('Liana’s Bloodmoon Sap exchanges',table(['Item','Sap','Extras'],[['Luck Talisman',30,'5 each of Acorn Cap Helm, Hornbill Casque and Glowtail Bulb'],['Anti-Break Talisman',150,'2 Mossy Sloth Claws + 1 Antler Totem Mask'],['Acorn Raider, Hornbill Lancer or Glowtail Gecko Card',300,'90 matching materials + 1,500,000 Gold'],['Canopy Sloth Brute Card',750,'18 Mossy Sloth Claws + 4,500,000 Gold']])+'<p>Treetop Chieftain Card is drop-only. The two talismans bind to your account.</p>'))+
      sources(['news/xmas-2026','Holiday festival'],['news/patch-2026-12-18','Blood Moon & Seals'],latest);
  }
  function market(){
    $('screen').innerHTML=panel('Market calculator',`<p>Use a price from the in-game market. Listings last 3 days, or 7 if the seller has VIP when listing. The fee rounds up to a whole Gold when a sale completes.</p>
      <div class="filters">${number('price','Gold per item',1,1e9,10000)+number('qty','Quantity',1,1e9,1)}</div><div class="line" id="estimate" role="status"></div>
      <p>Wanted orders can request up to 10 pieces of one gear item. Set refine range, grade, minimum slots and up to four option requirements. The limit is 5 orders or 10 with VIP.</p>${link('economy','Visit the official economy page')}`)+
      panel('Personal price history',`<p>Record an observed offer using the values above. These entries stay on this device and are not official market quotes.</p>
      <div class="filters"><label class="flex">Item name<input type="text" id="item-name" maxlength="70" placeholder="e.g. Refine Stone Lv 4"></label><button type="button" id="record">Save price</button></div>
      <div id="history"></div><button id="clear-log" type="button">Remove latest</button>`)+
      panel('Weekly rankings',`<p>New week ${stamp(state.weekly,'stamp')} · ${timer(state.weekly)}. Open the official board for player names and scores.</p>`+
        table(['Leaderboard','How it is ranked'],[['Tower','Start on floor 1 · Highest floor, then fastest time'],['Endless Tower','Longest survival by job and overall'],['Battlefield','Wins, then points']])+
        link('ranking','Open player rankings'))+
      sources(['wiki/guide/market','Fees & listings'],latest,['ranking?board=tower','Tower board'],['wiki/dungeons/endless','Endless'],['wiki/guide/battlefield','Battlefield']);
    const gross=()=>{const n=field('price',1,1e9)*field('qty',1,1e9);return n>0&&n<=1e9?n:null};
    function refresh(){
      const n=gross();
      $('estimate').textContent=n?`${nf(n)} Gold total · You keep ${nf(R.sale(n,false))} at 30% or ${nf(R.sale(n,true))} if both players have VIP (10%).`:'Enter a whole lot worth 1 to 1,000,000,000 Gold.';
      $('record').disabled=!n||!$('item-name').value.trim();
    }
    let list=read('log',[]);
    if(!Array.isArray(list))list=[];
    list=list.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isFinite(x[1])&&Number.isFinite(x[2])&&Number.isFinite(x[3])&&Math.abs(x[3])<8e15).slice(0,50);
    function log(){
      $('history').innerHTML=list.length?table(['Item','Gold each','Qty','Observed'],list.map(([n,p,q,t])=>[n,nf(p),q,stamp(t,'full')+' · '+stamp(t)])):'<small>No saved prices yet.</small>';
      $('clear-log').hidden=!list.length;
    }
    $('record').onclick=()=>{
      if(!gross()||!$('item-name').value.trim())return;
      list.unshift([$('item-name').value.trim(),Number($('price').value),Number($('qty').value),now()]);
      list=list.slice(0,50);save('log',list);log();
    };
    $('clear-log').onclick=()=>{list.shift();save('log',list);log()};
    selectEvents(refresh,'price','qty','item-name');refresh();log();
  }
  const screens={overview,merchant,boss,cards,runs,pvp,events,market};
  function render(){
    resetHeader();
    if(!dashboard)return;
    page=Object.hasOwn(routes,pageRoute())?pageRoute():'overview';
    $('nav').innerHTML=Object.entries(routes).map(([id,t])=>`<a href="#${id}" ${page===id?'aria-current="page"':''}>${t}</a>`).join('');
    screens[page]();
    status();
  }
  function tick(force=false){
    const ms=now(), next=R.cycle(ms);
    const changed=!state||state.date!==next.date||state.festival!==next.festival;
    const boundary=state&&state.date!==next.date;
    const moved=state&&state.events[0].at!==next.events[0].at;
    state=next;
    if(force||changed||(moved&&(!dashboard||['overview','boss','pvp'].includes(page))))render();
    if(dashboard){
      $('gameclock').textContent=stamp(ms,'server',server)+' · UTC+7';
      document.querySelectorAll('[data-until]').forEach(x=>x.textContent=R.clock(Number(x.dataset.until)-ms));
    }
    if(boundary)sync();
  }
  function status(){
    if(!dashboard)return;
    $('status').textContent='Guides reviewed Dec 21, 2026 · '+(clockOK?'Cloudflare clock':'Device clock')+
      (newsStamp?' · News checked '+padWhen(newsStamp):'')+(activity?' · '+activity:'');
    $('notice').hidden=!newPatch;
    if(newPatch)$('notice').innerHTML=link('news/patch-'+newPatch,'New patch · '+newPatch)+' · Some rewards may have changed since the last review.';
  }
  let syncing=false,last=0;
  async function fetchJSON(url){
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Invalid response');
    return response.json();
  }
  async function sync(){
    if(syncing||!/^https?:$/.test(location.protocol)||document.documentElement.hasAttribute('data-offline'))return;
    syncing=true;
    last=Date.now();
    try {
      if(location.protocol!=='https:' && location.port!=='8788')return;
      const payload=await fetchJSON('/api/verda');
      if(payload?.version===1&&Number.isSafeInteger(payload.now)&&payload.now>0&&payload.now<8e15){
        offset=payload.now-Date.now();clockOK=true;
        if(dashboard){
          if(/^\d{4}-\d\d-\d\d(?:-\d{1,3})?$/.test(payload.patch)&&payload.patch.localeCompare(D.reviewed,'en',{numeric:true})>0)newPatch=payload.patch;
          newsStamp=payload.patch&&Number.isSafeInteger(payload.checkedAt)?payload.checkedAt:0;
          const previousLogin=dailyOverride,previousTower=towerOverride,hadPrices=priceOverrides.size;
          dailyOverride=null;towerOverride=null;priceOverrides.clear();
          const feed=payload.login;
          if(Array.isArray(feed)&&feed.length===28&&feed.every(x=>Array.isArray(x)&&x.length===2&&x.every(s=>typeof s==='string'&&s.length>0&&s.length<=150)))dailyOverride=feed;
          const floors=payload.tower;
          if(Array.isArray(floors)&&floors.length===10&&floors.every((row,i)=>Array.isArray(row)&&row.length===3&&row.every(s=>typeof s==='string'&&s.length>0&&s.length<=200)&&parseInt(row[0])===(i+1)*10)){
            const changed=JSON.stringify(floors)!==JSON.stringify(previousTower||D.tower);
            towerOverride=floors;
            if(page==='overview')showFloor();
            if(page==='runs'&&changed)runs();
          }
          if(previousTower&&!towerOverride){
            if(page==='overview')showFloor();
            if(page==='runs')runs();
          }
          const prices=payload.prices;
          if(Array.isArray(prices))for(const [name,bundle,cost] of prices) {
            if(typeof cost==='string'&&/^[\d,]+–[\d,]+$/.test(cost)&&D.goods.some(x=>x[1]===name&&x[2]===bundle))priceOverrides.set(name,cost);
          }
          activity=[towerOverride?'Tower synced':'',dailyOverride?'Login guide synced':'',priceOverrides.size?priceOverrides.size+' price ranges synced':'',!newsStamp?'News unavailable':''].filter(Boolean).join(' · ');
          if(page==='overview'&&JSON.stringify(previousLogin)!==JSON.stringify(dailyOverride)&&document.activeElement!==$('slot'))calendar();
          if(page==='merchant'&&(hadPrices||priceOverrides.size))$('tier').dispatchEvent(new Event('input'));
        }
      } else activity='Using saved guides';
      tick();status();
    }catch{activity='Using saved guides';status()}finally{syncing=false}
  }
  zone.onchange=()=>{save('zone',zone.value);tick(true)};
  if(dashboard)window.addEventListener('hashchange',()=>{
    if(!Object.hasOwn(routes,pageRoute())&&pageRoute()!=='')return;
    tick(true);
    if($('nav').getBoundingClientRect().top<0)$('nav').scrollIntoView();
  });
  function resume(){if(!document.hidden){tick();if(Date.now()-last>=900000)sync()}}
  document.addEventListener('visibilitychange',resume);window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('storage',e=>{if(dashboard&&page==='overview'&&e.key?.startsWith('gc.verda.')){calendar();markTasks()}});
  tick(true);sync();
  setInterval(()=>{if(!document.hidden)tick()},1000);
  setInterval(resume,900000);
})();
