# Presets in flower.py

| Preset | Skill | File | Idea | Key numbers |
| --- | --- | --- | --- | --- |
| classic:0 | frontend-design | leaf0 | Broad, open petals | 9 petals, width 0.88, tilt 0.91 |
| classic:1 | taste-skill | leaf1 | Many narrow petals, daisy-like | 28 petals, width 0.31, tilt 1.25 |
| classic:2 | emil-design-eng | leaf2 | Few very wide, cupped petals | 6 petals, width 1.57, tilt 1.69 |
| classic:3 | gsap-scrolltrigger | leaf3 | Layered mid-width petals | 16 petals, width 0.70, tilt 1.10 |
| classic:4 | squeeze | leaf4 | Pointed star-like petals | 11 petals, width 0.61, tilt 1.36 |
| threads | algorithmic-art | leaf5 | Thread petals curled together by one flow field | 21 petals, seed 4181, bend = 1.1 sin(2θ + 0.8) + 0.6 cos(3θ) growing with u^2.2 |
| guides | fixing-accessibility | leaf6 | Five broad petals with dark nectar guides at the throat | 5 petals, seed 610, 7 guide strips per petal, ink tone 0.05 |
| timelapse | remotion-best-practices | leaf7 | Twelve petals, each a frame further into opening | 12 petals, seed 987, opening f^1.2 from closed and upright to flat |
| pompon | study, not used | none | 55 petals placed by the golden angle, short and upright inside, long and open outside | 55 petals, seed 1597 |

The five classics share one random stream (seed 511) and were rendered in the order 0, 2, 1, 3, 4. The script replays that order, so `classic:j` reproduces the shipped flower. New flowers each set their own seed, so they never depend on another flower.

Verified on 18 Dec 2026 against the repository's `public/objects`:

| Preset | Shipped file | Silhouette match (IoU) | Tone difference (mean) |
| --- | --- | --- | --- |
| classic:2 | leaf2 | 0.9998 | 14.1, render noise against the original's settings |
| threads | leaf5 | 1.0000 | 2.2, WebP compression |
| guides | leaf6 | 1.0000 | 1.6 |
| timelapse | leaf7 | 1.0000 | 1.7 |
