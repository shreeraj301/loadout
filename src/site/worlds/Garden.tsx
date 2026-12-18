'use client'
// Herbarium home: the flower of the skill in focus, the index of up to ten skills (this week's trending three, then
// by installs) and the specimen line. The flower drifts slightly with the pointer.
import {useEffect,useRef,useState} from 'react'
import {useSite} from '../store'
import {Btn,Glyph} from '../ui'

export function GardenHome(){
 const s=useSite(),{m,plant,setPlant,kit,toggle,skill,still}=s
 const home=m.home.slice(0,10),focus=home.includes(plant)?plant:home[0]
 const bloom=useRef<HTMLDivElement>(null),live=useRef(s);live.current=s
 const next=(v:number)=>{const k=home.indexOf(focus);setPlant(home[((k<0?0:k)+v+home.length)%home.length])}
 useEffect(()=>{
  let raf=0,mx=0,my=0,tx=0,ty=0,stop=false
  const move=(e:PointerEvent)=>{const s=live.current;if(!s.still&&!s.pane){tx=Math.min(1,Math.max(0,e.clientX/innerWidth))*2-1;ty=Math.min(1,Math.max(0,e.clientY/innerHeight))*2-1}}
  const loop=()=>{if(stop)return;const s=live.current
   if(s.mode===2&&s.route==='home'&&!document.hidden&&!s.pane){mx+=(tx-mx)*.055;my+=(ty-my)*.055;if(bloom.current)bloom.current.style.translate=(s.still?0:mx*5)+'px '+(s.still?0:my*4)+'px'}
   raf=requestAnimationFrame(loop)}
  addEventListener('pointermove',move);raf=requestAnimationFrame(loop)
  return ()=>{stop=true;cancelAnimationFrame(raf);removeEventListener('pointermove',move)}
 },[])
 const [w,setW]=useWidth()
 return <>
  <div id="bloom" ref={bloom} onClick={()=>next(1)}>{home.map(j=><img key={j} src={m.rows[j].art.flower} data-j={j} alt="" draggable={false} className={j===focus?'visible':''}/>)}</div>
  <div className="folio"><h1>Skills worth<br/><i>equipping.</i></h1>
   <div id="book" style={{['--rows' as string]:home.length}}>{home.map((j,k)=><button key={j} type="button" data-j={j} aria-label={'View '+m.names[j]} aria-pressed={j===focus} className={j===focus?'open':''}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setPlant(j)}} onFocus={()=>setPlant(j)} onClick={()=>innerWidth>760?skill(j):setPlant(j)}><strong>{m.pad(k)}</strong><span>{m.names[j]}</span><Glyph name="out" size={20}/></button>)}</div></div>
  <div id="specimen"><Btn label={'Open '+m.names[focus]} onClick={()=>skill(focus)}><span className="meta">{w<761?m.names[focus]:m.rows[focus].maker}</span></Btn>
   <Btn label={kit.includes(focus)?'Remove from kit':'Add to kit'} onClick={()=>toggle(focus)} className="underline">{kit.includes(focus)?<><Glyph name="check" size={16}/>Equipped</>:<><Glyph name="add" size={16}/>Equip</>}</Btn></div>
 </>
}
function useWidth():[number,(n:number)=>void]{
 const [w,setW]=useState(1440)
 useEffect(()=>{const f=()=>setW(innerWidth);f();addEventListener('resize',f);return ()=>removeEventListener('resize',f)},[])
 return [w,setW]
}
