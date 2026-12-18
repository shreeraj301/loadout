"""
Finish a rendered flower: encode the WebP the site uses, and build a lineup of the
new flower beside every existing one, on the Herbarium background, to judge it.

  python finish.py leaf8.png --refs path/to/public/objects
  python finish.py leaf8.png --refs https://<live-site>/objects   (once Loadout is live)

Writes leaf8.webp next to the PNG and lineup-leaf8.jpg. Needs Pillow.
"""
import argparse, io, os, re, sys, urllib.request
from PIL import Image

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('png')
ap.add_argument('--refs', required=True, help='folder or URL that holds leaf0.webp, leaf1.webp, ...')
ap.add_argument('--quality', type=int, default=92)
args = ap.parse_args()

new = Image.open(args.png).convert('RGBA')
if new.size != (1344, 1344):
    sys.exit(f'{args.png} is {new.size}; shipped flowers are 1344 x 1344. Render with the defaults.')
stem = os.path.splitext(args.png)[0]
new.save(stem + '.webp', 'WEBP', quality=args.quality, method=6)


def load(name):
    if args.refs.startswith('http'):
        with urllib.request.urlopen(args.refs.rstrip('/') + '/' + name, timeout=30) as r:
            return Image.open(io.BytesIO(r.read())).convert('RGBA')
    return Image.open(os.path.join(args.refs, name)).convert('RGBA')


refs = []
for i in range(64):
    try:
        refs.append(load(f'leaf{i}.webp'))
    except Exception:
        break
if not refs:
    sys.exit('No leaf*.webp found at --refs.')

tile = 240
row = refs + [new]
sheet = Image.new('RGB', (tile * len(row), tile), (6, 6, 6))
for k, im in enumerate(row):
    im = im.copy()
    im.thumbnail((tile - 16, tile - 16))
    sheet.paste(im, (k * tile + (tile - im.width) // 2, (tile - im.height) // 2), im)
sheet.save(f'lineup-{os.path.basename(stem)}.jpg', quality=90)
print(f'wrote {stem}.webp and lineup-{os.path.basename(stem)}.jpg ({len(refs)} references + the new flower, last)')
