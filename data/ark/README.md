# ARK catalogs v1

`bosses.v1.json` is the source of truth for the English-language encyclopedia. Run `python scripts/build_ark_bosses.py` after edits and commit generated HTML together with the JSON. `resources.v1.json` remains intentionally empty pending Stage 6. Validate both against `catalog.schema.v1.json`; run `python -m unittest discover -s tests -v`.

Stable IDs must be unique. Use patch/game version and sources specific to each record; note which claims each source supports. Verified means documentary cross-check, not a GameCycle in-game test. Pending review is visible in development only. Omitted values mean unknown and must not be treated as zero. Empty item arrays indicate no documented item prerequisite; empty reward/Tekgram arrays mean no additional selected entries documented. Tekgrams are selected first-unlock tiers, not exhaustive. Ascension bonuses are difficulty-specific and must never be added across equivalent encounters or tiers; paired ascensions need special logic in Stage 3.

Treat sources as references only; no external guide prose, artwork, maps or datasets imported. Commercial-use flags are not blanket permission to commercialize ARK IP. Before release, independently review fields, verify terms/permissions, and obtain required authorization. Keep assets separate. Use observed coordinates with their coordinate system in future resource catalogs. Future breaking schema revisions need versioned files and migration.

This branch has 31 encounter records across 11 maps. Other minor/unconfirmed encounters remain on the roadmap.

Stage 3A: `python scripts/build_ark_bosses.py` regenerates the map gallery, 11 map routes, legacy direct boss links and individual encounter JSON files. The gallery has only map metadata; map pages list metadata and fetch a single encounter only when opened. Do not edit generated files independently. Map cover treatments are original CSS placeholders until commercial rights for real covers are established; no new third-party assets are included.
