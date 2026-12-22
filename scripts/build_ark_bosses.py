"""Generate map gallery, dedicated map routes, legacy detail pages and lazy encounter JSON."""
from pathlib import Path
from html import escape
from urllib.parse import urlencode
import json
import re
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/ark/bosses.v1.json'
E=lambda value:escape(str(value),quote=True)
MAP_ORDER=['The Island','Scorched Earth','Aberration','The Center','Extinction','Ragnarok','Valguero','Astraeos','Genesis Part 1','Lost Colony','Dragontopia']
def map_slug(name):return re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')
def map_filename(name):return 'ark-map-'+map_slug(name)+'.html'
def map_cover(name):
    return f'<span class="map-cover map-{map_slug(name)}" aria-hidden="true"><span>{E(name)}</span></span>'
BOSS_COVERS={'island-broodmother': 'a-0', 'island-megapithecus': 'a-1', 'island-dragon': 'a-2', 'island-overseer': 'a-3', 'scorched-manticore': 'a-4', 'aberration-rockwell': 'a-5', 'extinction-desert-titan': 'a-6', 'extinction-forest-titan': 'a-7', 'extinction-ice-titan': 'a-8', 'extinction-king-titan': 'a-9', 'ragnarok-iceworm-queen': 'a-10', 'ragnarok-lava-elemental': 'a-11', 'ragnarok-spirit-pair': 'a-12', 'astraeos-shallocis': 'a-13', 'astraeos-manticore': 'a-4', 'astraeos-natrix': 'b-0', 'astraeos-thodes': 'b-1', 'astraeos-hydraskos': 'b-2', 'astraeos-erymanthian-kalydonios': 'b-3', 'astraeos-colossus': 'b-4', 'astraeos-kroaratos': 'b-5', 'ragnarok-nunatak': 'b-6', 'valguero-grendel': 'b-7', 'genesis1-moeder': 'b-8', 'genesis1-master-controller': 'b-9', 'lost-colony-royals': 'b-10', 'center-arena': 'b-11', 'astraeos-abyssalus': 'b-12', 'dragontopia-drathorak': 'b-13', 'astraeos-thanatos': 'b-14', 'astraeos-minotarchos': 'b-15'}
def boss_cover(record, hero=False):
    if record["id"]=="island-overseer":return f'<span class="boss-cover overseer-cover{" boss-hero-cover" if hero else ""}" aria-hidden="true"></span>'
    tile=BOSS_COVERS.get(record["id"])
    if tile is None:return ""
    atlas,index=tile.split("-")
    return f'<span class="boss-cover atlas-{atlas} tile-{index}{" boss-hero-cover" if hero else ""}" aria-hidden="true"></span>'
