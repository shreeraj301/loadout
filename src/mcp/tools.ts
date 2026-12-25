// The three tools: what they take, and the words they answer with. Plain text for now; a visual card is a later version.
import {AGENTS,cost,say,type Agent,type Engine,type Item} from './engine.ts'

// what the skills.sh helper answers, or null when it could not be reached
export type Lookup = {find(words:string):Promise<{id:string,name:string,source:string,installs:number|null}[]|null>, skill(id:string):Promise<Outside|'none'|null>}
type Outside = {id:string,installs:number|null,files:{path:string,letters:number}[]|null,audits:{provider:string,status:string}[]|null}

const list=(description:string,maxItems:number)=>({type:'array',items:{type:'string',maxLength:120},maxItems,description})
const agent={type:'string',enum:Object.keys(AGENTS),description:'The coding agent the skills are for. Leave out in a chat app, or if it is not in the list.'}
const reads=(title:string,openWorldHint:boolean)=>({title,readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint})
export const TOOLS=[
 {name:'build_kit',title:'Build a kit of skills',description:'Suggests a kit of up to six agent skills for a piece of work, from Loadout\'s hand-picked list: why each one is there, what the kit costs in tokens, what overlaps, the install command and a link to the kit. Use it when someone asks which skills to use for something they are building or fixing. It installs nothing: show the person the kit, and run the command only if they agree. To change a kit, call it again with include or leave_out.',
  inputSchema:{type:'object',properties:{
   task:{type:'string',minLength:3,maxLength:500,description:'What is being built or fixed, in one or two plain sentences. No code, file contents or private details.'},
   agent,installed:list('Names of skills already installed, so none is suggested twice and overlaps are noticed.',100),
   packages:list('Names of the packages the project uses, for example next, gsap or prisma. Names only.',300),
   max_tokens:{type:'integer',minimum:100,maximum:200000,description:'Upper limit for the whole kit, in tokens, if the person gave one.'},
   include:list('Skills that must be in the kit.',6),leave_out:list('Skills to keep out of the kit.',50)},required:['task'],additionalProperties:false},
  annotations:reads('Build a kit of skills',true)},
 {name:'check_skill',title:'Check one skill',description:'Facts about one agent skill before it is installed: maker, licence, installs, token cost, whether it ships scripts, runs shell commands or uses the network, and its security checks. Covers Loadout\'s list and everything on skills.sh.',
  inputSchema:{type:'object',properties:{skill:{type:'string',minLength:2,maxLength:200,description:'The name of the skill, such as tdd, or owner/repo/name as skills.sh writes it.'},agent},required:['skill'],additionalProperties:false},
  annotations:reads('Check one skill',true)},
 {name:'find_skills',title:'Find skills',description:'Searches agent skills by words. Loadout\'s hand-picked skills come first, then matches from skills.sh, marked as not checked by Loadout. For a set of skills for a task, build_kit is the better tool.',
  inputSchema:{type:'object',properties:{query:{type:'string',minLength:2,maxLength:200,description:'A few words: a topic, a tool or a maker.'},category:{type:'string',maxLength:40,description:'Only Loadout\'s skills in this category.'}},required:['query'],additionalProperties:false},
  annotations:reads('Find skills',true)},
]
export const INSTRUCTIONS='Loadout is a hand-picked list of agent skills with their real cost. build_kit suggests a set for a task, check_skill gives the facts about one, find_skills searches. Nothing is installed by these tools; commands are for the person to approve.'

