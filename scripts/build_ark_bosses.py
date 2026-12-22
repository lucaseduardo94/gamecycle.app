"""Generate static, script-independent boss pages and a filterable catalog."""
from pathlib import Path
from html import escape
import json
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/ark/bosses.v1.json'
E=lambda value:escape(str(value),quote=True)
def shell(title,crumb,subtitle,body,script=''):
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
<section class="ark-hero"><div><p class="game-name">ARK: Survival Ascended</p><h1>{E(title)}</h1><p class="lead">{E(subtitle)}</p></div></section>
<nav class="ark-nav" aria-label="ARK companion"><a href="ark.html">Overview</a><a href="ark-bosses.html" aria-current="page">Bosses</a><a href="ark-servers.html">Server Browser</a><a href="ark-resources.html">Maps &amp; Resources</a></nav>
{body}
</div></main>
<footer><div class="wrap ark-footer"><span>© 2026 GameCycle · Lucas Eduardo. All rights reserved.</span><span>Independent community project. Not affiliated with Studio Wildcard.</span></div></footer>
</body></html>
'''
def filename(r):return 'ark-boss-'+r['id']+'.html'
def listfield(d,key,amount=False):
    if key not in d:return '<p class="unknown">Not confirmed yet.</p>'
    if not d[key]:return '<p>'+('No item requirement listed.' if amount else 'No additional entries documented yet.')+'</p>'
    return '<ul class="requirements">'+''.join('<li>'+ (f'<span>{E(x["item"])}</span><strong>× {x["quantity"]}</strong>' if amount else E(x))+'</li>' for x in d[key])+'</ul>'
def detail(r):
    body=f'<section class="availability"><h2>{E(r["map"])} · {"Reference checked" if r["reviewStatus"]=="verified" else "Pending reference review"}</h2><p>{E(r["notes"])}</p><p>Last researched: {E(r["lastReviewed"])} · {E(r["gameVersion"])}</p></section>'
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
            body+=f'<h3>{label}</h3>'+listfield(d,key,key in ('artifacts','tributes'))
        body+='</article>'
    body+='</div><section class="tool-card boss-sources"><h2>Sources &amp; review</h2><p>Factual references, not reproduced guides. Selected unlocks are not exhaustive; higher tiers generally include lower-tier unlocks. Verify the current official-server terminal; rewards and access may change.</p><ul>'
    for s in r['sources']:
        body+=f'<li><a href="{E(s["url"])}" rel="noopener noreferrer">{E(s["author"])} — {E(s["url"].split("/")[-2] if s["url"].endswith("/") else s["url"].split("/")[-1])}</a><p>Accessed {E(s["accessedAt"])} · {E(s["method"])} · Commercial reuse: {E(s["commercialUse"])}</p><p>{E(s.get("notes",""))}</p></li>'
    body+='</ul></section><p class="stage-note">Recommended setups and personal progression are planned for the next stage.</p>'
    return shell(r['name'],('ark-bosses.html','Bosses'),r['map']+' — access, requirements and rewards by difficulty.',body)
def generate():
    records=json.loads(DATA.read_text())['records']
    maps=list(dict.fromkeys(r['map'] for r in records))
    body=f'<section class="availability"><h2>{len(records)} encounters · {len(maps)} maps</h2><p>ASA reference catalog. Data under review is marked on each boss page; missing values are not estimates.</p></section>'
    body+='<form id="boss-filters" class="boss-filters" hidden><label>Search<input type="search" name="search" placeholder="Boss or map" autocomplete="off"></label><label>Map<select name="map"><option value="">All maps</option>'+''.join(f'<option>{E(m)}</option>' for m in maps)+'</select></label><label>Difficulty<select name="difficulty"><option value="">All difficulties</option><option>Gamma</option><option>Beta</option><option>Alpha</option><option value="Other">Single encounter</option></select></label><button type="reset">Clear</button></form><p id="boss-count" role="status" aria-live="polite">'+str(len(records))+' encounters</p><p id="no-bosses" hidden>No encounters match your filters.</p>'
    for m in maps:
        body+=f'<section class="boss-map-group" data-map-group><h2>{E(m)}</h2><div class="module-grid">'
        for r in records:
            if r['map']!=m:continue
            ds=','.join(d['name'] for d in r['difficulties'])
            badges=''.join(f'<span class="tier-tag {d["name"].lower()}">{E(d["name"] if d["name"]!="Other" else "Single encounter")}</span>' for d in r['difficulties'])
            body+=f'<a class="module-card boss-card" href="{filename(r)}" data-boss="{E(r["name"])}" data-map="{E(m)}" data-difficulties="{E(ds)}"><h2>{E(r["name"])}</h2><div class="tier-tags">{badges}</div><p>{"Reference checked" if r["reviewStatus"]=="verified" else "Review pending"}</p><span class="module-link">View requirements →</span></a>'
        body+='</div></section>'
    body+='<p class="stage-note">Coverage: 11 released maps; major arenas, ascension encounters and selected world/dungeon bosses. Unconfirmed minor encounters and newly released content are tracked for follow-up.</p>'
    result={'ark-bosses.html':shell('Bosses',('ark.html','ARK Companion'),'Find encounters by map and difficulty, then review their requirements.',body,'<script src="ark-bosses.js" defer></script>')}
    result.update({filename(r):detail(r) for r in records})
    return result
if __name__=='__main__':
    for name,html in generate().items():
        (ROOT/name).write_text(html)
