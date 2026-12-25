// The daily job (.github/workflows/daily.yml): reads each skill's public page on skills.sh, lets out the skills whose
// day has come (data/queue.json), and lists what is worth adding next (data/found.json). It only changes files in
// data/; the workflow then checks the site still builds and publishes it. Nothing is guessed: a page that cannot be
// read, or a number that looks wrong, keeps the last good number and its date.
//   node ops/daily.mjs                    read the numbers, release, list
//   node ops/daily.mjs --release          only release (used when code is pushed)
//   --last <file>                         the stats that are live now, which may be newer than this branch's
//   --had <file>                          the listing that is live now, so a new skill is announced only once
import {existsSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const SITE='https://www.skills.sh/',AGENT='Loadout daily numbers (https://loadout.shreerajnarwade.com)'
const wait=ms=>new Promise(r=>setTimeout(r,ms))

// '356.6K' -> 356600
const round=t=>{const m=/^([\d.,]+)([KM]?)$/.exec(t.trim());return m?Math.round(Number(m[1].replace(/,/g,''))*({K:1e3,M:1e6}[m[2]]??1)):null}

// One skill's page. Returns null when skills.sh has no such skill: it answers 200 for any address, so the page's own
// facts decide, and they must be about the address that was asked for.
export function readPage(html,url){
 const facts=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>{try{return JSON.parse(m[1])}catch{return null}}).find(f=>f?.['@type']==='SoftwareApplication')
 if(!facts||facts.url!==url)return null
 const installs=facts.interactionStatistic?.userInteractionCount
 const flat=html.replace(/<svg.*?<\/svg>/gs,'').replace(/<[^>]+>/g,'|').replace(/\|[|\s]*/g,'|')
 const first=/\|First Seen\|(\w{3}) (\d+), (\d{4})\|/.exec(flat),month=first&&'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(first[1])/3+1
 const stars=/\|GitHub Stars\|([^|]+)\|/.exec(flat),weekly=/aria-label="Weekly installs: ([^"]+)"/.exec(html)
 const audits=[...(/\|Security Audits\|((?:[^|]+\|(?:Pass|Warn|Fail)\|)*)/.exec(flat)?.[1]??'').matchAll(/([^|]+)\|(Pass|Warn|Fail)\|/g)]
 const reports=[...html.matchAll(/href="(\/[^"]+\/security\/[^"]+)"/g)].map(m=>'https://skills.sh'+m[1])
 return {installs:Number.isInteger(installs)?installs:null,stars:stars?round(stars[1]):null,
  firstListed:first?`${first[3]}-${String(month).padStart(2,'0')}-${first[2].padStart(2,'0')}`:null,
  weekly:weekly?weekly[1].split(', ').map(n=>Number(n.replace(/,/g,''))):null, // the last eight weeks, oldest first
  audits:audits.map((a,i)=>({provider:a[1],status:a[2].toLowerCase(),report:reports[i]??null}))}
}

// A report that failed: the codes of what it found, such as W007 or COMMAND_EXECUTION. The MCP needs them, because a skill
// that was read and cleared by hand (data/kits.json) is only cleared for the findings that were read.
export function readReport(html){
 const flat=html.replace(/<script.*?<\/script>/gs,'').replace(/<[^>]+>/g,'|')
 return [...new Set(flat.match(/\b(?:[EW]\d{3}|[A-Z]+(?:_[A-Z]+)+)\b/g)??[])].sort()
}

// What to keep for one skill. All-time installs only go up, so a fall of more than a tenth, or five times as many in a
// day, is held back. If skills.sh says the same three days running, it is believed: they correct their counts too.
export function settle(last,page,now){
 if(!page||page.installs==null)return {row:last,note:last?.installs!=null?'no number on the page':'not listed'}
 const row={...page,stars:page.stars??last?.stars??null,firstListed:page.firstListed??last?.firstListed??null,audits:page.audits.length?page.audits:last?.audits??[],retrievedAt:now}
 const odd=last?.installs>1000&&(page.installs<last.installs*.9||page.installs>last.installs*5)
 if(!odd)return {row}
 const same=last.held&&Math.abs(page.installs-last.held.installs)<=last.held.installs*.1,days=same?last.held.days+1:1
 if(days>=3)return {row}
 return {row:{...last,held:{installs:page.installs,days}},note:`${last.installs} to ${page.installs} looks wrong, held (day ${days})`}
}

// Skills whose day has come move from the queue into the listing, in the queue's order.
export function release(listing,queue,today){
 const out=queue.skills.filter(q=>q.on<=today&&!listing.skills.includes(q.id)).sort((a,b)=>a.on.localeCompare(b.on)).map(q=>q.id)
 return {listing:out.length?{...listing,skills:[...listing.skills,...out]}:listing,out,waiting:queue.skills.filter(q=>q.on>today).length}
}

