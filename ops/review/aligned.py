# Do things line up? In Porcelain and Herbarium, measures what is really drawn (the ink, not the boxes): left edges on the
# left margin, right edges on the right margin, and the bottom row on one line.
# Needs Python Playwright and Pillow. Start the site first, then: python ops/review/aligned.py [http://127.0.0.1:4420]
import io, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

site = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4420'
SIZES = [('laptop', 1440, 900), ('wide', 1920, 1080), ('his', 1668, 892), ('short', 1280, 680), ('tablet', 834, 1112), ('phone', 390, 844)]
PAGES = {
 '/library': dict(left=['.brand', '.turnHead h1', '.turnHead .locate svg', '.turnHead .pickBtn', '.turnCard h2'], right=['.themeSwitch', '.kitSum strong', '.kitSum span'], bottom=['.turnCard .acts', '.kitSum span']),
 '/kit': dict(left=['.brand', '.turnKit h1', '.weighs strong', '.weighs small'], right=['.themeSwitch', '.kitFoot .cmd'], bottom=['.weighs small', '.kitFoot .cmd'], top=['.weighs strong', '.kitFoot .cmd']),
 '/skills/tdd': dict(left=['.brand', '.turnStudy .authorship', '.turnStudy h1', '.turnStudy .intro', '.turnStudy .cmd', '.turnStudy .actset'], right=['.themeSwitch'], bottom=['.kitSum span', '.turnSteps']),
}
HIDE = "#spiral .stand,.air,.noise,#spiral:after{display:none!important}*{animation:none!important;transition:none!important;mask-image:none!important;-webkit-mask-image:none!important}body,#scene{background:#fff!important}#spiral:after{display:none!important}"
bad = 0
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for world, mode in (('Herbarium', 2), ('Porcelain', 1)):
        for label, w, h in SIZES:
            page = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce').new_page()
            page.add_init_script("const f=window.fetch;window.fetch=(u,...a)=>/porcelain\\.bin|objects\\/pond/.test(u)?new Promise(()=>{}):f(u,...a);localStorage.setItem('loadout:visitor:1',JSON.stringify({version:1,mode:MODE,gate:1,kit:['frontend-design','taste-skill','emil-design-eng','gsap-scrolltrigger','squeeze'],themes:[false,false,false,false],still:true}))".replace('MODE', str(mode)))
            for path, lines in PAGES.items():
                page.goto(site + path); page.wait_for_selector('#spiral'); page.add_style_tag(content=HIDE); page.wait_for_timeout(500)
                page.evaluate("document.querySelectorAll('.turnSteps i').forEach(e=>{e.textContent=e.textContent.replace('g','')})") # lines are judged by the letters' feet, not by a g's tail
                margin = page.evaluate("getComputedStyle(document.querySelector('#header')).left"); margin = float(margin[:-2])
                full = lambda: Image.open(io.BytesIO(page.screenshot())).convert('L')
                def ink(q):
                    on = page.evaluate("q=>{const e=document.querySelector(q);if(!e)return 0;const r=e.getBoundingClientRect();return r.width>0&&r.y<innerHeight-4&&r.x>=-40}", q)
                    if not on: return None
                    x, y, r, b_ = page.evaluate("q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x-24,r.y-24,r.right+24,r.bottom+24].map(Math.round)}", q)
                    a = full(); page.evaluate("q=>document.querySelector(q).style.setProperty('visibility','hidden','important')", q); page.add_style_tag(content='.probe *{visibility:hidden!important}'); page.evaluate("q=>document.querySelector(q).classList.add('probe')", q); b = full()
                    page.evaluate("q=>{const e=document.querySelector(q);e.style.removeProperty('visibility');e.classList.remove('probe')}", q)
                    d = ImageChops.difference(a, b).point(lambda v: 255 if v > 14 else 0); x, y = max(0, x), max(0, y); e = d.crop((x, y, min(w, r), min(h, b_))).getbbox()
                    return e and (e[0] + x, e[1] + y, e[2] + x, e[3] + y)
                got = {q: ink(q) for q in dict.fromkeys(sum(lines.values(), []))}
                out = []
                for q in lines['left']:
                    # Herbarium's name is centred under its flower, Porcelain's words are at the right, and tall screens put the filters at the right
                    if got[q] and not (mode == 2 and w > h and 'turnCard' in q) and not (mode == 1 and w > h and 'turnStudy' in q) and not (w < h and 'pickBtn' in q): out.append(('left', q, got[q][0] - margin))
                for q in lines['right']:
                    if got[q]: out.append(('right', q, w - got[q][2] - margin))
                for side, i in (('bottom', 3), ('top', 1)):
                    row = [(q, got[q][i]) for q in lines.get(side, []) if got[q]]
                    if len(row) > 1 and w > h: out += [(side, q, v - row[-1][1]) for q, v in row[:-1]]
                off = [(s, q, round(v, 1)) for s, q, v in out if abs(v) > 2]
                bad += len(off); print(f'{world:9} {label:7} {path:12} ' + ('ok' if not off else '  '.join(f'{s} {q} {v:+}' for s, q, v in off)))
            page.close()
print('ALIGNED' if not bad else f'{bad} off'); sys.exit(bool(bad))
