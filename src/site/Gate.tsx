'use client'
// The Aperture entrance, shown on a first visit only: four full-height panels, one per world. Pointing at or
// focusing a panel widens it; choosing one zooms the entrance away into that world and saves the choice.
// Keys, as before: 1 to 4 choose, arrows move focus, Enter chooses the focused panel, M motion, F fullscreen.
import {useEffect,useRef,useState} from 'react'
import {useSite} from './store'
import {WORLDS} from './model'

const ART=['pleats','form4','leaf3','porbit']
const esvg=(body:string,size:number,view=24)=><svg width={size} height={size} viewBox={`0 0 ${view} ${view}`} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" fill="none" aria-hidden="true" dangerouslySetInnerHTML={{__html:body}}/>
const petal=esvg(WORLDS.map((_,i)=>`<path d="M15 15 C10 15 2 14 2 7.7 C2 .2 13 -1 14.25 9.7 Z" transform="rotate(${90*i} 16 16)" fill="currentColor" stroke-width="1.5"/>`).join(''),27,32)
const limit=(n:number,l:number,r:number)=>Math.min(r,Math.max(l,n))

export function Gate(){
 const s=useSite(),{still}=s
 const ref=useRef<HTMLElement>(null)
 const [focus,setFocus]=useState<number|null>(null)
 const [picked,setPicked]=useState<number|null>(null)
 const busy=useRef(false),focusWorld=useRef(0)
 const live=useRef(s);live.current=s

 async function choose(n:number){
  const gate=ref.current;if(busy.current||!gate)return
  busy.current=true;setPicked(n);setFocus(n)
  const scene=document.getElementById('scene')
  if(!live.current.still){
   const img=gate.querySelector<HTMLElement>(`[data-world="${n}"] img`)
   if(img?.clientWidth){
    const r=img.getBoundingClientRect()
    gate.style.transformOrigin=limit((r.left+r.width/2)/innerWidth*100,0,100)+'% '+limit((r.top+r.height/2)/innerHeight*100,0,100)+'%'
   }
   // the site is revealed under the entrance as it zooms away
   document.documentElement.classList.remove('gating')
   scene?.animate([{opacity:.02,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:840,easing:'cubic-bezier(.22,.75,.22,1)'})
   await gate.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.18)'}],{duration:600,easing:'cubic-bezier(.54,0,.23,1)',fill:'forwards'}).finished.catch(()=>{})
  }
  live.current.enter(n)
  requestAnimationFrame(()=>scene?.focus({preventScroll:true}))
 }
 const chooseRef=useRef(choose);chooseRef.current=choose

 useEffect(()=>{
  document.title='Loadout'
  ref.current?.focus({preventScroll:true})
  const step=(k:number)=>{focusWorld.current=(focusWorld.current+k+4)%4;ref.current?.querySelector<HTMLElement>(`[data-world="${focusWorld.current}"]`)?.focus()}
  const onKey=(e:KeyboardEvent)=>{
   if(e.ctrlKey||e.metaKey||e.altKey||busy.current)return
   const k=e.key.toLowerCase(),t=e.target as HTMLElement
   if(k==='m'){live.current.motion();return}
   if(k==='f'){try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}return}
   if(['arrowright','arrowleft','arrowup','arrowdown'].includes(k)){e.preventDefault();step(k==='arrowright'||k==='arrowdown'?1:-1);return}
   if(/^[1234]$/.test(k)){chooseRef.current(Number(k)-1);return}
   if(k==='enter'&&!t.closest('button')){e.preventDefault();chooseRef.current(focusWorld.current)}
  }
  window.addEventListener('keydown',onKey,true)
  return ()=>window.removeEventListener('keydown',onKey,true)
 },[])

 // light and image drift follow the mouse, one frame at a time
 const frame=useRef(0)
 const move=(e:React.PointerEvent)=>{
  if(still||e.pointerType!=='mouse')return
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
  if(frame.current)return
  frame.current=requestAnimationFrame(()=>{frame.current=0;ref.current?.style.setProperty('--x',x.toFixed(3));ref.current?.style.setProperty('--y',y.toFixed(3))})
 }
 const leave=()=>{ref.current?.style.setProperty('--x','0');ref.current?.style.setProperty('--y','0')}
 const fullscreen=()=>{try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}}

 return <main id="gates" ref={ref} tabIndex={-1} aria-label="Choose your experience" aria-busy={picked!==null||undefined}
  className={'gate gate1'+(still?' g-still':'')} data-focus={focus??undefined} onPointerMove={move} onPointerLeave={leave}>
  <div className="g-light"></div>
  <div className="g-top"><div className="g-word">{petal}Loadout</div>
   <div className="g-help">
    <button type="button" title={still?'Play motion':'Pause motion'} aria-label={still?'Play motion':'Pause motion'} onClick={s.motion}>{esvg(still?'<path d="M7 4v16l12-8Z"/>':'<path d="M8 5v14M16 5v14"/>',17)}</button>
    <button type="button" className="g-expand" title="Toggle fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}>{esvg('<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',18)}</button>
   </div></div>
  <div className="gateMain"><h1>Choose your experience</h1><div className="gateUnits">
   {WORLDS.map((w,i)=><button key={w} type="button" data-world={i} aria-label={'Enter '+w} className={'gate-choice g-film'+(picked===i?' picked':'')}
    onClick={()=>choose(i)}
    onFocus={e=>{focusWorld.current=i;if(e.currentTarget.matches(':focus-visible'))setFocus(i)}}
    onBlur={()=>{if(picked===null)setFocus(null)}}
    onPointerMove={e=>{if(e.pointerType==='mouse'&&focus!==i)setFocus(i)}}
    onPointerLeave={()=>{if(picked===null)setFocus(null)}}>
    <span className="shutter"><img draggable={false} alt="" src={`/objects/${ART[i]}.webp`}/></span>
    <span className="shootLabel"><span>{w}</span>{esvg('<path d="M5 19 19 5M5 5h14v14"/>',21)}</span>
   </button>)}
  </div></div>
  <div className="g-grain"></div>
 </main>
}
