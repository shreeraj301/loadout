# Loadout · Split ring

**Skills worth equipping.**  
A public library of agent skills by Shreeraj Narwade · [loadout.shreerajnarwade.com](https://loadout.shreerajnarwade.com)

Use [the horizontal master](svg/horizontal.svg) for the site header in every world. [The guide](guide.pdf) shows construction, spacing, light and dark proofs, and usage examples. [The manifest](brand.json) lists every file and its purpose. The 47 file paths and the three editable share card fields match the first kit. Retain each image’s natural proportions when replacing the artwork.

## The idea

The split ring settles into a single L, spelling **Lo**. Its four cut ends and the two ends of the L stand for the six slots in a kit. A hollow centre and two diagonal gaps keep the ring distinct from a broadcast dot at tab size.

**Title case** lets the capital L echo the symbol while the lowercase letters keep the name easy to scan.

The lettering is drawn for Loadout. The tops of the L and t slope in the same direction. The inner cut at the foot of the L follows the curve of the first o. Keep these paths and their spacing intact.

## Masters and sizes

All five SVGs contain paths with tight viewBoxes. Set just the width and keep the aspect ratio. Minimum width measures the ink in CSS pixels. Clear space sits outside it.

| Master | Use | Minimum width | Space per side at minimum |
| --- | --- | ---: | ---: |
| [`svg/horizontal.svg`](svg/horizontal.svg) | Primary header across all four worlds | 128 px | 7 px |
| [`svg/symbol.svg`](svg/symbol.svg) | Compact navigation, browser tabs and avatars | 16 px | 5 px |
| [`svg/stacked.svg`](svg/stacked.svg) | Centred branding in square and portrait spaces | 96 px | 13 px |
| [`svg/wordmark.svg`](svg/wordmark.svg) | Name alone where the symbol already appears nearby | 88 px | 6 px |
| [`svg/tagline.svg`](svg/tagline.svg) | Wordmark with the full tagline for share cards | 192 px | 13 px |

Use the gap between the symbol and name in the horizontal lockup as your minimum space on every side. That gap is **32/109 of the symbol width**, about 29.4%. For the wordmark and tagline alone, borrow the gap from the horizontal logo at the same letter size. Round each margin up to a whole CSS pixel.

| Artwork | Multiply the rendered width by |
| --- | ---: |
| Symbol | 32/109 |
| Horizontal | 32/621.95 |
| Stacked | 64/480.95 |
| Wordmark or tagline | 32/480.95 |

For example, at 180 px wide the horizontal logo needs 10 px around it. Dedicated favicon and launcher files already have their own framing.

### Construction

The symbol uses a 16 × 16 grid. One unit equals one pixel at favicon size. All coordinates start at the top left.

- The L has a 2-unit stem, a 1.75-unit foot and a 6.75-unit inside radius. Both terminals are cut at 45°.
- The ring has a centre at (10.15, 6.3) and an outer radius of 5.85. Its diagonal opening runs from lower left to upper right and measures 2.16 units across.
- The two inner arcs have a radius of 3.95. Their centres shift 0.4 units in opposite directions along the diagonal, giving each half a slight taper. Keep the supplied paths when scaling.

The horizontal lockup uses a 109-unit symbol and a 32-unit gap before the 480.95-unit name. For the stacked lockup the symbol and gap double to 218 and 64 units. The tagline spans the name’s width and starts 26 units below it.

## Colour and placement

Use one ink at full opacity. The artwork stays identical across the site. The four-petal switcher and Equilibrium’s red accent remain separate. Keep embossing, shadows, gradients, outlines, glows and other surface treatments off the logo.

| World | Supplied surface | Ink | Opposite-mode proof in the guide |
| --- | --- | --- | --- |
| Blind Emboss | `#EFEFEE` | Black | White on `#000000` |
| Porcelain | `#0A0A0B` | White | Black on `#FFFFFF` |
| Herbarium | `#060606` | White | Black on `#FFFFFF` |
| Equilibrium | `#E3E4E5` | Black | White on `#000000` |

The alternate backgrounds in the guide show the logo at maximum contrast. Use the actual theme background in production.

### On the web

Inline the SVG so its `fill="currentColor"` inherits the surrounding CSS `color`. An external SVG loaded through an HTML `img` has its own document, so it cannot inherit the page colour. Use the appropriate PNG when inline SVG is unavailable. Prefix path IDs if repeating several inline marks in one document.

```css
.loadout-logo {
  display: block;
  width: 180px;
  height: auto;
  color: #000;
  margin: 10px;
}
[data-theme="dark"] .loadout-logo { color: #fff; }
```

## Transparent PNGs

The number in each filename is the width in pixels. The height follows the artwork to the nearest pixel. Black is for light surfaces and white is for dark surfaces. Use a file at least twice the intended display width for a 2× screen.

| Artwork and ink | 512 px | 1024 px | 2048 px |
| --- | --- | --- | --- |
| Symbol, black | [symbol-black-512.png](png/symbol-black-512.png) | [symbol-black-1024.png](png/symbol-black-1024.png) | [symbol-black-2048.png](png/symbol-black-2048.png) |
| Symbol, white | [symbol-white-512.png](png/symbol-white-512.png) | [symbol-white-1024.png](png/symbol-white-1024.png) | [symbol-white-2048.png](png/symbol-white-2048.png) |
| Wordmark, black | [wordmark-black-512.png](png/wordmark-black-512.png) | [wordmark-black-1024.png](png/wordmark-black-1024.png) | [wordmark-black-2048.png](png/wordmark-black-2048.png) |
| Wordmark, white | [wordmark-white-512.png](png/wordmark-white-512.png) | [wordmark-white-1024.png](png/wordmark-white-1024.png) | [wordmark-white-2048.png](png/wordmark-white-2048.png) |
| Horizontal, black | [horizontal-black-512.png](png/horizontal-black-512.png) | [horizontal-black-1024.png](png/horizontal-black-1024.png) | [horizontal-black-2048.png](png/horizontal-black-2048.png) |
| Horizontal, white | [horizontal-white-512.png](png/horizontal-white-512.png) | [horizontal-white-1024.png](png/horizontal-white-1024.png) | [horizontal-white-2048.png](png/horizontal-white-2048.png) |
| Stacked, black | [stacked-black-512.png](png/stacked-black-512.png) | [stacked-black-1024.png](png/stacked-black-1024.png) | [stacked-black-2048.png](png/stacked-black-2048.png) |
| Stacked, white | [stacked-white-512.png](png/stacked-white-512.png) | [stacked-white-1024.png](png/stacked-white-1024.png) | [stacked-white-2048.png](png/stacked-white-2048.png) |
| Tagline, black | [tagline-black-512.png](png/tagline-black-512.png) | [tagline-black-1024.png](png/tagline-black-1024.png) | [tagline-black-2048.png](png/tagline-black-2048.png) |
| Tagline, white | [tagline-white-512.png](png/tagline-white-512.png) | [tagline-white-1024.png](png/tagline-white-1024.png) | [tagline-white-2048.png](png/tagline-white-2048.png) |

## Browser and home-screen icons

| File | Use |
| --- | --- |
| [`favicon/favicon.ico`](favicon/favicon.ico) | Legacy browser fallback with separate 16, 32 and 48 px transparent black icons. |
| [`favicon/favicon.svg`](favicon/favicon.svg) | Adaptive browser tab icon. Black by default, white in a dark colour scheme. |
| [`favicon/apple-touch-icon.png`](favicon/apple-touch-icon.png) | 180 × 180 px opaque home-screen tile for Apple devices. |
| [`favicon/icon-192.png`](favicon/icon-192.png) | 192 × 192 px web app icon for general use. |
| [`favicon/icon-512.png`](favicon/icon-512.png) | 512 × 512 px web app icon for general use. |
| [`favicon/icon-maskable-512.png`](favicon/icon-maskable-512.png) | 512 × 512 px maskable web app icon with the symbol inside the central safe circle. |

The launcher tiles are opaque, with square edges for the device to mask. The maskable tile centres a 320 px symbol inside the 512 px canvas. Its furthest ink lies inside a circle of radius 204.8 px. Keep the standard and maskable entries separate in your web app manifest.

```html
<link rel="icon" href="/favicon/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png" sizes="180x180">
```

```json
{
  "icons": [
    { "src": "/favicon/icon-192.png", "type": "image/png", "sizes": "192x192", "purpose": "any" },
    { "src": "/favicon/icon-512.png", "type": "image/png", "sizes": "512x512", "purpose": "any" },
    { "src": "/favicon/icon-maskable-512.png", "type": "image/png", "sizes": "512x512", "purpose": "maskable" }
  ]
}
```

## Share images

The website makes these itself on every build, with [`ops/build-og.mjs`](../ops/build-og.mjs), so a new entry gets its card without anyone drawing one.

| File | Use |
| --- | --- |
| `public/og/default.jpg` | 1200 × 630 px. The entrance: four worlds, the logo and the tagline. Used by every page without its own card. |
| `public/og/skills/<id>.jpg` | 1200 × 630 px. The same four panels holding that skill's own seal, form, flower and weight, with its name and maker. |

A name stays on one line. It starts at 128 px and gets smaller only when it would not fit. The cards are JPEG files under 300 KB, because some chat apps skip heavier previews.

`fonts/share-serif.ttf` and `fonts/share-sans.ttf` are single weights cut from Newsreader and DM Sans, renamed, for this script only. Both fonts are under the SIL Open Font License 1.1.

## Lettering and font licences

The Loadout name and symbol are original vector artwork. Every mark in `svg/`, including the tagline, is fully outlined. No font installation or separate `fonts/` folder is required for the marks.

| Font | Use | Licence |
| --- | --- | --- |
| DM Sans Regular | Outlined tagline and domain, live maker line, guide copy | SIL Open Font License 1.1 |
| DM Sans Bold | Live skill title and guide headings | SIL Open Font License 1.1 |

DM Sans is by the DM Sans Project Authors and permits commercial use. The skill SVG embeds both font files and the full licence in `#font-licence`. The PDF embeds font subsets. Editors that ignore embedded SVG fonts may need the same [DM Sans family](https://github.com/googlefonts/dm-fonts) installed locally. Retain the licence when distributing the embedded fonts.
