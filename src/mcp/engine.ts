// What the MCP answers, as plain functions over one data file: no network, no clock, no AI. The same question always
// gives the same kit. How skills are matched is data/kits.json; the numbers are the site's own.
export type Item = {id:string,aliases:string[],maker:string,category:string,intro:string,summary:string,repo:string,name:string,
 licence:string|null,installs:string|null,ships:string,shell:string,network:string,tokens:{always:number|null,fires:number|null},
 audits:{provider:string,status:'Pass'|'Warning'|'Fail',findings?:string[]}[],onSite:boolean}
type Rule = {job:string,words:string[],kinds:Record<string,number>,packages?:string[],needs?:string[],not?:string[]}
type Cleared = {on:string,providers:string[],findings:string[],note:string}
export type Data = {asOf:string|null,skills:Item[],rules:{kinds:Record<string,string[]>,skills:Record<string,Rule>,cleared:Record<string,Cleared>}}

export const SITE='https://loadout.shreerajnarwade.com',SIX=6
const KIT_LINKS=false // on as soon as the site can open /kit?with=...
export const AGENTS={'claude-code':'Claude Code',codex:'Codex',cursor:'Cursor','github-copilot':'GitHub Copilot','gemini-cli':'Gemini CLI',opencode:'OpenCode',windsurf:'Windsurf',cline:'Cline'} as const
export type Agent = keyof typeof AGENTS
// Two sorts of request. "Build a landing page" wants a whole kit, so skills that only support the work come too. "Why is
// my site not on Google" wants the one skill: there, the thing being worked on says little about what is needed.
const THINGS=['landing','site','webapp','backend','mobile','video','feature'],PLACES=['landing','site','webapp','backend']
const MAKING=/\b(build(ing)?|mak(e|ing)(?! (sure|it|our|my|the|this|these)\b)|creat(e|ing)|design(ing)?|start(ing)?|launch(ing)?|ship(ping)?|new|redesign(ing)?|redo(ing)?|develop(ing)?|cod(e|ing) (a|an|my|our))\b/i

// 'pricing page*' finds "pricing pages"; a star standing alone stands for up to three words
const pattern=(words:string[])=>new RegExp('(?<![\\w-])(?:'+words.map(w=>w.split(' ').map(p=>p==='*'?'(?:\\S+\\s+){0,3}?':p.replace(/\*/g,'[\\w-]*')).join('[\\s-]+').replace(/\{0,3\}\?\)?\[\\s-\]\+/g,m=>m.replace('[\\s-]+',''))).join('|')+')(?![\\w-])','gi')
const found=(re:RegExp,text:string)=>[...new Set([...text.matchAll(re)].map(m=>m[0].toLowerCase().replace(/\s+/g,' ')))]

export const cost=(t:Item['tokens'])=>t.fires==null?null:(t.always??0)+t.fires
export const say=(n:number)=>n<1000?`${n}`:`${(n/1000).toFixed(1)}k`

