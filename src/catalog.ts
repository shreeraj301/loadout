// The site's snapshot (step 1, 18 Dec): built from loadout-core's records (core/data/catalog.json), the daily stats
// (data/stats.json), the site's own copy (data/editorial/<id>.json) and the art registry (art/registry.json).
// Order and membership come from data/listing.json. Every field is derived here, so the reader never holds numbers
// of its own. Unknown values stay null and are shown as "Not listed", never as zero.

type Missing = {value:null}
type CoreRecord = {
 id:string, aliases?:string[],
 identity:{maker:{name:string},repository:string,repositoryUrl:string,skillPath?:string,commit?:string|null,licence?:{spdx:string|null,file:string|null}|null},
 discovery:{summary:string,domain:string},
 activity:{installs:{value:number|null},repoStars:{value:number|null},firstListed:{value:string|null}|Missing,
  latestSkillChange?:{date:string}|null,changelog:{date:string,commit:string,summary:string}[]},
 trust:{checks:{provider:string,status:string,reportUrl?:string|null}[]},
 usage:{alwaysLoaded:{tokens:number|null},onTrigger:{tokens:number|null},tokenizer?:string},
 contents:{fileCount:number,files:{kind:string}[],scripts:{state:string,detail:string|null},shell:{state:string,detail:string|null},network:{state:string,detail:string|null}},
 behaviour:{rules:{summary:string,anchor?:{file:string,line:number,commit:string}|null}[]},
 install:{routes:{agent:string,command?:string|null}[]},
}
export type Stats = {retrievedAt?:string|null, skills:Record<string,{installs:number|null,stars:number|null,firstListed:string|null,retrievedAt:string|null,audits:{provider:string,status:string,report?:string|null}[]}>}
export type Listing = {version:1, skills:string[], aliases:Record<string,string>, focus:string, trending:{week:string|null,ids:string[]}, startingKit:string[]}
export type Editorial = {intro:string, example:string, matcher:string, compare:string, rules?:string[], clash?:{with:string,word:string,label:string}}
export type ArtEntry = {seal:string, mark:string, form:string, porcelain:{module:string,U:number,V:number,open:boolean,turn:[number,number,number]}, flower:string, weight:{file:string,hook:number}}
export type Mobile = {slots:{id:string,x:number,y:number,cy:number,w:number}[]}

export interface SiteSkill {
 id:string, aliases:string[], maker:string, summary:string, repo:string, source:string, install:string|null,
 installs:string|null, stars:string|null, installCount:number|null, starCount:number|null, first:string|null,
 category:string, intro:string, example:string, matcher:string,
 ships:string, shell:string, network:string,
 licence:{name:string,url:string|null}|null, // as found in the maker's repository; null when none was found
 audits:{provider:string,status:'Pass'|'Warning'|'Fail',report:string|null}[],
 history:[string,string,string][], revision:string,
 rules:{text:string,url:string|null}[],
 tokens:{always:number|null,fires:number|null,tokenizer:string|null},
 compare:string, clash:{with:string,word:string,label:string}|null,
 art:{seal:string,mark:string,form:string,flower:string,weight:string,hook:number,wide?:number[]}, // wide: each picture's width, added by ops/thumbs.mjs
 porcelain:{U:number,V:number,open:boolean,turn:[number,number,number]},
}
export interface Snapshot {version:2, asOf:string|null, focus:number, home:string[], skills:SiteSkill[], aliases:Record<string,string>, trending:string[], startingKit:string[], mobile:Mobile['slots']}

