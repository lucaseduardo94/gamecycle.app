"use strict";
const STORAGE_KEY="gamecycle.ark.leveling";
const VERSION=1;
function validateConfig(config){
  if(config.schemaVersion!==1||!Number.isInteger(config.baseLevelCap)||config.baseLevelCap<1||!Array.isArray(config.tiers)||!Array.isArray(config.ascensionGroups)||!Array.isArray(config.otherBonuses)||!Number.isInteger(config.chibiMax)||!Array.isArray(config.sources))throw Error("Invalid leveling configuration");
  const tiers=config.tiers.map(t=>t.value);
  if(JSON.stringify(tiers)!=="[0,5,10,15]")throw Error("Unexpected difficulty tiers");
  const inputs=config.ascensionGroups.flatMap(g=>{
    if(!Array.isArray(g.inputs)||!g.inputs.length||!["highest","lowest-completed"].includes(g.rule)||g.max!==15)throw Error("Invalid ascension group");
    return g.inputs;
  });
  if(new Set(inputs).size!==inputs.length||new Set(config.otherBonuses.map(b=>b.id)).size!==config.otherBonuses.length||config.otherBonuses.some(b=>!Number.isInteger(b.value)||b.value<1))throw Error("Duplicate or invalid bonus");
  return config;
}
function emptyState(c){
  return {schemaVersion:VERSION,ascensions:Object.fromEntries(c.ascensionGroups.flatMap(g=>g.inputs).map(id=>[id,0])),bonuses:Object.fromEntries(c.otherBonuses.map(b=>[b.id,false])),chibi:0};
}
function normalizeState(config,raw){
  const state=emptyState(config);
  if(!raw||typeof raw!=="object"||![undefined,0,1].includes(raw.schemaVersion))return state;
  for(const id of Object.keys(state.ascensions)){
    if(config.tiers.some(t=>t.value===raw.ascensions?.[id]))state.ascensions[id]=raw.ascensions[id];
  }
  for(const id of Object.keys(state.bonuses))state.bonuses[id]=raw.bonuses?.[id]===true;
  if(Number.isInteger(raw.chibi)&&raw.chibi>=0&&raw.chibi<=config.chibiMax)state.chibi=raw.chibi;
  return state;
}
function readState(config,storage){
  try{
    const raw=storage?.getItem(STORAGE_KEY);
    if(!raw)return {state:emptyState(config),warning:!storage?"Local storage unavailable; progress won’t persist.":""};
    const saved=JSON.parse(raw);
    if(saved?.schemaVersion>VERSION)return {state:emptyState(config),warning:"Newer saved format detected. Progress is session-only to protect existing data.",readOnly:true};
    return {state:normalizeState(config,saved),warning:""};
  }catch{return {state:emptyState(config),warning:"Saved progress could not be read; starting with an empty session."};}
}
function saveState(config,state,storage){
  try{if(!storage)return false;storage.setItem(STORAGE_KEY,JSON.stringify(normalizeState(config,state)));return true}catch{return false}
}
function calculate(config,raw){
  const state=normalizeState(config,raw);
  let ascension=0;const groupValues={};
  for(const group of config.ascensionGroups){
    const values=group.inputs.map(id=>state.ascensions[id]);
    const value=group.rule==="lowest-completed"?Math.min(...values):Math.max(...values);
    groupValues[group.id]=value;ascension+=value;
  }
  const other=state.chibi+config.otherBonuses.reduce((sum,bonus)=>sum+(state.bonuses[bonus.id]?bonus.value:0),0);
  const maxAscension=config.ascensionGroups.reduce((sum,group)=>sum+group.max,0);
  const maxOther=config.chibiMax+config.otherBonuses.reduce((sum,bonus)=>sum+bonus.value,0);
  return {base:config.baseLevelCap,ascension,other,groupValues,maxAscension,maxOther,current:config.baseLevelCap+ascension+other,
    max:config.baseLevelCap+maxAscension+maxOther,noBoss:config.baseLevelCap+maxOther,bossOnly:config.baseLevelCap+maxAscension};
}
function completeState(c){const state=emptyState(c);for(const id of Object.keys(state.ascensions))state.ascensions[id]=15;for(const id of Object.keys(state.bonuses))state.bonuses[id]=true;state.chibi=c.chibiMax;return state}
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function initializeLeveling(config,root,storage){
  validateConfig(config);
  const status=root.querySelector("[data-level-status]");
  const saved=readState(config,storage);
  let state=saved.state;
  const e=escapeHTML;
  const options=value=>config.tiers.map(t=>'<option value="'+t.value+'"'+(value===t.value?' selected':'')+'>'+e(t.name+(t.value?" · +"+t.value:""))+'</option>').join("");
  const row=(id,name,map,value)=>'<div class="level-row"><label for="level-'+e(id)+'">'+e(name)+'<small>'+e(map)+'</small></label><select id="level-'+e(id)+'" data-asc="'+e(id)+'">'+options(value)+'</select></div>';
  const redraw=()=>{
    const calc=calculate(config,state);
    const stat=(label,key,cls="")=>'<div class="level-stat '+cls+'"><span>'+e(label)+'</span><strong data-level="'+key+'">'+calc[key]+'</strong></div>';
    root.querySelector("[data-level-ui]").innerHTML='<div class="level-summary">'+stat("Base level cap","base")+stat("Your unlocked level cap","current","current")+stat("Maximum possible","max")+'</div>'+
    '<section class="tool-card compact level-progress-card"><div class="level-heading"><h2>Level-cap bonuses</h2><strong data-level="progress"></strong></div><progress data-level-bar value="'+(calc.ascension+calc.other)+'" max="'+(calc.maxAscension+calc.maxOther)+'" aria-label="Unlocked level-cap bonuses"></progress><p>All non-boss bonuses without ascensions: <b>'+calc.noBoss+'</b>. All Alpha ascensions without other bonuses: <b>'+calc.bossOnly+'</b>.</p></section>'+
    '<div class="level-actions"><button type="button" data-level-action="all">Mark all completed</button><button type="button" data-level-action="reset">Reset</button></div>'+
    '<section class="tool-card level-section"><div class="level-heading"><h2>Boss ascensions</h2><strong data-level="ascension"></strong></div>'+config.ascensionGroups.map(g=>{
      if(g.rule==="lowest-completed")return '<div class="encounter-review"><strong>Astraeos — shared ascension</strong><p>Both Krakens must be defeated. The lower completed tier sets the shared bonus.</p></div>'+g.inputs.map((id,i)=>row(id,g.inputNames[i],g.map,state.ascensions[id])).join("")+'<p class="level-note">Shared bonus: <b data-level="kraken"></b></p>';
      return row(g.inputs[0],g.name,g.map,state.ascensions[g.inputs[0]]);
    }).join("")+'</section><section class="tool-card level-section"><div class="level-heading"><h2>Other level bonuses</h2><strong data-level="other"></strong></div>'+
    '<div class="level-row"><label for="level-chibi">Chibi-Pet<small>Bonus levels unlocked</small></label><select id="level-chibi" data-chibi>'+Array.from({length:config.chibiMax+1},(_,n)=>'<option value="'+n+'"'+(n===state.chibi?' selected':'')+'>+'+n+' level'+(n===1?'':'s')+'</option>').join("")+'</select></div>'+
    config.otherBonuses.map(b=>'<div class="level-row"><label for="level-'+e(b.id)+'">'+e(b.name)+'<small>'+e(b.map)+'</small></label><div class="level-check"><span>+'+b.value+' levels</span><input type="checkbox" id="level-'+e(b.id)+'" data-bonus="'+e(b.id)+'"'+(state.bonuses[b.id]?' checked':'')+'></div></div>').join("")+'</section>'+
    '<p class="level-note">This is an unlocked level cap, not earned XP or your current level. Higher completed tiers replace lower tiers; Manticore and paired encounters count only once. Official ASA reference, '+e(config.reviewedAt)+'.</p>'+
    '<details class="tool-card boss-sources compact"><summary>Sources &amp; review</summary><p>'+e(config.gameVersion)+' · documentary references, not an in-game GameCycle test. Custom servers can differ.</p><ul>'+config.sources.map(s=>'<li><a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.author)+'</a><p>'+e(s.notes)+' · Commercial reuse: '+e(s.commercialUse)+'</p></li>').join("")+'</ul></details>';
    update();
  };
  function update(){
    const calc=calculate(config,state);
    const values={current:calc.current,progress:(calc.ascension+calc.other)+" / "+(calc.maxAscension+calc.maxOther),ascension:"+"+calc.ascension+" / "+calc.maxAscension,other:"+"+calc.other+" / "+calc.maxOther,kraken:"+"+calc.groupValues.astraeos+" levels"};
    for(const [key,value] of Object.entries(values))root.querySelector('[data-level="'+key+'"]').textContent=value;
    root.querySelector("[data-level-bar]").value=calc.ascension+calc.other;
  }
  const persist=()=>{
    status.textContent=saved.readOnly?saved.warning:saveState(config,state,storage)?"Progress saved on this device.":"Progress could not be saved; it remains in this session.";
  };
  root.addEventListener("change",event=>{
    const el=event.target;
    if(el.hasAttribute("data-asc"))state.ascensions[el.dataset.asc]=Number(el.value);
    else if(el.hasAttribute("data-bonus"))state.bonuses[el.dataset.bonus]=el.checked;
    else if(el.hasAttribute("data-chibi"))state.chibi=Number(el.value);
    else return;
    state=normalizeState(config,state);update();persist();
  });
  root.addEventListener("click",event=>{
    const button=event.target.closest("[data-level-action]");if(!button)return;
    state=button.dataset.levelAction==="all"?completeState(config):emptyState(config);
    redraw();persist();
    root.querySelector('[data-level-action="'+button.dataset.levelAction+'"]').focus();
  });
  status.textContent=saved.warning||"Progress is stored on this device.";
  redraw();
}
if(typeof module!=="undefined")module.exports={validateConfig,emptyState,normalizeState,readState,saveState,calculate,completeState,STORAGE_KEY};
if(typeof document!=="undefined"){
  const root=document.querySelector("[data-leveling]");
  if(root){
    fetch("data/ark/leveling.v1.json").then(r=>{if(!r.ok)throw Error("Configuration unavailable");return r.json()}).then(config=>{
      let storage;try{storage=window.localStorage}catch{}
      initializeLeveling(config,root,storage);
    }).catch(()=>{root.querySelector("[data-level-status]").textContent="Unable to load level data. Reload the page to retry."});
  }
}
