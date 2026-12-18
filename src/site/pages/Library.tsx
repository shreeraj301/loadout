'use client'
// The Library in each world's layout: Blind Emboss an index table, Porcelain an exhibit, Herbarium a ledger with
// a figure, Equilibrium a rack of weights. Search, filters and sort are kept for the session.
import {useState} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Icon,Pic,Num,Equip} from '../ui'
import {perRow,tok} from '../model'

export function useChoices(){
 const {m,query,category,order,kit}=useSite()
 const terms=query.trim().toLowerCase().split(/\s+/)
 return m.rows.map((_,j)=>j).filter(j=>{const r=m.rows[j]
  return (category==='All'||category===r.category||category==='Equipped'&&kit.includes(j))&&terms.every(q=>[r.id,r.maker,r.installs??'Not listed',r.stars??'Not listed',r.repo,...r.aliases,r.category,r.intro,r.example].join(' ').toLowerCase().includes(q))
 }).sort((a,b)=>order==='Lightest'?m.tokens[a]-m.tokens[b]:order==='Name'?m.names[a].localeCompare(m.names[b]):a-b)
}

function Look(){
 const {query,setQuery}=useSite()
 return <label className="locate"><Glyph name="search" size={20}/><input type="search" id="find" spellCheck={false} autoComplete="off" value={query} aria-label="Search skills" placeholder="Search skills or makers" onChange={e=>setQuery(e.target.value)}/>
  <button type="button" title="Clear" id="clearLib" hidden={!query} onClick={()=>{setQuery('');document.getElementById('find')?.focus()}}><Glyph name="close" size={16}/></button></label>
}
function Facets(){
 const {m,category,setCategory,order,setOrder}=useSite()
 return <div className="facets"><div className="filters">{m.FILTERS.map(k=><Btn key={k} label={k} onClick={()=>setCategory(k)} className={category===k?'chosen':''}>{k}</Btn>)}</div>
  <label className="sortby"><Icon inner='<path d="M5 5v14m-4-4 4 4 4-4M18 19V5m-4 4 4-4 4 4"/>' size={16}/><select aria-label="Sort skills" value={order} onChange={e=>setOrder(e.target.value)}>{['Installs','Lightest','Name'].map(k=><option key={k}>{k}</option>)}</select></label></div>
}

export function Library(){
 const {mode,kit,m,visit}=useSite(),set=useChoices()
 const title=<h1>Library<sup id="numLib"><Num v={set.length}/></sup></h1>
 const panel=<div id="shelf"><Items set={set}/></div>
 return <div className="directory wrap">{mode===2
  ?<><div className="fieldhead">{title}<Look/><Facets/></div>{panel}</>
  :<><div className="libhead">{title}<Look/>{mode===3&&<Btn label={tok(m.cost(kit))+' tokens in your kit'} onClick={()=>visit('kit')} className="toCost"><Num v={m.cost(kit)} k/> in kit<Glyph name="out" size={16}/></Btn>}</div><Facets/>{panel}</>}
 </div>
}

function Items({set}:{set:number[]}){
 const {mode,m,skill,setQuery,setCategory,still,transit}=useSite()
 const go=(j:number,el:HTMLElement)=>{
  if(!still&&innerWidth>760){const pic=mode===2?document.querySelector(`.fieldfigure button[data-id="${j}"] .pic`):el.querySelector('.pic');if(pic&&pic.clientWidth&&pic.clientHeight)transit.current={j,rect:pic.getBoundingClientRect()}}
  skill(j)
 }
 const [held,setHeld]=useState(-1)
 if(!set.length)return <div className="emptylib">No matching skills<Btn label="Reset filters" onClick={()=>{setQuery('');setCategory('All')}} className="underline">Show all <Glyph name="arrow" size={16}/></Btn></div>
 const Open=({j,children,cl=''}:{j:number,children:React.ReactNode,cl?:string})=><Btn label={'Open '+m.names[j]} onClick={e=>go(j,e.currentTarget)} className={'openSkill '+cl}>{children}</Btn>
 const r=(j:number)=>m.rows[j]
 if(mode===0)return <><div className="indexline headings"><span>Skill</span><span>Maker</span><span>Installs</span><span>Repo stars</span><span>Tokens est.</span><span>Kit</span></div>
  {set.map(j=><div className="indexline" key={j}><Open j={j}><Pic j={j}/><span>{m.names[j]}<small>{r(j).maker}</small></span></Open><span>{r(j).maker}</span><span><Num v={r(j).installCount} f="compact"/></span><span><Num v={r(j).starCount} f="compact"/></span><span><Num v={m.tokens[j]} k/></span><Equip j={j}/></div>)}</>
 if(mode===1)return <div className="exhibit" style={{['--count' as string]:set.length,['--per' as string]:perRow(set.length)}}>{set.map(j=><div className="plinth" key={j}><Open j={j}><span className="sculpt"><Pic j={j}/></span><strong>{m.names[j]}</strong><small>{r(j).maker}</small></Open><div className="pedestal"><Equip j={j} large/></div></div>)}</div>
 if(mode===2){
  const focus=set.includes(held)?held:set[0]
  return <><div className="ledger">{set.map(j=><div key={j} data-id={j} className={j===focus?'held':''} onPointerEnter={e=>{if(e.pointerType==='mouse')setHeld(j)}} onFocus={()=>setHeld(j)}>
    <Open j={j}><small>{m.pad(j)}</small><Pic j={j} cls="leaflet"/><span>{m.names[j]}<small>{r(j).maker}</small></span><Glyph name="out" size={20}/></Open><Equip j={j}/></div>)}</div>
   <div className="fieldfigure">{set.map(j=><button key={j} type="button" data-id={j} title={m.names[j]} tabIndex={j===focus?0:-1} className={j===focus?'held':''} onClick={e=>go(j,e.currentTarget)}><Pic j={j}/><span>Fig. {m.pad(j)} 　{r(j).maker}</span></button>)}</div></>
 }
 return <div className="balanceRack" style={{['--per' as string]:perRow(set.length)}}>{set.map(j=><div className="scaleEntry" key={j} style={{['--drop' as string]:Math.round(m.weightOf(j)*10)*4+'px',['--idx' as string]:j,['--wt' as string]:m.weightOf(j),['--hook' as string]:(0.5-r(j).art.hook)*100+'%'}}>
  <Open j={j}><span className="weightCase"><span className="suspended"><Pic j={j}/></span></span><span className="reading"><Num v={m.tokens[j]} k/> <small>est.</small></span><span className="ruler"><i style={{width:m.weightOf(j)*25+'%'}}/></span><strong>{m.names[j]}</strong><small>{r(j).maker}</small></Open><Equip j={j}/></div>)}</div>
}
