'use client'
// Porcelain's own layer: the 3D spiral behind every page, and the words that belong to it (the piece at the front, the
// names round your kit, the kit's total, previous and next). The drawing itself is in spiral/engine.js.
// Without WebGL the pages fall back to the pictures.
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import {useSite} from '../store'
import {Btn,Equip,Glyph,Num} from '../ui'
import {nameWidth} from '../model'
import {useChoices} from '../pages/Library'
import {beside,spiral,tell,useSpiral,type Api} from './spiral/bridge'

const useEdge=typeof window==='undefined'?useEffect:useLayoutEffect
export function Spiral(){
 const s=useSite(),{m,route,current,kit,night,still,toggle,skill,visit,returnPage}=s,sp=useSpiral()
 const found=useChoices(),all=useRef<number[]>([])
 if(!all.current.length)all.current=m.rows.map((_,j)=>j).sort((a,b)=>(m.rows[b].installCount??-1)-(m.rows[a].installCount??-1)||a-b)
 // a skill opened from outside the current list still has its neighbours
 // a search puts its best match at the front
 const ranked=s.query.trim()?m.find(s.query).map(x=>x.j).filter(j=>found.includes(j)):found
 const list=route==='skill'&&!found.includes(current)?all.current:ranked,top=!!s.query.trim()||s.order!=='Installs'||s.category!=='All'
 const host=useRef<HTMLDivElement>(null),tip=useRef<HTMLDivElement>(null),tags=useRef<HTMLDivElement>(null)
 const live=useRef({skill,visit,returnPage});live.current={skill,visit,returnPage}
 const view=['library','skill','kit'].includes(route)?route:'home'
 const [lit,setLit]=useState(false)
 useEffect(()=>{
  let api:Api|null=null,gone=false
  const start=async()=>{
   try{
    const [{createSpiral},shade]=await Promise.all([import('./spiral/engine.js'),fetch('/objects/porcelain.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})])
    if(gone||!host.current)return
    api=createSpiral(host.current,{ids:m.names,shade:new Uint8Array(shade),on:{
     hot:(j:number)=>tell({hot:j}),over:(j:number)=>tell({over:j}),open:(j:number)=>live.current.skill(j),leave:()=>live.current.returnPage(),kit:()=>live.current.visit('kit'),
     fail:()=>tell({failed:true,on:false}),frame:()=>follow()}}) as unknown as Api
    ;(host.current as any).spiral=api // for the review scripts
    tell({api});await api.warm();if(!gone){setLit(true);tell({on:true})}
   }catch{if(!gone)tell({failed:true})}
  }
  // on the home page it gets ready quietly, once the page itself is done
  const soon=view==='home'?setTimeout(start,900):(start(),0)
  const ro=new ResizeObserver(()=>spiral.api?.size());ro.observe(host.current!)
  return ()=>{gone=true;clearTimeout(soon);ro.disconnect();api?.destroy();tell({api:null,on:false,hot:-1,over:-1})}
 },[])
 const {api}=sp
 useEffect(()=>{tell({list})},[list.join()])
 useEffect(()=>{api?.calm(still||matchMedia('(prefers-reduced-motion: reduce)').matches)},[api,still])
 useEffect(()=>{api?.night(night)},[api,night])
 useEffect(()=>{if(!api)return;api.order(list,top&&view==='library');api.kit(kit);api.show(view,current)},[api,view,current,list.join()])
 useEffect(()=>{api?.kit(kit)},[api,kit])
 // taller than wide: the picture thins out behind the words above and below it
 useEffect(()=>{if(!api)return
  const measure=()=>{const el=(q:string)=>document.querySelector(q)?.getBoundingClientRect(),h=el('.turnHead'),c=view==='library'?el('.turnCard'):view==='skill'?el('.turnStudy .authorship'):innerWidth>760?el('.turnKit .kitFoot'):el('.places')
   if(!c||innerWidth>innerHeight*1.02){api.edges(null);return}
   const a=h?h.bottom:-99,b=host.current!.clientHeight-c.top-(view==='skill'?document.getElementById('pages')!.scrollTop:0);api.edges([a-6,a+30,b-6,b+44])}
  measure();addEventListener('resize',measure);const t=setTimeout(measure,400);return ()=>{removeEventListener('resize',measure);clearTimeout(t)}},[api,view])
 useEffect(()=>{const p=document.getElementById('pages');if(!api||!p)return;const f=()=>api.scroll(p.scrollTop);f();p.addEventListener('scroll',f,{passive:true});return ()=>p.removeEventListener('scroll',f)},[api,view,current])
 // the piece at the front is the one likely to be opened, so its page is fetched before the click
 const router=useRouter()
 useEffect(()=>{if(view==='home')return;const t=setTimeout(()=>{if(view!=='kit')router.prefetch('/kit');if(view!=='library')router.prefetch('/library');for(const j of view==='skill'?[beside(current,-1),beside(current,1)]:view==='kit'?kit:[sp.over,sp.hot])if(j>=0)router.prefetch('/skills/'+m.names[j])},180);return ()=>clearTimeout(t)},[view,current,sp.hot,sp.over,kit])
 // names stay on their pieces: placed straight from the drawing, not through React
 const follow=()=>{const a=spiral.api,w=host.current?.clientWidth??0;if(!a)return
  if(spiral.over>=0&&tip.current){const t=a.where(spiral.over).top,h=tip.current.offsetWidth/2+12;tip.current.style.transform=`translate(${Math.max(h,Math.min(w-h,t[0]))}px,${t[1]-12}px) translate(-50%,-100%)`}
  if(tags.current)for(const b of tags.current.children as unknown as HTMLElement[]){const q=a.seat(Number(b.dataset.i)),p=q.back?q.top:q.out;b.style.transform=q.back?`translate(${p[0]}px,${p[1]-10}px) translate(-50%,-100%)`:`translate(${p[0]}px,${p[1]}px) translateX(-50%)`}}
 useEdge(follow)
 const next=m.suggest(kit),hot=sp.over>=0&&view==='library'?sp.over:sp.hot,prev=beside(current,-1),after=beside(current,1)
 return <div id="spiral" data-view={view} data-lit={lit||undefined}>
  <div className="air"/><div className="air dark"/>
  <div className="stand" ref={host} aria-hidden="true"/>
  {view==='library'&&!sp.failed&&<div className="ramp" role="listbox" tabIndex={0} aria-label="Skills on the spiral. Arrow keys turn it, Enter opens." aria-activedescendant={sp.hot>=0?'on-ramp-'+sp.hot:undefined}
   onKeyDown={e=>{const by={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1,PageDown:11,PageUp:-11}[e.key];if(by){e.preventDefault();e.stopPropagation();e.nativeEvent.stopImmediatePropagation();api?.step(by)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();api?.end(e.key==='Home'?-1:1)}else if(e.key==='Enter'&&sp.hot>=0)skill(sp.hot)}}>
   {list.map(j=><div role="option" id={'on-ramp-'+j} key={j} aria-selected={j===sp.hot} onClick={()=>skill(j)}>{m.names[j]}, {m.rows[j].maker}</div>)}</div>}
  {view==='kit'&&!sp.failed&&<div className="places" ref={tags}>{kit.map((j,i)=><div className="setting" key={j} data-i={i} data-lit={sp.over===j||undefined} onPointerEnter={e=>{if(e.pointerType==='mouse')api?.lift(j)}} onPointerLeave={()=>api?.lift(-1)}><button type="button" aria-label={'Open '+m.names[j]} onClick={()=>skill(j)}><span>{m.names[j]}</span><small><Num v={m.tokens[j]} k/> tokens</small></button>
     <button type="button" className="takeOut" aria-label={'Remove '+m.names[j]+' from kit'} onClick={()=>{api?.lift(-1);toggle(j)}}><Glyph name="minus" size={14}/></button></div>)}
   {kit.length<6&&next>=0&&<div className="setting offer" key="add" data-i={kit.length}><button type="button" aria-label={'Add '+m.names[next]} onClick={()=>toggle(next)}><span><Glyph name="add" size={14}/>{m.names[next]}</span></button></div>}</div>}
  <div className="pieceTip" ref={tip} data-on={sp.over>=0&&view==='library'||undefined}>{sp.over>=0&&m.names[sp.over]}</div>
  {view!=='kit'&&!(sp.failed&&view!=='home')&&<button type="button" className="kitSum" aria-label="Your kit" onClick={()=>visit('kit')}><strong><Num v={m.cost(kit)} k/></strong><span>Your kit</span></button>}
  {view==='skill'&&<div className="turnSteps"><Btn label="Previous" className="step prev" disabled={prev<0} onClick={()=>visit('skill',prev,true)}><Glyph name="left" size={24}/></Btn><Btn label="Next" className="step next" disabled={after<0} onClick={()=>visit('skill',after,true)}><Glyph name="right" size={24}/></Btn></div>}
 </div>
}

// The piece at the front of the ramp. Every line has its own fixed place and the name is always one line, so nothing
// here moves from one piece to the next.
export function Card({none}:{none:boolean}){
 const {m,skill,setQuery,setCategory}=useSite(),sp=useSpiral(),j=sp.hot
 if(none)return <div className="turnCard"><p className="by">No matches</p><h2>Nothing here</h2><div className="acts"><Btn label="Show all" className="xbtn solid" onClick={()=>{setQuery('');setCategory('All')}}>Show all</Btn></div></div>
 if(j<0)return <div className="turnCard"/>
 const r=m.rows[j]
 return <div className="turnCard"><p className="by">{r.maker}{r.installCount!=null&&<>, <Num v={r.installCount} f="compact"/> installs</>}</p>
  <h2 key={j} style={{['--ems' as string]:nameWidth(r.id,true).toFixed(2)}}>{r.id}</h2>
  <div className="acts"><Equip j={j} large/><Btn label={'Open '+r.id} className="xbtn" onClick={()=>skill(j)}>Open</Btn></div></div>
}