// The 600 most installed skills are on the front page. The ones Loadout does not have, by last week's installs, with
// how that week compares with the four before it.
export function readFront(html){
 const text=[...html.matchAll(/self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs)].map(m=>JSON.parse('"'+m[1]+'"')).join('')
 const from=text.indexOf('"initialSkills":[');if(from<0)return null
 let i=from+16,depth=0,quoted=false
 for(;i<text.length;i++){const c=text[i];if(quoted){if(c==='\\')i++;else if(c==='"')quoted=false}else if(c==='"')quoted=true;else if(c==='[')depth++;else if(c===']'&&--depth===0)break}
 return JSON.parse(text.slice(from+16,i+1))
}
export function worthAdding(front,have,max=60){
 const per={} // two per repository: installing a repository counts for everything in it, so one could fill the list
 return front.filter(s=>!have.has(s.skillId)&&s.weeklyInstalls?.length===8).map(s=>{
  const w=s.weeklyInstalls,before=(w[3]+w[4]+w[5]+w[6])/4
  return {id:s.skillId,source:s.source,installs:s.installs,lastWeek:w[7],change:before?Math.round((w[7]/before-1)*100):null,weeksListed:w.length-w.findIndex(n=>n>0),official:!!s.isOfficial}
 }).filter(s=>s.lastWeek>0).sort((a,b)=>b.lastWeek-a.lastWeek).filter(s=>(per[s.source]=(per[s.source]??0)+1)<=2).slice(0,max)
}

async function get(path){
 for(let tries=1;;tries++){
  try{
   const r=await fetch(SITE+path,{headers:{'user-agent':AGENT},signal:AbortSignal.timeout(30000)})
   if(!r.ok)throw new Error('HTTP '+r.status)
   return {html:await r.text(),url:r.url}
  }catch(e){if(tries===3)throw e;await wait(tries*8000)}
 }
}

async function main(){
 const root=new URL('../',import.meta.url),file=p=>fileURLToPath(new URL(p,root)),json=p=>JSON.parse(readFileSync(file(p),'utf8'))
 const save=(p,o)=>writeFileSync(file(p),JSON.stringify(o,null,1)+'\n'),arg=process.argv.slice(2)
 const now=new Date().toISOString(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())
 const stats=json('data/stats.json'),queue=json('data/queue.json'),said=[],say=t=>{console.log(t);said.push(t)}

 const lastFile=arg.includes('--last')?arg[arg.indexOf('--last')+1]:null
 if(lastFile&&existsSync(lastFile)){ // per skill, whichever was read later
  const live=JSON.parse(readFileSync(lastFile,'utf8'))
  for(const [id,row] of Object.entries(live.skills))if((row.retrievedAt??'')>(stats.skills[id]?.retrievedAt??''))stats.skills[id]=row
  if((live.retrievedAt??'')>(stats.retrievedAt??'')){stats.retrievedAt=live.retrievedAt;stats.source=live.source}
 }

 const hadFile=arg.includes('--had')?arg[arg.indexOf('--had')+1]:null,had=new Set(hadFile&&existsSync(hadFile)?JSON.parse(readFileSync(hadFile,'utf8')).skills:[])
 const {listing,out,waiting}=release(json('data/listing.json'),queue,today)
 save('data/listing.json',listing)
 say(`New on the site: ${out.join(', ')||'none'}. Waiting in the queue: ${waiting}.`)
 if(waiting<7)say(`Fewer than a week's worth of skills is waiting.`)

 let bad=0
 if(!arg.includes('--release')){
  const records=new Map(json('core/data/catalog.json').skills.map(r=>[r.id,r])),ids=[...new Set([...listing.skills,...queue.skills.map(q=>q.id)])]
  let read=0
  for(const id of ids){
   const r=records.get(id),ref=r?.activity.installs.source?.ref // where the number was first found; some pages use another name
   const path=/^skills\.sh:(.+)@/.exec(ref??'')?.[1]??`${r.identity.repository}/${id}`
   let page=null,note=null
   try{const p=await get(path);page=readPage(p.html,p.url)}catch(e){note=e.message}
   for(const a of page?.audits??[])if(a.status==='fail'&&a.report){
    try{a.findings=readReport((await get(new URL(a.report).pathname.slice(1))).html)}catch{a.findings=stats.skills[id]?.audits.find(x=>x.provider===a.provider)?.findings}
    await wait(700)
   }
   const s=settle(stats.skills[id],page,now)
   if(s.row)stats.skills[id]=s.row
   note??=s.note
   if(note){say(`- ${id}: ${note}`);if(note!=='not listed')bad++}else read++
   await wait(700)
  }
  say(`Read ${read} of ${ids.length} skills, ${bad} with a problem.`)
  if(read>ids.length/2){stats.retrievedAt=now;stats.source='skills.sh'}
  try{
   const front=readFront((await get('')).html)
   if(!front?.length)throw new Error('no list on the front page')
   const skills=worthAdding(front,new Set([...ids,...Object.keys(listing.aliases)]));save('data/found.json',{readAt:now,skills})
   say(`Worth adding: ${skills.slice(0,10).map(s=>`${s.id} (${s.lastWeek} last week${s.change==null?'':`, ${s.change>0?'+':''}${s.change}%`})`).join(', ')}`)
  }catch(e){say(`- front page: ${e.message}`);bad+=ids.length}
  if(bad>ids.length/4)process.exitCode=1 // the workflow still publishes what is good, then reports the failure
 }
 save('data/stats.json',stats)
 const fresh=out.filter(id=>!had.has(id))
 if(process.env.GITHUB_OUTPUT&&fresh.length)appendFileSync(process.env.GITHUB_OUTPUT,'new='+['/library',...fresh.map(id=>'/skills/'+id)].join(' ')+'\n')
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,said.join('\n\n')+'\n')
}
if(process.argv[1]===fileURLToPath(import.meta.url))await main()
