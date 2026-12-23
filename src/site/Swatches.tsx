'use client'
// The world button's icon: three sample cards on one pivot, fanned like a swatch book. Each card is a whole shape and the
// ones in front cut the ones behind (a mask), so the fan can really open and close. Springs, so it can change its mind
// halfway. Resting shape matches Lucide's "swatch-book" (ISC).
import {useEffect,useRef} from 'react'

const CARD='M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z'
//                 front, middle, back: degrees around the pivot
const REST=[0,45,90],LIFT=[-7,43,97],WIDE=[-13,45,103],GATHER=[2,30,58],SHUT=[0,0,0]
const PULL=[420,300,220],SETTLE=.62 // the back card is the slowest, so the fan trails; below 1 it overshoots a little

export function Swatches({open,world,still}:{open:boolean,world:number,still:boolean}){
 const svg=useRef<SVGSVGElement>(null)
 const now=useRef({at:[...REST],speed:[0,0,0],frame:0,last:0,open,hover:false,press:false,shut:false,still,go:()=>{}})
 useEffect(()=>{
  const n=now.current,button=svg.current!.closest('button')!,cards=[0,1,2].map(k=>svg.current!.querySelectorAll(`[data-card="${k}"]`))
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const goal=()=>n.shut?SHUT:n.press?GATHER:n.open?WIDE:n.hover?LIFT:REST
  const draw=()=>cards.forEach((set,k)=>set.forEach(c=>c.setAttribute('transform',`rotate(${n.at[k].toFixed(2)} 7 17)`)))
  const step=(t:number)=>{
   const g=goal();let busy=false,left=Math.min(.05,(t-n.last)/1000||.016);n.last=t
   for(;left>0;left-=.004){const d=Math.min(left,.004);for(let k=0;k<3;k++){n.speed[k]+=((g[k]-n.at[k])*PULL[k]-n.speed[k]*2*SETTLE*Math.sqrt(PULL[k]))*d;n.at[k]+=n.speed[k]*d}}
   if(n.shut&&n.at[2]<8){n.shut=false;busy=true} // closed: deal them out again
   for(let k=0;k<3;k++)if(Math.abs(g[k]-n.at[k])>.05||Math.abs(n.speed[k])>.5)busy=true
   if(!busy){n.at=[...g];n.speed=[0,0,0]}
   draw();n.frame=busy?requestAnimationFrame(step):0
  }
  n.go=()=>{
   if(n.still||reduce.matches){cancelAnimationFrame(n.frame);n.frame=0;n.shut=false;n.at=[...(n.open?WIDE:REST)];n.speed=[0,0,0];draw();return}
   if(!n.frame){n.last=performance.now();n.frame=requestAnimationFrame(step)}
  }
  const set=(k:'hover'|'press',v:boolean)=>{if(n[k]!==v){n[k]=v;n.go()}}
  // a quick tap still shows the squeeze: hold it for a moment, wherever the finger lifts
  let since=0,later:ReturnType<typeof setTimeout>|undefined
  const down=()=>{clearTimeout(later);since=performance.now();set('press',true)},up=()=>{if(n.press){clearTimeout(later);later=setTimeout(()=>set('press',false),Math.max(0,120-performance.now()+since))}}
  const on:[string,(e:any)=>void][]=[
   ['pointerenter',e=>e.pointerType==='mouse'&&set('hover',true)],['pointerleave',()=>set('hover',false)],['pointerdown',down],
   ['focus',()=>button.matches(':focus-visible')&&set('hover',true)],['blur',()=>set('hover',false)],
   ['keydown',e=>(e.key==='Enter'||e.key===' ')&&down()],['keyup',up]]
  on.forEach(([k,f])=>button.addEventListener(k,f));addEventListener('pointerup',up);addEventListener('pointercancel',up)
  return ()=>{clearTimeout(later);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);on.forEach(([k,f])=>button.removeEventListener(k,f));cancelAnimationFrame(n.frame);n.frame=0}
 },[])
 useEffect(()=>{const n=now.current;n.open=open;n.still=still;n.go()},[open,still])
 // a new world: the cards close into one deck, then deal out again
 const was=useRef(world)
 useEffect(()=>{
  if(was.current===world)return
  was.current=world;const n=now.current;n.shut=true;n.go()
 },[world])
 const card=(k:number,cut=false)=><path d={CARD} data-card={k} transform={`rotate(${REST[k]} 7 17)`} {...cut?{fill:'#000',stroke:'none'}:{}}/>
 const mask=(id:string,front:number[])=><mask id={id} maskUnits="userSpaceOnUse" x="-14" y="-14" width="52" height="52"><rect x="-14" y="-14" width="52" height="52" fill="#fff" stroke="none"/>{front.map(k=><g key={k}>{card(k,true)}</g>)}</mask>
 return <svg ref={svg} className={'swatches'+(open?' on':'')} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  {mask('swatchMid',[0])}{mask('swatchBack',[0,1])}
  <g mask="url(#swatchBack)">{card(2)}</g><g mask="url(#swatchMid)">{card(1)}</g>
  <g className="swatchFront">{card(0)}</g><path className="swatchPin" d="M7 17h.01" strokeWidth="2"/>
 </svg>
}
