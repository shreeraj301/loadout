'use client'
// One store for the whole site: the visitor's world, theme per world, still mode and kit (saved, as before, under
// loadout:visitor:1), plus session-only state (task, library filters, rules search, pasted stack). Task and stack
// text are never saved or put in a URL.
import {createContext,useContext,useEffect,useMemo,useRef,useState,useCallback,type ReactNode} from 'react'
import {usePathname,useRouter} from 'next/navigation'
import type {Snapshot} from '../catalog'
import {model,OWN_NIGHT,SLOTS,type Model} from './model'

export type Pane={kind:'menu'|'about'|'lab'|'inspect',j?:number}|null
const KEY='loadout:visitor:1'

function routeOf(path:string,m:Model):{route:string,current:number}{
 const [key,slug]=path.replace(/^\//,'').split('/')
 if(key==='skills'){const j=m.at(m.snap.aliases[slug]||slug);return j>=0?{route:'skill',current:j}:{route:'missing',current:m.snap.focus}}
 if(!key)return {route:'home',current:m.snap.focus}
 return {route:['library','kit','test','rules','map','duel','scan'].includes(key)?key:'missing',current:m.snap.focus}
}
const pathOf=(key:string,j:number,m:Model)=>key==='home'?'/':key==='skill'?'/skills/'+m.names[j]:'/'+key

function useSiteState(snap:Snapshot){
 const m=useMemo(()=>model(snap),[snap])
 const router=useRouter(),path=usePathname()||'/'
 const {route,current}=routeOf(path,m)
 // saved preference (read after mount; the server renders Blind Emboss)
 const [mode,setMode]=useState(0)
 const [themes,setThemes]=useState(OWN_NIGHT.slice())
 const [still,setStill]=useState(false)
 const [kit,setKit]=useState<number[]>(()=>snap.startingKit.map(m.at).filter(j=>j>=0))
 const [ready,setReady]=useState(false)
 // first visit: no saved world yet, so the Aperture entrance is shown (the server renders it; CSS hides it unless the
 // early script in the layout found no saved world)
 const [choosing,setChoosing]=useState(true)
 useEffect(()=>{
  let p:any=null;try{p=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const known=!!(p&&p.version===1&&Number.isInteger(p.mode)&&p.mode>=0&&p.mode<4)
  setChoosing(!known)
  if(!known)document.documentElement.classList.add('gating')
  if(p&&p.version===1){
   if(known)setMode(p.mode)
   if(Array.isArray(p.themes)&&p.themes.length===4)setThemes(p.themes.map((b:unknown,i:number)=>typeof b==='boolean'?b:OWN_NIGHT[i]))
   setStill(typeof p.still==='boolean'?p.still:reduce)
   if(Array.isArray(p.kit))setKit([...new Set(p.kit as string[])].map(m.at).filter(j=>j>=0).slice(0,SLOTS))
  }else setStill(reduce)
  setReady(true)
  document.documentElement.classList.remove('pending')
 },[m])
 const gate=useRef(1)
 useEffect(()=>{
  if(!ready)return
  try{const old=JSON.parse(localStorage.getItem(KEY)||'{}');if(Number.isInteger(old.gate))gate.current=old.gate}catch{}
  try{localStorage.setItem(KEY,JSON.stringify({version:1,mode:choosing?-1:mode,gate:gate.current,kit:kit.map(j=>m.names[j]),themes,still}))}catch{}
 },[ready,choosing,mode,themes,still,kit,m])
 const enter=useCallback((n:number)=>{setMode(n);setChoosing(false);document.documentElement.classList.remove('gating')},[])

 const [task,setTask]=useState('')
 const [hover,setHover]=useState(-1)
 const [pane,setPane]=useState<Pane>(null)
 const [notice,setNotice]=useState<string|null>(null)
 const noticeTimer=useRef<number|undefined>(undefined)
 const flash=useCallback((text:string,ms=1800)=>{clearTimeout(noticeTimer.current);setNotice(text);noticeTimer.current=window.setTimeout(()=>setNotice(null),ms)},[])
 // library, rules, scan, duel: kept across pages for the session, as before
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All'),[order,setOrder]=useState('Installs')
 const [phrase,setPhrase]=useState(''),[stackText,setStackText]=useState('')
 const [partners,setPartners]=useState<[number,number]>(()=>[0,m.at(snap.skills[0].compare)])
 const [detailTab,setDetailTab]=useState('Label')
 const [idx,setIdx]=useState(Math.max(0,snap.home.length?m.at(snap.home[0]):0))
 const [plant,setPlant]=useState(Math.max(0,m.at(snap.home[0])))
 // in-site history, for "Back to ..." and Escape
 const transit=useRef<{j:number,rect:DOMRect}|null>(null)
 const trail=useRef<{route:string,current:number}[]>([])
 const last=useRef({route,current})
 useEffect(()=>{
  const prev=last.current
  if(prev.route!==route||prev.current!==current){
   if(route==='home')trail.current=[]
   else if(trail.current.at(-1)?.route===route&&trail.current.at(-1)?.current===current)trail.current.pop()
   else if(prev.route!==route)trail.current.push(prev)
   last.current={route,current}
  }
 },[route,current])

 const visit=useCallback((key:string,j=current,replace=false)=>{
  setPane(null)
  if(key==='skill'&&route!=='skill')setDetailTab('Label')
  if(key==='skill'){setIdx(j);setPlant(j)}
  const to=pathOf(key,j,m)
  replace?router.replace(to,{scroll:false}):router.push(to,{scroll:false})
 },[current,route,m,router])
 const skill=useCallback((j:number)=>visit('skill',j),[visit])
 const returnPage=useCallback(()=>{
  const back=trail.current.at(-1)
  if(back){router.back();return}
  visit(route==='skill'?'library':'home',current,true)
 },[router,visit,route,current])
 const backTo=()=>trail.current.at(-1)||{route:'home',current}

 const toggle=useCallback((j:number)=>{
  setKit(k=>{
   if(!k.includes(j)&&k.length>=SLOTS){flash('Kit is full. Remove a skill to equip '+m.names[j]+'.');return k}
   const next=k.includes(j)?k.filter(x=>x!==j):k.concat(j)
   const on=next.includes(j)
   if(route!=='home')flash(m.names[j]+(on?' equipped':' removed'))
   else if(mode===3)flash(m.names[j]+(on?' added':' removed'),1200)
   return next
  })
  setHover(-1)
 },[flash,m,route,mode])

 const night=themes[mode]
 return {m,mode,setMode,choosing,enter,night,themes,setThemes,still,setStill,kit,setKit,ready,task,setTask,hover,setHover,pane,setPane,notice,flash,
  query,setQuery,category,setCategory,order,setOrder,phrase,setPhrase,stackText,setStackText,partners,setPartners,detailTab,setDetailTab,
  idx,setIdx,plant,setPlant,route,current,transit,visit,skill,returnPage,backTo,toggle,
  theme:()=>setThemes(t=>t.map((b,i)=>i===mode?!b:b)),
  motion:()=>setStill(s=>!s),
  openPane:(k:string,j?:number)=>{if(['library','kit','test','rules','map','duel','scan','home'].includes(k)){visit(k);return}setPane({kind:k as any,j})},
  closePane:()=>{setPane(null);setHover(-1)},
  hits:()=>m.hits(task),
 }
}
export type Site=ReturnType<typeof useSiteState>
const Ctx=createContext<Site|null>(null)
export function SiteProvider({snap,children}:{snap:Snapshot,children:ReactNode}){
 const s=useSiteState(snap)
 return <Ctx.Provider value={s}>{children}</Ctx.Provider>
}
export function useSite(){const s=useContext(Ctx);if(!s)throw new Error('useSite outside SiteProvider');return s}
