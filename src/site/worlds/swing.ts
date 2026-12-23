// Weights that swing like bells. Moving the pointer across one pushes it the way the pointer is going, by how fast it
// is going. After that it is a plain pendulum: it swings on, loses a little each time and comes to rest by itself.
// Nothing runs while everything is still. Angles in degrees; positive is clockwise, so the weight goes left.
import {useEffect} from 'react'

// the homepage mobile keeps its own motion (Balance.tsx); a push there goes into the same numbers
export const physics={ba:[0,0,0],vel:[0,0,0],sw:[0,0,0,0,0],sv:[0,0,0,0,0],clock:0,mx:0}

const GRAVITY=3400 // px/s², so a longer wire swings slower
const LOSS=.8 // share of the swing lost each second, roughly
const MOST=25, // the widest swing a hard push can give
 DEG=180/Math.PI
type Bob={a:number,v:number,w:number,reach:number}
const bobs=new Map<HTMLElement,Bob>()
let raf=0,last=0
const calm=()=>document.body.classList.contains('frozen')||matchMedia('(prefers-reduced-motion:reduce)').matches

function step(ts:number){
 let left=Math.min(.05,(ts-last)/1000);last=ts
 for(;left>0;left-=.008){const dt=Math.min(.008,left)
  for(const b of bobs.values()){b.v+=(-b.w*b.w*Math.sin(b.a/DEG)*DEG-2*LOSS*b.v)*dt;b.a+=b.v*dt}}
 for(const [el,b] of bobs){
  // rest only when the swing is too small to see, so it never snaps to a stop
  if(!el.isConnected||Math.abs(b.a)<.03&&Math.abs(b.v)<.15){el.style.rotate='';bobs.delete(el)}
  else el.style.rotate=b.a.toFixed(3)+'deg'}
 raf=bobs.size?requestAnimationFrame(step):0
}
const bobOf=(el:HTMLElement)=>{
 let b=bobs.get(el)
 if(!b){const reach=el.offsetHeight/2-parseFloat(getComputedStyle(el).transformOrigin.split(' ')[1]);b={a:0,v:0,w:Math.sqrt(GRAVITY/reach),reach};bobs.set(el,b)}
 return b
}
// speed in degrees a second
export function push(el:HTMLElement|null|undefined,v:number){
 if(!el||calm())return
 const b=bobOf(el)
 // only as much speed as carries it to MOST from where it is now, so it slows into the turn instead of hitting a stop
 const room=b.w*Math.sqrt(Math.max(0,MOST*MOST-b.a*b.a))
 b.v=Math.max(-room,Math.min(room,b.v+v))
 if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
}

export function useSwing(on:boolean){
 useEffect(()=>{
  if(!on)return
  let x=0,y=0,t=0
  const move=(e:PointerEvent)=>{
   const dx=e.clientX-x,dy=e.clientY-y,gap=e.timeStamp-t,far=Math.hypot(dx,dy);x=e.clientX;y=e.clientY;t=e.timeStamp
   if(!t||gap>120||!far||e.buttons)return
   // a quick sweep jumps over weights between two events, so look along the way
   const steps=Math.min(16,Math.ceil(far/20)),speed=Math.max(-2600,Math.min(2600,dx/Math.max(gap,8)*1000)),hit=new Map<Element,number>()
   for(let i=1;i<=steps;i++){const k=i/steps,el=document.elementFromPoint(x-dx*(1-k),y-dy*(1-k))?.closest('.hung,#kinetic .current');if(el)hit.set(el,(hit.get(el)??0)+far/steps)}
   for(const [el,len] of hit){
    if(calm())return
    // the pointer drags the weight towards its own speed; the longer it stays in touch, the more it passes on
    const share=Math.min(.5,len/90)
    if(el instanceof HTMLElement){const b=bobOf(el),want=-speed/b.reach*DEG*.5;push(el,(want-b.v)*share)}
    else{const i=+el.id.slice(5);physics.sv[i]+=(Math.max(-90,Math.min(90,-speed*.25))-physics.sv[i])*share}
   }
  }
  const focus=(e:FocusEvent)=>{const b=e.target as HTMLElement;if(b.matches(':focus-visible'))push(b.querySelector<HTMLElement>('.hung'),40)}
  document.addEventListener('pointermove',move,{passive:true});document.addEventListener('focusin',focus)
  return ()=>{document.removeEventListener('pointermove',move);document.removeEventListener('focusin',focus)}
 },[on])
}
