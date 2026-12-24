import type {MetadataRoute} from 'next'
export const dynamic='force-static'
import snapshot from '../src/site/snapshot.generated.json'
// Home, the Library and every skill. The kit is each visitor's own, so it stays out.
export default function sitemap():MetadataRoute.Sitemap{
 const at='https://loadout.shreerajnarwade.com',lastModified=snapshot.asOf
 return ['','/library',...snapshot.skills.map(s=>'/skills/'+s.id)].map(p=>({url:at+p,lastModified}))
}
