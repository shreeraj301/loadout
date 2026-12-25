// Runs after every build, on the finished files: what a search engine or an agent needs from each page. A page that lost
// its heading, its title or its links stops the build, so it never reaches the site.
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const out=fileURLToPath(new URL('../out/',import.meta.url)),read=p=>readFileSync(out+p,'utf8'),wrong=[],seen=new Map()
const ids=readdirSync(out+'skills').filter(f=>f.endsWith('.html')).map(f=>f.slice(0,-5))
const text=s=>s.replace(/&amp;/g,'&').replace(/&#x27;/g,"'").replace(/&quot;/g,'"')
for(const page of ['index','library','kit','mcp','mcp/guide',...ids.map(i=>'skills/'+i)]){
 const html=read(page+'.html'),say=t=>wrong.push(page+': '+t),of=(re)=>text(re.exec(html)?.[1]??'')
 const title=of(/<title>([^<]*)</),words=of(/<meta name="description" content="([^"]*)"/),h1=(html.match(/<h1[ >]/g)??[]).length
 if(h1!==1)say(h1+' main headings, not one')
 if(!title||seen.has(title))say(`title "${title}" is missing or also on ${seen.get(title)}`);seen.set(title,page)
 if(page==='kit'){if(!/name="robots" content="noindex/.test(html))say('should stay out of search');continue}
 if(words.length<70||words.length>300)say(`description is ${words.length} letters`)
 if(of(/<link rel="canonical" href="([^"]*)"/)!=='https://loadout.shreerajnarwade.com'+(page==='index'?'':'/'+page))say('wrong canonical')
 for(const [,j] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))try{JSON.parse(j)}catch{say('broken facts')}
 if(!html.includes('href="/library"'))say('no link to the Library')
}
const library=read('library.html'),map=read('sitemap.xml'),llms=read('llms.txt')
for(const id of ids){
 if(!library.includes(`href="/skills/${id}"`))wrong.push('the Library has no link to '+id)
 if(!map.includes('/skills/'+id+'<'))wrong.push('the sitemap misses '+id)
 if(!llms.includes('/skills/'+id+')'))wrong.push('llms.txt misses '+id)
}
if(wrong.length){console.error('check-out:\n '+wrong.join('\n '));process.exit(1)}
console.log(`check-out: ${ids.length+5} pages have one heading, their own title and real links`)