const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export const day=(iso:string|null|undefined)=>{if(!iso)return null;const [y,m,d]=iso.slice(0,10).split('-').map(Number);return `${months[m-1]} ${d}, ${y}`}
// 547200 -> 547.2K, 1300000 -> 1.3M, as skills.sh rounds them
export function compact(n:number|null|undefined){
 if(n==null||!Number.isFinite(n))return null
 const [k,s]=n>=1e6?[1e6,'M']:n>=1e3?[1e3,'K']:[1,'']
 return (Math.round(n/k*10)/10).toString()+s
}
const status=(s:string)=>s==='pass'?'Pass':s==='fail'?'Fail':'Warning'
function exposure(x:{state:string,detail:string|null}){
 if(x.state==='observed')return x.detail?x.detail.replace(/\s*\(.*\)\s*$/,''):'Observed'
 if(x.state==='none-observed')return 'None seen'
 return 'Not checked'
}
function ships(c:CoreRecord['contents']){
 const scripts=c.files.filter(f=>f.kind==='script').length
 return `${c.fileCount} file${c.fileCount===1?'':'s'}${scripts?`, ${scripts} script${scripts===1?'':'s'}`:''}`
}
const commitUrl=(r:CoreRecord,sha:string)=>`${r.identity.repositoryUrl}/commit/${sha}`
const ruleUrl=(r:CoreRecord,a:{file:string,line:number,commit:string},path:string)=>`${r.identity.repositoryUrl}/blob/${a.commit}/${path.replace(/SKILL\.md$/,'')}${a.file}#L${a.line}`

export function buildSnapshot(input:{catalog:{skills:CoreRecord[]},stats:Stats,listing:Listing,editorial:Record<string,Editorial>,art:Record<string,ArtEntry>,mobile:Mobile}):Snapshot{
 const {catalog,stats,listing,editorial,art,mobile}=input
 if(listing.version!==1||!Array.isArray(listing.skills)||!listing.skills.length)throw new Error('data/listing.json: no skills listed')
 if(new Set(listing.skills).size!==listing.skills.length)throw new Error('data/listing.json: a skill is listed twice')
 const byId=new Map(catalog.skills.map(r=>[r.id,r]))
 const problems:string[]=[]
 const skills=listing.skills.map(id=>{
  const r=byId.get(id),e=editorial[id],a=art[id]
  if(!r)problems.push(`${id}: not in the catalogue`)
  if(!e)problems.push(`${id}: no data/editorial/${id}.json`)
  if(!a)problems.push(`${id}: no entry in art/registry.json`)
  if(!r||!e||!a)return null
  for(const k of ['intro','example','matcher'] as const)if(!e[k])problems.push(`${id}: editorial "${k}" is empty`)
  if(!listing.skills.includes(e.compare)||e.compare===id)problems.push(`${id}: editorial "compare" must name another listed skill`)
  if(e.clash&&!listing.skills.includes(e.clash.with))problems.push(`${id}: editorial "clash" names a skill that is not listed`)
  try{new RegExp(e.matcher,'i')}catch{problems.push(`${id}: editorial "matcher" is not a valid pattern`)}
  const s=stats.skills[id]
  const installs=s?s.installs:r.activity.installs.value, stars=s?s.stars:r.activity.repoStars.value
  const first=s?s.firstListed:('value' in r.activity.firstListed?r.activity.firstListed.value:null)
  const audits=(s?s.audits:r.trust.checks.map(c=>({provider:c.provider,status:c.status,report:c.reportUrl??null}))).map(c=>({provider:c.provider,status:status(c.status) as 'Pass'|'Warning'|'Fail',report:c.report??null}))
  const source=first?`https://skills.sh/${r.identity.repository}/${id}`:r.identity.repositoryUrl
  const history:[string,string,string][]=r.activity.changelog.slice(0,first?3:4).map(c=>[day(c.date)!,c.summary,commitUrl(r,c.commit)])
  if(first)history.push([day(first)!,'First listed on skills.sh.',source])
  const latest=r.activity.latestSkillChange?.date||r.activity.changelog[0]?.date
  const path=r.identity.skillPath||'SKILL.md'
  const rules=r.behaviour.rules.length?r.behaviour.rules.map(x=>({text:x.summary,url:x.anchor?ruleUrl(r,x.anchor,path):null})):(e.rules||[]).map(text=>({text,url:null}))
  if(!rules.length)problems.push(`${id}: no rules in the catalogue and none in editorial`)
  if(!r.usage.onTrigger.tokens&&r.usage.onTrigger.tokens!==0)problems.push(`${id}: the catalogue has no token count`)
  const row:SiteSkill={
   id,aliases:Object.keys(listing.aliases).filter(k=>listing.aliases[k]===id),install:r.install.routes.find(x=>x.agent==='claude-code')?.command??null,maker:r.identity.maker.name,summary:r.discovery.summary,repo:r.identity.repository,source,
   installs:compact(installs),stars:compact(stars),installCount:installs??null,starCount:stars??null,first:day(first),
   category:r.discovery.domain,intro:e.intro,example:e.example,matcher:e.matcher,
   ships:ships(r.contents),shell:exposure(r.contents.shell),network:exposure(r.contents.network),
   licence:r.identity.licence?.spdx?{name:r.identity.licence.spdx,url:r.identity.licence.file?`${r.identity.repositoryUrl}/blob/${r.identity.commit}/${r.identity.licence.file}`:null}:null,
   audits,history,revision:latest?latest.slice(8,10)+'.'+latest.slice(5,7):'',rules,
   tokens:{always:r.usage.alwaysLoaded.tokens,fires:r.usage.onTrigger.tokens,tokenizer:r.usage.tokenizer??null},
   compare:e.compare,clash:e.clash??null,
   art:{seal:a.seal,mark:a.mark,form:a.form,flower:a.flower,weight:a.weight.file,hook:a.weight.hook},
   porcelain:{U:a.porcelain.U,V:a.porcelain.V,open:a.porcelain.open,turn:a.porcelain.turn},
  }
  return row
 })
 for(const slot of mobile.slots)if(!listing.skills.includes(slot.id))problems.push(`art/mobile.json: ${slot.id} is not listed`)
 for(const id of listing.trending.ids)if(!listing.skills.includes(id))problems.push(`data/listing.json: trending ${id} is not listed`)
 for(const id of listing.startingKit)if(!listing.skills.includes(id))problems.push(`data/listing.json: starting kit ${id} is not listed`)
 if(problems.length)throw new Error('The snapshot is incomplete:\n - '+problems.join('\n - '))
 const snap={version:2 as const,asOf:stats.retrievedAt??null,focus:Math.max(0,listing.skills.indexOf(listing.focus)),skills:skills as SiteSkill[],aliases:listing.aliases,trending:listing.trending.ids.slice(0,3),startingKit:listing.startingKit,mobile:mobile.slots,home:[] as string[]}
 snap.home=homeOrder(snap)
 return snap
}