def shell(title,crumb,subtitle,body,script='',active='Bosses',cover=''):
    nav=''.join(f'<a href="{href}"'+(' aria-current="page"' if label==active else '')+f'>{E(label)}</a>' for label,href in [('Overview','ark.html'),('Bosses','ark-bosses.html'),('Leveling Calculator','ark-leveling.html'),('Server Browser','ark-servers.html'),('Maps & Artifacts','ark-resources.html')])
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{E(subtitle)}">
<title>{E(title)} | ARK Companion — GameCycle</title>
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="stylesheet" href="gamecycle.css">
<link rel="stylesheet" href="ark-companion.css">
{script}
</head>
<body>
<header><nav class="wrap" aria-label="Main"><a class="brand" href="index.html" aria-label="GameCycle home"><img src="gamecycle-logo.svg" alt="GameCycle" width="222" height="35"></a><a class="about-link" href="about.html">About</a></nav></header>
<main class="ark-main"><div class="wrap">
<a class="crumb" href="{crumb[0]}">← {crumb[1]}</a>
<section class="ark-hero"><div><p class="game-name">ARK: Survival Ascended</p><h1>{E(title)}</h1><p class="lead">{E(subtitle)}</p></div>{cover}</section>
<nav class="ark-nav" aria-label="ARK companion">{nav}</nav>
{body}
</div></main>
<footer><div class="wrap ark-footer"><span>© 2026 GameCycle · Lucas Eduardo. All rights reserved.</span><span>Independent community project. Not affiliated with Studio Wildcard.</span></div></footer>
</body></html>
'''
def filename(r):return 'ark-boss-'+r['id']+'.html'
def listfield(d,key,amount=False,map_name=None):
    if key not in d:return '<p class="unknown">Not confirmed yet.</p>'
    if not d[key]:return '<p>'+('No item requirement listed.' if amount else 'No additional entries documented yet.')+'</p>'
    def entry(x):
        if not amount:return E(x)
        label=E(x["item"])
        if map_name:
            href=E("ark-resources.html?"+urlencode({"map":map_name,"q":x["item"]}))
            label=f'<a class="resource-lookup" href="{href}">{label}</a>'
        return f'<span>{label}</span><strong>× {x["quantity"]}</strong>'
    return '<ul class="requirements">'+''.join('<li>'+entry(x)+'</li>' for x in d[key])+'</ul>' 
def detail(r):
    body='<p class="boss-art-note">Illustrative concept art · not official game artwork.</p>'+f'<section class="availability"><h2>{E(r["map"])} · {"Reference checked" if r["reviewStatus"]=="verified" else "Pending reference review"}</h2><p>{E(r["notes"])}</p><p>Last researched: {E(r["lastReviewed"])} · {E(r["gameVersion"])}</p></section>'
    body+=f'<section class="tool-card boss-access"><h2>Access</h2><p>{E(r.get("access","Not confirmed yet."))}</p></section>'
    body+='<h2 class="section-heading">Boss requirements</h2><nav class="tier-links" aria-label="Difficulty">'+''.join(f'<a href="#{d["name"].lower()}">{E(d["name"] if d["name"]!="Other" else "Single encounter")}</a>' for d in r['difficulties'])+'</nav><div class="difficulty-grid">'
    for d in r['difficulties']:
        name=d['name']
        level=E(d.get('minimumSurvivorLevel') or 'Not confirmed')
        asc=d.get('ascensionLevels')
        asc_text='Not confirmed' if asc is None else f'+{asc} levels' if asc else 'No level bonus'
        body+=f'<article class="tool-card tier-card {name.lower()}" id="{name.lower()}"><h2>{E(name if name!="Other" else "Single encounter")}</h2><dl class="boss-stats"><div><dt>Minimum survivor level</dt><dd>{level}</dd></div><div><dt>Ascension cap</dt><dd>{asc_text}</dd></div></dl>'
        if 'requirements' in d:body+='<h3>Additional requirements</h3>'+listfield(d,'requirements')
        for label,key in [('Artifacts','artifacts'),('Tributes','tributes'),('Rewards (selected)','rewards'),('Tekgrams (selected)','tekgrams')]:
            body+=f'<h3>{label}</h3>'+listfield(d,key,key in ('artifacts','tributes'),r['map'] if key=="artifacts" else None)
        body+='</article>'
    body+='</div><section class="tool-card boss-sources"><h2>Sources &amp; review</h2><p>Factual references, not reproduced guides. Selected unlocks are not exhaustive; higher tiers generally include lower-tier unlocks. Verify the current official-server terminal; rewards and access may change.</p><ul>'
    for s in r['sources']:
        body+=f'<li><a href="{E(s["url"])}" rel="noopener noreferrer">{E(s["author"])} — {E(s["url"].split("/")[-2] if s["url"].endswith("/") else s["url"].split("/")[-1])}</a><p>Accessed {E(s["accessedAt"])} · {E(s["method"])} · Commercial reuse: {E(s["commercialUse"])}</p><p>{E(s.get("notes",""))}</p></li>'
    body+=f'</ul></section><p class="stage-note"><a href="{map_filename(r['map'])}">Open the map encounters for recommended setups and personal checklists.</a></p>'
    return shell(r['name'],(map_filename(r['map']),E(r['map'])),r['map']+' — access, requirements and rewards by difficulty.',body,cover=boss_cover(r,True))
def generate():
    records=json.loads(DATA.read_text())['records']
    maps=[m for m in MAP_ORDER if any(r['map']==m for r in records)]
    maps.extend(sorted({r['map'] for r in records}-set(maps)))
    body=f'<section class="availability compact"><h2>{len(records)} encounters · {len(maps)} maps</h2><p>Choose a map. Requirements under review are identified before you prepare a fight.</p></section>'
    body+='<section aria-label="Choose your map" class="map-grid">'
    for m in maps:
        count=sum(r['map']==m for r in records)
        body+=f'<a class="map-card" href="{map_filename(m)}">{map_cover(m)}<strong>{E(m)}</strong><small>{count} encounter{"s" if count!=1 else ""}</small></a>'
    body+='</section>'
    result={'ark-bosses.html':shell('Bosses',('ark.html','ARK Companion'),'Choose a map to explore its boss encounters.',body)}
    for m in maps:
        encounters=[r for r in records if r['map']==m]
        body='<section class="availability compact"><h2>Boss encounters</h2><p>Select a fight to expand its requirements.</p><p class="boss-art-note">Illustrative concept art · not official game artwork.</p></section><form id="boss-filters" class="boss-filters map-filters" hidden><label>Search bosses<input type="search" name="search" placeholder="Boss name" autocomplete="off"></label><label>Difficulty<select name="difficulty"><option value="">All difficulties</option><option>Gamma</option><option>Beta</option><option>Alpha</option><option value="Other">Single encounter</option></select></label><button type="reset">Clear</button></form>'
        body+=f'<p id="boss-count" role="status" aria-live="polite">{len(encounters)} encounter{"s" if len(encounters)!=1 else ""}</p><p id="no-bosses" hidden>No encounters match your filters.</p><section class="encounter-list" aria-label="Boss encounters">'
        for r in encounters:
            ds=','.join(d['name'] for d in r['difficulties'])
            badges=''.join(f'<span class="tier-tag {d["name"].lower()}">{E(d["name"] if d["name"]!="Other" else "Single encounter")}</span>' for d in r['difficulties'])
            body+=f'<details class="encounter" data-boss="{E(r["name"])}" data-id="{E(r["id"])}" data-map="{E(m)}" data-difficulties="{E(ds)}"><summary>{boss_cover(r)}<span class="encounter-label"><strong>{E(r["name"])}</strong><span class="tier-tags">{badges}</span></span></summary><div class="encounter-body"><p class="encounter-status" role="status"></p><div data-encounter-content></div><a class="detail-fallback" href="{filename(r)}">Open full requirements page →</a></div></details>'
        body+='</section>'
        result[map_filename(m)]=shell(m,('ark-bosses.html','All maps'),'Select an encounter to expand its requirements.',body,'<script src="ark-prep.js" defer></script><script src="ark-bosses.js" defer></script>',cover=map_cover(m))
    result.update({filename(r):detail(r) for r in records})
    return result

def encounter_data():
    records=json.loads(DATA.read_text())['records']
    return {f'data/ark/encounters/{r["id"]}.json':json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in records}

if __name__=='__main__':
    for name,html in {**generate(),**encounter_data()}.items():
        path=ROOT/name
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(html)
