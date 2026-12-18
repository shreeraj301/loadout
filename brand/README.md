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

| File | Use |
| --- | --- |
| [`og/og-default.png`](og/og-default.png) | Ready-to-publish 1200 × 630 px library share image. |
| [`og/og-default.svg`](og/og-default.svg) | Vector source for the generic 1200 × 630 px share image, including the outlined tagline. |
| [`og/og-skill.svg`](og/og-skill.svg) | Editable 1200 × 630 px skill card with a name, maker and square object. Export as PNG for sharing. |

The generic card keeps the complete identity inside the centre square for narrower previews. The skill layout reserves the left side for type and the right side for a single object. The swatch book is an example to replace.

### Making a skill card

1. Duplicate the template. Edit the layer **01 | Skill name** or replace the text in `#skill-name`. Keep the right edge of the text left of x = 618.
2. Edit **02 | Maker** at `#maker`. Enter only the name. The word “by” stays in the parent line.
3. Replace the swatch book in **03 | Object image**. Use a square transparent PNG or WebP with enough contrast on near-black. The 480 × 480 px image box begins at (651, 75). The image scales proportionally and remains centred.
4. In code, set the `xlink:href` of `#object-image` to a complete `data:image/png;base64,...` or `data:image/webp;base64,...` URI. Embedding the image keeps the file portable. Escape XML characters in names or use `textContent`.
5. Export the full artboard at **1200 × 630 px** as an opaque PNG. Use that PNG as the skill page’s share image.

Long names need manual line breaks. For two lines, use 72 px type with −3 px tracking and baselines at 250 and 328. Keep the maker on its existing baseline. If either line is still wider than 550 px, reduce its type size. SVG text does not wrap automatically.

```xml
<text id="skill-name" x="66" y="250" font-family="DM Sans, sans-serif"
      font-weight="700" font-size="72" letter-spacing="-3">
  <tspan x="66" y="250">Interface</tspan>
  <tspan x="66" y="328">Review</tspan>
</text>
```

### Preparing WebP for an editor

WebP support depends on the SVG renderer. The Inkscape build used to check this kit displayed embedded PNGs but could not decode embedded WebP. For a portable copy, first convert the WebP to a transparent PNG. You can also run this optional Python 3 example with Pillow from the extracted folder. It accepts either format, preserves alpha and inserts the image into a new SVG. Change the input filename to match your object.

```python
from base64 import b64encode
from io import BytesIO
from pathlib import Path
from PIL import Image
import re

source = Path("object.webp")
template = Path("og/og-skill.svg").read_text(encoding="utf-8")
png = BytesIO()
with Image.open(source) as image:
    image.convert("RGBA").save(png, format="PNG")
uri = "data:image/png;base64," + b64encode(png.getvalue()).decode("ascii")
result = re.sub(r'xlink:href="[^"]+"', 'xlink:href="' + uri + '"', template, count=1)
with Path("skill-with-object.svg").open("x", encoding="utf-8") as output:
    output.write(result)
```

## Lettering and font licences

The Loadout name and symbol are original vector artwork. Every mark in `svg/`, including the tagline, is fully outlined. No font installation or separate `fonts/` folder is required for the marks.

| Font | Use | Licence |
| --- | --- | --- |
| DM Sans Regular | Outlined tagline and domain, live maker line, guide copy | SIL Open Font License 1.1 |
| DM Sans Bold | Live skill title and guide headings | SIL Open Font License 1.1 |

DM Sans is by the DM Sans Project Authors and permits commercial use. The skill SVG embeds both font files and the full licence in `#font-licence`. The PDF embeds font subsets. Editors that ignore embedded SVG fonts may need the same [DM Sans family](https://github.com/googlefonts/dm-fonts) installed locally. Retain the licence when distributing the embedded fonts.
