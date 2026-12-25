'use client'
// The layer behind every page in Porcelain (the 3D spiral) and Herbarium (the pond), and the words that belong to it: the
// piece at the front, the names round your kit, the kit's total, previous and next. The drawings are in spiral/engine.js
// and pond/engine.js; both answer to the same controls.
// Without WebGL the pages fall back to the pictures.
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import {useSite} from '../store'
import {Btn,Equip,Glyph,Num} from '../ui'
import {nameWidth} from '../model'
import {useChoices} from '../pages/Library'
import {LOOP,beside,spiral,tell,useSpiral,type Api} from './spiral/bridge'

// everything with its own colour, in pieces small enough to change one by one
const TEXT='#header .brand,#header .switchWorld,#header .themeSwitch,.turnHead h1,.turnHead .locate,.pickBtn,.turnCard .by,.turnCard h2,.turnCard .xbtn,.kitSum,.turnStudy .authorship,.turnStudy h1,.turnStudy .intro,.turnStudy .cmd,.turnStudy .xbtn,.turnStudy .facts,.turnStudy .kv,.turnStudy .timeline>*,.turnKit h1,.turnKit .weighs,.turnKit .cmd,.turnKit .tone,#header .mcpBtn,.setting,.hole,.turnSteps .step'
const NONE:number[]=[]
// where the table (Porcelain) and the ring (Herbarium) stand beside those pages' own words: across, up, how large
const aside=(route:string,pond:boolean):number[]|null=>{
 const wide=innerWidth>innerHeight*1.02,short=innerHeight<800
 if(route==='mcp')return !wide?[0,-.32,1]:pond?(short?[.12,.2,.74]:[.12,.14,.82]):[.1,.16,short?.8:.84]
 return route==='guide'?!wide?[0,0,1]:pond?[.46,0,1]:[-.42,0,.9]:null}
// A name beside the ring: its box is slid out along its flower's direction until its nearest point is the same distance
// from the ring as every other name's.
const around=(b:HTMLElement,[x,y]:number[],[c,s]:number[],far:number)=>{const w=b.offsetWidth/2-6,h=b.offsetHeight/2-3;let a=far,z=far+w+h
 for(let i=0;i<14;i++){const d=(a+z)/2;Math.hypot(Math.max(0,Math.abs(c*d)-w),Math.max(0,Math.abs(s*d)-h))<far?a=d:z=d}
 return `translate(${(x+c*z).toFixed(2)}px,${(y+s*z).toFixed(2)}px) translate(-50%,-50%)`}
