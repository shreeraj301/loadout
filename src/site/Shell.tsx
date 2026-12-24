'use client'
// The frame around every page: the world's home scene, the page layer, header, tools, pager, the pane, the notice
// and the world switcher. Same DOM and class names as the old reader, so the existing styles apply unchanged.
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Menu} from '@base-ui/react/menu'
import {Switch} from '@base-ui/react/switch'
import {SiteProvider,useSite} from './store'
import {Btn,Glyph,Num,Pager} from './ui'
import {WORLDS,BODY,ROUTE_LABEL} from './model'
import type {Snapshot} from '../catalog'
import {EmbossHome,KitDock} from './worlds/Emboss'
import {ObjectsHome} from './worlds/Objects'
import {GardenHome} from './worlds/Garden'
import {BalanceHome,Beam,useTilt} from './worlds/Balance'
import {useSwing} from './worlds/swing'
import {Panes} from './Panes'
import {Gate} from './Gate'
import {Logo} from './Logo'
import {Swatches} from './Swatches'
import {LibraryIcon,SkyIcon} from './HeaderIcons'
import {Flight} from './worlds/Flight'
import {Spiral} from './worlds/Spiral'
import {beside,spiral} from './worlds/spiral/bridge'

const esvg=(inner:string,size=20,view=24)=><svg width={size} height={size} viewBox={`0 0 ${view} ${view}`} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" fill="none" aria-hidden="true" dangerouslySetInnerHTML={{__html:inner}}/>
function Header({switching,setSwitching}:{switching:boolean,setSwitching:(b:boolean)=>void}){
 const s=useSite(),{mode,route,kit,openPane,visit,night,theme,still}=s
 const own=mode!==2 // worlds whose own header is built
 const cur=(k:string)=>route===k||(k==='library'&&route==='skill')?'page':undefined
 return <header id="header">
  <Btn label="Loadout" onClick={()=>route==='home'?openPane('about'):visit('home')} className="brand"><Logo/></Btn>
  <nav className="nav">
   <button type="button" aria-label="Library" className="underline" aria-current={cur('library')} onClick={()=>openPane('library')}>{own&&<LibraryIcon still={still} size={20}/>}Library</button>
  </nav>
  <div className="right row">
   <Btn label="Library" onClick={()=>visit('library')} aria-current={cur('library')} className="smalllib">{own?<LibraryIcon still={still}/>:'Library'}</Btn>
   <WorldMenu open={switching} setOpen={setSwitching}/>
   {own?<Switch.Root className="themeSwitch" checked={night} onCheckedChange={theme} aria-label="Dark theme">{mode===3&&<i className="cord"/>}{mode===1?<i className="sunpath"><b/></i>:mode===3?<SkyIcon sun={night} still={still}/>:<><SkyIcon sun still={still} size={16}/><SkyIcon sun={false} still={still} size={16}/></>}<Switch.Thumb className="themeThumb"/></Switch.Root>
   :<Btn label="Your kit" onClick={()=>openPane('kit')} className="kitbtn"><Glyph name="kit" size={16}/> Kit <span><Num v={kit.length}/>/6</span></Btn>}
   <Btn label="Menu" onClick={()=>openPane('menu')} className="quick"><Glyph name="menu"/></Btn>
  </div>
 </header>
}

function Base(){
 const s=useSite(),{route,mode,night,theme}=s
 return <div className="base">
  {route==='skill'&&mode===2&&<div id="xbottom"><Pager/></div>}
  {mode===2&&<div className="tools" id="tools">
   <Btn label={night?'Light theme':'Dark theme'} tip onClick={theme}><Glyph name={night?'sun':'moon'} size={18}/></Btn>
  </div>}
  <div id="returnGate"></div>
 </div>
}

