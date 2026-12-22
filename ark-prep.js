"use strict";
(function(){
const PREFIX="gamecycle.ark.prep.v1:";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const groupCount=n=>Number.isInteger(n)&&n>=1&&n<=100?n:1;
const storageKey=(record,tier)=>PREFIX+record.id+":"+tier.name;
function requirements(record,tier,groups){
  const items=[],missing=[];
  for(const field of ["artifacts","tributes"]){
    if(!Array.isArray(tier[field])){missing.push(field);continue}
    for(const item of tier[field]){
      if(!item.item||!Number.isSafeInteger(item.quantity)||item.quantity<1){missing.push(field);continue}
      const reusable=record.id==="island-overseer"&&field==="tributes"&&item.item.endsWith("Trophy");
      const qty=item.quantity*(reusable?1:groupCount(groups));
      items.push({id:field+":"+item.item,label:item.item,qty,field,reusable});
    }
  }
  for(const label of tier.requirements||[])items.push({id:"access:"+label,label,qty:null,field:"access"});
  return {items,missing:[...new Set(missing)]};
}
function normalize(record,tier,raw){
 const groups=groupCount(raw?.groups),valid=requirements(record,tier,groups).items;
 return {schemaVersion:1,groups,checked:valid.filter(it=>Array.isArray(raw?.checked)&&raw.checked.includes(it.id)).map(it=>it.id)};
}
function read(record,tier,storage){
 try{if(!storage)return {state:normalize(record,tier),warning:"No local storage; changes may not persist."};
 const raw=JSON.parse(storage.getItem(storageKey(record,tier))||"null");
 if(raw?.schemaVersion>1)return {state:normalize(record,tier),readOnly:true,warning:"Newer saved format; changes are session-only."};
 return {state:normalize(record,tier,raw),warning:""};
 }catch{return {state:normalize(record,tier),warning:"Saved checklist unavailable; starting empty."}}
}
function save(record,tier,state,storage){try{if(!storage)return false;storage.setItem(storageKey(record,tier),JSON.stringify(normalize(record,tier,state)));return true}catch{return false}}
function resize(record,tier,state,groups){
 const old=requirements(record,tier,state.groups).items;
 const next=requirements(record,tier,groupCount(groups)).items;
 return normalize(record,tier,{groups:groupCount(groups),checked:state.checked.filter(id=>old.find(it=>it.id===id)?.qty===next.find(it=>it.id===id)?.qty)});
}
function setupHTML(tier){
 if(!tier.recommendedSetups?.length)return '<p>Recommended setup not yet reviewed for this encounter and difficulty.</p>';
 return tier.recommendedSetups.map((s,i)=>'<article class="setup-option"><h4>'+esc(s.name)+'</h4><p>'+esc(s.reason)+'</p><ul class="setup-roles">'+(s.creatures||[]).map(c=>'<li><strong>'+esc(c.name)+'</strong><span>'+esc(c.role)+'</span>'+["count","health","melee","saddle"].filter(k=>c[k]!=null).map(k=>'<small>'+esc(k)+': '+esc(c[k])+'</small>').join('')+'</li>').join('')+'</ul>'+(s.conditions?'<p class="setup-condition">'+esc(s.conditions)+'</p>':'')+'</article>').join('')+'<p class="level-note">Editorial strategy based on documentary references. Not tested in-game by GameCycle; no guaranteed stats or outcome. See Sources &amp; review below.</p>';
}
function mount(root,record,tier){
 if(!root)return;
 let storage;try{storage=window.localStorage}catch{}
 const saved=read(record,tier,storage);let state=saved.state;
 root.innerHTML='<section class="tool-card prep-card"><h3>Recommended setup</h3>'+setupHTML(tier)+'</section><section class="tool-card prep-card"><h3>Preparation checklist</h3><label class="prep-group">Number of groups / attempts <input type="number" min="1" max="100" step="1" inputmode="numeric" data-prep-groups value="'+state.groups+'"></label><p class="level-note">Plans one set per group, not per survivor. Check consumption or reuse at the terminal.'+(record.id==="island-overseer"?" Tek Cave Guardian trophies are treated as one reusable set for sequential runs; separate simultaneous teams need their own set.":"")+'</p><div data-prep-items></div><p data-prep-progress role="status"></p><button type="button" data-prep-reset>Reset checklist</button><p class="level-note" data-prep-status role="status">'+esc(saved.warning||"Checklist saved on this device.")+'</p></section>';
 const itemsRoot=root.querySelector("[data-prep-items]"),status=root.querySelector("[data-prep-status]");
 function update(){const req=requirements(record,tier,state.groups);const done=req.items.filter(it=>state.checked.includes(it.id)).length;
 root.querySelector("[data-prep-progress]").textContent=done+" / "+req.items.length+" documented items checked"+(req.missing.length?" · incomplete reference":"")+(record.reviewStatus!=="verified"?" · verify current requirements":"");
 }
 function render(){const req=requirements(record,tier,state.groups);
 itemsRoot.innerHTML=(req.missing.length?'<p class="prep-warning">Not confirmed: '+esc(req.missing.join(", "))+'. Do not treat this checklist as complete.</p>':'')+(req.items.length?'<ul class="prep-items">'+req.items.map(it=>'<li><label><input type="checkbox" data-prep-item="'+esc(it.id)+'"'+(state.checked.includes(it.id)?" checked":"")+'><span>'+esc(it.label)+'</span>'+(it.qty==null?'':'<strong>× '+it.qty+'</strong>')+'</label></li>').join('')+'</ul>':'<p>No documented items to check.</p>');update();}
 function persist(note=""){status.textContent=saved.readOnly?saved.warning:(save(record,tier,state,storage)?"Saved on this device.":"Unable to save; session only.")+(note?" "+note:"");}
 root.addEventListener("change",event=>{
 const el=event.target;
 if(el.hasAttribute("data-prep-groups")){
 const n=Number(el.value);if(!Number.isInteger(n)||n<1||n>100){el.value=state.groups;status.textContent="Enter a whole number from 1 to 100.";return}
 state=resize(record,tier,state,n);el.value=state.groups;render();persist("Checks with changed quantities were cleared.");
 }else if(el.hasAttribute("data-prep-item")){const ids=new Set(state.checked);el.checked?ids.add(el.dataset.prepItem):ids.delete(el.dataset.prepItem);state=normalize(record,tier,{groups:state.groups,checked:[...ids]});update();persist();}
 });
 root.querySelector("[data-prep-reset]").addEventListener("click",()=>{state=normalize(record,tier);root.querySelector("[data-prep-groups]").value=1;render();persist();});
 render();
}
const api={mount,requirements,normalize,read,save,resize,setupHTML,storageKey};
if(typeof module!=="undefined")module.exports=api;
if(typeof window!=="undefined")window.ARKPrep=api;
})();
