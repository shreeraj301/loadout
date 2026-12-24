import snapshot from '../../src/site/snapshot.generated.json'
import {LIBRARY,TITLE,facts,libraryFacts,share} from '../../src/site/share'
import {Library} from '../../src/site/pages/Library'
export const metadata={title:TITLE.library,...share({title:TITLE.library,description:LIBRARY,path:'/library'})}
export default function Page(){return <><Library/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:facts(libraryFacts(snapshot.skills.map(s=>s.id)))}}/></>}
