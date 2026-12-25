'use client'
// The Library and light/dark icons, on the same kind of springs as the world icon (Swatches.tsx), so all three can
// change their mind halfway. Library: the books fan open. Light/dark: the moon starts to turn into the sun, then goes back
// (and the sun into the moon); a click finishes the change.
import {useEffect,useRef} from 'react'

type Spring={at:number,go:number,v:number,k:number,z:number}
const spring=(at:number,k:number,z:number):Spring=>({at,go:at,v:0,k,z})
// runs only while something moves; still or reduced motion jumps to the end
function useRig(make:()=>Spring[],draw:(s:Spring[])=>void,still:boolean){
 const rig=useRef<{s:Spring[],raf:number,last:number,still:boolean,go:()=>void}>(undefined)
 if(!rig.current){
  const r={s:make(),raf:0,last:0,still,go:()=>{
   if(r.still||matchMedia('(prefers-reduced-motion:reduce)').matches){r.s.forEach(s=>{s.at=s.go;s.v=0});draw(r.s);return}
   if(!r.raf){r.last=performance.now();r.raf=requestAnimationFrame(step)}
  }}
  const step=(t:number)=>{
   let left=Math.min(.05,(t-r.last)/1000),busy=false;r.last=t
   for(;left>0;left-=.004){const d=Math.min(left,.004);for(const s of r.s){s.v+=((s.go-s.at)*s.k-s.v*2*s.z*Math.sqrt(s.k))*d;s.at+=s.v*d}}
   for(const s of r.s)if(Math.abs(s.go-s.at)>.004||Math.abs(s.v)>.08)busy=true
   if(!busy)r.s.forEach(s=>{s.at=s.go;s.v=0})
   draw(r.s);r.raf=busy?requestAnimationFrame(step):0
  }
  rig.current=r
 }
 rig.current.still=still
 useEffect(()=>()=>{cancelAnimationFrame(rig.current!.raf);rig.current!.raf=0},[])
 return rig.current
}
// hover by mouse or keyboard focus; a tap plays it once
function useHover(svg:React.RefObject<SVGSVGElement|null>,play:(on:boolean)=>void){
 const f=useRef(play);f.current=play
 useEffect(()=>{
  const b=svg.current!.parentElement!;let t:ReturnType<typeof setTimeout>|undefined
  const on:[string,(e:any)=>void][]=[['pointerenter',e=>e.pointerType==='mouse'&&f.current(true)],['pointerleave',e=>e.pointerType==='mouse'&&f.current(false)],
   ['focus',()=>b.matches(':focus-visible')&&f.current(true)],['blur',()=>f.current(false)],
   ['pointerdown',e=>{if(e.pointerType==='mouse')return;f.current(true);clearTimeout(t);t=setTimeout(()=>f.current(false),520)}]]
  on.forEach(([k,g])=>b.addEventListener(k,g));return ()=>{clearTimeout(t);on.forEach(([k,g])=>b.removeEventListener(k,g))}
 },[svg])
}

//             foot, height, resting lean, lean when open
const BOOKS=[[4,16,0,-9],[8,12,0,-3.4],[12,14,0,3.6],[20,14.56,-15.95,10]]
export function LibraryIcon({still,size=22}:{still:boolean,size?:number}){
 const svg=useRef<SVGSVGElement>(null)
 const draw=(s:Spring[])=>svg.current?.querySelectorAll('path').forEach((p,i)=>{const [x,,rest]=BOOKS[i];p.setAttribute('transform',`rotate(${s[i].at.toFixed(2)} 12 30) translate(0 ${s[4].at.toFixed(2)}) rotate(${rest} ${x} 20)`)})
 const rig=useRig(()=>[...BOOKS.map(()=>spring(0,320,.5)),spring(0,300,.42)],draw,still)
 useHover(svg,on=>{BOOKS.forEach((b,i)=>{rig.s[i].go=on?b[3]:0});rig.s[4].go=on?-1.5:0;rig.go()})
 return <svg ref={svg} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" style={{overflow:'visible'}}>
  {BOOKS.map(([x,h,l],i)=><path key={i} d={`M${x} 20v${-h}`} transform={`rotate(0 12 30) translate(0 0) rotate(${l} ${x} 20)`}/>)}</svg>
}

