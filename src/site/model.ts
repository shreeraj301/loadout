// Everything the pages derive from the snapshot, as pure functions. Same rules as the old fixture.js:
// nothing about a skill is written here, order comes from data/listing.json.
import type {Snapshot,SiteSkill} from '../catalog'

export type Forms = Record<string,(u:number,t:number,v:number,h:Helpers)=>number[]>
export type Helpers = {knot:(z:number)=>number[],norm:(a:number[])=>number[],cross:(a:number[],b:number[])=>number[],minus:(a:number[],b:number[])=>number[]}

export const WORLDS = ['Blind Emboss','Porcelain','Herbarium','Equilibrium'] as const
export const BODY = ['plain','obj','botany','bal'] as const
export const SECTION = ['emboss','objects','garden','balance'] as const
// the colour a phone's browser gives its bar, to match the top of the page: [day, night] for each world, and the entrance
export const BAR = [['#f6f7f7','#151618'],['#e0e2e5','#1a1b1e'],['#cfd3d7','#131416'],['#ececec','#272729']] as const, BAR_ENTRANCE = '#0b0c0e'
export {OWN_NIGHT,SLOTS} from './prefs'
export const ROUTE_LABEL: Record<string,string> = {home:'Home',library:'Library',skill:'Skill',map:'Clash map',rules:'Rules',duel:'Duel',scan:'Stack scan',kit:'Kit',mcp:'MCP',guide:'Guide'}

export function model(snap:Snapshot){
 const rows = snap.skills
 const at = (id:string)=>rows.findIndex(r=>r.id===id)
 const names = rows.map(r=>r.id)
 const total = (r:SiteSkill)=>((r.tokens.always??0)+(r.tokens.fires??0))/1000
 const tokens = rows.map(total)
 const matchers = rows.map(r=>new RegExp(r.matcher,'i'))
 const weightOf = (j:number)=>Math.min(4,Math.max(.5,.7+.8*Math.log2(Math.max(1,tokens[j]*1000)/700)))
 const pic = (j:number,m:number)=>{const a=rows[j].art;return [a.seal,a.form,a.flower,a.weight][m]}
 const link = (j:number)=>j<0?undefined:'/skills/'+names[j]
 const command = (j:number)=>rows[j].install||'npx skills add '+rows[j].repo+' --skill '+rows[j].id
 const clashAt = rows.findIndex(r=>r.clash&&at(r.clash.with)>=0)
 const CLASH = clashAt<0?null:{pair:[clashAt,at(rows[clashAt].clash!.with)] as [number,number],word:rows[clashAt].clash!.word,label:rows[clashAt].clash!.label}
 const counts:Record<string,number> = {}
 for(const r of rows)counts[r.category]=(counts[r.category]||0)+1
 const FILTERS = ['All',...Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k])=>k),'Equipped']
 const auditSummary = (j:number)=>{
  const a=rows[j].audits.map(x=>x.status),count=(v:string,w:string)=>{const k=a.filter(x=>x===v).length;return k?k+' '+w+(k>1&&w!=='pass'?'s':''):''}
  return a.length?[count('Pass','pass'),count('Fail','fail'),count('Warning','warning')].filter(Boolean).join(', '):'Not listed'
 }
 const pad = (i:number)=>String(i+1).padStart(2,'0')
 // lightest to heaviest: how Equilibrium steps from one skill to the next
 const scaleOrder = rows.map((_,j)=>j).sort((a,b)=>tokens[a]-tokens[b]||a-b)
 const beside = (j:number,by:1|-1)=>scaleOrder[scaleOrder.indexOf(j)+by]??-1
 // what an empty place suggests: the first one you do not have yet
 const suggest = (kit:number[])=>rows.findIndex((_,j)=>!kit.includes(j))
 // most installed first: also the number each flower has in Herbarium
 const byInstalls = rows.map((_,j)=>j).sort((a,b)=>(rows[b].installCount??-1)-(rows[a].installCount??-1)||a-b)
 const home = snap.home.map(at).filter(j=>j>=0)
 const mobile = snap.mobile.map(s=>({...s,j:at(s.id)}))
 return {snap,rows,at,names,tokens,matchers,weightOf,pic,link,command,CLASH,FILTERS,auditSummary,pad,home,mobile,beside,suggest,byInstalls,
  // Finds skills for what someone typed, best first: name, then maker, category or alias, then a skill made for that task.
  find:(text:string)=>{
   const q=text.trim().toLowerCase(),words=q.split(/\s+/)
   if(!q)return []
   const has=(s:string)=>words.every(w=>s.toLowerCase().includes(w))
   const rank=(j:number)=>{const r=rows[j]
    return r.id.startsWith(q)?0:r.id.includes(q)?1:has([r.id,r.maker,r.repo,r.category,...r.aliases].join(' '))?2:q.length>2&&matchers[j].test(q)?3:q.length>2&&has(r.example+' '+r.intro)?4:9}
   return rows.map((_,j)=>({j,k:rank(j)})).filter(x=>x.k<9).sort((a,b)=>a.k-b.k||(rows[b.j].installCount??0)-(rows[a.j].installCount??0))
  },
  hits:(task:string)=>rows.map((_,j)=>matchers[j].test(task)?j:-1).filter(j=>j>=0),
  cost:(kit:number[])=>kit.reduce((v,j)=>v+tokens[j],0),
  loaded:(kit:number[])=>kit.reduce((v,j)=>v+(rows[j].tokens.always??0),0),
  heft:(kit:number[])=>kit.reduce((v,j)=>v+weightOf(j),0),
  whole:(kit:number[])=>kit.map(command).join(' && '),
 }
}
// How wide a skill's name sets in the Blind Emboss heading, in ems (Instrument Sans 540, tracked -.065em). The page uses
// it to keep every name on one line. Widths are hundredths of an em for a-z, 0-9 and the hyphen, read from the font.
const ADVANCE = [55,62,55,62,57,36,62,61,25,25,55,25,94,61,59,62,62,39,49,40,60,53,79,58,53,51,67,39,55,58,61,58,61,55,59,62,50]
// the same for Porcelain's heading: Newsreader 400, tracked -.055em
const SERIF = [46,55,44,56,46,34,50,56,28,25,54,27,83,57,53,56,54,39,38,34,54,53,74,51,52,43,57,57,57,57,57,57,57,57,57,57,35]
export const nameWidth = (id:string,serif=false)=>[...id.toLowerCase()].reduce((v,c)=>v+((serif?SERIF:ADVANCE)['abcdefghijklmnopqrstuvwxyz0123456789-'.indexOf(c)]??70)/100-(serif?.055:.065),0)
export type Model = ReturnType<typeof model>
export const perRow = (n:number)=>n<=5?Math.max(1,n):Math.ceil(n/2)
