// Serves the built site (out/) the way Cloudflare does: /library is library.html, public/_headers and _redirects apply,
// and anything else is the 404 page. npm run build first, then npm run preview: http://127.0.0.1:4420, and the same
// port on this computer's network address for a phone on the same Wi-Fi.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {extname,join,normalize} from 'node:path'
const OUT=fileURLToPath(new URL('../out/',import.meta.url)),PORT=Number(process.env.PORT||4420)
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.txt':'text/plain; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.xml':'application/xml','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.bin':'application/octet-stream'}
const text=f=>readFile(join(OUT,f),'utf8').catch(()=>'')
const moved=new Map((await text('_redirects')).split('\n').filter(Boolean).map(l=>l.split(' ')).map(([a,b])=>[a,b]))
const rules=[];for(const l of (await text('_headers')).split('\n')){if(!l.trim())continue;if(l[0]==='/')rules.push([l.trim().replace('*',''),[]]);else{const i=l.indexOf(':');rules.at(-1)[1].push([l.slice(0,i).trim(),l.slice(i+1).trim()])}}
createServer(async(q,r)=>{
 let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{p='/404'}
 if(moved.has(p)){r.writeHead(301,{location:moved.get(p)}).end();return}
 const at=normalize(p).replaceAll('\\','/').replace(/\/$/,'')||'/index'
 let code=200,file='',body=null
 if(!at.includes('..'))for(const f of [at,at+'.html']){try{body=await readFile(join(OUT,f));file=f;break}catch{}}
 if(!body){code=404;file='/404.html';body=await readFile(join(OUT,file)).catch(()=>Buffer.from('Run npm run build first.'))}
 const h={'content-type':TYPE[extname(file)]||'application/octet-stream','cache-control':'public, max-age=0, must-revalidate'}
 for(const [start,list] of rules)if(p.startsWith(start))for(const [k,v] of list)h[k.toLowerCase()]=v
 if(/text|json|xml|svg/.test(h['content-type'])&&/gzip/.test(q.headers['accept-encoding']||'')){body=gzipSync(body);h['content-encoding']='gzip'}
 h['content-length']=body.length;r.writeHead(code,h);r.end(q.method==='HEAD'?undefined:body)
}).listen(PORT,()=>console.log(`Loadout: http://127.0.0.1:${PORT}/`))
