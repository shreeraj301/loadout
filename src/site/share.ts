// What a page says about itself to chat apps, search engines and agents.
import type {Metadata} from 'next'
export const SITE='https://loadout.shreerajnarwade.com'
// the same record his portfolio gives of himself, so both sites are known to be one person's
const OWNER={'@type':'Person','@id':'https://shreerajnarwade.com/#person',name:'Shreeraj Narwade',url:'https://shreerajnarwade.com/'}

// Next replaces the whole openGraph block on each page, so every page passes through here to keep the shared parts
export function share({title,description,path,image='/og/default.jpg',alt='Loadout. Skills worth equipping.'}:{title:string,description:string,path:string,image?:string,alt?:string}):Metadata{
 const images=[{url:image,width:1200,height:630,alt}]
 return {description,alternates:{canonical:path},openGraph:{type:'website',siteName:'Loadout',title,description,url:path,images},twitter:{card:'summary_large_image',title,description,images}}
}
// The words a search result shows. Shell.tsx uses the same titles when moving between pages.
export const TITLE={home:'Loadout: hand-picked skills for AI agents',library:'Library of agent skills, by installs and token cost',mcp:'Loadout MCP: your agent picks its own skills',guide:'How the Loadout MCP works: setup, privacy and terms'}
export const HOME='A hand-picked library of skills for AI coding agents. Equip up to six, see what they cost in tokens, and copy one install command.'
export const LIBRARY='Every skill in Loadout with its maker, installs, GitHub stars and token cost. Search by name or task, then add the ones you want to your kit.'
export const MCP='Connect Claude Code, Codex, Cursor or Claude to Loadout. Say what you are building and get up to six skills, their token cost and the install commands.'
export const GUIDE='How to set up the Loadout MCP, what to ask it, how it chooses a kit, and what happens to what your agent sends.'
type Tokens={always:number|null,fires:number|null}
// the number the site shows: what is always loaded plus what loads when the skill runs
export const costOf=({always,fires}:Tokens)=>{const n=(always??0)+(fires??0);return fires==null?'':n<100?n+' tokens':(n/1000).toFixed(1)+'k tokens'}
type Named={id:string,maker:string}
export const skillTitle=(s:Named)=>s.id+', agent skill by '+s.maker
export function skillWords(s:Named&{intro:string,tokens:Tokens}){
 const n=costOf(s.tokens),cost=n&&`Costs about ${n} when used. `
 return s.intro+' '+cost+'Installs, licence, security checks and the install command.'
}

export const siteFacts={'@context':'https://schema.org','@type':'WebSite','@id':SITE+'/#website',name:'Loadout',url:SITE+'/',description:HOME,inLanguage:'en',author:OWNER,publisher:{'@id':OWNER['@id']},sameAs:['https://github.com/shreeraj301/loadout']}
export const libraryFacts=(ids:string[])=>({'@context':'https://schema.org','@type':'CollectionPage',name:TITLE.library,url:SITE+'/library',description:LIBRARY,isPartOf:{'@id':SITE+'/#website'},mainEntity:{'@type':'ItemList',numberOfItems:ids.length,itemListElement:ids.map((id,i)=>({'@type':'ListItem',position:i+1,name:id,url:SITE+'/skills/'+id}))}})
export const skillFacts=(s:Named&{summary:string,repo:string,category:string,licence:{name:string,url:string|null}|null})=>({'@context':'https://schema.org','@graph':[
 {'@type':'SoftwareSourceCode',name:s.id,description:s.summary,url:SITE+'/skills/'+s.id,codeRepository:'https://github.com/'+s.repo,creditText:s.maker,keywords:s.category,...(s.licence?{license:s.licence.url??s.licence.name}:{}),isPartOf:{'@id':SITE+'/#website'}},
 {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Library',item:SITE+'/library'},{'@type':'ListItem',position:2,name:s.id,item:SITE+'/skills/'+s.id}]}]})
export const facts=(o:object)=>JSON.stringify(o).replace(/</g,'\\u003c')
