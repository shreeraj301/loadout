# Loadout | Phases 0 and 1

This is a local source snapshot for Shreeraj. It contains a Next.js application, a TypeScript entrance and session controller, and the existing five-skill JavaScript reader. No remote repository, API key, database or hosting account is required to review the experience.

## Run locally

Use Node.js 24 with npm. The scripts below run from this folder.

```sh
npm ci
npm run assemble
npm test
npm run typecheck
npm run dev
```

The production build is a folder of plain files: `npm run build` writes `out/`, and `npm run preview` serves it on http://127.0.0.1:4420 the way Cloudflare does. Cloudflare builds and publishes `main` by itself (`wrangler.jsonc`, `public/_headers`). The prebuild and predev scripts run the same assembly step. The generated review file is `dist/Loadout-Entrances.html` and opens directly in a browser. Its fonts and imagery are embedded. The hosted build uses individual assets.

## Two outputs from one controller

- The review HTML has an A to D selector. The grid button opens all four stills. Each gate leads into any of the four experiences. The Entrances button in the reader returns to the current gate. The four-petal button changes the experience in place.
- The normal site starts with Aperture (B) by default. The review toolbar is absent. The first visit asks for an experience. Returns remember that choice. A first-time visitor with a deep link reaches the intended page after choosing.
- To change the default after selection, set the fallback gate index in `src/session.ts`. The indices in order are Still Life, Aperture, Atlas and Dial. The gates are independent of the four experience indices.
- Review shortcuts are A, B, C and D when at the gate, G for the overview or a return to the gate, and square brackets to move between concepts. Inside the reader use V to open the switcher, 1 through 4 to switch directly, and Escape to close overlays. On Dial, drag the metal ring or choose a label, then use Enter. In Atlas, swipe the print stack or select a title.

## Architecture

| Path | Responsibility |
| --- | --- |
| `app/`, `next.config.mjs` | Application shell and direct page routes |
| `src/session.ts` | Preference schema, ID aliases and route mapping |
| `src/entrance.ts`, `src/entrance.css` | Gate views, motion, chooser, focus and navigation |
| `src/bridge.js` | Maps the reader's positions to durable IDs. Preserves reading sections, tabs and open details |
| `src/experience.*` | Interactive reader, four homepages, library, skill details, kit and utilities |
| `src/catalog.ts` | Builds and validates the site snapshot from core, data and art; Herbarium's home order; service interface |
| `src/fixture.js` | Presentation adapter: turns the snapshot into the reader's tables |
| `core/` | loadout-core: the catalogue (191 records), evidence, refresh pipeline, functions and read-only MCP. Its own `npm ci` and tests |
| `data/listing.json` | Which skills are on the site and in what order, aliases, focus skill, starting kit, this week's trending three |
| `data/stats.json` | Installs, stars, first listed and audits per skill, with dates. The only file the daily stats job replaces |
| `data/editorial/<id>.json` | The site's own copy per skill: intro, example task, matcher, Lab demo, comparison partner |
| `art/registry.json`, `art/marks/`, `art/porcelain/`, `art/mobile.json` | Art keyed by skill ID: images, seal mark, inspector formula, weight hook; the five weights on the home mobile |
| `ops/assemble.mjs` | Joins and checks the snapshot, then generates the browser assets and the portable single HTML |
| `ops/review/` | The review viewer (four sizes, worlds, themes): `npm run preview`, then `npm run review` |
| `public/objects/` | Embedded typefaces and original imagery for all four directions |
| `art/` | Blender and C++ source for the new relief, balancing sculpture, moving parts and machined dial |
| `tests/` | Reproducible route, preference and identity checks |

All directions share a 4 px baseline and 8 px spacing rhythm. Each direction retains its own type, default theme, layout and object language. Use `--u`, `--s`, the common insets and the existing theme variables for future changes. Keep the public navigation and catalogue IDs independent of artwork positions.

### State and loading

The browser stores the chosen experience, last reviewed gate, theme per direction, motion preference and equipped IDs when local storage is available. Search, filters, comparisons, tasks and pasted stack text stay in the current session. Task and stack contents are excluded from URLs and persistent preferences. History records the logical page and reading position. Page URLs stay stable across directions. The portable build uses fragment routes.

The normal site loads the reader after choosing an experience and requests art when needed. The portable file embeds the same resources once and creates object URLs on demand. WebGL is optional. The 3D inspector falls back to image inspection where graphics support is unavailable.

## Adding a skill

A skill is files, never code. With its art made by the loadout-art pipeline:

1. Add its ID to `data/listing.json`. It must exist in `core/data/catalog.json`.
2. Write `data/editorial/<id>.json`.
3. Put its four images in `public/objects/`, its mark in `art/marks/<id>.svg`, its inspector formula in `art/porcelain/<id>.js`, and an entry in `art/registry.json`.
4. `npm run assemble`. Anything missing stops the build and is named. Then `npm test`.

## Integrating the core package (Phase 0 notes)

1. Verify the incoming manifest, schema version, evidence, declared gaps and tests in isolation. Reconcile IDs and aliases with `src/session.ts`. Preserve saved kit identities when the catalogue order changes.
2. Implement the service adapter at the boundary described in `src/catalog.ts`. Keep the full provider, sync and MCP code on the server. Validate external text and URLs before rendering. The existing fixture renderer expects trusted bundled content.
3. Replace the five-item assumptions in the art selection, gallery, examples and keyboard traversal with a registry keyed by stable skill ID. Keep revision-driven details separate from permanent identity. Add missing-art fallbacks and list pagination before enabling the full catalogue.
4. Replace the current keyword checks, estimated tokens and example installation strings with verified service responses. Surface unknown or stale data honestly. Leave live syncing, MCP and install verification disabled until their individual tests pass.
5. Retest the same task, kit and skill across every direction, including reduced motion, keyboard use, touch, storage restrictions, direct links and browser history.

## Review status

The local review covers all 16 combinations of gate and experience, desktop and emulated phone and tablet widths, touch navigation, WebGL and the non-WebGL fallback. The local production build was exercised from a direct skill link and after a kit refresh. Testing used Chromium. Physical iOS devices and other browser engines remain to be checked.

No deployment or repository write is part of this snapshot. The real catalogue, verified installation plans and provider integration are pending Claude's package. The owner handles Vercel, Cloudflare and domain setup.

