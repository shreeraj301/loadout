'use client'
// Equilibrium: the hanging mobile of the original five weights (art/mobile.json), its physics, the token counter and
// the weight's name on hover. The same mobile hangs on the kit page; its motion state is shared, so it carries on
// where it was when you move between them.
import {useEffect,useRef,useState} from 'react'
import {useSite} from '../store'
import {Num,Pic,Glyph,Btn,small} from '../ui'
import type {Model} from '../model'
import {physics,push} from './swing'

export function Mobile(){
 const s=useSite(),live=useRef(s);live.current=s
 const {m,kit}=s,svg=useRef<SVGSVGElement>(null)
 const [label,setLabel]=useState(-1),pin=useRef({i:-1,bx:0,by:0,distance:0})
 const show=(i:number)=>{setLabel(i)}
 useEffect(()=>{
  const g=svg.current!,P=physics
  const rot=(name:string,a:number,x:number,y:number)=>g.querySelector('#'+name)?.setAttribute('transform','rotate('+a+' '+x+' '+y+')')
  let raf=0,last=0,stop=false,tx=0
  const move=(e:PointerEvent)=>{
   const s=live.current,p=pin.current
   if(!s.still&&!s.pane)tx=Math.min(1,Math.max(0,e.clientX/innerWidth))*2-1
   if(p.i>=0){p.distance=Math.abs(e.clientX-p.bx)+Math.abs(e.clientY-p.by)
    if(p.distance>6&&!s.still){const r=g.getBoundingClientRect();P.sw[p.i]=Math.min(22,Math.max(-22,-100*(e.clientX-p.bx)/r.width));P.sv[p.i]=0
     P.vel[p.i<2?0:p.i===2?1:2]+=Math.min(.45,Math.max(-.45,(e.clientY-p.by)*.008));show(p.i)}}
  }
  const up=()=>{const p=pin.current;if(p.i>=0){const i=p.i;p.i=-1;if(p.distance<=6)live.current.toggle(live.current.m.mobile[i].j);show(-1)}}
  const frame=(dt:number)=>{
   const s=live.current,{m}=s,MOB=m.mobile.map(x=>x.j),any=MOB.some(j=>s.kit.includes(j)),w=MOB.map(j=>!any||s.kit.includes(j)?0:m.weightOf(j)),t=P.clock
   const target=[w[0]*1.25+.65*w[1]-1.5*w[2]-.65*w[3]-.9*w[4],w[3]*1.5+w[4]*1.2-1.9*w[2],w[3]*4.8-w[4]*7.2]
   for(let i=0;i<3;i++){
    if(s.still){P.ba[i]=target[i];P.vel[i]=0;continue}
    const ideal=target[i]+Math.sin(t*(.49+i*.13)+2*i)*1.28+P.mx*(i===1?-2:1.5)
    P.vel[i]+=(ideal-P.ba[i])*14*dt;P.vel[i]*=Math.exp(-dt*3.6);P.ba[i]=Math.min(8,Math.max(-8,P.ba[i]+P.vel[i]*dt))
   }
   const [a,b,c]=P.ba
   rot('roda',a,538,190);rot('linkb',-a,733,209);rot('rodb',b,733,326);rot('linkc',-b,503,375);rot('rodc',c,503,538)
   m.mobile.forEach(({x,y},j)=>{
    if(s.still)P.sw[j]=P.sv[j]=0
    else if(pin.current.i!==j){const eq=1.25*Math.sin(t*(.71+.075*j)+j*1.37)+P.mx*1.3+P.vel[j<2?0:j===2?1:2]*.14
     P.sv[j]+=(eq-P.sw[j])*(21+2*j)*dt;P.sv[j]*=Math.exp(-dt*1.74);P.sw[j]+=P.sv[j]*dt}
    rot('swing'+j,P.sw[j]-(j<2?a:j===2?b:c),x,y)
   })
  }
  const loop=(ts:number)=>{if(stop)return
   const s=live.current,dt=Math.min(.04,(ts-last)/1000)
   if(!document.hidden&&s.mode===3&&(s.route==='home')&&((!s.still&&!s.pane&&dt>.014)||s.still)){
    last=ts;if(!s.still&&!s.pane)P.clock+=dt;P.mx+=(tx-P.mx)*.055;frame(s.still?0:dt)}
   raf=requestAnimationFrame(loop)}
  frame(.015);raf=requestAnimationFrame(loop)
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',()=>{pin.current.i=-1;show(-1)})
  return ()=>{stop=true;cancelAnimationFrame(raf);removeEventListener('pointermove',move);removeEventListener('pointerup',up)}
 },[])
 const disk=(x:number,y:number,r=6)=><circle cx={x} cy={y} r={r} fill="url(#steel)"/>
 const beam=(x1:number,y1:number,x2:number,y2:number,x3:number,y3:number)=><><path className="rod" d={`M${x1} ${y1}L${x2} ${y2}`}/>{disk(x3,y3,8)}{disk(x1,y1)}{disk(x2,y2)}</>
 // with none of them in the kit they all hang in full, as on a first visit; once one is, the others go faint
 const any=m.mobile.some(x=>kit.includes(x.j))
 const pend=(i:number)=>{
  const {x,y,cy,w,j}=m.mobile[i],r=m.rows[j],fy=cy-w*r.art.hook,on=kit.includes(j)
  return <g id={'swing'+i} className="current" tabIndex={0} role="button" aria-label={m.names[j]} aria-pressed={on}
   onPointerDown={e=>{if(e.button!==0)return;pin.current={i,bx:e.clientX,by:e.clientY,distance:0};(e.currentTarget as Element).setPointerCapture(e.pointerId);show(i)}}
   onPointerEnter={e=>{if(e.pointerType==='mouse')show(i)}} onPointerLeave={()=>{if(pin.current.i<0)show(-1)}} onFocus={()=>show(i)} onBlur={()=>show(-1)}
   onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();s.toggle(j)}}}>
   <path className="wire" d={`M${x} ${y}V${fy}`}/><circle cx={x} cy={fy} r="4" className="hook"/>{disk(x,fy+1,3)}
   <g className="weight" id={'weight'+i} data-out={on||!any?undefined:''}><image x={x-w/2} y={cy-w/2} width={w} height={w} preserveAspectRatio="xMidYMid meet" href={s.route==='home'?r.art.weight:small(r.art.weight)}/></g>
   <circle className="focusring" fill="transparent" cx={x} cy={cy} r={w*.42}/></g>
 }
 // the hover name sits under the weight, as before
 const [pos,setPos]=useState({left:0,top:0})
 useEffect(()=>{if(label<0)return;const el=svg.current?.querySelector('#weight'+label);if(!el)return;const r=el.getBoundingClientRect();setPos({left:Math.min(innerWidth-112,Math.max(112,r.left+r.width/2)),top:Math.min(innerHeight-112,r.top+r.height*(label===2?.68:.94))})},[label])
 return <><div id="hanger"><svg id="kinetic" ref={svg} viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid meet">
  <defs><linearGradient id="barfill" x2="0%" y2="100%"><stop stopColor="#1a1a1b"/><stop offset=".28" stopColor="#73777c"/><stop offset=".56" stopColor="#333538"/><stop offset="1" stopColor="#101011"/></linearGradient>
   <radialGradient id="steel" cx="34%" cy="24%" r="76%"><stop stopColor="#f4f4f5"/><stop offset=".29" stopColor="#9c9d9e"/><stop offset=".45" stopColor="#292b2b"/><stop offset=".83" stopColor="#101010"/><stop offset="1" stopColor="#5c5c5c"/></radialGradient></defs>
  <path className="wire" d="M538 -520V190"/><g id="roda">{beam(224,160,733,209,538,190)}{pend(0)}{pend(1)}
   <g id="linkb"><path className="wire" d="M733 209V326"/><g id="rodb">{beam(503,375,808,310,733,326)}{pend(2)}
    <g id="linkc"><path className="wire" d="M503 375V538"/><g id="rodc">{beam(363,526,651,550,503,538)}{pend(3)}{pend(4)}</g></g></g></g></g></svg></div>
  <div id="hoverName" hidden={label<0} style={{left:pos.left+'px',top:pos.top+'px'}}>{label>=0?m.names[m.mobile[label].j]:''}</div></>
}

