'use client'
// Your kit, in each world's layout.
import type {ReactNode} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Icon,Pic,Num,Equip,Seal} from '../ui'
import {Command} from './Skill'
import {ROUTE_LABEL} from '../model'
import {KitMobile} from '../worlds/Balance'
import {useSpiral} from '../worlds/spiral/bridge'

function Go({to,label=ROUTE_LABEL[to],cl='',children}:{to:string,label?:string,cl?:string,children?:ReactNode}){
 const {visit}=useSite()
 return <Btn label={label} onClick={()=>visit(to)} className={cl}>{label}{children}</Btn>
}
export function SkillRow({j,meta}:{j:number,meta?:ReactNode}){
 const {m,skill}=useSite()
 return <div className="xline"><Btn label={'Open '+m.names[j]} onClick={()=>skill(j)}><Pic j={j}/><span>{m.names[j]}<small>{meta??m.rows[j].maker}</small></span></Btn><Equip j={j}/></div>
}
function Budget(){
 const {m,kit}=useSite(),all=m.cost(kit)||1
 return <><div className="pair totals"><div><Num v={m.cost(kit)} k/><small> tokens if all fire</small></div><small><Num v={kit.length}/> / 6 slots</small></div>
  <div className="budget">{kit.map(j=><span key={j} style={{width:100*m.tokens[j]/all+'%'}} />)}</div>
  <small className="loadedNote"><Num v={m.loaded(kit)}/> tokens always loaded · estimates</small></>
}
const TokMeta=({j}:{j:number})=>{const {m}=useSite();return <><Num v={m.tokens[j]} k/> tokens est.</>}
export function Kit(){
 const {mode,m,kit,toggle,visit,skill}=useSite(),spiral=useSpiral()
 const next=m.rows.findIndex((_,j)=>!kit.includes(j))
 const install=kit.length?<Command line/>:<Btn label="Browse library" onClick={()=>visit('library')} className="xbtn solid">Browse library<Glyph name="arrow" size={16}/></Btn>
 // nothing to add once the six slots are taken
 const extra=kit.length>=6?null:next<0?<Go to="library" label="Browse library" cl="vacant"><Glyph name="add" size={16}/></Go>:<Btn label={'Add '+m.names[next]} onClick={()=>toggle(next)} className="vacant">{'Add '+m.names[next]}<Glyph name="add" size={16}/></Btn>
 const kitControl=<><div className="kitBottom">{install}</div></>
 if((mode===1||mode===2)&&!spiral.failed)return <div className="wrap turnKit"><h1>Your kit</h1><div className="kitFoot"><div className="weighs"><strong><Num v={m.cost(kit)} k/></strong><small>tokens if all fire · est.</small></div>{install}</div></div>
 if(mode===1)return <div className="wrap kitShelf"><div className="pair"><h1>Your kit</h1><div className="shelfBudget"><Budget/></div></div>
  <div className="collectionKit">{Array.from({length:6},(_,i)=>{const j=kit[i]
   return j===undefined?<div className="unused" key={i}>{i===kit.length&&next>=0?<Btn label={'Add '+m.names[next]} onClick={()=>toggle(next)}><Seal j={-1} size={48}/>{m.names[next]}</Btn>:<Btn label="Library" onClick={()=>visit('library')}><Seal j={-1} size={40}/></Btn>}</div>
    :<article key={i}><Btn label={'View '+m.names[j]} onClick={()=>skill(j)}><span className="sculpt"><Pic j={j}/></span><span>{m.names[j]}</span><small><TokMeta j={j}/></small></Btn><Equip j={j}/></article>})}</div>
  <div className="shelfActions">{kitControl}</div></div>
 if(mode===2){
  const points=[[12,48,42,-36],[27,28,44,-12],[51,14,52,1],[73,36,50,22],[46,52,46,6],[62,4,40,16]]
  return <div className="wrap kitpage bouquet"><div className="kitVisual"><div className="flowersKit">{kit.map((j,i)=>{const [x,y,size,rot]=points[i]
    return <button key={j} type="button" aria-label={m.names[j]} style={{left:x+'%',top:y+'%',width:size+'%',rotate:rot+'deg'}} className="picked" onClick={()=>skill(j)}><Pic j={j}/></button>})}
    {!kit.length&&<Go to="library" label="Browse library" cl="underline"><Glyph name="out" size={16}/></Go>}</div></div>
   <div className="kitEdit"><h1>Your kit</h1><Budget/>{kit.map(j=><SkillRow key={j} j={j} meta={<TokMeta j={j}/>}/>)}{extra}{kitControl}</div></div>
 }
 if(mode===3)return <div className="wrap kitHang"><KitMobile/><div className="kitFoot"><h1>Your kit</h1><div className="weighs"><strong><Num v={m.cost(kit)} k/></strong><small>tokens if all fire · est.</small></div>{install}</div></div>
 const kitart=<div className="arrangement">{Array.from({length:6},(_,i)=>kit[i]==null?<Btn key={i} label="Browse library" onClick={()=>visit('library')} className="spare"><Seal j={-1} size={36}/></Btn>:<Btn key={i} label={m.names[kit[i]]} onClick={()=>skill(kit[i])}><Pic j={kit[i]}/></Btn>)}</div>
 return <div className="wrap kitpage"><div className="kitVisual"><h1>Your kit</h1>{kitart}<Budget/></div>
  <div className="kitEdit"><div className="kitRows">{kit.map(j=><SkillRow key={j} j={j} meta={<TokMeta j={j}/>}/>)}{extra}</div>
   <div className="kitBottom">{install}</div></div></div>
}
