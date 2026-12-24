// Share images, made on every build from the site's own art: the entrance for the site itself (public/og/default.jpg),
// and for each skill its four artworks side by side with its name (public/og/skills/<id>.jpg). Both look like the
// entrance, so a Loadout link is known before it is read. JPEG, because chat apps skip previews that are too heavy.
import {readFileSync,mkdirSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'
import sharp from 'sharp'

const root=new URL('../',import.meta.url),file=p=>fileURLToPath(new URL(p,root)),read=p=>readFileSync(file(p),'utf8')
const snap=JSON.parse(read('src/site/snapshot.generated.json'))
// resvg cannot read the site's variable woff2 files, so these are the two weights the cards use, cut from them
const font={fontFiles:[file('brand/fonts/share-serif.ttf'),file('brand/fonts/share-sans.ttf')],loadSystemFonts:false,defaultFontFamily:'Share Sans'}
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const line=(t,x,y,size,family,color,tight)=>`<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" letter-spacing="${(size*tight).toFixed(2)}" fill="${color}">${esc(t)}</text>`
const width=(t,size)=>new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="300">${line(t,0,200,size,'Share Serif','#000',-.05)}</svg>`,{font}).innerBBox()?.width??0
const lockup=read('brand/svg/horizontal.svg'),box=lockup.match(/viewBox="([^"]+)"/)[1],mark=lockup.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
const logo=(x,y,w)=>`<svg x="${x}" y="${y}" width="${w}" height="${(w*box.split(' ')[3]/box.split(' ')[2]).toFixed(2)}" viewBox="${box}" fill="#fff" color="#fff">${mark}</svg>`

// four panels, 300 wide: a ground, and a picture centred on (cx, cy) in the panel. The bottom fades to dark for the words.
const ground=(id,[cx,cy],from,to,end=100)=>`<radialGradient id="${id}" cx="${cx}%" cy="${cy}%" r="75%"><stop stop-color="${from}"/><stop offset="${end}%" stop-color="${to}"/></radialGradient>`
// a flower is drawn around its stem, so many lean out of the middle: how far to move it sideways (a share of its width)
// to centre what is bright. The stem is dark and does not count.
async function lean(src){
 const n=100,{data}=await sharp(file('public'+src)).resize(n,n,{fit:'contain',background:'#0000'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 let a=n,b=0;for(let i=0;i<n*n;i++)if(data[i*4+3]>128&&data[i*4+1]>90){a=Math.min(a,i%n);b=Math.max(b,i%n)}
 return .5-(a+b+1)/2/n
}
async function card(out,grounds,pictures,words,fade){
 const pics=await Promise.all(pictures.map(async({src,cx,cy,w,turn=0,light=1,contrast=1,shadow=true},i)=>{
  let p=sharp(file('public'+src)).resize(w*2,w*2,{fit:'contain',background:'#0000'}).ensureAlpha()
  if(contrast!==1||light!==1)p=p.linear([contrast*light,contrast*light,contrast*light,1],[128*(1-contrast),128*(1-contrast),128*(1-contrast),0])
  return `<g clip-path="url(#p${i})"><image x="${i*300+cx-w/2}" y="${cy-w/2}" width="${w}" height="${w}"${turn?` transform="rotate(${turn} ${i*300+cx} ${cy})"`:''}${shadow?' filter="url(#drop)"':''} href="data:image/png;base64,${(await p.png().toBuffer()).toString('base64')}"/></g>`}))
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><defs>${grounds.map((g,i)=>ground('g'+i,...g)+`<clipPath id="p${i}"><rect x="${i*300}" width="300" height="630"/></clipPath>`).join('')}
 <filter id="drop" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity=".45"/></filter>
 <radialGradient id="corner" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(60 40) scale(420 190)"><stop stop-color="#0b0c0e" stop-opacity=".8"/><stop offset="1" stop-color="#0b0c0e" stop-opacity="0"/></radialGradient>
 <linearGradient id="fade" x2="0" y2="1"><stop stop-color="#0b0c0e" stop-opacity=".5"/><stop offset=".23" stop-color="#0b0c0e" stop-opacity="0"/><stop offset="${fade[0]}" stop-color="#0b0c0e" stop-opacity="0"/><stop offset="${fade[1]}" stop-color="#0b0c0e" stop-opacity=".92"/></linearGradient></defs>
 ${grounds.map((_,i)=>`<rect x="${i*300}" width="300" height="630" fill="url(#g${i})"/>`).join('')}${pics.join('')}${[1,2,3].map(i=>`<rect x="${i*300}" width="1" height="630" fill="#fff" fill-opacity=".18"/>`).join('')}
 <rect width="1200" height="630" fill="url(#corner)"/><rect width="1200" height="630" fill="url(#fade)"/>${words}</svg>`
 const png=new Resvg(svg,{font,fitTo:{mode:'width',value:1200}}).render().asPng()
 await sharp(png).flatten({background:'#0b0c0e'}).jpeg({quality:88,mozjpeg:true,chromaSubsampling:'4:4:4'}).toFile(file(out))
}

rmSync(file('public/og'),{recursive:true,force:true});mkdirSync(file('public/og/skills'),{recursive:true})
await card('public/og/default.jpg',
 [[[50,40],'#73757a','#2b2c30'],[[40,50],'#3a3b3f','#0b0c0c'],[[90,31],'#414040','#0e0f10'],[[30,40],'#56565a','#17171a']],
 [{src:'/objects/pleats.webp',cx:150,cy:300,w:760,turn:-17,light:.86,contrast:1.24,shadow:false},{src:'/objects/form4.webp',cx:165,cy:270,w:500,turn:-26,contrast:1.12,shadow:false},{src:'/objects/leaf3.webp',cx:165,cy:290,w:600,turn:-14,contrast:1.1,shadow:false},{src:'/objects/porbit.webp',cx:118,cy:222,w:650,shadow:false}],
 logo(56,48,196)+line('Skills worth equipping.',53,556,116,'Share Serif','#fff',-.05),[.46,.88])
for(const s of snap.skills){
 let size=128;const wide=width(s.id,128);if(wide>1088)size=Math.floor(128*1088/wide)
 await card(`public/og/skills/${s.id}.jpg`,
  [[[50,36],'#8b8d92','#33353a'],[[45,40],'#3d3e42','#0c0d0e'],[[60,34],'#35373b','#090a0b'],[[45,36],'#b9bbbf','#55575c']],
  [{src:s.art.seal,cx:150,cy:250,w:232},{src:s.art.form,cx:150,cy:250,w:290},{src:s.art.flower,cx:150+338*await lean(s.art.flower),cy:266,w:338},{src:s.art.weight,cx:150,cy:250,w:236}],
  logo(56,46,172)+line(s.id,55,516,size,'Share Serif','#fff',-.05)+line('by '+s.maker,56,576,28,'Share Sans','#cfd0d3',-.02),[.5,.84])
}
console.log(`build-og: the site's card and ${snap.skills.length} skill cards`)
