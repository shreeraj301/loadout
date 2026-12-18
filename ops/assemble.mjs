import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync,readdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {buildSnapshot} from '../src/catalog.ts'
const src=name=>read('src/'+name,'utf8')
const json=path=>JSON.parse(read(path,'utf8'))
const bundle=buildSync({entryPoints:['src/entrance.ts'],bundle:true,format:'iife',target:'es2022',minify:false,write:false}).outputFiles[0].text
// The snapshot (step 1, 18 Dec): core records + daily stats + the site's copy + the art registry, in listing order.
// Anything missing fails here, so a gap never reaches a page.
const listing=json('data/listing.json'),registry=json('art/registry.json')
const editorial={}
for(const id of listing.skills)if(existsSync(`data/editorial/${id}.json`))editorial[id]=json(`data/editorial/${id}.json`)
const snap=buildSnapshot({catalog:json('core/data/catalog.json'),stats:json('data/stats.json'),listing,editorial,art:registry.skills,mobile:json('art/mobile.json')})
const missing=[],forms=[]
for(const s of snap.skills){
 for(const f of [s.art.seal,s.art.form,s.art.flower,s.art.weight])if(!existsSync('public'+f))missing.push(`${s.id}: public${f}`)
 const mark='art/'+s.art.mark
 if(!existsSync(mark))missing.push(`${s.id}: ${mark}`)
 else{
  const svg=read(mark,'utf8').trim()
  if(!/^<svg[^>]*viewBox="0 0 32 32"/.test(svg)||/<script|\son\w+=|href=/i.test(svg))missing.push(`${s.id}: ${mark} must be a plain <svg viewBox="0 0 32 32">`)
  s.art.mark=svg.replace(/^<svg/,'<svg aria-hidden="true"')
 }
 const mod='art/'+registry.skills[s.id].porcelain.module
 if(!existsSync(mod))missing.push(`${s.id}: ${mod}`)
 else forms.push(JSON.stringify(s.id)+':(\n'+read(mod,'utf8').trim()+'\n)')
}
if(missing.length)throw new Error('Art is missing:\n - '+missing.join('\n - '))
const FORMS='{'+forms.join(',\n')+'}'
const app='document.getElementById("experience").innerHTML='+JSON.stringify(src('experience.html').replace('<main id="scene">','<main tabindex="-1" id="scene">'))+';\n'+['fixture','experience','bridge'].map(n=>src(n+'.js').replace('__LOCAL_SNAPSHOT__',()=>JSON.stringify(snap)).replace('__FORMS__',()=>FORMS)).join('\n;\n')
const css=src('experience.css')+'\n'+src('entrance.css')
write('public/loadout-reader.js',app)
write('public/loadout-gates.js',bundle)
write('public/loadout.css',css)
write('public/font-notices.txt',src('licenses.html').replace('<!--','').replace('-->',''))
// The review build keeps each image in one embedded asset table and decodes it on demand.
const images={}
function uri(name){
 const mime=name.endsWith('.woff2')?'font/woff2':name.endsWith('.png')?'image/png':'image/webp'
 return 'data:'+mime+';base64,'+read('public/objects/'+name).toString('base64')
}
const table=['tides','pivot','pleats','dial','porbit','gstand','gbeam','gring','gsilver','gball']
const embedded=app.replace(/(["'])\/objects\/([a-z0-9]+\.webp)\1/g,(_,q,k)=>{images[k]=uri(k);return 'window.__art('+JSON.stringify(k)+')'})
for(let n=0;n<4;n++)table.push('preview'+n)
for(const k of table)images[k+'.webp']=uri(k+'.webp')
const pageStyle=css.replace(/\/objects\/([\w.-]+)/g,(_,name)=>uri(name))
const boot='window.__solo=true;window.__art=(function(){const data='+JSON.stringify(images)+',urls={};return name=>{if(!data[name])throw new Error("Asset unavailable "+name);if(!urls[name]){let s=data[name].split(",")[1];let bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));urls[name]=URL.createObjectURL(new Blob([bytes],{type:"image/webp"}))}return urls[name]}})();window.__boot=()=>{const node=document.createElement("script");node.textContent=document.getElementById("reader-code").textContent;document.body.append(node)};'
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Loadout / Entrances</title><style>'+pageStyle+'</style></head><body><script type="text/plain" id="reader-code">'+embedded+'</script><script>'+boot+bundle+'</script></body></html>'+src('licenses.html')
mkdirSync('dist',{recursive:true})
write('dist/Loadout-Entrances.html',html)
console.log('Standalone',Math.round(html.length/1024)+' KB',Object.keys(images).length,'objects')

