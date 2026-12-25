import type {MetadataRoute} from 'next'
export const dynamic='force-static'
import snapshot from '../src/site/snapshot.generated.json'
const at='https://loadout.shreerajnarwade.com',WORDS='2026-12-25' // when the skill pages themselves were last rewritten
// Home, the Library and every skill. The kit is each visitor's own, so it stays out. A date means the page really
// changed: the Library with each day's numbers, a skill when its maker last changed it, or when its page was rewritten.
export default function sitemap():MetadataRoute.Sitemap{
 const day=(d:string)=>new Date(d+' UTC').toISOString().slice(0,10)
 return [{url:at+'/',lastModified:WORDS},{url:at+'/library',lastModified:snapshot.asOf},{url:at+'/mcp',lastModified:WORDS},{url:at+'/mcp/guide',lastModified:WORDS},
  ...snapshot.skills.map(s=>({url:at+'/skills/'+s.id,lastModified:[WORDS,...s.history.slice(0,1).map(h=>day(h[0]))].sort().at(-1)}))]
}