// How far a beam tips, in degrees, from what hangs on it: tokens times distance from the middle (-1 to 1). It eases
// off as the load grows, so the heaviest kit still tips by `most` at most.
export const lean=(load:[number,number][],most:number)=>+(most*Math.tanh(load.reduce((v,[t,at])=>v+t*at,0)/6)).toFixed(3)
// The beam across the top: three of the kit either side of its total, in the middle of the beam. On a skill page the same
// group slides to the left and the skill hangs on the right.
export function useTilt(){
 const {m,kit,route,current}=useSite()
 return lean([...kit.map((j,i):[number,number]=>[m.tokens[j],route==='skill'||route==='missing'?-.9+i*.09:[-1,-.7,-.4,.4,.7,1][i]]),...(route==='skill'?[[m.tokens[current],.42] as [number,number]]:[])],.8)
}
// One weight on its wire. The wire ends where the picture's own hook is.
export const Hung=({j,m}:{j:number,m:Model})=><span className="hung" data-w={j} style={{['--hook' as string]:(0.5-m.rows[j].art.hook)*100+'%'}}><Pic j={j}/></span>
const heft=(m:Model,j:number)=>({['--cube' as string]:Math.cbrt(m.tokens[j]).toFixed(3)})
// an empty place: the next one you could add hangs there faintly
const Offer=({j,tip}:{j:number,tip?:boolean})=>{
 const {m,toggle}=useSite()
 return <Btn label={'Add '+m.names[j]} tip={tip} className="offer" onClick={()=>toggle(j)}><Hung j={j} m={m}/><Glyph name="add" size={18}/></Btn>
}

