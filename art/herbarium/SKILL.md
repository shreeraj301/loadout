---
name: herbarium-flower
description: Generate a new Herbarium flower for Loadout in exactly the shipped style (studio, petal surface, translucent material, stem, pollen centre), from one self-contained Blender script, and add it to the site.
---

# Herbarium flower

Loadout's Herbarium world shows one photographed white flower per skill. Every flower comes from `scripts/flower.py`. The script holds the shared studio and parts, and every flower made so far as a preset. A new flower adds one function and changes nothing else.

**Reference set.** Compare against the flowers the site actually serves:
- Once Loadout is live, that means `https://<live-site>/objects/leaf*.webp`.
- Until then, use `public/objects/leaf*.webp` in the repository `shreeraj301/loadout`.

The presets reproduce the shipped files: within WebP error for `threads`, `guides` and `timelapse`, and with identical silhouettes for the five classics.

## Setup

```sh
python -m venv .venv && .venv/bin/pip install bpy pillow   # bpy 5.3 needs Python 3.13
.venv/bin/python scripts/flower.py --list
```

Rendering runs on CPU or GPU. A full-size flower takes about 30 to 60 seconds on a laptop CPU.

## What every flower shares (never change these)

- **Studio.** Orthographic camera at (0, -14, 0), scale 6.2. Four area lights at fixed positions and powers. World grey 0.085.
- **Output.** Transparent film. AgX view transform, look "Medium High Contrast". Cycles, no denoising, 4 bounces.
- **Size and samples.** 1344 x 1344 px, 40 samples. Studies use `--size 672 --samples 24`.
- **Petal material.** `petal_mat(tone)`: a 0.71 to 0.78 grey with a fine bump, mixed 29% with a translucent BSDF so light comes through. Keep the tone in that range.
- **Stem.** Dark material, built with `stem(C, dark, bend)`. Only the five bend numbers vary.
- **Centre.** `centre(C, T, size, pollen_tone, dark, count)`. 580 or fewer golden-angle beads, with filaments on the outer 43%.
- **Petal surface.** A `(u, v)` patch: `u` runs from the centre out, `v` across the width. Each petal is placed by angle `theta` and moved into the flower's frame by `C + T @ ...`.
- **Randomness.** Seed every flower: `R.seed(n)` at the top of its function, a different `n` each time. Never rely on another flower's random stream.

## Making a new flower

1. **Find the idea in the skill.** The flower should quietly carry one fact about it, the way the existing ones do:
   - `threads`: thread petals bent by one flow field (algorithmic-art: flow fields)
   - `guides`: nectar guides that lead a bee in (fixing-accessibility: wayfinding)
   - `timelapse`: twelve petals, each a frame further into opening (remotion: frames over time)

   Write it as one sentence in a comment at the top of the function.
2. **Change only the arrangement rule.** Copy the closest preset function, rename it, give it its own seed, and change one or more of these:
   - petal count
   - placement (even, golden angle, or seeded)
   - per-petal length, width, curl or rise
   - the `T` rotation (0.9 to 1.7 rad tilt), so the flower sits three-quarter, not flat to camera
   - extra parts made with the same `grid()` and materials (the guide lines in `guides`)
3. **Register it** in `PRESETS` with its skill ID and the next free `leafN` name.
4. **Study it.** `python scripts/flower.py --preset <name> --size 672 --samples 24`.
5. **Judge it in the lineup**, not alone: `python scripts/finish.py <file>.png --refs <reference set>` writes `lineup-<file>.jpg` with every existing flower and the new one last. Check:
   - The silhouette differs from every existing flower at thumbnail size (about 120 px). A new petal count alone is not enough.
   - The tone and the centre's darkness sit inside the range of the others.
   - The flower and stem fill about the same area as the others: no tiny bloom, no petals cut at the frame.
   - It reads as a believable flower, not a graphic disc. Flat, perfectly even petals are the usual failure: cup them, vary them, tilt the flower.
6. **Render the final** at the defaults, then `finish.py` again to write the WebP.

## Adding it to Loadout

In the repository:

1. Copy `leafN.webp` to `public/objects/`.
2. Point the skill's `flower` in `art/registry.json` at `/objects/leafN.webp`.
3. The skill itself also needs its ID in `data/listing.json`, its copy in `data/editorial/<id>.json`, an entry in `art/registry.json` and art in the other three worlds (see the README, Adding a skill). Run `npm run assemble`, `npm test` and `npm run typecheck`.

## Presets

See `references/presets.md` for what each preset does and its key numbers.
