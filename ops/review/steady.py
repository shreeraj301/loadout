# Does anything move when you flip through the skills? Opens every skill page in all four worlds at each screen size and
# holds the arrows, name, description, command, Equip and tables to one position.
# Needs Python Playwright. Start the site first, then: python ops/review/steady.py [http://127.0.0.1:4420] [one world's name]
import json, os, sys
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ids = json.load(open(os.path.join(root, 'data/listing.json'), encoding='utf-8'))['skills']
site = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4420'
SIZES = [('desktop', 1440, 900), ('wide', 1920, 1080), ('laptop', 1280, 800), ('short', 1280, 720), ('tablet', 834, 1112), ('small tablet', 768, 1024), ('phone', 390, 844)]
WORLDS = [('Blind Emboss', 0, '.stampHero', '.step.next', '.spreadsheet'), ('Porcelain', 1, '.turnStudy', '.turnSteps .next', '.facts'), ('Herbarium', 2, '.turnStudy', '.turnSteps .next', '.facts'), ('Equilibrium', 3, '.hangStudy', '.hangSide', '.facts')]
LOOK = """([hero,arrow,tables])=>{const q=s=>document.querySelector(s),y=s=>Math.round(q(s).getBoundingClientRect().y),h=q(hero+' h1'),c=q('.cmd code'),i=q(hero+' .intro'),b=q('.cmd').getBoundingClientRect(),k=c.getBoundingClientRect();
return {place:{arrow:y(arrow),maker:y('.authorship'),name:y(hero+' h1'),intro:y(hero+' .intro'),command:y('.cmdCopy'),equip:y('.actset'),tables:y(tables)},
 name:h.scrollWidth<=h.clientWidth+1, size:parseFloat(getComputedStyle(h).fontSize), intro:i.scrollHeight<=parseFloat(getComputedStyle(i).minHeight)+1, command:innerWidth<=760?k.height<=49:c.scrollWidth<=c.clientWidth+1&&k.height<=b.height+1}}"""
bad = 0
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for world, mode, *parts in [w for w in WORLDS if len(sys.argv) < 3 or w[0] == sys.argv[2]]:
     print(world)
     for label, w, h in SIZES:
        page = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce').new_page()
        page.add_init_script("const f=window.fetch;window.fetch=(u,...a)=>/porcelain\\.bin|objects\\/pond/.test(u)?new Promise(()=>{}):f(u,...a)") # the words are what is measured, so the 3D never starts
        page.goto(site); page.wait_for_timeout(600)
        page.evaluate("()=>{const K='loadout:visitor:1',o=JSON.parse(localStorage.getItem(K));o.version=1;o.mode=MODE;localStorage.setItem(K,JSON.stringify(o))}".replace('MODE', str(mode)))
        seen, sizes = {}, []
        for s in ids:
            page.goto(f'{site}/skills/{s}'); page.wait_for_selector(parts[1]); page.evaluate('document.fonts.ready'); page.wait_for_timeout(100)
            r = page.evaluate(LOOK, parts); sizes.append((r['size'], s))
            for part, y in r['place'].items(): seen.setdefault(part, {}).setdefault(y, []).append(s)
            for ok, what in ((r['name'], 'name is cut off'), (r['intro'], 'description runs past its lines'), (r['command'], 'command does not fit its box')):
                if not ok: bad += 1; print(f'  {label}: {s}: {what}')
        for part, ys in seen.items():
            if len(ys) > 1: bad += 1; print(f'  {label}: {part} moves:', {y: (v if len(v) < 4 else len(v)) for y, v in ys.items()})
        print(f'{label}: {len(ids)} skills, arrow at {list(seen["arrow"])}, Equip at {list(seen["equip"])}, tables at {list(seen["tables"])}, name {min(sizes)[0]:.0f} to {max(sizes)[0]:.0f}px, smallest {min(sizes)[1]}')
print('STEADY' if not bad else f'{bad} problems'); sys.exit(bool(bad))
