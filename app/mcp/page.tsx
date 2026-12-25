import {MCP,TITLE,share} from '../../src/site/share'
import {Mcp} from '../../src/site/pages/Mcp'
export const metadata={title:TITLE.mcp,...share({title:TITLE.mcp,description:MCP,path:'/mcp'})}
export default function Page(){return <Mcp/>}
