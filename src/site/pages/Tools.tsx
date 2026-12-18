'use client'
// Kit, Will it fire?, Rules, Clash map, Duel and Stack scan. Same markup as before in every world.
import type {ReactNode} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Icon,Pic,Num,Equip,Seal} from '../ui'
import {Cta,CommandLine} from './Skill'
import {ROUTE_LABEL,SAMPLE_TASK} from '../model'
import {TaskEntry} from '../worlds/Emboss'
import {Mobile} from '../worlds/Balance'

function Go({to,label=ROUTE_LABEL[to],cl='',children}:{to:string,label?:string,cl?:string,children?:ReactNode}){
 const {visit}=useSite()
 return <Btn label={label} onClick={()=>visit(to)} className={cl}>{label}{children}</Btn>
}
export function SkillRow({j,meta}:{j:number,meta?:ReactNode}){
 const {m,skill}=useSite()
 return <div className="xline"><Btn label={'Open '+m.names[j]} onClick={()=>skill(j)}><Pic j={j}/><span>{m.names[j]}<small>{meta??m.rows[j].maker}</small></span></Btn><Equip j={j}/></div>
}
function Budget(){
 const {m,kit}=useSite(),all=m.cost(kit)||1
 return <><div className="pair totals"><div><Num v={m.cost(kit)} k/><small> tokens if all fire</small></div><small><Num v={kit.length}/> / 6 slots</small></div>
  <div className="budget">{kit.map(j=><span key={j} style={{width:100*m.tokens[j]/all+'%'}} title={m.names[j]}/>)}</div>
  <small className="loadedNote"><Num v={m.loaded(kit)}/> tokens always loaded · estimates</small></>
}
const TokMeta=({j}:{j:number})=>{const {m}=useSite();return <><Num v={m.tokens[j]} k/> tokens est.</>}
export function Kit(){
 const {mode,m,kit,toggle,visit,skill}=useSite()
 const next=m.rows.findIndex((_,j)=>!kit.includes(j))
 const clashed=!!m.CLASH&&m.CLASH.pair.every(j=>kit.includes(j))
 const clashBtn=(label:string,glyph:string)=><Btn label={label} onClick={()=>visit('map')} className="clashlink">{'Clash on “'+m.CLASH!.label+'”'+(label==='Resolve clash'?' ':'')}<Glyph name={glyph} size={16}/></Btn>
 const extra=next<0?<Go to="library" label="Browse library" cl="vacant"><Glyph name="add" size={16}/></Go>:<Btn label={'Add '+m.names[next]} onClick={()=>toggle(next)} className="vacant">{'Add '+m.names[next]}<Glyph name="add" size={16}/></Btn>
 const kitControl=<><div className="kitBottom">{clashed?clashBtn('See clash','out'):<Go to="test" label="Will it fire?" cl="underline"><Glyph name="out" size={16}/></Go>}<Cta/></div><CommandLine/></>
 if(mode===1)return <div className="wrap kitShelf"><div className="pair"><h1>Your kit</h1><div className="shelfBudget"><Budget/></div></div>
  <div className="collectionKit">{Array.from({length:6},(_,i)=>{const j=kit[i]
   return j===undefined?<div className="unused" key={i}>{i===kit.length&&next>=0?<Btn label={'Add '+m.names[next]} onClick={()=>toggle(next)}><Seal j={-1} size={48}/>{m.names[next]}</Btn>:<Btn label="Library" onClick={()=>visit('library')}><Seal j={-1} size={40}/></Btn>}</div>
    :<article key={i}><Btn label={'View '+m.names[j]} onClick={()=>skill(j)}><span className="sculpt"><Pic j={j}/></span><span>{m.names[j]}</span><small><TokMeta j={j}/></small></Btn><Equip j={j}/></article>})}</div>
  <div className="shelfActions">{kitControl}</div></div>
 if(mode===2){
  const points=[[12,48,42,-36],[27,28,44,-12],[51,14,52,1],[73,36,50,22],[46,52,46,6],[62,4,40,16]]
  return <div className="wrap kitpage bouquet"><div className="kitVisual"><div className="flowersKit">{kit.map((j,i)=>{const [x,y,size,rot]=points[i]
    return <button key={j} type="button" aria-label={m.names[j]} title={m.names[j]} style={{left:x+'%',top:y+'%',width:size+'%',rotate:rot+'deg'}} className="picked" onClick={()=>skill(j)}><Pic j={j}/></button>})}
    {!kit.length&&<Go to="library" label="Browse skills" cl="underline"><Glyph name="out" size={16}/></Go>}</div></div>
   <div className="kitEdit"><h1>Your kit</h1><Budget/>{kit.map(j=><SkillRow key={j} j={j} meta={<TokMeta j={j}/>}/>)}{extra}{kitControl}</div></div>
 }
 const kitart=mode===3?<div id="hangSpot"><Mobile/></div>:<div className="arrangement">{Array.from({length:6},(_,i)=>kit[i]==null?<Btn key={i} label="Browse skills" onClick={()=>visit('library')} className="spare"><Seal j={-1} size={36}/></Btn>:<Btn key={i} label={m.names[kit[i]]} onClick={()=>skill(kit[i])}><Pic j={kit[i]}/></Btn>)}</div>
 return <div className="wrap kitpage"><div className="kitVisual"><h1>Your kit</h1>{kitart}<Budget/></div>
  <div className="kitEdit">{kit.map(j=><SkillRow key={j} j={j} meta={<TokMeta j={j}/>}/>)}{extra}
   <div className="kitBottom">{clashed?clashBtn('Resolve clash','out'):<Go to="test" label="Will it fire?" cl="underline"><Glyph name="arrow" size={16}/></Go>}<Cta/></div><CommandLine/></div></div>
}