// A weight in your kit: point at it for its name, click it to take it off. By touch the first tap shows the name and the
// second takes it off (the kit page has the names written out, so there one tap is enough).
const Remove=({j,className=''}:{j:number,className?:string})=>{
 const {m,toggle}=useSite(),[armed,arm]=useState(false),touch=useRef(false)
 useEffect(()=>{if(!armed)return;const t=setTimeout(()=>arm(false),2600);return ()=>clearTimeout(t)},[armed])
 return <button type="button" aria-label={'Remove '+m.names[j]+' from kit'} data-tip={className?'Remove':'Remove '+m.names[j]} data-armed={armed||undefined} className={className}
  onPointerDown={e=>{touch.current=e.pointerType!=='mouse'}} onClick={e=>{if(touch.current&&e.detail&&!armed&&!className){arm(true);return}toggle(j)}}><Hung j={j} m={m}/></button>
}
// places either side of the middle, in steps of one; the total sits at 0
const seat=(i:number)=>i<3?i-3.1:i-1.9

export function Beam(){
 const {m,kit,visit,route,current}=useSite(),next=m.suggest(kit),bar=useRef<HTMLDivElement>(null)
 // on a phone the skill's own beam hangs from this one and scrolls away; the wire between them goes with it
 useEffect(()=>{
  const p=document.getElementById('pages')!,on=()=>bar.current?.toggleAttribute('data-away',p.scrollTop>4)
  on();p.addEventListener('scroll',on,{passive:true});return ()=>p.removeEventListener('scroll',on)
 },[route,current])
 return <div className={'beam'+(route==='skill'||route==='missing'?' aside':'')} ref={bar} role="group" aria-label="Your kit"><div className="rod"/>
  {kit.map((j,i)=><div className="onBeam" key={j} style={{['--at' as string]:seat(i),...heft(m,j)}}><Remove j={j}/></div>)}
  {kit.length<6&&<div className="onBeam" key={'add'+next} style={{['--at' as string]:seat(kit.length),...heft(m,next)}}><Offer j={next} tip/></div>}
  {Array.from({length:Math.max(0,5-kit.length)},(_,i)=><i className="onBeam stub" key={'stub'+i} style={{['--at' as string]:seat(kit.length+1+i)}}/>)}
  <Btn className="beamSum" onClick={()=>visit('kit')}><strong><Num v={m.cost(kit)} k/></strong><span>Your kit</span></Btn>
  {(route==='skill'||route==='missing')&&<i className="link"/>}</div>
}

