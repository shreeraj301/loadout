// The Model Context Protocol over HTTP, by hand, because the official kit takes longer to run than Cloudflare's free
// plan allows. One address speaks both generations: 2026-07-28 (every request stands alone and repeats its facts in
// headers) and the ones before it (a handshake first). Nothing is remembered between requests in either.
import {INSTRUCTIONS,TOOLS,wrong} from './tools.ts'
export const NOW='2026-07-28',BEFORE=['2025-11-25','2025-06-18','2025-03-26'],ME={name:'loadout',title:'Loadout',version:'1.0.0',websiteUrl:'https://loadout.shreerajnarwade.com'}
const META='io.modelcontextprotocol/',MOST=64*1024,HOUR=3600000
type Id = string|number|null
export type Runner = {run(name:string,args:unknown):Promise<{text:string,skills:string[]}>}

const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST, GET, OPTIONS','access-control-allow-headers':'content-type, accept, authorization, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id','access-control-max-age':'86400'}
const send=(body:unknown,status=200,more:Record<string,string>={})=>new Response(body==null?null:JSON.stringify(body),{status,headers:{...(body==null?{}:{'content-type':'application/json'}),'cache-control':'no-store',...cors,...more}})
const fail=(id:Id|undefined,code:number,message:string,status=200,data?:unknown)=>send({jsonrpc:'2.0',...(id===undefined?{}:{id}),error:{code,message,...(data?{data}:{})}},status)
// names outside plain ASCII travel as =?base64?...?=
const plain=(v:string)=>{const m=/^=\?base64\?(.*)\?=$/.exec(v);if(!m)return v;try{return new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)))}catch{return null}}
// Only a browser sends Origin. Everything here is public and read-only, so any real web page may ask; anything else may not.
const origin=(o:string|null)=>{if(o==null)return true;try{const u=new URL(o);return u.protocol==='https:'||(u.protocol==='http:'&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))}catch{return false}}

export async function answer(req:Request,tools:Runner,seen:(tool:string,skills:string[],ok:boolean)=>void=()=>{}):Promise<Response>{
 if(!origin(req.headers.get('origin')))return fail(undefined,-32600,'This origin is not allowed.',403)
 if(req.method==='OPTIONS')return send(null,204)
 if(req.method!=='POST')return fail(undefined,-32600,'Send MCP requests with POST.',405,undefined)
 if(!/\bjson\b/i.test(req.headers.get('content-type')??''))return fail(undefined,-32600,'Send application/json.',415)
 if(Number(req.headers.get('content-length')??0)>MOST)return fail(undefined,-32600,'That request is too large.',413)
 const raw=await req.text();if(raw.length>MOST)return fail(undefined,-32600,'That request is too large.',413)
 let m:any;try{m=JSON.parse(raw)}catch{return fail(null,-32700,'That is not JSON.',400)}
 if(!m||typeof m!=='object'||Array.isArray(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return fail(null,-32600,'Send one JSON-RPC request at a time.',400)
 if(m.id===undefined)return send(null,202) // a notification: nothing here needs one
 if(typeof m.id!=='string'&&typeof m.id!=='number')return fail(null,-32600,'id must be text or a number.',400)
 const id=m.id as Id,p=m.params&&typeof m.params==='object'?m.params:{},said=req.headers.get('mcp-protocol-version'),meant=p._meta?.[META+'protocolVersion']

 // the new generation names its version in the request itself; an old client never does
 const modern=meant!==undefined||said===NOW||m.method==='server/discover'
 if(modern){
  if(typeof meant!=='string'||said!==meant)return fail(id,-32020,`Header mismatch: MCP-Protocol-Version is '${said??'missing'}' and the request says '${meant??'nothing'}'`,400)
  if(meant!==NOW)return fail(id,-32022,'Unsupported protocol version',400,{supported:[NOW],requested:meant})
  if(req.headers.get('mcp-method')!==m.method)return fail(id,-32020,`Header mismatch: Mcp-Method is '${req.headers.get('mcp-method')??'missing'}' and the request says '${m.method}'`,400)
  if(m.method==='tools/call'){const n=req.headers.get('mcp-name');if(n==null||plain(n)!==p.name)return fail(id,-32020,`Header mismatch: Mcp-Name is '${n??'missing'}' and the request says '${p.name}'`,400)}
 }else if(said&&!BEFORE.includes(said)&&m.method!=='initialize')return fail(id,-32600,`Protocol version ${said} is not supported. This server speaks ${[NOW,...BEFORE].join(', ')}.`,400)

 const ok=(result:object,keep=false)=>send({jsonrpc:'2.0',id,result:modern?{resultType:'complete',...result,_meta:{[META+'serverInfo']:ME},...(keep?{ttlMs:HOUR,cacheScope:'public'}:{})}:result})
 switch(m.method){
  case 'server/discover':return ok({supportedVersions:[NOW],capabilities:{tools:{}},instructions:INSTRUCTIONS},true)
  case 'initialize':if(modern)break;return ok({protocolVersion:BEFORE.includes(p.protocolVersion)?p.protocolVersion:BEFORE[0],capabilities:{tools:{}},serverInfo:ME,instructions:INSTRUCTIONS})
  case 'ping':if(modern)break;return ok({})
  case 'tools/list':return ok({tools:TOOLS},true)
  case 'tools/call':{
   const tool=TOOLS.find(t=>t.name===p.name);if(!tool)return fail(id,-32602,`Unknown tool: ${String(p.name).slice(0,80)}`,modern?400:200)
   const args=p.arguments??{},bad=wrong(tool,args)
   if(bad){seen(tool.name,[],false);return ok({content:[{type:'text',text:`Could not run ${tool.name}: ${bad}.`}],isError:true})}
   try{const r=await tools.run(tool.name,args);seen(tool.name,r.skills,true);return ok({content:[{type:'text',text:r.text}],isError:false})}
   catch{seen(tool.name,[],false);return ok({content:[{type:'text',text:'Something went wrong on Loadout\'s side. Please try again.'}],isError:true})}
  }
 }
 return fail(id,-32601,`Method not found: ${m.method.slice(0,80)}`,modern?404:200)
}