// The terminal: point at it and the prompt leans in while the cursor writes a longer line; open, the line stays written.
export function TerminalIcon({still,open,size=20}:{still:boolean,open:boolean,size?:number}){
 const svg=useRef<SVGSVGElement>(null)
 const draw=([p,w]:Spring[])=>{const a=svg.current?.querySelectorAll('path');if(!a)return;a[0].setAttribute('transform',`translate(${p.at.toFixed(2)} 0)`);a[1].setAttribute('d',`M12.8 14.6h${Math.max(.2,w.at).toFixed(2)}`)}
 const rig=useRig(()=>[spring(0,420,.5),spring(3.4,240,.6)],draw,still),to=(on:boolean)=>{rig.s[0].go=on?.9:0;rig.s[1].go=on?5:3.4;rig.go()}
 useHover(svg,on=>to(on||open));useEffect(()=>to(open),[open])
 return <svg ref={svg} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <rect x="2.8" y="4.3" width="18.4" height="15.4" rx="3.6"/><path d="M7.2 9.4l2.6 2.6-2.6 2.6"/><path d="M12.8 14.6h3.4"/></svg>
}

// One body for both: a disc, a shadow that slides off it, and rays that grow.
const SUN=[4,1,1],MOON=[9,0,0] // radius, how far the shadow is gone (1 = all), ray length
function disc(R:number,gone:number){
 const r=Math.max(1,R),q=7.1*r/9,d=(7.3+Math.max(-.35,gone)*10)*r/9,ux=.715,uy=-.699,c=12
 if(d>=r+q-.02)return `M${c-r} ${c}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`
 const a=(d*d+r*r-q*q)/(2*d),h=Math.sqrt(Math.max(0,r*r-a*a)),x=c+ux*a,y=c+uy*a,f=(v:number)=>v.toFixed(2)
 return `M${f(x-uy*h)} ${f(y+ux*h)}A${f(r)} ${f(r)} 0 ${a>0?1:0} 1 ${f(x+uy*h)} ${f(y-ux*h)}A${f(q)} ${f(q)} 0 ${d-a>0?0:1} 0 ${f(x-uy*h)} ${f(y+ux*h)}Z`
}
const ray=(i:number,len:number)=>{const l=Math.max(0,len)*2,a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);return `M${(12+x*8).toFixed(2)} ${(12+y*8).toFixed(2)}L${(12+x*(8+l)).toFixed(2)} ${(12+y*(8+l)).toFixed(2)}`}
export function SkyIcon({sun,still,size=22}:{sun:boolean,still:boolean,size?:number}){
 const svg=useRef<SVGSVGElement>(null),t=useRef<ReturnType<typeof setTimeout>>(undefined),first=useRef(sun?SUN:MOON).current
 const draw=([r,g,y]:Spring[])=>svg.current?.querySelectorAll('path').forEach((p,i)=>{if(!i)p.setAttribute('d',disc(r.at,g.at));else{p.setAttribute('d',ray(i,y.at));p.style.opacity=y.at>.06?'1':'0'}})
 const rig=useRig(()=>[spring(first[0],260,.7),spring(first[1],150,.85),spring(first[2],300,.5)],draw,still)
 const to=(v:number[])=>{v.forEach((n,i)=>{rig.s[i].go=n});rig.go()},rest=()=>to(sun?SUN:MOON)
 useHover(svg,on=>{clearTimeout(t.current);if(!on||rig.still){rest();return}
  to(sun?[7,.1,0]:[5.6,1,.7]);t.current=setTimeout(rest,560)})
 useEffect(()=>{clearTimeout(t.current);rest();return ()=>clearTimeout(t.current)},[sun])
 return <svg ref={svg} className="sky" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d={disc(first[0],first[1])}/>{[1,2,3,4,5,6,7,8].map(i=><path key={i} d={ray(i,first[2])} style={{opacity:first[2]}}/>)}</svg>
}
// Herbarium: the sun goes down into the pond and the moon comes up out of it. The lines below are its reflection, and they
// ripple while it moves or while you point at it.
const lit=(cy:number,b:number)=>{const c=12,r=4.6,q=r*.84,d=r*.58;if(!b)return `M${c-r} ${cy.toFixed(2)}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`
 const a=(d*d+r*r-q*q)/(2*d),h=Math.sqrt(r*r-a*a),x=c+.72*a,y=cy-.69*a,f=(v:number)=>v.toFixed(2)
 return `M${f(x+.69*h)} ${f(y+.72*h)}A${r} ${r} 0 ${a>0?1:0} 1 ${f(x-.69*h)} ${f(y-.72*h)}A${f(q)} ${f(q)} 0 ${d-a>0?0:1} 0 ${f(x+.69*h)} ${f(y+.72*h)}Z`}
