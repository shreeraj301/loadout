// Phase 0. The fixture is trusted local content. The eventual server adapter
// must validate and encode external text before supplying the renderer.
export interface ReviewSkill {
 id:string
 alias:string
 maker:string
 summary:string
 repo:string
 installs:string|null
 stars:string|null
 first:string|null
 source:string
 category:string
 intro:string
 example:string
 ships:string
 shell:string
 network:string
 audits:string[]
 history:[string,string,string][]
 revision:string
 rules:string[]
 tokens:{status:'estimate',total:number,baseline:number}
 matcher:string
}
export interface ReviewCatalog {version:1,scope:'review',skills:ReviewSkill[]}
export function orderRecords(raw:ReviewCatalog,keys:readonly string[]){
 if(raw.scope!=='review'||raw.version!==1||!Array.isArray(raw.skills))throw new Error('Unknown catalogue version')
 const byId=new Map(raw.skills.map(x=>[x.id,x]))
 if(byId.size!==raw.skills.length||byId.size!==keys.length)throw new Error('Unexpected catalogue coverage')
 return keys.map(key=>{
  const row=byId.get(key)
  if(!row)throw new Error('Missing '+key)
  if(!row.tokens||row.tokens.status!=='estimate'||!Number.isFinite(row.tokens.total)||row.tokens.total<row.tokens.baseline)throw new Error('Check token estimate')
  if(!row.source.startsWith('https://')||!row.history.every(x=>x[2].startsWith('https://')))throw new Error('Missing source for '+key)
  return row
 })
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
