'use client'
// The frame around every page: the world's home scene, the page layer, header, tools, pager, the pane, the notice
// and the world switcher. Same DOM and class names as the old reader, so the existing styles apply unchanged.
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Menu} from '@base-ui/react/menu'
import {SiteProvider,useSite} from './store'
import {Btn,Glyph,Num} from './ui'
import {WORLDS,BODY,ROUTE_LABEL} from './model'
import type {Snapshot} from '../catalog'
import {EmbossHome} from './worlds/Emboss'
import {ObjectsHome} from './worlds/Objects'
import {GardenHome} from './worlds/Garden'
import {BalanceHome} from './worlds/Balance'
import {Panes} from './Panes'
import {Gate} from './Gate'
import {Logo} from './Logo'

const esvg=(inner:string,size=20,view=24)=><svg width={size} height={size} viewBox={`0 0 ${view} ${view}`} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" fill="none" aria-hidden="true" dangerouslySetInnerHTML={{__html:inner}}/>
const petal=(active:number,size=28)=>esvg(WORLDS.map((_,i)=>`<path d="M15 15 C10 15 2 14 2 7.7 C2 .2 13 -1 14.25 9.7 Z" transform="rotate(${90*i} 16 16)" fill="${(active<0||i===active)?'currentColor':'none'}" stroke-width="1.5"/>`).join(''),size,32)
function Header({switching,setSwitching}:{switching:boolean,setSwitching:(b:boolean)=>void}){
 const s=useSite(),{mode,route,kit,openPane,visit}=s
 const cur=(k:string)=>route===k||(k==='library'&&route==='skill')?'page':undefined
 return <header id="header">
  <Btn label="Loadout" onClick={()=>route==='home'?openPane('about'):visit('home')} className="brand"><Logo/></Btn>
  <nav className="nav">
   <button type="button" title="Library" aria-label="Library" className="underline" aria-current={cur('library')} onClick={()=>openPane('library')}>Library</button>
  </nav>
  <div className="right row">
   <Btn label="Library" onClick={()=>visit('library')} className="smalllib">Library</Btn>
   <WorldMenu open={switching} setOpen={setSwitching}/>
   <Btn label="Your kit" onClick={()=>openPane('kit')} className="kitbtn"><Glyph name="kit" size={16}/> Kit <span><Num v={kit.length}/>/6</span></Btn>
   <Btn label="Menu" onClick={()=>openPane('menu')} className="quick"><Glyph name="menu"/></Btn>
  </div>
 </header>
}

function Base(){
 const s=useSite(),{route,current,m,night,theme,visit,returnPage,backTo}=s
 const back=backTo()
 return <div className="base">
  {route!=='home'&&<div id="xbottom">{route==='skill'
   ?<><Btn label="Previous skill" onClick={()=>visit('skill',(current+m.rows.length-1)%m.rows.length,true)}><Glyph name="left" size={16}/></Btn><Num v={current+1} f="pad"/> / {m.pad(m.rows.length-1)}<Btn label="Next skill" onClick={()=>visit('skill',(current+1)%m.rows.length,true)}><Glyph name="right" size={16}/></Btn></>
   :<Btn label={'Back to '+ROUTE_LABEL[back.route]} onClick={returnPage} className="xback"><Glyph name="left" size={16}/>{back.route==='skill'?m.names[back.current]:ROUTE_LABEL[back.route]}</Btn>}</div>}
  <div className="tools" id="tools">
   <Btn label={night?'Light theme':'Dark theme'} onClick={theme}><Glyph name={night?'sun':'moon'} size={18}/></Btn>
  </div>
  <div id="returnGate"></div>
 </div>
}

// The world switcher: a menu under the header button. Opens on hover, click, tap, Enter or V; Base UI handles the
// keyboard, focus and dismissal. The popup is portalled to <body>, so it takes each world's type and colours.
const SWITCH_ART=['tides','form1','leaf0','pivot']
function WorldMenu({open,setOpen}:{open:boolean,setOpen:(b:boolean)=>void}){
 const {mode,setMode,still}=useSite()
 const pick=(i:number)=>{if(i!==mode){setMode(i);if(!still)document.getElementById('scene')?.animate([{opacity:.12},{opacity:1}],{duration:460,easing:'ease-out'})}}
 return <Menu.Root open={open} onOpenChange={setOpen} modal={false}>
  <Menu.Trigger className="switchWorld" aria-label={'World: '+WORLDS[mode]} openOnHover delay={80} closeDelay={180}>{petal(mode,22)}<span>{WORLDS[mode]}</span>{esvg('<path d="M6 9l6 6 6-6"/>',14)}</Menu.Trigger>
  <Menu.Portal><Menu.Positioner className="worldPos" side="bottom" align="end" sideOffset={8} collisionPadding={16}>
   <Menu.Popup className="worldDrop" onKeyDown={e=>{if(e.key.toLowerCase()==='v'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopPropagation();setOpen(false)}}}><Menu.RadioGroup value={mode} onValueChange={pick} aria-label="World">
    {WORLDS.map((w,i)=><Menu.RadioItem key={w} value={i} closeOnClick className="worldItem">
     <span className="worldThumb"><img draggable={false} alt="" src={`/objects/${SWITCH_ART[i]}.webp`}/></span><span>{w}</span>
     <Menu.RadioItemIndicator className="worldTick">{esvg('<path d="M4 12l5 5L20 6"/>',16)}</Menu.RadioItemIndicator>
    </Menu.RadioItem>)}
   </Menu.RadioGroup></Menu.Popup>
  </Menu.Positioner></Menu.Portal>
 </Menu.Root>
}

