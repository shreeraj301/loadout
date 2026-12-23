'use client'
// A skill's page in each world's layout. Facts come from the snapshot; unknown values stay words.
import {useLayoutEffect,useRef,useState} from 'react'
import {Popover} from '@base-ui/react/popover'
import {Collapsible} from '@base-ui/react/collapsible'
import {useSite} from '../store'
import {Btn,Pager,Glyph,Icon,Pic,Num,Equip,Mark,Kv,Outside} from '../ui'
import {ROUTE_LABEL} from '../model'

export function useCopy(){
 const {m,kit,flash}=useSite()
 return async (b:HTMLButtonElement,j:number)=>{
  const text=j<0?m.whole(kit):m.command(j),initial=b.innerHTML
  if(!text||b.disabled)return
  b.disabled=true
  let ok=false
  try{await navigator.clipboard.writeText(text);ok=true}catch{}
  if(!ok&&document.execCommand){
   const el=document.createElement('textarea');el.readOnly=true;el.value=text;el.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none'
   document.body.appendChild(el);try{el.focus({preventScroll:true});el.select();ok=!!document.execCommand('copy')}catch{};el.remove()
  }
  if(!b.isConnected)return
  if(ok){b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>Copied';setTimeout(()=>{b.innerHTML=initial;b.disabled=false},1250)}
  else{b.disabled=false;if(!document.getElementById('code'))document.getElementById('codeBtn')?.click();setTimeout(()=>{const el=document.getElementById('code');if(!el)return;const r=document.createRange();r.selectNodeContents(el);getSelection()!.removeAllRanges();getSelection()!.addRange(r)},120);flash('Command selected. Copy with '+(/mac/i.test(navigator.platform)?'⌘C':'Ctrl+C'))}
 }
}
export function Cta({j=-1}:{j?:number}){
 const {kit,visit}=useSite(),copy=useCopy()
 if(j<0&&!kit.length)return <Btn label="Browse library" onClick={()=>visit('library')} className="xbtn solid">Browse library<Glyph name="arrow" size={16}/></Btn>
 return <Btn label={j<0?'Copy kit command':'Copy install command'} onClick={e=>copy(e.currentTarget,j)} className="xbtn solid"><Glyph name="copy" size={16}/>Copy install</Btn>
}
export function CommandLine({j=-1}:{j?:number}){
 const {kit,m}=useSite()
 if(j===-1&&!kit.length)return null
 return <Popover.Root><Popover.Trigger id="codeBtn" className="codeBtn">Install command<Icon inner='<path d="M6 9l6 6 6-6"/>' size={14}/></Popover.Trigger>
  <Popover.Portal><Popover.Positioner className="worldPos" side="top" align="start" sideOffset={8} collisionPadding={16}><Popover.Popup className="drop codePop" aria-label="Install command"><code id="code">{j<0?m.whole(kit):m.command(j)}</code></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>
}
function DescHead({j}:{j:number}){
 const {m}=useSite(),r=m.rows[j]
 return <><div className="authorship"><Mark j={j} size={20}/><Outside href={'https://github.com/'+r.repo}>{r.maker}</Outside></div><h1>{r.id}</h1><p className="intro">{r.intro}</p><div className="actset"><Cta j={j}/><Equip j={j} large/></div><CommandLine j={j}/></>
}
export function LabelTable({j}:{j:number}){
 const {m}=useSite(),r=m.rows[j],{always,fires}=r.tokens
 return <div className="facts">
  <Kv n="Installs"><Num v={r.installCount} f="compact"/></Kv><Kv n="Repo stars"><Num v={r.starCount} f="compact"/></Kv>
  <Kv n="First seen"><Outside href={r.source}>{r.first??'Not listed'}</Outside></Kv>
  <Kv n="Always loaded">{always==null?'Not measured':<><Num v={always}/> tokens est.</>}</Kv>
  <Kv n="On trigger">{fires==null?'Not measured':<>+ <Num v={fires/1000} k/> tokens est.</>}</Kv>
  <Kv n="Ships">{r.ships}</Kv><Kv n="Shell">{r.shell}</Kv><Kv n="Network">{r.network}</Kv>
  {r.audits.length?<Collapsible.Root className="audit"><Collapsible.Trigger className="kv auditBtn"><span>Security</span><span>{m.auditSummary(j)} <Glyph name="right" size={14}/></span></Collapsible.Trigger><Collapsible.Panel>{r.audits.map(a=><Kv key={a.provider} n={a.provider}>{a.status}</Kv>)}<Outside href={r.source}>View audits</Outside></Collapsible.Panel></Collapsible.Root>:<Kv n="Security">Not listed</Kv>}
 </div>
}
function Chronology({j}:{j:number}){
 const {m}=useSite()
 return <div className="timeline"><h3>What changed</h3>{m.rows[j].history.map(([date,title,url],i)=><a key={i} href={url} target="_blank" rel="noopener"><span>{date}</span><span>{title}</span><Glyph name="out" size={14}/></a>)}</div>
}
function Scenarios({j}:{j:number}){
 const {openPane}=useSite()
 return <div className="trythis"><Btn label="Before and after" onClick={()=>openPane('lab',j)} className="sampleAction underline">Before &amp; after <Glyph name="out" size={14}/></Btn></div>
}
function Related({j}:{j:number}){
 const {visit}=useSite()
 return <div className="relations"><Btn label="View kit" onClick={()=>visit('kit')} className="underline">View kit<Glyph name="kit" size={16}/></Btn></div>
}
function DetailImage({j}:{j:number}){
 const {m,mode,openPane}=useSite()
 const spin=typeof window!=='undefined'&&'WebGL2RenderingContext' in window
 return <button className="viewer" aria-label={'Inspect '+m.names[j]} onClick={()=>openPane('inspect',j)}><span className="specArt" style={{['--hook' as string]:(0.5-m.rows[j].art.hook)*100+'%'}}><Pic j={j}/></span><span className="inspectIcon"><Icon inner='<circle cx="10.5" cy="10.5" r="7"/><path d="m16 5 5 5M8 10.5h5M10.5 8v5"/>' size={16}/>{mode===1&&spin?'Inspect in 3D':'Inspect'}</span></button>
}
function DetailTabs({j}:{j:number}){
 const {detailTab,setDetailTab}=useSite()
 return <><div className="dTabs">{['Label','Changes','Demo'].map(v=><Btn key={v} label={v} onClick={()=>setDetailTab(v)} className={detailTab===v?'chosen':''}>{v}</Btn>)}</div>{detailTab==='Changes'?<Chronology j={j}/>:detailTab==='Demo'?<Scenarios j={j}/>:<LabelTable j={j}/>}</>
}

export function Skill(){
 const s=useSite(),{current:j,mode,m,visit,returnPage,backTo}=s,r=m.rows[j]
 const back=backTo()
 const ref=useRef<HTMLDivElement>(null)
 // the picture flies in from where it was clicked in the Library, as before
 useLayoutEffect(()=>{
  const from=s.transit.current;s.transit.current=null
  if(!from||from.j!==j||s.still)return
  const photo=ref.current?.querySelector<HTMLImageElement>('.viewer .pic');if(!photo)return
  const target=photo.getBoundingClientRect();if(!target.width||!target.height)return
  const source=from.rect,scale=Math.min(source.width,source.height)/Math.min(target.width,target.height)
  const dx=source.x+source.width/2-target.x-target.width/2,dy=source.y+source.height/2-target.y-target.height/2
  if(!isFinite(scale)||scale<.02)return
  const stand=document.createElement('img');stand.src=photo.src;stand.className='transit'
  stand.style.cssText=`position:fixed;z-index:4;pointer-events:none;object-fit:contain;top:${target.y}px;left:${target.x}px;width:${target.width}px;height:${target.height}px`
  document.querySelectorAll('.transit').forEach(p=>p.remove());document.body.appendChild(stand);photo.style.opacity='0'
  stand.animate([{transform:`translate(${dx}px,${dy}px) scale(${scale})`},{transform:'none'}],{duration:540,easing:'cubic-bezier(.22,.74,.23,1)'}).finished.finally(()=>{stand.remove();photo.style.opacity=''})
 },[j])
 const nav=<div className="detailNav">{back.route==='library'
  ?<Btn label={'Back to '+ROUTE_LABEL.library} onClick={returnPage} className="xback"><Glyph name="left" size={16}/>Library</Btn>
  :<Btn label="Library" onClick={()=>visit('library')} className="xback">Library<Glyph name="out" size={14}/></Btn>}{mode===0&&<div className="pagerTop"><Pager/></div>}</div>
 const art=<DetailImage j={j}/>
 let body
 if(mode===0)body=<><div className="stampHero">{art}<div><DescHead j={j}/></div></div><div className="spreadsheet"><div><h3>Label</h3><LabelTable j={j}/></div><div><Chronology j={j}/><Scenarios j={j}/><Related j={j}/></div></div></>
 else if(mode===1)body=<div className="objectStudy"><div className="artColumn">{art}</div><article><DescHead j={j}/><DetailTabs j={j}/><Related j={j}/></article></div>
 else if(mode===2)body=<div className="folioStudy"><div className="artColumn">{art}<i>Fig. {m.pad(j)}</i></div><article><DescHead j={j}/><Scenarios j={j}/><h3>Label</h3><LabelTable j={j}/><Chronology j={j}/><Related j={j}/></article></div>
 else body=<div className="loadStudy"><article><DescHead j={j}/><Scenarios j={j}/><LabelTable j={j}/><Chronology j={j}/><Related j={j}/></article><div className="artColumn">{art}<div className="weightMeasure"><div><Num v={m.tokens[j]} k/><small> tokens est.</small></div><div className="ruler"><i style={{width:m.weightOf(j)*25+'%'}}/></div><div className="pair"><span><Num v={r.tokens.always??0}/> always loaded</span><span>+ <Num v={(r.tokens.fires??0)/1000} k/> on trigger</span></div></div></div></div>
 return <div className="wrap profile" ref={ref}>{nav}{body}</div>
}
