'use client'
// A skill's page in each world's layout. Facts come from the snapshot; unknown values stay words.
import {Fragment,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {nameWidth} from '../model'
import {Collapsible} from '@base-ui/react/collapsible'
import {useSite} from '../store'
import {Step,PageNo,Glyph,Icon,Pic,Num,Equip,MakerLogo,Kv,Outside} from '../ui'
import {Trio} from '../worlds/Balance'
import {useSpiral} from '../worlds/spiral/bridge'

// The install command, always in view, with its copy button. `line` keeps a long one (the whole kit) on one row that scrolls.
export function Command({j=-1,line=false}:{j?:number,line?:boolean}){
 const {m,shown}=useSite()
 return <CopyLine text={j<0?m.whole(shown):m.command(j)} line={line} name={j<0?'the install command for '+(line?'your':'this')+' kit':'install command'}/>
}
export function CopyLine({text,line=false,name}:{text:string,line?:boolean,name:string}){
 const {flash,mode}=useSite(),[done,setDone]=useState(false),code=useRef<HTMLElement>(null)
 useEffect(()=>{if(!done)return;const t=setTimeout(()=>setDone(false),1250);return ()=>clearTimeout(t)},[done])
 const copy=async()=>{
  try{await navigator.clipboard.writeText(text);setDone(true);return}catch{}
  // no clipboard permission: select the command so one keystroke copies it
  const r=document.createRange();r.selectNodeContents(code.current!);const sel=getSelection()!;sel.removeAllRanges();sel.addRange(r)
  if(document.execCommand?.('copy')){sel.removeAllRanges();setDone(true)}
  else flash('Command selected. Copy with '+(/mac/i.test(navigator.platform)?'⌘C':'Ctrl+C'))
 }
 return <div className={'cmd'+(line?' line':'')}><code ref={code} tabIndex={0} aria-label={line?name[0].toUpperCase()+name.slice(1):undefined}>{line?text:text.split(' ').map((w,i)=><Fragment key={i}>{i?' ':''}<span>{w}</span></Fragment>)}</code>
  <button type="button" className="cmdCopy" data-tip={mode===1?(done?'Copied':'Copy'):undefined} aria-label={'Copy '+name} onClick={copy}><Glyph name={done?'check':'copy'} size={16}/><span>{done?'Copied':'Copy'}</span></button><span className="hush" role="status">{done?'Copied':''}</span></div>
}
function DescHead({j}:{j:number}){
 const {m,mode}=useSite(),r=m.rows[j]
 return <><div className="authorship">{mode===2&&<i className="fig">Fig. {m.byInstalls.indexOf(j)+1}</i>}<MakerLogo repo={r.repo}/><Outside href={'https://github.com/'+r.repo}>{r.maker}</Outside></div><h1 style={{['--ems' as string]:nameWidth(r.id,mode===1||mode===2).toFixed(3)}}>{r.id}</h1><p className="intro">{r.intro}</p><div className="take"><Command j={j}/><div className="actset"><Equip j={j} large/></div></div></>
}
export function LabelTable({j}:{j:number}){
 const {m}=useSite(),r=m.rows[j],{always,fires}=r.tokens
 return <div className="facts">
  <Kv n="Installs"><Num v={r.installCount} f="compact"/></Kv><Kv n="Repo stars"><Num v={r.starCount} f="compact"/></Kv>
  <Kv n="First seen"><Outside href={r.source}>{r.first??'Not listed'}</Outside></Kv>
  <Kv n="Always loaded">{always==null?'Not measured':<><Num v={always}/> tokens est.</>}</Kv>
  <Kv n="On trigger">{fires==null?'Not measured':<>+ <Num v={fires/1000} k/> tokens est.</>}</Kv>
  <Kv n="Ships">{r.ships}</Kv><Kv n="Shell">{r.shell}</Kv><Kv n="Network">{r.network}</Kv>
  <Kv n="Licence">{r.licence?r.licence.url?<Outside href={r.licence.url}>{r.licence.name}</Outside>:r.licence.name:'None found'}</Kv>
  {r.audits.length?<Collapsible.Root className="audit"><Collapsible.Trigger className="kv auditBtn"><span>Security</span><span>{m.auditSummary(j)} <Glyph name="right" size={14}/></span></Collapsible.Trigger><Collapsible.Panel>{r.audits.map(a=><Kv key={a.provider} n={a.provider}>{a.status}</Kv>)}<Outside href={r.source}>View audits</Outside></Collapsible.Panel></Collapsible.Root>:<Kv n="Security">Not listed</Kv>}
 </div>
}
function Chronology({j}:{j:number}){
 const {m}=useSite()
 return <div className="timeline"><h3 aria-level={2}>What changed</h3>{m.rows[j].history.map(([date,title,url],i)=><a key={i} href={url} target="_blank" rel="noopener"><span>{date}</span><span>{title}</span><Glyph name="out" size={14}/></a>)}</div>
}
// The picture is only a picture: it moves on hover, nothing opens.
function DetailImage({j}:{j:number}){
 const {m,mode}=useSite()
 const pic=<div className="viewer"><span className="specArt" style={{['--hook' as string]:(0.5-m.rows[j].art.hook)*100+'%'}}><Pic j={j} now/></span></div>
 // Blind Emboss: the arrows sit either side of the seal, which never changes size, so they stay under the cursor
 return mode===0?<div className="sealNav"><Step by={-1}/>{pic}<Step by={1}/><PageNo/></div>:pic
}
export function Skill(){
 const s=useSite(),{current:j,mode,m}=s
 const ref=useRef<HTMLDivElement>(null),spiral=useSpiral()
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
 if(mode===0)body=<><div className="stampHero">{art}<div><DescHead j={j}/></div></div><div className="spreadsheet"><div><h3 aria-level={2}>Label</h3><LabelTable j={j}/></div><div><Chronology j={j}/></div></div></>
 else if((mode===1||mode===2)&&!spiral.failed)body=<div className="turnStudy"><article><DescHead j={j}/><LabelTable j={j}/><Chronology j={j}/></article></div>
 else if(mode===1)body=<div className="objectStudy"><div className="artColumn">{art}</div><article><DescHead j={j}/><LabelTable j={j}/><Chronology j={j}/></article></div>
 else if(mode===2)body=<div className="folioStudy"><div className="artColumn">{art}</div><article><DescHead j={j}/><h3 aria-level={2}>Label</h3><LabelTable j={j}/><Chronology j={j}/></article></div>
 else body=<div className="hangStudy"><div className="hangSide"><Trio j={j}/><div className="weighs"><strong><Num v={m.tokens[j]} k/></strong><small>tokens est.</small></div></div><article><DescHead j={j}/><LabelTable j={j}/><Chronology j={j}/></article></div>
 return <div className="wrap profile" ref={ref}>{body}</div>
}
