// The MCP's one data file, made from the same snapshot as the site: every listed skill, then Shreeraj's own that have
// no page yet. A skill without rules in data/kits.json can be found and checked, but is never put in a kit.
import type {Snapshot} from '../catalog.ts'
import type {Data,Item} from './engine.ts'
type Mine = {skills:{id:string,maker:string,category:string,intro:string,summary:string,repo:string,install:string,licence:string|null,ships:string,shell:string,network:string,tokens:{always:number,fires:number}}[]}
type Findings = Record<string,{audits:{provider:string,findings?:string[]}[]}|undefined>
const nameOf=(install:string)=>/--skill (\S+)/.exec(install)![1]
export function mcpData(snap:Snapshot,mine:Mine,rules:Data['rules'],stats:Findings,asOf:string|null):Data{
 const listed:Item[]=snap.skills.map(s=>({id:s.id,aliases:s.aliases,maker:s.maker,category:s.category,intro:s.intro,summary:s.summary,repo:s.repo,name:s.install?nameOf(s.install):s.id,
  licence:s.licence?.name??null,installs:s.installs,ships:s.ships,shell:s.shell,network:s.network,tokens:{always:s.tokens.always,fires:s.tokens.fires},
  audits:s.audits.map(a=>{const f=stats[s.id]?.audits.find(x=>x.provider===a.provider)?.findings;return {provider:a.provider,status:a.status,...(f?.length?{findings:f}:{})}}),onSite:true}))
 const own:Item[]=mine.skills.filter(m=>!listed.some(s=>s.id===m.id)).map(({install,...m})=>({...m,aliases:[],name:nameOf(install),installs:null,audits:[],onSite:false}))
 return {asOf,skills:[...listed,...own],rules}
}
