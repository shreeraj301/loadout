// Cloudflare runs this for one address, /mcp. Everything else on the site is plain files and never reaches it.
import data from './data.generated.json'
import {engine,type Data} from './engine.ts'
import {answer} from './server.ts'
import {tools,type Lookup} from './tools.ts'

type Env = {ASSETS:{fetch(r:Request):Promise<Response>}, LOOKUP_URL?:string, LOOKUP_KEY?:string,
 LIMIT?:{limit(o:{key:string}):Promise<{success:boolean}>}, COUNTS?:{writeDataPoint(p:{blobs:string[],doubles:number[],indexes:string[]}):void}}
type Later = {waitUntil(p:Promise<unknown>):void}

// skills.sh, through the helper on Vercel. Answers are kept for an hour, so the same question is asked once. A missing
// key, an error or a slow answer all mean the same thing: null, and the tools say skills.sh could not be reached.
function lookup(env:Env,later:Later):Lookup{
 const ask=async(q:string,ok404=false):Promise<any>=>{
  if(!env.LOOKUP_URL||!env.LOOKUP_KEY)return null
  const url=`${env.LOOKUP_URL}?${q}`,kept=new Request(url),store=(caches as unknown as {default:Cache}).default
  try{
   const had=await store.match(kept);if(had)return await had.json()
   const r=await fetch(url,{headers:{authorization:'Bearer '+env.LOOKUP_KEY},signal:AbortSignal.timeout(6000)})
   if(ok404&&r.status===404)return 'none'
   if(!r.ok)return null
   const text=await r.text();later.waitUntil(store.put(kept,new Response(text,{headers:{'cache-control':'public, max-age=3600','content-type':'application/json'}})))
   return JSON.parse(text)
  }catch{return null}
 }
 return {find:async w=>(await ask('find='+encodeURIComponent(w)))?.skills??null,skill:id=>ask('skill='+encodeURIComponent(id),true)}
}

// Made once, when Cloudflare starts it, and tried once so the first visitor doesn't wait for the patterns to be prepared.
const known=engine(data as unknown as Data)
known.kit({task:'build a landing page'})

export default {
 async fetch(req:Request,env:Env,later:Later):Promise<Response>{
  // a person who opens the address, or an app that previews it, gets the page about it; an MCP client asks for a stream
  if((req.method==='GET'||req.method==='HEAD')&&!/event-stream/.test(req.headers.get('accept')??''))return env.ASSETS.fetch(req)
  if(req.method==='POST'&&env.LIMIT){
   const {success}=await env.LIMIT.limit({key:req.headers.get('cf-connecting-ip')??'nobody'})
   if(!success)return new Response(JSON.stringify({jsonrpc:'2.0',error:{code:-32000,message:'Too many requests. Please wait a minute.'}}),{status:429,headers:{'content-type':'application/json','retry-after':'60','access-control-allow-origin':'*'}})
  }
  // how often each tool and skill is used, and nothing about who asked or what they wrote
  const count=(tool:string,skills:string[],ok:boolean)=>{try{env.COUNTS?.writeDataPoint({blobs:[tool,ok?'ok':'error',skills.join(',')],doubles:[1],indexes:[tool]})}catch{}}
  return answer(req,tools(known,lookup(env,later)),count)
 },
}