const useEdge=typeof window==='undefined'?useEffect:useLayoutEffect
export function Spiral(){
 const s=useSite(),{m,mode,route,current,kit,shown,fixed,night,still,toggle,skill,visit,returnPage}=s,sp=useSpiral(),pond=mode===2
 const found=useChoices(),all=useRef<number[]>([])
 if(!all.current.length)all.current=m.byInstalls
 // a skill opened from outside the current list still has its neighbours
 // a search puts its best match at the front
 const ranked=s.query.trim()?m.find(s.query).map(x=>x.j).filter(j=>found.includes(j)):found
 const list=route==='skill'&&!found.includes(current)?all.current:ranked,top=!!s.query.trim()||s.order!=='Installs'||s.category!=='All'
 const host=useRef<HTMLDivElement>(null),tip=useRef<HTMLDivElement>(null),tags=useRef<HTMLDivElement>(null)
 const live=useRef({skill,visit,returnPage});live.current={skill,visit,returnPage}
 // no page here: the same place as the kit, with nothing on it
 const gone=route==='missing'||route==='guide',laid=route==='missing'?NONE:shown,view=gone||route==='mcp'?'kit':['library','skill','kit'].includes(route)?route:'home'
 const [lit,setLit]=useState(false)
 useEffect(()=>{
  let api:Api|null=null,gone=false
  const start=async()=>{
   try{
    const on={hot:(j:number)=>tell({hot:j}),over:(j:number)=>tell({over:j}),open:(j:number)=>live.current.skill(j),leave:()=>live.current.returnPage(),kit:()=>live.current.visit('kit'),
     fail:()=>tell({failed:true,on:false}),frame:()=>follow(),front:(x:number)=>document.getElementById('scene')?.style.setProperty('--front',x.toFixed(1)+'px')}
    if(pond){const {createPond}=await import('./pond/engine.js');if(gone||!host.current)return
     api=createPond(host.current,{ids:m.names,flowers:m.rows.map(r=>r.art.flower),on}) as unknown as Api}
    else{const [{createSpiral},shade]=await Promise.all([import('./spiral/engine.js'),fetch('/objects/porcelain.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})]);if(gone||!host.current)return
     api=createSpiral(host.current,{ids:m.names,shade:new Uint8Array(shade),on}) as unknown as Api}
    ;(host.current as any).spiral=api // for the review scripts
    tell({api});await api.warm();if(!gone){setLit(true);tell({on:true})}
   }catch{if(!gone)tell({failed:true})}
  }
  start()
  const ro=new ResizeObserver(()=>spiral.api?.size());ro.observe(host.current!)
  return ()=>{gone=true;ro.disconnect();api?.destroy();tell({api:null,on:false,hot:-1,over:-1})}
 },[])
 const {api}=sp
 useEffect(()=>{tell({list,loop:pond&&list.length>=LOOP})},[list.join()])
 useEffect(()=>{api?.calm(still||matchMedia('(prefers-reduced-motion: reduce)').matches)},[api,still])
 // Herbarium: night spreads over the water from the switch, and every piece of text changes as the edge passes it. This
 // runs just before the page itself turns, so whatever the edge has not reached yet is held in the old light.
 const was=useRef(night),held=useRef<[HTMLElement,number][]>([]),drop=()=>{held.current.forEach(([e])=>delete e.dataset.tone);held.current=[]}
 const pass=()=>{if(!held.current.length)return;const R=spiral.api?.spread?.();if(R==null){drop();return}for(const [e,d] of held.current){const t=R>d?'night':'day';if(e.dataset.tone!==t)e.dataset.tone=t}}
 useEffect(()=>{if(!api)return
  const b=document.querySelector('.themeSwitch svg')?.getBoundingClientRect(),turned=was.current!==night;was.current=night
  if(!pond||!turned||!b||still||matchMedia('(prefers-reduced-motion: reduce)').matches){api.night(night);return}
  const x=b.x+b.width/2,y=b.y+b.height/2;drop()
  held.current=[...document.querySelectorAll<HTMLElement>(TEXT)].map(e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();return [e,Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)]})
  api.night(night,[x,y]);pass()},[api,night])
 useEffect(()=>drop,[])
 useEffect(()=>{if(!api)return;api.order(list,top&&view==='library');api.kit(laid);api.aside(aside(route,pond));api.show(view,current)},[api,view,route,current,list.join()])
 useEffect(()=>{api?.kit(laid)},[api,laid])
 // taller than wide: the picture thins out behind the words above and below it
 useEffect(()=>{if(!api)return
  const measure=()=>{const el=(q:string)=>document.querySelector(q)?.getBoundingClientRect(),h=el('.turnHead')??(route==='mcp'?el('.tryBox'):pond?el(view==='kit'?'.turnKit h1':'#header'):undefined),c=view==='library'?el('.turnCard'):view==='skill'?el('.turnStudy .authorship'):innerWidth>760||gone?el('.turnKit .kitFoot'):route==='mcp'?el('.tryTotal'):el('.places')
   if(!c||innerWidth>innerHeight*1.02){api.edges(null)
    const n=view==='library'?el('.turnCard h2'):null;api.words?.(view==='library'&&h?[h.right,h.bottom]:[0,0],n?[n.x+n.width/2,n.width/2,innerHeight-n.top+30]:[0,0,0]);return}
   const a=h?h.bottom:-99,b=host.current!.clientHeight-c.top-(view==='skill'?document.getElementById('pages')!.scrollTop:0);api.edges([a-6,a+30,b-6,b+44])}
  measure();addEventListener('resize',measure);const t=setTimeout(measure,400);return ()=>{removeEventListener('resize',measure);clearTimeout(t)}},[api,view,pond?sp.hot:0,pond?shown:0])
 useEffect(()=>{const p=document.getElementById('pages');if(!api||!p)return;const f=()=>{api.scroll(p.scrollTop);if(host.current)host.current.style.translate=route==='mcp'&&innerWidth<=innerHeight*1.02?`0 ${-p.scrollTop}px`:'';host.current?.parentElement?.toggleAttribute('data-away',p.scrollTop>40)};f();p.addEventListener('scroll',f,{passive:true});return ()=>p.removeEventListener('scroll',f)},[api,view,route,current])
 // on a phone a skill's page lies over the picture so that it can scroll, so a tap on the picture lands on the page
 useEffect(()=>{const p=document.getElementById('pages');if(!api||!p||view!=='skill')return
  const tap=(e:MouseEvent)=>{const words=p.querySelector('.turnStudy .authorship');if(words&&e.clientY<words.getBoundingClientRect().top-8&&!(e.target as Element).closest('a,button')&&api.away(e.clientX,e.clientY))live.current.returnPage()}
  p.addEventListener('click',tap);return ()=>p.removeEventListener('click',tap)},[api,view])
 // the piece at the front is the one likely to be opened, so its page is fetched before the click
 const router=useRouter()
 useEffect(()=>{if(view==='home')return;const t=setTimeout(()=>{if(view!=='kit')router.prefetch('/kit');if(view!=='library')router.prefetch('/library');for(const j of view==='skill'?[beside(current,-1),beside(current,1)]:view==='kit'?kit:[sp.over,sp.hot])if(j>=0)router.prefetch('/skills/'+m.names[j])},180);return ()=>clearTimeout(t)},[view,current,sp.hot,sp.over,kit])
 // names stay on their pieces: placed straight from the drawing, not through React
 const follow=()=>{const a=spiral.api,w=host.current?.clientWidth??0;if(!a)return
  pass()
  if(spiral.over>=0&&tip.current){const t=a.where(spiral.over).top,h=tip.current.offsetWidth/2+12;tip.current.style.transform=`translate(${Math.max(h,Math.min(w-h,t[0]))}px,${t[1]-12}px) translate(-50%,-100%)`}
  if(tags.current)for(const b of tags.current.children as unknown as HTMLElement[]){const q=a.seat(Number(b.dataset.i));if(b.className==='hole'){b.style.transform=`translate(${q.at![0]}px,${q.at![1]}px) translate(-50%,-50%)`;continue}const p=q.back?q.top!:q.out;b.style.transform=q.dir?around(b,q.at0!,q.dir,q.far!):q.back?`translate(${p[0]}px,${p[1]-10}px) translate(-50%,-100%)`:`translate(${p[0]}px,${p[1]}px) translateX(-50%)`}}
 useEdge(follow)
 const next=m.suggest(kit),hot=sp.over>=0&&view==='library'?sp.over:sp.hot,prev=beside(current,-1),after=beside(current,1),fig=(j:number)=>'Fig. '+(m.byInstalls.indexOf(j)+1)
 return <div id="spiral" data-view={view} data-lit={lit||undefined}>
  <div className="air"/><div className="air dark"/>
  <div className="stand" ref={host} aria-hidden="true"/>
  {view==='library'&&!sp.failed&&<div className="ramp" role="listbox" tabIndex={0} aria-label={pond?'Skills on the pond. Arrow keys drift along it, Enter opens.':'Skills on the spiral. Arrow keys turn it, Enter opens.'} aria-activedescendant={sp.hot>=0?'on-ramp-'+sp.hot:undefined}
   onKeyDown={e=>{const by={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1,PageDown:11,PageUp:-11}[e.key];if(by){e.preventDefault();e.stopPropagation();e.nativeEvent.stopImmediatePropagation();api?.step(by)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();api?.end(e.key==='Home'?-1:1)}else if(e.key==='Enter'&&sp.hot>=0)skill(sp.hot)}}>
   {list.map(j=><div role="option" id={'on-ramp-'+j} key={j} aria-selected={j===sp.hot} onClick={()=>skill(j)}>{m.names[j]}, {m.rows[j].maker}</div>)}</div>}
  {view==='kit'&&!gone&&!sp.failed&&<div className="places" ref={tags}>{shown.map((j,i)=><div className="setting" key={j} data-i={i} data-lit={sp.over===j||undefined} onPointerEnter={e=>{if(e.pointerType==='mouse')api?.lift(j)}} onPointerLeave={()=>api?.lift(-1)}><button type="button" onClick={()=>skill(j)}><span>{m.names[j]}</span><small><Num v={m.tokens[j]} k/> tokens</small></button>
     {!fixed&&<button type="button" className="takeOut" aria-label={'Remove '+m.names[j]+' from kit'} onClick={()=>{api?.lift(-1);toggle(j)}}><Glyph name="minus" size={14}/></button>}</div>)}
   {pond&&!fixed&&kit.length<6&&next>=0&&<button type="button" className="hole" key="hole" data-i={kit.length} tabIndex={-1} aria-hidden="true" onClick={()=>toggle(next)}><Glyph name="add" size={18}/></button>}
   {!fixed&&kit.length<6&&next>=0&&<div className="setting offer" key="add" data-i={kit.length}><button type="button" aria-label={'Add '+m.names[next]} onClick={()=>toggle(next)}><span><Glyph name="add" size={14}/>{m.names[next]}</span></button></div>}</div>}
  <div className="pieceTip" ref={tip} data-on={sp.over>=0&&view==='library'||undefined}>{sp.over>=0&&m.names[sp.over]}</div>
  {(view==='library'||view==='skill'&&!sp.failed)&&<button type="button" className="kitSum" onClick={()=>visit('kit')}><strong><Num v={m.cost(kit)} k/></strong><span>Your kit</span></button>}
  {view==='skill'&&<div className="turnSteps"><Btn label={pond&&prev>=0?'Previous, '+fig(prev):'Previous'} className="step prev" href={m.link(prev)} disabled={prev<0} onClick={()=>visit('skill',prev,true)}><Glyph name="left" size={24}/>{pond&&prev>=0&&<i>{fig(prev)}</i>}</Btn><Btn label={pond&&after>=0?'Next, '+fig(after):'Next'} className="step next" href={m.link(after)} disabled={after<0} onClick={()=>visit('skill',after,true)}>{pond&&after>=0&&<i>{fig(after)}</i>}<Glyph name="right" size={24}/></Btn></div>}
 </div>
}

// The piece at the front of the ramp. Every line has its own fixed place and the name is always one line, so nothing
// here moves from one piece to the next.
export function Card({none}:{none:boolean}){
 const {m,mode,skill,setQuery,setCategory}=useSite(),sp=useSpiral(),j=sp.hot
 if(none)return <div className="turnCard"><p className="by">No matches</p><h2>Nothing here</h2><div className="acts"><Btn label="Show all" className="xbtn solid" onClick={()=>{setQuery('');setCategory('All')}}>Show all</Btn></div></div>
 if(j<0)return <div className="turnCard"/>
 const r=m.rows[j]
 return <div className="turnCard"><p className="by">{mode===2&&<i>Fig. {m.byInstalls.indexOf(j)+1}</i>}{r.maker}{r.installCount!=null&&<>, <Num v={r.installCount} f="compact"/> installs</>}</p>
  <h2 key={j} style={{['--ems' as string]:nameWidth(r.id,true).toFixed(2)}}>{r.id}</h2>
  <div className="acts"><Equip j={j} large/><Btn label={'Open '+r.id} href={m.link(j)} className="xbtn" onClick={()=>skill(j)}>Open</Btn></div></div>
}
