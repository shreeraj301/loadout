import {GUIDE,TITLE,share} from '../../../src/site/share'
import {Guide} from '../../../src/site/pages/Guide'
export const metadata={title:TITLE.guide,...share({title:TITLE.guide,description:GUIDE,path:'/mcp/guide'})}
export default function Page(){return <Guide/>}