function Utility({k,children}:{k:string,children:ReactNode}){
 return <div className={'wrap utility '+k}><div className="utilityhead"><h1>{ROUTE_LABEL[k]}</h1><div className="utilityLinks">{['rules','test','map','duel','scan'].filter(v=>v!==k).map(v=><Go key={v} to={v} cl="underline"/>)}</div></div><div className="workbench">{children}</div></div>
}

export function Test(){
 const {m,kit,task,setTask,visit}=useSite()
 const h=m.hits(task),inKit=h.filter(j=>kit.includes(j)),other=h.filter(j=>!kit.includes(j))
 const clash=!!m.CLASH&&m.CLASH.pair.every(j=>kit.includes(j))&&new RegExp(m.CLASH.word,'i').test(task)
 const list=(ids:number[])=>ids.map(j=><SkillRow key={j} j={j} meta={'“'+(task.match(m.matchers[j])?.[0]||'')+'”'}/>)
 const result=!task.trim()
  ?[-1,...kit.slice(0,3)].map(j=><Btn key={j} label="Test example" onClick={()=>setTask(j===-1?SAMPLE_TASK:m.rows[j].example)} className="trigger">{j===-1?SAMPLE_TASK:m.rows[j].example}<Glyph name="arrow" size={16}/></Btn>)
  :<><div className="pair resulthead">{clash?<Btn label="View clash" onClick={()=>visit('map')} className="clashlink">{'Clash on “'+m.CLASH!.label+'”'}<Glyph name="arrow" size={16}/></Btn>:inKit.length?inKit.length+(inKit.length===1?' skill':' skills')+' would fire':'No match in your kit'}<Btn label="Clear task" onClick={()=>setTask('')} className="underline">Clear</Btn></div>{list(inKit)}{other.length?<><h3>Available in Library</h3>{list(other)}</>:null}</>
 return <Utility k="test"><form className="entry" onSubmit={e=>{e.preventDefault();(document.getElementById('question') as HTMLInputElement)?.blur()}}><TaskEntry id="question"/></form>
  <div id="xresult" aria-live="polite">{result}</div><div className="pair minor"><small>Local keyword preview</small><Go to="kit" label="View kit" cl="underline"><Glyph name="out" size={16}/></Go></div></Utility>
}

export function Rules(){
 const {m,phrase,setPhrase,skill,setTask,visit}=useSite(),q=phrase.toLowerCase().trim()
 const found=m.rows.map((_,j)=>j).filter(j=>[...m.rows[j].rules.map(x=>x.text),m.names[j],m.rows[j].example].join(' ').toLowerCase().includes(q))
 return <Utility k="rules"><label className="locate"><Glyph name="search" size={16}/><input type="search" aria-label="Search rules" placeholder="Search rules" value={phrase} onChange={e=>setPhrase(e.target.value)}/></label>
  <div id="ruledata">{found.length?found.map(j=><article key={j}><Btn label={'Read '+m.names[j]} onClick={()=>skill(j)} className="readrule"><Pic j={j}/>{m.names[j]}<Glyph name="out" size={16}/></Btn>{m.rows[j].rules.map((x,i)=><p key={i}>{x.text}</p>)}<Btn label="Try example" onClick={()=>{setTask(m.rows[j].example);visit('test')}} className="trigger">{m.rows[j].example}<Glyph name="arrow" size={16}/></Btn></article>):<p>No matching rules.</p>}</div></Utility>
}