function Chrome({children}:{children:ReactNode}){
 const s=useSite(),{mode,night,still,route,current,m,pane,notice}=s
 const [switching,setSwitching]=useStateBool()
 // body classes drive the world's whole look, as before
 useEffect(()=>{document.body.className=BODY[mode]+(night?' night':'')+(still?' frozen':'')+(route!=='home'?' sub':'')},[mode,night,still,route])
 useEffect(()=>{document.title=(route==='home'?'Loadout':route==='skill'?m.names[current]:ROUTE_LABEL[route]||'Not found')+' / '+WORLDS[mode]},[route,current,mode,m])
 // page entrance, as before: a short rise when the page changes
 const pages=useRef<HTMLDivElement>(null),lastKey=useRef('')
 useEffect(()=>{
  const key=route+':'+current
  if(lastKey.current&&lastKey.current!==key&&pages.current){pages.current.scrollTop=0;if(!still&&route!=='home')pages.current.animate([{opacity:.18,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.68,.24,1)'});if(route!=='home')pages.current.focus({preventScroll:true})}
  lastKey.current=key
 },[route,current,still])
 useKeys(()=>setSwitching(!switching))
 return <><div id="experience" inert={s.choosing||undefined}>
  <main id="scene" tabIndex={-1}>
   <section id="emboss" hidden={mode!==0}>{mode===0&&<EmbossHome/>}</section>
   <section id="objects" hidden={mode!==1}>{mode===1&&<ObjectsHome/>}</section>
   <section id="garden" hidden={mode!==2}>{mode===2&&<GardenHome/>}</section>
   <section id="balance" hidden={mode!==3}>{mode===3&&<BalanceHome/>}</section>
   <div id="pages" tabIndex={-1} data-page={route} ref={pages}>{route==='home'?null:children}</div>
   <div className="noise"></div>
   <Header switching={switching} setSwitching={setSwitching}/>
   <Base/>
  </main>
  <Panes/>
  <div id="notice" role="status" hidden={!notice}>{notice}</div>
  <div id="liveTitle" aria-live="polite">{s.choosing?'':WORLDS[mode]}</div>
 </div>{s.choosing&&<Gate/>}</>
}
function useStateBool(){return useState(false)}

// Keyboard, as before: 1 to 4 worlds, V switcher, T theme, M motion, F fullscreen, K kit, / or L library,
// [ ] previous or next world, Escape back, arrows step through skills.
function useKeys(toggleSwitch:()=>void){
 const s=useSite()
 const ref=useRef(s);ref.current=s
 const sw=useRef(toggleSwitch);sw.current=toggleSwitch
 useEffect(()=>{
  // noted before the menu's own Escape handler closes it, so one Escape never also leaves the page
  let menuOpen=false
  const note=()=>{menuOpen=!!document.querySelector('.worldDrop[data-open]')}
  const onKey=(e:KeyboardEvent)=>{
   const s=ref.current,t=e.target as HTMLElement
   if(s.choosing)return
   if(e.ctrlKey||e.metaKey||e.altKey||t.tagName==='SELECT')return
   if(menuOpen&&e.key.toLowerCase()!=='v')return
   if(['INPUT','TEXTAREA'].includes(t.tagName)){if(e.key==='Escape'&&!s.pane)t.blur();return}
   if(s.pane)return
   const k=e.key.toLowerCase()
   if(k==='v'){e.preventDefault();sw.current();return}
   if(k.length===1&&'1234'.includes(k)){s.setMode(Number(k)-1);return}
   if(k==='t')s.theme();if(k==='m')s.motion()
   if(k==='f'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>s.flash('Use your browser’s fullscreen control'))}
   if(k==='k')s.visit('kit')
   if(k==='/'||k==='l'){e.preventDefault();s.visit('library');setTimeout(()=>document.getElementById('find')?.focus(),60)}
   if(k==='[')s.setMode((s.mode+3)%4);if(k===']')s.setMode((s.mode+1)%4)
   if(k==='escape'&&s.route!=='home'){s.returnPage();return}
   if(k==='arrowleft'||k==='arrowright'){
    const v=k==='arrowleft'?-1:1,n=s.m.rows.length
    if(s.route!=='home'){if(s.route==='skill'){e.preventDefault();s.visit('skill',(s.current+n+v)%n,true)}return}
    e.preventDefault()
    if(s.mode===1)s.setIdx(i=>(i+v+n)%n)
    else if(s.mode===2){const h=s.m.home.slice(0,10),k2=h.indexOf(s.plant);s.setPlant(h[((k2<0?0:k2)+v+h.length)%h.length])}
    else s.setMode((s.mode+v+4)%4)
   }
  }
  document.addEventListener('keydown',note,true)
  document.addEventListener('keydown',onKey)
  return ()=>{document.removeEventListener('keydown',note,true);document.removeEventListener('keydown',onKey)}
 },[])
}

export default function Shell({snap,children}:{snap:Snapshot,children:ReactNode}){
 return <SiteProvider snap={snap}><Chrome>{children}</Chrome></SiteProvider>
}
