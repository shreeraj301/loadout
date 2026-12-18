// Share images for every skill page, made at build time from the brand kit's skill card (brand/og/og-skill.svg):
// the skill's name, its maker and its Porcelain object, rendered to public/og/skills/<id>.png (not committed).
// Name sizing follows the kit's README: one line at 102 px; if wider than 550 px, two lines at 72 px; then smaller.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Resvg} from '@resvg/resvg-js'
import sharp from 'sharp'

const root=new URL('../',import.meta.url)
const read=p=>readFileSync(new URL(p,root),'utf8')
const template=read('brand/og/og-skill.svg')
const snap=JSON.parse(read('src/site/snapshot.generated.json'))
const registry=JSON.parse(read('art/registry.json')).skills
// resvg ignores fonts embedded in an SVG, so the card's own DM Sans files are written out and handed to it as files
// (its fontBuffers option does not pick the bold face in 2.6.2).
const fontDir=mkdtempSync(join(tmpdir(),'loadout-og-'))
const fontFiles=[...template.matchAll(/src:url\("data:font\/ttf;base64,([^"]+)"\)/g)].map((m,i)=>{const f=join(fontDir,`dm-sans-${i}.ttf`);writeFileSync(f,Buffer.from(m[1],'base64'));return f})
if(fontFiles.length<2)throw Error('build-og: the card template no longer embeds its DM Sans fonts')
const font={fontFiles,loadSystemFonts:false,defaultFontFamily:'DM Sans'}
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const MAX=550

function width(text,size,spacing){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="300"><text x="0" y="200" font-family="DM Sans" font-weight="700" font-size="${size}" letter-spacing="${spacing}">${esc(text)}</text></svg>`
 return new Resvg(svg,{font}).innerBBox()?.width??0
}
function nameLines(name){
 if(width(name,102,-5.1)<=MAX)return {size:102,spacing:-5.1,lines:[[name,316]]}
 // split at the hyphen nearest the middle, keeping the hyphen on the first line
 const cuts=[...name.matchAll(/-/g)].map(m=>m.index+1)
 const at=cuts.length?cuts.sort((a,b)=>Math.abs(a-name.length/2)-Math.abs(b-name.length/2))[0]:Math.ceil(name.length/2)
 const parts=[name.slice(0,at),name.slice(at)]
 let size=72
 while(size>40&&parts.some(p=>width(p,size,-3*size/72)>MAX))size-=2
 return {size,spacing:+(-3*size/72).toFixed(2),lines:[[parts[0],250],[parts[1],328]]}
}

const out=new URL('public/og/skills/',root);mkdirSync(out,{recursive:true})
for(const s of snap.skills){
 const form=registry[s.id]?.form
 const file=form&&new URL('public'+form,root)
 if(!file||!existsSync(file))throw Error(`build-og: no Porcelain object for ${s.id}`)
 // resvg cannot decode WebP, so the object goes in as PNG
 const image='data:image/png;base64,'+(await sharp(readFileSync(file)).png().toBuffer()).toString('base64')
 const {size,spacing,lines}=nameLines(s.id)
 const name=`<text id="skill-name" x="66" y="${lines[0][1]}" font-family="DM Sans" font-weight="700" font-size="${size}" letter-spacing="${spacing}">${lines.map(([t,y])=>`<tspan x="66" y="${y}">${esc(t)}</tspan>`).join('')}</text>`
 let svg=template.replace(/<text id="skill-name"[\s\S]*?<\/text>/,name)
  .replace(/<tspan id="maker">[^<]*<\/tspan>/,`<tspan id="maker">${esc(s.maker||'Unknown')}</tspan>`)
  .replace(/(<image id="object-image"[^>]*?xlink:href=")[^"]*"/,`$1${image}"`)
 if(!svg.includes(image))throw Error('build-og: the card template has no #object-image to fill')
 const png=new Resvg(svg,{font,fitTo:{mode:'width',value:1200}}).render().asPng()
 writeFileSync(new URL(s.id+'.png',out),png)
}
console.log(`build-og: ${snap.skills.length} skill cards`)