export function ClashMap(){
 const {m,kit,skill,setTask,visit,setPartners}=useSite()
 if(!m.CLASH)return <Utility k="map"><p>No clashes between listed skills.</p></Utility>
 const shared=m.CLASH.pair.filter(j=>kit.includes(j))
 return <Utility k="map"><div className="conflict"><div>{m.CLASH.pair.map(j=><article key={j} className={kit.includes(j)?'included':'absent'}><Btn label={'Open '+m.names[j]} onClick={()=>skill(j)}><Pic j={j}/>{m.names[j]}</Btn><Equip j={j} large/></article>)}</div><div className="join"/>
  <Btn label="Test the phrase" onClick={()=>{setTask(SAMPLE_TASK);visit('test')}}>{'“'+m.CLASH.label+'” '}<Glyph name="arrow" size={16}/></Btn>
  <p>{shared.length===2?'Both skills would fire.':shared.length===1?'Only '+m.names[shared[0]]+' would fire.':'Neither skill is equipped.'}</p></div>
  <div className="pair"><Btn label="Compare" onClick={()=>{setPartners([m.CLASH!.pair[0],m.at(m.rows[m.CLASH!.pair[0]].compare)]);visit('duel')}} className="underline">Compare <Glyph name="out" size={16}/></Btn><Go to="kit" label="View kit" cl="xbtn solid"/></div></Utility>
}

export function Duel(){
 const {m,partners,setPartners,skill}=useSite()
 const setPeer=(i:number,j:number)=>setPartners(p=>p[1-i]===j?[p[1],p[0]]:(i===0?[j,p[1]]:[p[0],j]))
 const rows:[string,(j:number,i:number)=>ReactNode][]=[['Maker',j=>m.rows[j].maker],['Installs',j=><Num v={m.rows[j].installCount} f="compact"/>],['Repo stars',j=><Num v={m.rows[j].starCount} f="compact"/>],['Tokens est.',j=><Num v={m.tokens[j]} k/>],['Security',j=>m.auditSummary(j)],['Ships',j=>m.rows[j].ships]]
 return <Utility k="duel"><div className="faceoff">{partners.map((j,i)=><article key={i}><select aria-label={'Skill '+(i+1)} value={j} onChange={e=>setPeer(i,+e.target.value)}>{m.names.map((n,k)=><option key={k} value={k}>{n}</option>)}</select><Btn label={'Open '+m.names[j]} onClick={()=>skill(j)} className="duelArt"><Pic j={j}/></Btn><Equip j={j} large/><p>{m.rows[j].summary}</p></article>)}</div>
  {rows.map(([label,f])=><div className="duelRow" key={label}><small>{label}</small>{partners.map((j,i)=><span key={i}>{f(j,i)}</span>)}</div>)}
  <div className="pair minor"><Go to="library" label="Library" cl="underline"><Glyph name="out" size={16}/></Go><Go to="kit" label="View kit" cl="underline"><Glyph name="out" size={16}/></Go></div></Utility>
}

export function Scan(){
 const {m,kit,stackText,setStackText,toggle}=useSite(),t=stackText.toLowerCase()
 const found=m.rows.map((_,j)=>j).filter(j=>[m.names[j],...m.rows[j].aliases].some(n=>t.includes(n.toLowerCase())))
 const added=found.filter(j=>!kit.includes(j))
 return <Utility k="scan"><textarea id="stackbox" aria-label="Paste a skill list" placeholder="Paste skill names or install commands" value={stackText} onChange={e=>setStackText(e.target.value)}/>
  <div className="pair minor"><small>Checked locally against {m.rows.length} skills</small><Btn label="Use sample stack" onClick={()=>setStackText([m.command(1),m.command(4)].join('\n'))} className="underline">Use example</Btn></div>
  <div id="detected">{!stackText.trim()?null:!found.length?<p>No match among these skills.</p>:<>{found.map(j=><SkillRow key={j} j={j} meta={kit.includes(j)?'Equipped':'Available'}/>)}<div className="pair minor">{added.length?<Btn label="Equip all matches" onClick={()=>added.forEach(toggle)} className="xbtn solid">{'Equip '+added.length}</Btn>:null}<Go to="kit" label="View kit" cl="underline"><Glyph name="out" size={16}/></Go></div></>}</div></Utility>
}
