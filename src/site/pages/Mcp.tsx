'use client'
// The MCP page: say what you are building and watch the kit it would suggest arrive, in each world's own way. This is the
// MCP's own engine (src/mcp/engine.ts) running in the visitor's browser, so nothing typed here leaves the page.
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Num,Pic,Seal} from '../ui'
import {Connect} from '../Mcp'
import {KitMobile} from '../worlds/Balance'
import {useSpiral} from '../worlds/spiral/bridge'
import type {Data,Engine} from '../../mcp/engine'

const TRY=['a landing page','a dashboard','a launch video','a new feature']
const FIRST='build a landing page'
const FULL:Record<string,string>={'a landing page':FIRST,'a dashboard':'build a dashboard','a launch video':'make a launch video','a new feature':'plan and build a new feature'}

// the engine and its data come after the page, so the page itself stays light
let ready:Promise<Engine>|null=null
const load=()=>ready??=Promise.all([import('../../mcp/engine'),import('../../mcp/data.generated.json')]).then(([e,d])=>e.engine(d.default as unknown as Data))

export function Mcp(){
 const s=useSite(),{mode,m,setTrial,shown,visit,use,skill}=s,spiral=useSpiral()
 const [text,setText]=useState(FIRST),[state,setState]=useState<{more:string[],none:boolean}>({more:[],none:false}),wait=useRef<number|undefined>(undefined)
 const ask=(q:string)=>load().then(e=>{
  const ids=q.trim().length<3?null:e.kit({task:q.slice(0,500)}).picked.map(p=>p.s)
  if(!ids){setTrial([]);setState({more:[],none:false});return}
  setTrial(ids.filter(x=>x.onSite).map(x=>m.at(x.id)));setState({more:ids.filter(x=>!x.onSite).map(x=>x.id),none:!ids.length})
 }).catch(()=>{})
 useEffect(()=>{ask(FIRST);return ()=>{clearTimeout(wait.current);setTrial([])}},[])
 const type=(q:string,now=false)=>{setText(q);clearTimeout(wait.current);wait.current=window.setTimeout(()=>ask(q),now?0:320)}

 const head=<h1>Give your agent Loadout</h1>
 const box=<div className="tryBox tone"><label htmlFor="building">What are you building?</label>
  <input id="building" value={text} maxLength={500} spellCheck={false} autoComplete="off" onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')type(text,true)}}/>
  <div className="tries" role="group" aria-label="Examples">{TRY.map(t=><button type="button" key={t} aria-pressed={text===FULL[t]} onClick={()=>type(FULL[t],true)}>{t}</button>)}</div>
  <p className="trySay" role="status">{state.none?'None of the hand-picked skills fits this.':state.more.length?`Also ${state.more.join(', ')}, not on the site yet.`:''}</p></div>
 const total=<div className="weighs"><strong><Num v={m.cost(shown)} k/></strong><small>tokens if all fire · est.</small></div>
 const take=<Btn className="xbtn solid tryUse" disabled={!shown.length} onClick={()=>use(shown)}>Use this kit</Btn>
 const guide=<Btn href="/mcp/guide" className="tryGuide" onClick={()=>visit('guide')}>How it works<Glyph name="arrow" size={16}/></Btn>
 const link:ReactNode=<div className="tryConnect"><div className="tryTop"><h2>Connect it</h2>{guide}</div><Connect/></div>

 if((mode===1||mode===2)&&!spiral.failed)return <div className="wrap turnKit tryKit">{head}{box}<div className="kitFoot"><div className="tryTotal tone">{total}{take}</div>{link}</div></div>
 if(mode===3)return <div className="wrap kitHang tryHang"><KitMobile/><div className="tryFoot"><div>{head}{box}</div><div className="tryTotal">{total}{take}</div>{link}</div></div>
 return <div className="wrap tryPress"><div className="trySide">{head}{box}{link}</div>
  <div className="tryArt"><div className="tryGrid">{Array.from({length:6},(_,i)=>{const j=shown[i]
    return <div className="tryCell" key={j??'free'+i}>{j===undefined?<span className="spare"><Seal j={-1} size={36}/></span>:<Btn label={'Open '+m.names[j]} href={m.link(j)} onClick={()=>skill(j)}><Pic j={j}/><strong>{m.names[j]}</strong><small><Num v={m.tokens[j]} k/> tokens</small></Btn>}</div>})}</div>
   <div className="tryTotal">{total}{take}</div></div></div>
}