// Herbarium's home (18 Dec): this week's trending three first, then the rest by installs; unknown installs last.
export function homeOrder(snap:Pick<Snapshot,'skills'|'trending'>,max=10){
 const top=snap.trending.filter(id=>snap.skills.some(s=>s.id===id))
 const rest=snap.skills.filter(s=>!top.includes(s.id)).sort((a,b)=>(b.installCount??-1)-(a.installCount??-1)).map(s=>s.id)
 return [...top,...rest].slice(0,max)
}

// Integration surface for the shared services. Keep provider-specific fields
// in the core package and map stable IDs into the Loadout reader.
export type SkillId = string
export type Match = {skill:SkillId, reason:string, evidence:string[], uncertainty?:string}
export type KitAnalysis = {baseline:number|null,incremental:number|null,unmeasured:SkillId[],overlap:Match[][],conflicts:Match[][]}
export interface LoadoutServices<ListRow,Detail,Rule,Duel,Scan,Plan,Example> {
 listSkills(filter:{q:string,category?:string,sort?:string,cursor?:string}):Promise<{items:ListRow[],total:number,next?:string}>
 getSkill(id:SkillId):Promise<Detail|null>
 searchRules(query:string):Promise<Rule[]>
 compareSkills(left:SkillId,right:SkillId):Promise<Duel>
 analyzeTask(task:string,kit:SkillId[]):Promise<{likely:Match[],suggestions:Match[]}>
 analyzeKit(kit:SkillId[],likely:SkillId[]):Promise<KitAnalysis>
 scanStack(raw:string):Promise<Scan>
 buildInstallPlan(kit:SkillId[],agent:string,shell:string):Promise<Plan>
 getExamples(id:SkillId):Promise<Example[]>
}