// Arguments are checked against the same schema the client was shown.
export function wrong(tool:typeof TOOLS[number],args:unknown):string|null{
 if(typeof args!=='object'||!args||Array.isArray(args))return 'arguments must be an object'
 const props=tool.inputSchema.properties as Record<string,any>,a=args as Record<string,unknown>
 for(const k of tool.inputSchema.required)if(a[k]==null)return `${k} is missing`
 for(const [k,v] of Object.entries(a)){
  const p=props[k];if(!p)return `${k} is not an argument of ${tool.name}`
  if(v==null)continue
  if(p.type==='string'){if(typeof v!=='string')return `${k} must be text`;if(v.trim().length<(p.minLength??0)||v.length>(p.maxLength??1e9))return `${k} must be ${p.minLength??0} to ${p.maxLength} letters`;if(p.enum&&!p.enum.includes(v))return `${k} must be one of ${p.enum.join(', ')}`}
  if(p.type==='integer'&&(!Number.isInteger(v)||(v as number)<p.minimum||(v as number)>p.maximum))return `${k} must be a whole number from ${p.minimum} to ${p.maximum}`
  if(p.type==='array'&&(!Array.isArray(v)||v.length>p.maxItems||v.some(x=>typeof x!=='string'||x.length>p.items.maxLength)))return `${k} must be a list of up to ${p.maxItems} names`
 }
 return null
}

const tokens=(s:Item)=>{const c=cost(s.tokens);return c==null?'cost not measured':`about ${say(c)} tokens when used, ${say(s.tokens.always??0)} of them always loaded`}
const checks=(a:{provider:string,status:string}[]|null)=>a?.length?a.map(x=>`${x.provider}: ${({pass:'pass',fail:'FAIL'} as Record<string,string>)[x.status.toLowerCase()]??'warning'}`).join(', '):'none yet'
const outside='Not checked by Loadout. Names and numbers come from skills.sh.'

