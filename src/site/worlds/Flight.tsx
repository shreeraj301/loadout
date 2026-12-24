'use client'
// Equilibrium: a skill never appears from nowhere. Equip it and its weight flies from where you saw it to its hook on the
// beam; take it off and it flies back to its place in the Library. Where that place is not on the page, it goes to and
// comes from the Library link in the header.
import {Component} from 'react'
import {push} from './swing'

type Props={kit:number[],where:string,still:boolean,art:(j:number)=>string}
type Shot={rect:DOMRect,turn:number}
type Before={j:number,from?:Shot,lifts:Map<number,number>}|null
const seen=(r:DOMRect)=>r.width>0&&r.bottom>-innerHeight&&r.top<innerHeight*2
const at=(sel:string,j:number)=>{
 for(const el of document.querySelectorAll<HTMLElement>(`${sel} .hung[data-w="${j}"]`)){const p=el.querySelector('.pic')!;if(seen(p.getBoundingClientRect()))return el}
}
const box=(el:HTMLElement):Shot=>({rect:el.querySelector('.pic')!.getBoundingClientRect(),turn:parseFloat(el.style.rotate)||0})
const link=():Shot=>{
 const b=[...document.querySelectorAll('#header .nav button,#header .smalllib')].map(e=>e.getBoundingClientRect()).find(r=>r.width>0)
 const s=20,x=b?b.left+Math.min(12,b.width/2):innerWidth/2,y=b?b.top+b.height/2:0
 return {rect:new DOMRect(x-s/2,y-s/2,s,s),turn:0}
}
// where a weight can be, best first
const KIT=['.onBeam:not(:has(.offer))','.place:not(:has(.offer))'],FROM=['.offer','.spot.main','.hanger']
const find=(where:string[],j:number)=>where.map(s=>at(s,j)).find(Boolean)

export class Flight extends Component<Props>{
 // read the page as it was, before React changes it
 getSnapshotBeforeUpdate(was:Props):Before{
  if(was.kit===this.props.kit||was.where!==this.props.where)return null
  const added=this.props.kit.filter(j=>!was.kit.includes(j)),gone=was.kit.filter(j=>!this.props.kit.includes(j))
  if(added.length+gone.length!==1)return null
  const j=added[0]??gone[0],el=find(added.length?FROM:KIT,j)
  const lifts=new Map([...document.querySelectorAll<HTMLElement>('.place .hung[data-w]')].map(h=>[Number(h.dataset.w),h.getBoundingClientRect().left]))
  return {j,from:el&&box(el),lifts}
 }
 componentDidUpdate(_:Props,__:unknown,b:Before){
  if(!b||this.props.still||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  // on the kit page the others slide along to close or open the gap
  document.querySelectorAll<HTMLElement>('.place .lift .hung[data-w]').forEach(h=>{const k=Number(h.dataset.w),x=b.lifts.get(k);if(x===undefined||k===b.j)return
   const dx=x-h.getBoundingClientRect().left;if(Math.abs(dx)<2)return
   h.closest<HTMLElement>('.lift')!.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.4,.1,.2,1)'});push(h,Math.sign(dx)*46)})
  const on=this.props.kit.includes(b.j)
  const goal=find(on?KIT:['.hanger'],b.j)
  goal?.closest<HTMLElement>('button')?.getAnimations().forEach(a=>a instanceof CSSAnimation&&a.finish())
  this.fly(b.j,b.from??link(),goal)
 }
 fly(j:number,from:Shot,goal?:HTMLElement){
  const pic=goal?.querySelector<HTMLElement>('.pic'),img=new Image();img.src=pic instanceof HTMLImageElement&&pic.currentSrc||this.props.art(j);img.alt='';img.className='flying'
  document.getElementById('scene')!.append(img)
  if(pic)pic.style.opacity=goal!.closest('.hanger')?'.13':'0'
  const a=from.rect,start=performance.now(),ms=760
  const x0=a.left+a.width/2,y0=a.top+a.height/2
  const step=(now:number)=>{
   // aim at where the goal is now: beams tip and neighbours slide while it is in the air
   const g=pic?.isConnected?pic.getBoundingClientRect():link().rect,x1=g.left+g.width/2,y1=g.top+g.height/2
   const t=Math.min(1,(now-start)/ms),e=t<.5?4*t*t*t:1-(-2*t+2)**3/2,arc=Math.sin(Math.PI*e),dir=Math.sign(x1-x0)||1
   const x=x0+(x1-x0)*e+arc*dir*Math.min(24,Math.abs(x1-x0)*.1),y=y0+(y1-y0)*e-arc*Math.min(64,Math.hypot(x1-x0,y1-y0)*.16)
   const w=a.width+(g.width-a.width)*e
   img.style.cssText=`width:${a.width}px;height:${a.width}px;transform:translate(${x-a.width/2}px,${y-a.width/2}px) rotate(${(from.turn*(1-e)-arc*16*dir).toFixed(2)}deg) scale(${(w/a.width).toFixed(4)});opacity:${pic?1:t>.8?(1-t)*5:1}`
   if(t<1){requestAnimationFrame(step);return}
   img.remove();if(pic)pic.style.opacity=''
   if(goal?.isConnected)push(goal,-dir*95)
  }
  step(start)
 }
 render(){return null}
}