const ripple=(i:number,go:number,t:number)=>{const w=[9.4,5.4,2.4][i]*(1+Math.sin(t*5+i*2)*.12*go),y=14.6+i*3.3;if(go<.004)return `M${12-w} ${y}H${12+w}`
 let d='';for(let k=0;k<=14;k++){const x=12-w+w*k/7;d+=(k?'L':'M')+x.toFixed(2)+' '+(y+Math.sin(x*.75+t*7+i*1.7)*go*.75).toFixed(2)}return d}
const between=(a:number,b:number,x:number)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
export function Moonrise({night,still}:{night:boolean,still:boolean}){
 const svg=useRef<SVGSVGElement>(null),first=useRef(night).current,live=useRef(still);live.current=still
 const rig=useRef({p:spring(+first,52,.86),h:spring(0,190,.62),t:0,raf:0,last:0}).current
 const draw=()=>{const [sun,moon,...lines]=svg.current?.querySelectorAll('path')??[],{p,h,t}=rig,go=Math.min(1,Math.abs(p.v)*.22+Math.max(0,h.at)*.5);if(!sun)return
  sun.setAttribute('d',lit(8+between(0,.52,p.at)*12+h.at*(1-p.at)*1.6,0));moon.setAttribute('d',lit(8+(1-between(.48,1,p.at))*12-h.at*p.at*1.2,1));lines.forEach((l,i)=>l.setAttribute('d',ripple(i,go,t)))}
 const step=(n:number)=>{let left=Math.min(.05,(n-rig.last)/1000);rig.last=n;rig.t+=left;const both=[rig.p,rig.h]
  for(;left>0;left-=.004){const d=Math.min(left,.004);for(const s of both){s.v+=((s.go-s.at)*s.k-s.v*2*s.z*Math.sqrt(s.k))*d;s.at+=s.v*d}}
  const busy=rig.h.go>0||both.some(s=>Math.abs(s.go-s.at)>.001||Math.abs(s.v)>.01);if(!busy)both.forEach(s=>{s.at=s.go;s.v=0});draw();rig.raf=busy?requestAnimationFrame(step):0}
 const go=()=>{if(live.current||matchMedia('(prefers-reduced-motion:reduce)').matches){rig.h.go=0;for(const s of [rig.p,rig.h]){s.at=s.go;s.v=0}draw();return}if(!rig.raf){rig.last=performance.now();rig.raf=requestAnimationFrame(step)}}
 useHover(svg,on=>{rig.h.go=+on;go()})
 useEffect(()=>{if(rig.p.go!==+night){rig.p.go=+night;go()}},[night])
 useEffect(()=>()=>{cancelAnimationFrame(rig.raf);rig.raf=0},[])
 return <svg ref={svg} className="moonrise" width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <clipPath id="waterline"><rect x="-4" y="-8" width="32" height="21.4"/></clipPath><g clipPath="url(#waterline)" fill="currentColor"><path d={lit(first?20:8,0)}/><path d={lit(first?8:20,1)}/></g>{[0,1,2].map(i=><path key={i} d={ripple(i,0,0)}/>)}</svg>
}