// The world switcher: a menu under the header button. Opens on hover, click, tap, Enter or V; Base UI handles the
// keyboard, focus and dismissal. The popup is portalled to <body>, so it takes each world's type and colours.
const SWITCH_ART=['tides','form1','leaf0','pivot']
function WorldMenu({open,setOpen}:{open:boolean,setOpen:(b:boolean)=>void}){
 const {mode,setMode,still}=useSite(),first=useRef(mode),moved=first.current!==mode||undefined
 const pick=(i:number)=>{if(i!==mode){setMode(i);if(!still)document.getElementById('scene')?.animate([{opacity:.12},{opacity:1}],{duration:460,easing:'ease-out'})}}
 return <Menu.Root open={open} onOpenChange={setOpen} modal={false}>
  <Menu.Trigger className="switchWorld" aria-label={'World: '+WORLDS[mode]} openOnHover delay={80} closeDelay={180}><Swatches open={open} world={mode} still={still}/><span key={mode} className={moved?'swapped':undefined}>{WORLDS[mode]}</span></Menu.Trigger>
  <Menu.Portal><Menu.Positioner className="worldPos" side="bottom" align="end" sideOffset={8} collisionPadding={16}>
   <Menu.Popup className="drop worldDrop" onKeyDown={e=>{if(e.key.toLowerCase()==='v'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopPropagation();setOpen(false)}}}><Menu.RadioGroup value={mode} onValueChange={pick} aria-label="World">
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
 const [switching,setSwitching]=useStateBool(),tilt=useTilt()
 useSwing(mode===3)
 // body classes drive the world's whole look, as before
 useEffect(()=>{document.body.className=BODY[mode]+(night?' night':'')+(still?' frozen':'')+(route!=='home'?' sub':'')},[mode,night,still,route])
 useEffect(()=>{document.title=(route==='home'?'Loadout':route==='skill'?m.names[current]:ROUTE_LABEL[route]||'Not found')+' / '+WORLDS[mode]},[route,current,mode,m])
 // page entrance, as before: a short rise when the page changes
 const pages=useRef<HTMLDivElement>(null),lastKey=useRef('')
 useEffect(()=>{
  const key=route+':'+current
  if(lastKey.current&&lastKey.current!==key&&pages.current){pages.current.scrollTop=0;if(!still&&route!=='home'){const wait=mode===1&&route==='skill'&&!lastKey.current.startsWith('skill') // Porcelain: the piece flies in first, then the words
   pages.current.animate([{opacity:wait?0:.18,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:wait?460:360,delay:wait?420:0,fill:'backwards',easing:'cubic-bezier(.2,.68,.24,1)'})};if(route!=='home')pages.current.focus({preventScroll:true})}
  lastKey.current=key
 },[route,current,still])
 useKeys(()=>setSwitching(!switching))
 return <><div id="experience" inert={s.choosing||undefined}>
  <main id="scene" tabIndex={-1} style={mode===3?{['--tilt' as string]:tilt+'deg'}:undefined}>
   <section id="emboss" hidden={mode!==0}>{mode===0&&<EmbossHome/>}</section>
   <section id="objects" hidden={mode!==1}>{mode===1&&<ObjectsHome/>}</section>
   <section id="garden" hidden={mode!==2}>{mode===2&&<GardenHome/>}</section>
   <section id="balance" hidden={mode!==3}>{mode===3&&<BalanceHome/>}</section>
   {mode===1&&<Spiral/>}
   <div id="pages" tabIndex={-1} data-page={route} ref={pages}>{route==='home'?null:children}</div>
   <div className="noise"></div>
   <Header switching={switching} setSwitching={setSwitching}/>
   <Base/>
   {mode===0&&<KitDock/>}
   {mode===3&&route!=='home'&&route!=='kit'&&<Beam/>}
   {mode===3&&<Flight kit={s.kit} where={route+s.current} still={s.still} art={j=>s.m.rows[j].art.weight}/>}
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
  const note=()=>{menuOpen=!!document.querySelector('.drop[data-open]')}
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
    if(s.route==='library'&&s.mode===1){e.preventDefault();spiral.api?.step(v);return}
    if(s.route!=='home'){if(s.route==='skill'){e.preventDefault();const to=s.mode===3?s.m.beside(s.current,v):s.mode===1&&spiral.on?beside(s.current,v):(s.current+n+v)%n;if(to>=0)s.visit('skill',to,true)}return}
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
