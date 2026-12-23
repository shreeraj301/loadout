'use client'
// A skill's page in each world's layout. Facts come from the snapshot; unknown values stay words.
import {Fragment,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {nameWidth} from '../model'
import {Collapsible} from '@base-ui/react/collapsible'
import {useSite} from '../store'
import {Btn,Step,PageNo,Glyph,Icon,Pic,Num,Equip,MakerLogo,Kv,Outside} from '../ui'

// The install command, always in view, with its copy button. `line` keeps a long one (the whole kit) on one row that scrolls.
export function Command({j=-1,line=false}:{j?:number,line?:boolean}){
 const {m,kit,flash}=useSite(),[done,setDone]=useState(false),code=useRef<HTMLElement>(null)
 const text=j<0?m.whole(kit):m.command(j)
 useEffect(()=>{if(!done)return;const t=setTimeout(()=>setDone(false),1250);return ()=>clearTimeout(t)},[done])
 const copy=async()=>{
  try{await navigator.clipboard.writeText(text);setDone(true);return}catch{}
  // no clipboard permission: select the command so one keystroke copies it
  const r=document.createRange();r.selectNodeContents(code.current!);const sel=getSelection()!;sel.removeAllRanges();sel.addRange(r)
  if(document.execCommand?.('copy')){sel.removeAllRanges();setDone(true)}
  else flash('Command selected. Copy with '+(/mac/i.test(navigator.platform)?'⌘C':'Ctrl+C'))
 }
 return <div className={'cmd'+(line?' line':'')}><code ref={code} tabIndex={line?0:undefined} aria-label={line?'Install command for your kit':undefined}>{line?text:text.split(' ').map((w,i)=><Fragment key={i}>{i?' ':''}<span>{w}</span></Fragment>)}</code>
  <button type="button" className="cmdCopy" aria-label={j<0?'Copy the install command for your kit':'Copy install command'} onClick={copy}><Glyph name={done?'check':'copy'} size={16}/><span>{done?'Copied':'Copy'}</span></button><span className="hush" role="status">{done?'Copied':''}</span></div>
}
function DescHead({j}:{j:number}){
 const {m}=useSite(),r=m.rows[j]
 return <><div className="authorship"><MakerLogo repo={r.repo}/><Outside href={'https://github.com/'+r.repo}>{r.maker}</Outside></div><h1 style={{['--ems' as string]:nameWidth(r.id).toFixed(3)}}>{r.id}</h1><p className="intro">{r.intro}</p><div className="take"><Command j={j}/><div className="actset"><Equip j={j} large/></div></div></>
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
// The picture is only a picture: it moves on hover, nothing opens.
function DetailImage({j}:{j:number}){
 const {m,mode}=useSite()
 const pic=<div className="viewer"><span className="specArt" style={{['--hook' as string]:(0.5-m.rows[j].art.hook)*100+'%'}}><Pic j={j}/></span></div>
 // Blind Emboss: the arrows sit either side of the seal, which never changes size, so they stay under the cursor
 return mode===0?<div className="sealNav"><Step by={-1}/>{pic}<Step by={1}/><PageNo/></div>:pic
}
function DetailTabs({j}:{j:number}){
 const {detailTab,setDetailTab}=useSite()
 return <><div className="dTabs">{['Label','Changes'].map(v=><Btn key={v} label={v} onClick={()=>setDetailTab(v)} className={detailTab===v?'chosen':''}>{v}</Btn>)}</div>{detailTab==='Changes'?<Chronology j={j}/>:<LabelTable j={j}/>}</>
}

export function Skill(){
 const s=useSite(),{current:j,mode,m}=s,r=m.rows[j]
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
 const art=<DetailImage j={j}/>
 let body
 if(mode===0)body=<><div className="stampHero">{art}<div><DescHead j={j}/></div></div><div className="spreadsheet"><div><h3>Label</h3><LabelTable j={j}/></div><div><Chronology j={j}/></div></div></>
 else if(mode===1)body=<div className="objectStudy"><div className="artColumn">{art}</div><article><DescHead j={j}/><DetailTabs j={j}/></article></div>
 else if(mode===2)body=<div className="folioStudy"><div className="artColumn">{art}<i>Fig. {m.pad(j)}</i></div><article><DescHead j={j}/><h3>Label</h3><LabelTable j={j}/><Chronology j={j}/></article></div>
 else body=<div className="loadStudy"><article><DescHead j={j}/><LabelTable j={j}/><Chronology j={j}/></article><div className="artColumn">{art}<div className="weightMeasure"><div><Num v={m.tokens[j]} k/><small> tokens est.</small></div><div className="ruler"><i style={{width:m.weightOf(j)*25+'%'}}/></div><div className="pair"><span><Num v={r.tokens.always??0}/> always loaded</span><span>+ <Num v={(r.tokens.fires??0)/1000} k/> on trigger</span></div></div></div></div>
 return <div className="wrap profile" ref={ref}>{body}</div>
}
