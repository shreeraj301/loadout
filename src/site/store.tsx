'use client'
// One store for the whole site: the visitor's world, theme per world, still mode and kit (saved, as before, under
// loadout:visitor:1), plus session-only state (task, library filters, rules search, pasted stack). Task and stack
// text are never saved or put in a URL.
import {createContext,useContext,useEffect,useMemo,useRef,useState,useCallback,type ReactNode} from 'react'
import {usePathname,useRouter} from 'next/navigation'
import type {Snapshot} from '../catalog'
import {model} from './model'
import {KEY,SLOTS,OWN_NIGHT,GUEST_WORLD,decode,encode,nextKit,sharedKit,routeOf as route0,pathOf as path0} from './prefs'

export type Pane={kind:'about',j?:number}|null
const routeOf=(path:string,m:ReturnType<typeof model>)=>route0(path,m.at,m.snap.aliases,m.snap.focus)
const pathOf=(key:string,j:number,m:ReturnType<typeof model>)=>path0(key,j,m.names)

function useSiteState(snap:Snapshot){
 const m=useMemo(()=>model(snap),[snap])
 const router=useRouter(),path=usePathname()||'/'
 const {route:at,current}=routeOf(path,m)
 // saved preference (read after mount; the server renders Blind Emboss)
 const [mode,put]=useState(0)
 // Porcelain and Herbarium have no home page of their own: they open on the Library
 const route=at==='home'&&(mode===1||mode===2)?'library':at
 const [themes,setThemes]=useState(OWN_NIGHT.slice())
 const [still,setStill]=useState(false)
 const [kit,setKit]=useState<number[]>(()=>snap.startingKit.map(m.at).filter(j=>j>=0))
 const [ready,setReady]=useState(false)
 const gate=useRef(1)
 // first visit: no saved world yet, so the Aperture entrance is shown (the server renders it; CSS hides it unless the
 // early script in the layout found no saved world)
 const [choosing,setChoosing]=useState(true)
 // a first visit by a link to a page (a search result, a shared skill) skips the entrance and sees that page in
 // Porcelain. It is not the visitor's choice, so it is not saved as one: the home page still shows the entrance.
 const [guest,setGuest]=useState(false)
 const setMode=useCallback((n:number)=>{put(n);setGuest(false)},[])
 useEffect(()=>{
  let p:unknown=null;try{p=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
  const saved=decode(p,matchMedia('(prefers-reduced-motion: reduce)').matches)
  const linked=!saved.known&&location.pathname!=='/'
  setChoosing(!saved.known&&!linked);setGuest(linked)
  if(!saved.known&&!linked)document.documentElement.classList.add('gating')
  put(linked?GUEST_WORLD:saved.mode);setThemes(saved.themes);setStill(saved.still)
  if(saved.kit)setKit(saved.kit.map(m.at).filter(j=>j>=0).slice(0,SLOTS))
  gate.current=saved.gate
  setReady(true)
 },[m])
 useEffect(()=>{
  if(!ready)return
  try{localStorage.setItem(KEY,JSON.stringify(encode({choosing:choosing||guest,mode,gate:gate.current,kit:kit.map(j=>m.names[j]),themes,still})))}catch{}
 },[ready,choosing,guest,mode,themes,still,kit,m])
 useEffect(()=>{if(ready)document.documentElement.classList.remove('pending')},[ready])
 const enter=useCallback((n:number)=>{setMode(n);setChoosing(false);document.documentElement.classList.remove('gating')},[])

 // two pages can show a kit that is not the visitor's own: one someone shared, and the one the MCP page suggests
 const [shared,setShared]=useState<{kit:number[],missing:number}|null>(null),[trial,setTrial]=useState<number[]>([])
 useEffect(()=>{setShared(at==='kit'?sharedKit(location.search,m.at,m.snap.aliases):null)},[at,m])
 const fixed=route==='mcp'||(route==='kit'&&!!shared),shown=route==='mcp'?trial:shared&&route==='kit'?shared.kit:kit
 const [task,setTask]=useState('')
 const [hover,setHover]=useState(-1)
 const [pane,setPane]=useState<Pane>(null)
 const [notice,setNotice]=useState<string|null>(null)
 const noticeTimer=useRef<number|undefined>(undefined)
 const flash=useCallback((text:string,ms=1800)=>{clearTimeout(noticeTimer.current);setNotice(text);noticeTimer.current=window.setTimeout(()=>setNotice(null),ms)},[])
 // library, rules, scan, duel: kept across pages for the session, as before
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All'),[order,setOrder]=useState('Installs')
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
  const to=pathOf(key,j,m)
  replace?router.replace(to,{scroll:false}):router.push(to,{scroll:false})
 },[current,route,m,router])
 const skill=useCallback((j:number)=>visit('skill',j),[visit])
 const returnPage=useCallback(()=>{
  const back=trail.current.at(-1)
  if(back){router.back();return}
  visit(route==='skill'||mode===1||mode===2?'library':'home',current,true)
 },[router,visit,route,current,mode])
 const backTo=()=>trail.current.at(-1)||{route:'home',current}

 const toggle=useCallback((j:number)=>{
  setKit(k=>{
   const {kit:next,full}=nextKit(k,j)
   if(full){flash('Kit is full. Remove a skill to equip '+m.names[j]+'.');return k}
   return next
  })
  setHover(-1)
 },[flash,m])

 // take the kit on the page as your own, or go back to yours
 const use=useCallback((k:number[])=>{setKit(k.slice(0,SLOTS));setShared(null);visit('kit',current,route==='kit')},[visit,current,route])
 const keep=useCallback(()=>{setShared(null);visit('kit',current,true)},[visit,current])

 const night=themes[mode]
 return {m,mode,setMode,choosing,enter,night,themes,setThemes,still,setStill,kit,setKit,ready,task,setTask,hover,setHover,pane,setPane,notice,flash,
  query,setQuery,category,setCategory,order,setOrder,
  shown,fixed,shared,setTrial,use,keep,
  route,atHome:at==='home',current,transit,visit,skill,returnPage,backTo,toggle,
  theme:()=>setThemes(t=>t.map((b,i)=>i===mode?!b:b)),
  motion:()=>setStill(s=>!s),
  openPane:(k:string,j?:number)=>{if(['library','kit','home','mcp'].includes(k)){visit(k);return}setPane({kind:k as any,j})},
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
