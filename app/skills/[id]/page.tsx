import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import snapshot from '../../../src/site/snapshot.generated.json'
import type {Snapshot} from '../../../src/catalog'
const loadSnapshot=()=>snapshot as unknown as Snapshot
import {facts,share,skillFacts} from '../../../src/site/share'
import {Skill} from '../../../src/site/pages/Skill'

export function generateStaticParams(){return loadSnapshot().skills.map(s=>({id:s.id}))}
export const dynamicParams=false // any other address is the 404 page
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params,s=loadSnapshot().skills.find(x=>x.id===id)
 if(!s)return {}
 return {title:s.id,...share({title:s.id+' by '+s.maker,description:s.summary,path:'/skills/'+s.id,image:'/og/skills/'+s.id+'.jpg',alt:s.id+' by '+s.maker+', in all four worlds of Loadout'})}
}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params,snap=loadSnapshot()
 const s=snap.skills.find(s=>s.id===id)
 if(!s)notFound()
 return <><Skill/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:facts(skillFacts(s))}}/></>
}
