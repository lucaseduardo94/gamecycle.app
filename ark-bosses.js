"use strict";
function matchesBoss(boss, query, map, difficulty) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = (boss.name + " " + boss.map).toLowerCase();
  return (!map || boss.map === map) && (!difficulty || boss.difficulties.includes(difficulty)) &&
    terms.every(term => haystack.includes(term));
}
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tierName = tier => tier === "Other" ? "Single encounter" : tier;
function selectTier(record, preferred) {
  return record.difficulties.find(d => d.name === preferred) || record.difficulties[0];
}
function list(items, empty, map) {
  if (!Array.isArray(items)) return '<p>Not confirmed yet.</p>';
  if (!items.length) return '<p>'+esc(empty)+'</p>';
  return '<ul class="requirements">'+items.map(item=>typeof item==="string"
    ? '<li>'+esc(item)+'</li>'
    : '<li><span>'+ (map && item.item ? '<a class="resource-lookup" href="ark-resources.html?'+esc(new URLSearchParams({map,q:item.item}).toString())+'">'+esc(item.item)+'</a>' : esc(item.item ?? item.name ?? "Requirement"))+'</span>'+(item.quantity == null ? '' : '<strong>× '+esc(item.quantity)+'</strong>')+'</li>').join('')+'</ul>';
}
function renderTier(record,tier) {
  const d=selectTier(record,tier);
  const panel=(title,body)=>'<section class="tool-card"><h3>'+esc(title)+'</h3>'+body+'</section>';
  const asc=d.ascensionLevels == null ? "Not confirmed" : d.ascensionLevels===0 ? "No level bonus" : "+"+d.ascensionLevels+" levels";
  return '<dl class="boss-stats"><div><dt>Minimum survivor level</dt><dd>'+esc(d.minimumSurvivorLevel ?? "Not confirmed")+'</dd></div><div><dt>Ascension cap</dt><dd>'+esc(asc)+'</dd></div></dl>'+
    (d.requirements ? panel("Additional requirements",list(d.requirements,"No additional documented requirements.")) : '')+
    '<div class="encounter-panels">'+panel("Artifacts",list(d.artifacts,"No item requirement listed.",record.map))+
    panel("Tributes",list(d.tributes,"No item requirement listed.",record.map))+
    panel("Rewards (selected)",list(d.rewards,"No selected rewards documented."))+
    panel("Tekgrams (selected)",list(d.tekgrams,"No additional entries documented."))+'</div><div data-preparation></div>';
}
function safeSource(url) {
  try { const u=new URL(url);return u.protocol==="https:" ? u.href : null; } catch { return null; }
}
function encounterHTML(record,tier) {
  const selected=selectTier(record,tier).name;
  const sourceRows=record.sources.map(s=>{
    const url=safeSource(s.url);
    return '<li>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.author)+'</a>':esc(s.author))+
      '<p>Accessed '+esc(s.accessedAt)+' · Commercial reuse: '+esc(s.commercialUse)+'</p><p>'+esc(s.notes||"")+'</p></li>';
  }).join('');
  return '<div class="encounter-review"><strong>'+ (record.reviewStatus==="verified"?"Reference checked":"Pending reference review")+
    '</strong><p>'+esc(record.notes||"Verify the current in-game terminal.")+'</p></div>'+
    '<section class="tool-card boss-access"><h2>Access</h2><p>'+esc(record.access||"Not confirmed yet.")+'</p></section>'+
    '<h2 class="section-heading">Boss requirements</h2><div class="encounter-tier-buttons" aria-label="Difficulty">'+record.difficulties.map(d=>
      '<button type="button" data-tier="'+esc(d.name)+'" aria-pressed="'+(d.name===selected)+'">'+esc(tierName(d.name))+'</button>').join('')+
    '</div><div data-tier-content>'+renderTier(record,selected)+'</div><details class="boss-sources"><summary>Sources &amp; review</summary><p>Last researched: '+esc(record.lastReviewed)+' · '+esc(record.gameVersion)+'</p><p>Selected unlocks are not exhaustive. Verify terminal and patch settings.</p><ul>'+sourceRows+'</ul></details>';
}
function createEncounterLoader(fetcher) {
  const cache = new Map();
  return id => {
    if (!/^[a-z0-9-]+$/.test(id)) return Promise.reject(new Error("Invalid encounter ID"));
    if (!cache.has(id)) {
      const request=Promise.resolve().then(()=>fetcher("data/ark/encounters/"+id+".json")).then(res=>{
        if(!res.ok)throw new Error("HTTP "+res.status);
        return res.json();
      }).then(r=>{
        if(r.id!==id||!Array.isArray(r.difficulties)||!r.difficulties.length||!Array.isArray(r.sources))throw new Error("Invalid encounter response");
        return r;
      }).catch(error=>{cache.delete(id);throw error});
      cache.set(id,request);
    }
    return cache.get(id);
  };
}
function initBosses(doc,fetcher) {
  const form=doc.querySelector("#boss-filters");
  if(!form)return;
  const rows=[...doc.querySelectorAll("details[data-boss]")];
  const load=createEncounterLoader(fetcher);
  const generations=new WeakMap(),records=new WeakMap();
  const setTier=(row,record,tier)=>{
    row.querySelectorAll("[data-tier]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tier===tier)));
    const container=row.querySelector("[data-tier-content]");
    if(container)container.innerHTML=renderTier(record,tier);
    if(typeof window!=="undefined" && window.ARKPrep) window.ARKPrep.mount(row.querySelector("[data-preparation]"),record,selectTier(record,tier));
  };
  const openRow=async row=>{
    const generation=(generations.get(row)||0)+1;
    generations.set(row,generation);
    const status=row.querySelector(".encounter-status"),target=row.querySelector("[data-encounter-content]");
    if(!row.open){status.textContent="";target.replaceChildren();return}
    rows.filter(other=>other!==row&&other.open).forEach(other=>{other.open=false});
    status.textContent="Loading encounter…";
    try{
      const record=await load(row.dataset.id);
      if(!row.open||generations.get(row)!==generation)return;
      records.set(row,record);
      const tier=selectTier(record,form.elements.difficulty.value).name;
      target.innerHTML=encounterHTML(record,tier);
      status.textContent="";
      if(typeof window!=="undefined"&&window.ARKPrep)window.ARKPrep.mount(row.querySelector("[data-preparation]"),record,selectTier(record,tier));
    }catch{
      if(!row.open||generations.get(row)!==generation)return;
      status.textContent="Unable to load this encounter. Use the full requirements page or retry.";
      target.innerHTML='<button type="button" class="retry-button" data-retry>Retry</button>';
    }
  };
  for(const row of rows){
    row.addEventListener("toggle",()=>openRow(row));
    row.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(!button)return;
      if(button.hasAttribute("data-retry")){openRow(row);return}
      const record=records.get(row);
      if(record&&button.hasAttribute("data-tier")&&record.difficulties.some(d=>d.name===button.dataset.tier))setTier(row,record,button.dataset.tier);
    });
  }
  const update=()=>{
    let count=0;
    for(const row of rows){
      const boss={name:row.dataset.boss,map:row.dataset.map,difficulties:row.dataset.difficulties.split(",")};
      row.hidden=!matchesBoss(boss,form.elements.search.value,"",form.elements.difficulty.value);
      if(row.hidden&&row.open)row.open=false;
      if(!row.hidden){
        count++;
        const record=records.get(row),difficulty=form.elements.difficulty.value;
        if(row.open&&record&&difficulty&&row.querySelector("[data-tier-content]"))setTier(row,record,selectTier(record,difficulty).name);
      }
    }
    doc.querySelector("#boss-count").textContent=count+(count===1?" encounter":" encounters");
    doc.querySelector("#no-bosses").hidden=count!==0;
  };
  form.hidden=false;
  form.addEventListener("submit",event=>event.preventDefault());
  form.addEventListener("input",update);
  form.addEventListener("change",update);
  form.addEventListener("reset",event=>{event.preventDefault();form.elements.search.value="";form.elements.difficulty.value="";update()});
  update();
}
if(typeof module!=="undefined")module.exports={matchesBoss,selectTier,renderTier,encounterHTML,createEncounterLoader,safeSource};
if(typeof document!=="undefined")initBosses(document,window.fetch.bind(window));
