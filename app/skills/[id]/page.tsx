import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import snapshot from '../../../src/site/snapshot.generated.json'
import type {Snapshot} from '../../../src/catalog'
const loadSnapshot=()=>snapshot as unknown as Snapshot
import {Skill} from '../../../src/site/pages/Skill'

export function generateStaticParams(){return loadSnapshot().skills.map(s=>({id:s.id}))}
export const dynamicParams=false // any other address is the 404 page
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params,s=loadSnapshot().skills.find(x=>x.id===id)
 if(!s)return {}
 const image={url:'/og/skills/'+s.id+'.png',width:1200,height:630,alt:s.id+' by '+s.maker}
 return {title:s.id,description:s.summary,alternates:{canonical:'/skills/'+s.id},openGraph:{title:s.id,description:s.summary,images:[image]},twitter:{images:[image]}}
}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params,snap=loadSnapshot()
 if(!snap.skills.some(s=>s.id===id))notFound()
 return <Skill/>
}
