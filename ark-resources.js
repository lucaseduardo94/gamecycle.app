"use strict";
(function(){
const KEY="gamecycle.ark.resources.v1";
const idOK=id=>typeof id==="string"&&/^[a-z0-9-]{1,100}$/.test(id);
const safeUrl=value=>{try{const u=new URL(value);return u.protocol==="https:"?u.href:null}catch{return null}};
const coordinateOK=c=>c&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&c.lat>=0&&c.lat<=100&&c.lon>=0&&c.lon<=100;
function points(r){return r.reviewStatus==="verified"&&Array.isArray(r.coordinates)&&r.category==="artifact"&&r.locationKind==="cave-entrance"?r.coordinates.filter(coordinateOK):[]}
function matches(r,map,resource,q,saved,flags){
 return r.map===map&&(!resource||r.id===resource)&&(!saved||flags[r.id]?.saved)&&q.toLowerCase().trim().split(/\s+/).filter(Boolean).every(t=>(r.name+" "+(r.guide||"")).toLowerCase().includes(t));
}
function readState(storage){try{const v=JSON.parse(storage.getItem(KEY)||"{}");if(!v||typeof v!=="object"||Array.isArray(v))return {};const out=Object.create(null);for(const [id,val] of Object.entries(v))if(idOK(id)&&val&&typeof val==="object")out[id]={saved:val.saved===true,collected:val.collected===true};return out}catch{return {}}}
function writeState(storage,state){try{storage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
function init(doc,fetcher,storage){
 const $=id=>doc.getElementById(id),form=$("resource-filters"),status=$("resource-status"),list=$("resource-list"),grid=$("resource-grid"),detail=$("resource-detail");
 if(!form)return;
 let rows=[],flags=readState(storage),selected=null,selectedPoint=0,storageFailed=false;
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const imageInput=$("artifact-image"),baseImage=$("artifact-base"),mapBox=$("resource-map"),imageStatus=$("artifact-image-status");
 let imageUrl=null,imageGeneration=0;
 function clearImage(){imageGeneration++;if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=null;baseImage.removeAttribute("src");imageInput.value="";mapBox.hidden=true;imageStatus.textContent="No local image selected.";}
 imageInput.addEventListener("change",()=>{const file=imageInput.files[0];clearImage();if(!file)return;if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>15*1024*1024){imageStatus.textContent="Choose a PNG, JPEG or WebP image up to 15 MB.";render();return;}const generation=imageGeneration;imageUrl=URL.createObjectURL(file);baseImage.onload=()=>{if(generation!==imageGeneration)return;mapBox.hidden=false;imageStatus.textContent="Map loaded locally. Check alignment against the GPS axes.";render()};baseImage.onerror=()=>{if(generation!==imageGeneration)return;clearImage();imageStatus.textContent="Image could not be opened.";render()};baseImage.src=imageUrl;});
 const maps=[...form.elements.map.options].map(o=>o.value);
 const validRecord=r=>r&&idOK(r.id)&&typeof r.name==="string"&&maps.includes(r.map)&&r.category==="artifact"&&Array.isArray(r.coordinates)&&Array.isArray(r.sources);
 const params=new URLSearchParams(location.search);
 const selection=()=>form.elements.resource.value;
 function options(defaultId=""){
   const dropdown=form.elements.resource;dropdown.replaceChildren(el("option","", "All artifacts"));dropdown.firstChild.value="";
   for(const category of ["artifact"]){
     const group=el("optgroup");group.label="Artifacts";
     for(const r of rows.filter(r=>r.map===form.elements.map.value&&r.category===category)){const o=el("option","",r.name);o.value=r.id;group.append(o)}
     if(group.children.length)dropdown.append(group);
   }
   dropdown.value=[...dropdown.options].some(o=>o.value===defaultId)?defaultId:"";
 }
 function select(r,index=0){selected=r.id;selectedPoint=index;render();}
 function toggle(r,key){flags[r.id]||={saved:false,collected:false};flags[r.id][key]=!flags[r.id][key];storageFailed=!writeState(storage,flags);render()}
 function showDetail(r){
   detail.hidden=false;detail.replaceChildren(el("h3","",r.name),el("p","",r.guide||"Location reference pending."),el("p","",r.reviewStatus==="verified"?"Documentary reference checked · not in-game validated":"Location under review · no marker published"));
   const coords=points(r);
   if(coords.length){const ul=el("ul");coords.forEach((c,i)=>{const li=el("li","",c.notes+" · LAT "+c.lat+" / LON "+c.lon+(i===selectedPoint?" (selected)":""));ul.append(li)});detail.append(ul)}
   const actions=el("div","resource-actions");
   for(const [key,label] of [["saved","Favorite"],["collected","Collected"]]){const b=el("button","",label);b.type="button";b.setAttribute("aria-pressed",String(!!flags[r.id]?.[key]));b.addEventListener("click",()=>{toggle(r,key);detail.querySelector("[data-action="+key+"]")?.focus()});b.dataset.action=key;actions.append(b)}
   detail.append(actions);
   if(storageFailed)detail.append(el("p","","Local storage unavailable. Changes are kept until you leave this page."));
   const ids=Array.isArray(r.relatedBosses)?r.relatedBosses.filter(idOK):[];
   if(ids.length){const p=el("p","","Required for: ");for(const id of ids){const a=el("a","",id.replace(/^island-/,"").replace(/-/g," "));a.href="ark-boss-"+id+".html";p.append(a,doc.createTextNode(" "))}detail.append(p)}
   const source=el("details","resource-source"),summary=el("summary","","Sources & review");source.append(summary,el("p","",r.gameVersion+" · reviewed "+r.lastReviewed));
   for(const s of r.sources){const p=el("p"),u=safeUrl(s.url);if(u){const a=el("a","",s.author);a.href=u;a.target="_blank";a.rel="noopener noreferrer";p.append(a)}else p.textContent=s.author||"Reference";p.append(doc.createTextNode(" — "+(s.notes||"")+" · Commercial reuse: "+(s.commercialUse||"pending")));source.append(p)}detail.append(source);
 }
 function render(){
   const map=form.elements.map.value; $("artifact-external").href=map==="The Island"?"https://cynickalsoftware.com/asa-spawn-map-the-island.html":"https://cynickalsoftware.com/asa-spawn-map.html";const q=form.elements.search.value,items=rows.filter(r=>matches(r,map,selection(),q,form.elements.saved.checked,flags));
   const known=rows.some(r=>r.map===map);
   const count=items.reduce((n,r)=>n+points(r).length,0);
   status.textContent=!known?"No documented locations for this map yet.":!items.length?"No documented location matches this search.":items.length+" artifact"+(items.length===1?"":"s")+" · "+count+" documented entrance"+(count===1?"":"s")+".";
   list.replaceChildren();grid.querySelectorAll(".resource-marker").forEach(n=>n.remove());
   if(!items.some(r=>r.id===selected)){selected=items[0]?.id||null;selectedPoint=0}
   for(const r of items){
     const coords=points(r),b=el("button","resource-result",r.name);b.type="button";b.dataset.resource=r.id;b.setAttribute("aria-pressed",String(selected===r.id));b.append(el("small","",(coords.length?coords.map(c=>c.lat+" / "+c.lon).join(" · "):"Location under review")+(flags[r.id]?.saved?" · Favorite":"")+(flags[r.id]?.collected?" · Collected":"")));b.addEventListener("click",()=>{select(r);list.querySelector('[data-resource="'+r.id+'"]')?.focus()});list.append(b);
     coords.forEach((c,i)=>{
       if($("resource-map").hidden)return;
       const b=el("button","resource-marker "+("cave"),r.name.split(" ").at(-1)[0]);
       b.type="button";b.dataset.point=r.id+"-"+i;b.style.left=c.lon+"%";b.style.top=c.lat+"%";b.setAttribute("aria-label",r.name+" at latitude "+c.lat+", longitude "+c.lon);b.title=r.name+" · "+c.lat+" / "+c.lon;b.setAttribute("aria-pressed",String(selected===r.id&&selectedPoint===i));b.addEventListener("click",()=>{select(r,i);grid.querySelector('[data-point="'+r.id+'-'+i+'"]')?.focus()});grid.append(b)
     });
   }
   const r=items.find(r=>r.id===selected);
   if(r)showDetail(r);else{detail.hidden=true;detail.replaceChildren();list.append(el("p","","No matching artifacts available."))}


 }
 form.addEventListener("submit",e=>e.preventDefault());
 form.elements.map.addEventListener("change",()=>{clearImage();options();selected=null;render()});
 form.elements.resource.addEventListener("change",()=>{form.elements.search.value="";selected=null;render()});
 form.elements.search.addEventListener("input",()=>{form.elements.resource.value="";selected=null;render()});
 form.elements.saved.addEventListener("change",render);
 form.addEventListener("reset",e=>{e.preventDefault();form.elements.map.value="The Island";form.elements.search.value="";form.elements.saved.checked=false;clearImage();options();selected=null;render()});
 fetcher("data/ark/resources.v1.json").then(res=>{if(!res.ok)throw Error();return res.json()}).then(data=>{
   if(data.schemaVersion!==1||data.catalog!=="resources"||!Array.isArray(data.records)||data.records.length>2000||!data.records.every(validRecord))throw Error();
   rows=data.records;
   if(maps.includes(params.get("map")))form.elements.map.value=params.get("map");
   form.elements.search.value=(params.get("q")||"").slice(0,120);
   options(params.get("q")?"":params.get("resource")||"");
   form.hidden=false;$("resource-view").hidden=false;render();
 }).catch(()=>{status.textContent="Artifact catalog unavailable. Reload to try again."});
}
if(typeof module!=="undefined")module.exports={points,matches,readState,writeState,safeUrl};
if(typeof document!=="undefined"){let storage;try{storage=window.localStorage}catch{};init(document,window.fetch.bind(window),storage)}
})();