export function tools(e:Engine,lookup:Lookup){
 const run={
  async build_kit(a:any){
   const k=e.kit(a),out:string[]=[]
   if(k.picked.length){
    out.push(`Kit: ${k.picked.length} skill${k.picked.length===1?'':'s'}, about ${say(k.total.all)} tokens if all are used at once, ${say(k.total.always)} always loaded.`,'')
    k.picked.forEach(({s,why,note},i)=>out.push(`${i+1}. ${s.id} by ${s.maker} (${say(cost(s.tokens)??0)} tokens)`,`   ${s.intro}`,`   Matches: ${why.join(', ')}. ${e.page(s)}`,...(note?[`   Note: ${note}`]:[])))
    out.push('',`Install${a.agent?` for ${AGENTS[a.agent as Agent]}`:''}, after the person agrees:`,...k.commands)
    if(!a.agent)out.push('Run it in a terminal inside the project. A chat app cannot install skills this way.')
    if(k.link){const off=k.picked.filter(p=>!p.s.onSite).length;out.push('',`See this kit on Loadout: ${k.link}${off?` (${off} of them ${off===1?'has':'have'} no page there yet)`:''}`)}
    if(k.withInstalled)out.push('',`With the ${k.have.length} already installed that Loadout knows: about ${say(k.withInstalled.all)} tokens, ${say(k.withInstalled.always)} always loaded.`)
   }else out.push('None of Loadout\'s hand-picked skills fits this.')
   const left=k.left.slice(0,6);if(left.length)out.push('','Left out:',...left.map(l=>`- ${l.id}: ${l.why}`))
   if(k.unknown.length)out.push('',`Not on Loadout: ${k.unknown.join(', ')}. check_skill can look on skills.sh.`)
   if(!k.picked.length){const more=await lookup.find(a.task.slice(0,120));if(more?.length)out.push('',`On skills.sh. ${outside} Use check_skill before suggesting one:`,...more.slice(0,4).map(m=>`- ${m.id}${m.installs==null?'':` (${say(m.installs)} installs)`}`))}
   return {text:out.join('\n'),skills:k.picked.map(p=>p.s.id)}
  },
  async check_skill(a:any){
   const s=e.get(a.skill)
   if(s){const st=e.standing(s),flag=s.audits.some(x=>x.status==='Fail')
    return {text:[`${s.id} by ${s.maker}. ${s.onSite?'On':'Known to'} Loadout, ${s.category}.`,s.intro,'',
     `Cost: ${tokens(s)}`,`Licence: ${s.licence??'none found'}`,`Installs: ${s.installs??'not listed on skills.sh'}`,`Ships: ${s.ships}`,`Shell: ${s.shell}`,`Network: ${s.network}`,`Security checks: ${checks(s.audits)}`,...(flag?[st.note!]:[]),
     '',`Install, after the person agrees: ${e.install([s],a.agent)[0]}`,e.page(s)].join('\n'),skills:[s.id]}}
   let id=a.skill.trim().replace(/^https?:\/\/(www\.)?skills\.sh\//,'')
   if(!/^[\w.-]+(\/[\w.-]+){1,2}$/.test(id)){ // only a name: take the most installed skill that is called exactly that
    const near=await lookup.find(id);if(!near)return {text:`${id} is not on Loadout, and skills.sh could not be reached just now.`,skills:[]}
    const same=near.filter(n=>n.id.split('/').at(-1)!.toLowerCase()===id.toLowerCase()).sort((x,y)=>(y.installs??0)-(x.installs??0))
    if(!same.length)return {text:[`No skill is called ${id}.`,...(near.length?['Close on skills.sh:',...near.slice(0,5).map(n=>`- ${n.id}`)]:[])].join('\n'),skills:[]}
    id=same[0].id
   }
   const o=await lookup.skill(id)
   if(!o)return {text:`${id} is not on Loadout, and skills.sh could not be reached just now.`,skills:[]}
   if(o==='none')return {text:`Neither Loadout nor skills.sh has ${id}.`,skills:[]}
   const parts=id.split('/'),name=parts.pop()!,main=o.files?.find(f=>f.path==='SKILL.md'),scripts=o.files?.filter(f=>/\.(sh|bash|py|m?js|cjs|ts|rb|ps1|go)$/i.test(f.path)).length
   const failed=o.audits?.some(x=>x.status.toLowerCase()==='fail')
   return {text:[`${id}. ${outside}`,'',`Cost: ${main?`roughly ${say(Math.round(main.letters/LETTERS))} tokens when used, judged by its length`:'not known'}`,`Installs: ${o.installs==null?'not known':say(o.installs)}`,`Ships: ${o.files?`${o.files.length} file${o.files.length===1?'':'s'}, ${scripts} script${scripts===1?'':'s'}`:'not known'}`,`Security checks: ${checks(o.audits)}`,
    ...(failed?['It fails a check. Read the report on its skills.sh page before installing it.']:[]),'',`Install, after the person agrees: npx skills add ${parts.join('/')} --skill ${name}${a.agent?' -a '+a.agent:''} -y`,`https://www.skills.sh/${id}`].join('\n'),skills:[]}
  },
  async find_skills(a:any){
   const mine=e.find(a.query,a.category),more=a.category?[]:await lookup.find(a.query)
   const out=mine.length?['On Loadout, picked by hand:',...mine.map(s=>`- ${s.id} by ${s.maker}: ${s.intro} About ${say(cost(s.tokens)??0)} tokens.${e.standing(s).ok?'':' Fails a security check.'} ${e.page(s)}`)]:['Nothing on Loadout matches.'+(a.category&&!e.categories.some(c=>c.toLowerCase()===a.category.toLowerCase())?` The categories are ${e.categories.join(', ')}.`:'')]
   const rest=(more??[]).filter(m=>!e.known.has(m.id.toLowerCase())).slice(0,8)
   if(rest.length)out.push('',`On skills.sh. ${outside}`,...rest.map(m=>`- ${m.id}${m.installs==null?'':` (${say(m.installs)} installs)`}`))
   if(!more)out.push('','skills.sh could not be reached just now, so this is Loadout\'s list only.')
   return {text:out.join('\n'),skills:mine.map(s=>s.id)}
  },
 }
 return {run:(name:string,args:any)=>(run as Record<string,(a:any)=>Promise<{text:string,skills:string[]}>>)[name](args)}
}
export const LETTERS=4.4 // letters to a token, the middle value across Loadout's measured skills (tests/mcp.test.mjs checks it)
