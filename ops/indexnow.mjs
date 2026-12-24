// Tells Bing and the other engines that use IndexNow about changed pages. Google does not take part; it reads the sitemap.
// The key only proves the site is ours: the engines fetch it from public/843139f7a9d2c75735995020ac4dddf4.txt, so it is not a secret.
//   node ops/indexnow.mjs / /library /skills/tdd
const site='https://loadout.shreerajnarwade.com',key='843139f7a9d2c75735995020ac4dddf4',pages=process.argv.slice(2).filter(Boolean)
if(!pages.length)process.exit(0)
// a new page is only announced once it can be opened (Cloudflare needs a minute or two after the push)
const up=async p=>(await fetch(site+p).catch(()=>null))?.status===200
for(let i=0;i<20&&!(await Promise.all(pages.map(up))).every(Boolean);i++)await new Promise(r=>setTimeout(r,30000))
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({host:'loadout.shreerajnarwade.com',key,keyLocation:`${site}/${key}.txt`,urlList:pages.map(p=>site+p)})})
console.log('IndexNow',r.status,pages.length+' pages')
if(!r.ok)process.exitCode=1
