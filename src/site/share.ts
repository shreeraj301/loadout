// What a page says about itself to chat apps, search engines and agents.
import type {Metadata} from 'next'
export const SITE='https://loadout.shreerajnarwade.com'
const OWNER={'@type':'Person',name:'Shreeraj Narwade',url:'https://shreerajnarwade.com'}

// Next replaces the whole openGraph block on each page, so every page passes through here to keep the shared parts
export function share({title,description,path,image='/og/default.jpg',alt='Loadout. Skills worth equipping.'}:{title:string,description:string,path:string,image?:string,alt?:string}):Metadata{
 const images=[{url:image,width:1200,height:630,alt}]
 return {description,alternates:{canonical:path},openGraph:{type:'website',siteName:'Loadout',title,description,url:path,images},twitter:{card:'summary_large_image',title,description,images}}
}
export const siteFacts={'@context':'https://schema.org','@type':'WebSite',name:'Loadout',url:SITE,description:'Skills worth equipping.',author:OWNER}
export const skillFacts=(s:{id:string,summary:string,maker:string,repo:string,category:string,licence:{name:string,url:string|null}|null})=>({'@context':'https://schema.org','@type':'SoftwareSourceCode',name:s.id,description:s.summary,url:SITE+'/skills/'+s.id,codeRepository:'https://github.com/'+s.repo,creditText:s.maker,keywords:s.category,...(s.licence?{license:s.licence.url??s.licence.name}:{}),isPartOf:{'@type':'WebSite',name:'Loadout',url:SITE}})
export const facts=(o:object)=>JSON.stringify(o).replace(/</g,'\\u003c')