// A skill's weight with the next lighter and heavier one either side.
export function Trio({j}:{j:number}){
 const {m,visit,transit,still}=useSite()
 const main=useRef<HTMLDivElement>(null)
 // the weight you came for is still swinging a little when it arrives
 useEffect(()=>{const t=setTimeout(()=>push(main.current?.querySelector<HTMLElement>('.hung'),22),still?0:420);return ()=>clearTimeout(t)},[j,still])
 const side=(by:1|-1)=>{
  const k=m.beside(j,by)
  return <div className={'spot '+(by<0?'lighter':'heavier')}>{k>=0&&<Btn label={(by<0?'Lighter: ':'Heavier: ')+m.names[k]} tip tipText={m.names[k]} href={m.link(k)} onClick={e=>{
    const pic=e.currentTarget.querySelector('.pic');if(pic&&!still)transit.current={j:k,rect:pic.getBoundingClientRect()}
    visit('skill',k,true)}}><Hung j={k} m={m}/><small>{by<0?'Lighter':'Heavier'}</small></Btn>}</div>
 }
 return <div className="trio"><div className="rod"/>{side(-1)}<div className="spot main viewer" ref={main}><Hung j={j} m={m}/></div>{side(1)}</div>
}

// The kit page: six places on one hanging beam (two beams of three on a phone).
export function KitMobile(){
 const {m,shown:kit,fixed,skill}=useSite(),next=m.suggest(kit)
 const load=(from:number,n:number)=>kit.slice(from,from+n).map((j,i):[number,number]=>[m.tokens[j],n===6?(i-2.5)/2.5:i-1])
 return <div className="kitMobile" style={{['--six' as string]:lean(load(0,6),1.8)+'deg',['--one' as string]:lean(load(0,3),1.8)+'deg',['--two' as string]:lean(load(3,3),1.8)+'deg'}}>
  <div className="rod first"/><div className="rod second"/>
  {Array.from({length:6},(_,i)=>{const j=kit[i],free=i===kit.length&&!fixed
   return <div className="place" key={j??'free'+i+(free?next:'')} style={{['--i' as string]:i,...(j===undefined&&!free?{}:heft(m,j??next))}}>{j===undefined?(free?<><Offer j={next}/><span className="tag free"><strong>Add {m.names[next]}</strong><small><Num v={m.tokens[next]} k/> tokens</small></span></>:<i className="bare"/>)
    :<>{fixed?<Btn label={'Open '+m.names[j]} className="lift drops" onClick={()=>skill(j)}><Hung j={j} m={m}/></Btn>:<Remove j={j} className="lift"/>}<div className="tag"><Btn label={'Open '+m.names[j]} href={m.link(j)} className="openName" onClick={()=>skill(j)}><strong>{m.names[j]}</strong></Btn><small><Num v={m.tokens[j]} k/> tokens</small></div></>}</div>})}
 </div>
}

export function BalanceHome(){
 const {m,kit,openPane}=useSite()
 // The home counter weighs only what hangs here: the five weights on the mobile. Skills equipped elsewhere still
 // count on the kit page, which this button opens.
 const hung=m.mobile.map(x=>x.j),onMobile=kit.filter(j=>hung.includes(j))
 return <>
  <div className="wall"></div><Mobile/>
  <h1>Skills worth<br/>equipping.</h1>
  <button className="counter" onClick={()=>openPane('kit')} id="counter"><strong><Num v={m.cost(onMobile)} k/></strong><small>tokens · est.</small></button>
 </>
}
