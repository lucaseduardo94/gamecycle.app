# GameCycle — gaming companion

Your games. Your progress. One place.

The ARK Companion migration is being developed on `ark-companion`. See [roadmap](docs/ARK_COMPANION_ROADMAP.md) for scope and status. The module pages intentionally indicate availability until their respective data integrations are verified. World of Verda and its API remain unchanged.

## Local development

Serve this directory over HTTP, for example `python -m http.server 8000`, then open `index.html`. The static pages do not require a build. The existing Cloudflare Worker handles `/api/verda`; see `LEIA-ME.md` for the previous deployment configuration. Do not run Wrangler deploy from the development branch until launch is approved.

## Tests

Run `python tests/test_ark_foundation.py` with Python and the jsonschema and playwright packages installed. To require the responsive browser test, set `ARK_REQUIRE_BROWSER=1`; set `CHROMIUM_PATH` for an installed Chromium executable if needed. The test uses a local HTTP server, no external data calls for Verda, and checks the new navigation and legacy redirect.

GameCycle is independent and unaffiliated with Studio Wildcard. Publication and monetization of third-party content remain subject to rights review.
