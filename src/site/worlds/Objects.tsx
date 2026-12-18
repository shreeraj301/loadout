'use client'
// Porcelain home: the sculptures on a carousel (drag, click the sides, arrows) and the current piece's name,
// maker, installs and equip. Positions are set directly on the elements, as before, so dragging stays smooth.
import {useEffect,useRef} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Num} from '../ui'

export function ObjectsHome(){
 const s=useSite(),{m,idx,setIdx,kit,toggle,skill,still}=s
 const stage=useRef<HTMLDivElement>(null),drag=useRef({pan:0,startX:0,downT:0,dragging:false})
 const n=m.rows.length
 const unit=()=>innerWidth*(innerWidth<760?.79:.445)
 const place=()=>{
  const st=stage.current;if(!st)return
  const {pan,dragging}=drag.current
  st.querySelectorAll<HTMLElement & {px?:number}>('.form').forEach((o,i)=>{
   const half=n>>1,x=((i-idx+half)%n+n)%n-half+pan,d=Math.abs(x),wrap=Math.abs((o.px??x)-x)>2.5
   o.px=x;o.style.transition=still||dragging||wrap?'none':'transform .76s cubic-bezier(.22,.76,.2,1),opacity .6s,filter .68s'
   o.style.zIndex=d<.51?'2':'1'
   o.style.opacity=String(Math.min(1,Math.max(0,1.12-d*.62)))
   o.style.filter='blur('+Math.min(10,d**1.7*4.4)+'px)'
   o.style.transform='translate3d('+(x*unit())+'px,'+(-Math.min(1,d)*32)+'px,0) scale('+(1-Math.min(1.8,d)*.24)+')'
  })
 }
 useEffect(place,[idx,still,s.mode])
 useEffect(()=>{addEventListener('resize',place);return ()=>removeEventListener('resize',place)})
 const step=(v:number)=>setIdx(i=>((i+v)%n+n)%n)
 const r=m.rows[idx]
 return <>
  <div className="objtitle">Skills worth equipping.</div>
  <div id="stage" ref={stage}
   onPointerDown={e=>{const d=drag.current;d.startX=e.clientX;d.downT=performance.now();stage.current!.setPointerCapture(e.pointerId);d.dragging=true;stage.current!.classList.add('drag')}}
   onPointerMove={e=>{const d=drag.current;if(!d.dragging)return;d.pan=Math.min(1,Math.max(-1,(e.clientX-d.startX)/unit()));place()}}
   onPointerUp={e=>{const d=drag.current,dx=e.clientX-d.startX;d.dragging=false;d.pan=0;stage.current!.classList.remove('drag')
    if(Math.abs(dx)>Math.min(80,unit()*.18)||Math.abs(dx)>20&&performance.now()-d.downT<300)step(-Math.sign(dx))
    else if(Math.abs(dx)<8){if(Math.abs(e.clientX-innerWidth/2)>unit()*.55)step(Math.sign(e.clientX-innerWidth/2));else skill(idx)}
    else place()}}
   onPointerCancel={()=>{const d=drag.current;d.dragging=false;d.pan=0;place()}}>
   {m.rows.map((row,i)=><div className="form" data-j={i} key={row.id}><img src={row.art.form} draggable={false} alt={row.id}/></div>)}
  </div>
  <div className="piece" id="piece">
   <h1><button onClick={()=>skill(idx)}>{r.id}</button></h1>
   <p>{r.maker}{r.installs==null?'':<>{'　·　'}<Num v={r.installCount} f="compact"/>{' installs'}</>}</p>
   <div className="pick"><Btn label="Previous skill" onClick={()=>step(-1)} className="navcircle"><Glyph name="left"/></Btn>
    <Btn label={kit.includes(idx)?'Remove from kit':'Add to kit'} onClick={()=>toggle(idx)} className="pill">{kit.includes(idx)?<><Glyph name="check" size={16}/>Equipped</>:<><Glyph name="add" size={16}/>Equip</>}</Btn>
    <Btn label="Next skill" onClick={()=>step(1)} className="navcircle"><Glyph name="right"/></Btn></div>
  </div>
 </>
}
