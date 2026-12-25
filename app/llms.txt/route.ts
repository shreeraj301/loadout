// A plain-text copy of the Library for agents: what each skill does, what it costs and how to install it.
import snapshot from '../../src/site/snapshot.generated.json'
import {HOME,SITE,costOf} from '../../src/site/share'
export const dynamic='force-static'
export function GET(){
 const cats=[...new Set(snapshot.skills.map(s=>s.category))]
 const text=`# Loadout

> ${HOME}

Picked by Shreeraj Narwade (https://shreerajnarwade.com). Installs come from skills.sh, read ${snapshot.asOf?.slice(0,10)}. Token costs are estimates of what a skill adds when used. Each skill belongs to its maker.

- [Library](${SITE}/library): every skill, by installs
- [MCP](${SITE}/mcp): a remote MCP server at the same address, no key. It suggests a kit for a task. [How it works](${SITE}/mcp/guide)
- [Source](https://github.com/shreeraj301/loadout)

`+cats.map(c=>`## ${c}\n\n`+snapshot.skills.filter(s=>s.category===c).map(s=>`- [${s.id}](${SITE}/skills/${s.id}) by ${s.maker}: ${s.summary} ${costOf(s.tokens)||'Cost not measured'}. \`${s.install}\``).join('\n')).join('\n\n')+'\n'
 return new Response(text,{headers:{'content-type':'text/plain; charset=utf-8'}})
}