export function engine(data:Data){
 const by=new Map<string,Item>()
 for(const s of data.skills)for(const k of [s.id,...s.aliases,s.name,`${s.repo}/${s.name}`])if(!by.has(k.toLowerCase()))by.set(k.toLowerCase(),s)
 const kinds=Object.entries(data.rules.kinds).map(([id,words])=>({id,re:pattern(words)}))
 const never=new Map(Object.entries(data.rules.skills).flatMap(([id,r])=>r.not?[[id,pattern(r.not)] as const]:[]))
 const own=new Map(Object.entries(data.rules.skills).map(([id,r])=>[id,pattern(r.words)]))
 const get=(name:string)=>by.get(name.trim().toLowerCase())??null

 // A skill that fails a check stays out of kits, unless someone read the report and nothing new has turned up since.
 function standing(s:Item):{ok:boolean,note:string|null}{
  const bad=s.audits.filter(a=>a.status==='Fail');if(!bad.length)return {ok:true,note:null}
  const c=data.rules.cleared[s.id]
  const fine=!!c&&bad.every(a=>c.providers.includes(a.provider)&&(a.findings??[]).every(f=>c.findings.includes(f)))
  return fine?{ok:true,note:`Flagged, read and cleared by Loadout on ${c.on}. ${c.note}`}
   :{ok:false,note:`Fails the ${bad.map(a=>a.provider).join(' and ')} check on skills.sh, so Loadout does not put it in a kit.`}
 }

 function rank(task:string,packages:string[]=[]){
  const text=' '+task.replace(/[’‘]/g,"'")+' ',pk=new Set(packages.map(p=>p.toLowerCase()))
  const hit=new Map(kinds.map(k=>[k.id,found(k.re,text)] as const).filter(([,w])=>w.length))
  const whole=MAKING.test(task)&&THINGS.some(k=>hit.has(k))
  const list=data.skills.flatMap(s=>{
   const r=data.rules.skills[s.id];if(!r||(never.has(s.id)&&text.search(never.get(s.id)!)>=0))return []
   if(r.needs&&pk.size&&!r.needs.some(p=>pk.has(p)))return []
   const words=found(own.get(s.id)!,text),helps=Object.entries(r.kinds).filter(([k])=>hit.has(k)&&(whole||words.length||!PLACES.includes(k))).sort((a,b)=>b[1]-a[1])
   if(!words.length&&!helps.length)return []
   // its own words count most; the best kind counts in full and each further kind by half
   const score=Math.min(words.length,3)*4+helps.reduce((n,[,w],i)=>n+(i?w/2:w),0)+(r.packages?.some(p=>pk.has(p))?1.5:0)
   return [{s,score,job:r.job,why:[...new Set([...words,...helps.flatMap(([k])=>hit.get(k)!)])].slice(0,4)}]
  }).sort((a,b)=>b.score-a.score||(cost(a.s.tokens)??0)-(cost(b.s.tokens)??0))
  return {whole,list,floor:whole?1:Math.max(2,(list[0]?.score??0)*.5)}
 }

 function install(skills:Item[],agent?:Agent){
  const repos=new Map<string,string[]>()
  for(const s of skills)repos.set(s.repo,[...(repos.get(s.repo)??[]),s.name])
  return [...repos].map(([repo,names])=>`npx skills add ${repo} ${names.map(n=>'--skill '+n).join(' ')}${agent?' -a '+agent:''} -y`)
 }
 const total=(skills:Item[])=>({always:skills.reduce((n,s)=>n+(s.tokens.always??0),0),all:skills.reduce((n,s)=>n+(cost(s.tokens)??0),0)})
 const page=(s:Item)=>s.onSite?`${SITE}/skills/${s.id}`:`https://github.com/${s.repo}`
 const link=(skills:Item[])=>{const on=skills.filter(s=>s.onSite);return KIT_LINKS&&on.length?`${SITE}/kit?with=${on.map(s=>s.id).join(',')}`:null}

 function kit(ask:{task:string,agent?:Agent,installed?:string[],packages?:string[],max_tokens?:number,include?:string[],leave_out?:string[]}){
  const have=(ask.installed??[]).map(get).filter(s=>!!s),haveIds=new Set(have.map(s=>s.id)),out=new Set((ask.leave_out??[]).map(n=>get(n)?.id??n))
  const jobs=new Map(have.map(s=>[data.rules.skills[s.id]?.job,s] as const)),picked:{s:Item,why:string[],note:string|null}[]=[],left:{id:string,why:string}[]=[],unknown:string[]=[]
  const room=()=>picked.length<SIX,fits=(s:Item)=>ask.max_tokens==null||total([...picked.map(p=>p.s),s]).all<=ask.max_tokens
  const take=(s:Item,why:string[])=>{picked.push({s,why,note:standing(s).note});jobs.set(data.rules.skills[s.id]?.job,s)}
  for(const n of ask.include??[]){ // asked for by name: still held to the safety rule
   const s=get(n);if(!s){unknown.push(n);continue}
   if(picked.some(p=>p.s===s))continue
   const st=standing(s);if(!st.ok){left.push({id:s.id,why:st.note!});continue}
   if(!room()){left.push({id:s.id,why:'The kit is full.'});continue}
   take(s,['you asked for it'])
  }
  const {list,floor}=rank(ask.task,ask.packages)
  for(const {s,score,job,why} of list){
   if(score<floor||picked.some(p=>p.s===s)||out.has(s.id))continue
   if(haveIds.has(s.id)){left.push({id:s.id,why:'Already installed.'});continue}
   const st=standing(s);if(!st.ok){left.push({id:s.id,why:st.note!});continue}
   const same=jobs.get(job);if(same){left.push({id:s.id,why:`Does the same job as ${same.id}${haveIds.has(same.id)?', which is installed':''}.`});continue}
   if(!room()){left.push({id:s.id,why:'The kit is full.'});continue}
   if(!fits(s)){left.push({id:s.id,why:`Would go over ${say(ask.max_tokens!)} tokens.`});continue}
   take(s,why)
  }
  const skills=picked.map(p=>p.s)
  return {picked,left,unknown,have,total:total(skills),withInstalled:have.length?total([...have,...skills]):null,commands:install(skills,ask.agent),link:link(skills)}
 }

 function find(query:string,category?:string){
  const q=query.toLowerCase().split(/[^a-z0-9.+-]+/).filter(w=>w.length>1),scores=new Map(rank(query).list.map(r=>[r.s.id,r.score]))
  return data.skills.filter(s=>!category||s.category.toLowerCase()===category.toLowerCase()).map(s=>{
   const name=[s.id,s.name,...s.aliases].join(' ').toLowerCase(),rest=`${s.maker} ${s.category} ${s.intro} ${s.summary}`.toLowerCase()
   return {s,n:(scores.get(s.id)??0)+q.reduce((n,w)=>n+(name.includes(w)?4:rest.includes(w)?1:0),0)}
  }).filter(x=>x.n>=(q.length>2?2:1)).sort((a,b)=>b.n-a.n).slice(0,8).map(x=>x.s)
 }
 return {get,kit,find,standing,install,page,known:new Set(data.skills.map(s=>`${s.repo}/${s.name}`.toLowerCase())),categories:[...new Set(data.skills.map(s=>s.category))],asOf:data.asOf}
}
export type Engine = ReturnType<typeof engine>
