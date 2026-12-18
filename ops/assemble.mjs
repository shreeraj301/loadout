import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {orderRecords} from '../src/catalog.ts'
import {ids} from '../src/session.ts'
const src=name=>read('src/'+name,'utf8')
const bundle=buildSync({entryPoints:['src/entrance.ts'],bundle:true,format:'iife',target:'es2022',minify:false,write:false}).outputFiles[0].text
const rows=orderRecords(JSON.parse(src('sample.json')),ids)
const app='document.getElementById("experience").innerHTML='+JSON.stringify(src('experience.html').replace('<main id="scene">','<main tabindex="-1" id="scene">'))+';\n'+['fixture','experience','bridge'].map(n=>src(n+'.js').replace('__LOCAL_SNAPSHOT__',()=>JSON.stringify(rows))).join('\n;\n')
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

