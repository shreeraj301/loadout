'use client'
// The one dialog (#pane): about.
import {useEffect,useRef,type ReactNode} from 'react'
import {useSite} from './store'
import {Btn,Glyph} from './ui'
import {day} from '../catalog'

function Frame({title,wide='',children}:{title:string,wide?:string,children:ReactNode}){
 const {closePane,still,pane}=useSite(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;if(!d.open){d.showModal();if(!still)d.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.7,.3,1)'})}d.scrollTop=0},[pane?.kind,pane?.j,still])
 return <dialog id="pane" ref={ref} className={wide} aria-labelledby="paneTitle" onCancel={e=>{e.preventDefault();closePane()}}
  onClick={e=>{const d=ref.current!;if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePane()}}}>
  <div className="heading spread"><h2 id="paneTitle">{title}</h2><Btn label="Close" onClick={closePane}><Glyph name="close" size={18}/></Btn></div>
  {children}
 </dialog>
}
function NavLink({to,label}:{to:string,label:string}){
 const {openPane}=useSite()
 return <Btn label={label} onClick={()=>openPane(to)} className="menuitem">{label}<Glyph name="right" size={16}/></Btn>
}

export function Panes(){
 const {pane,m}=useSite(),asOf=day(m.snap.asOf)
 if(!pane)return <dialog id="pane"/>
 if(pane.kind==='about')return <Frame title="Loadout"><p>Hand-picked skills by <a href="https://shreerajnarwade.com" target="_blank" rel="noopener">Shreeraj Narwade</a>.</p><NavLink to="library" label="Library"/><NavLink to="mcp" label="MCP"/><h3>Credits</h3>
  <p>Installs, stars, dates and security checks are from <a href="https://skills.sh" target="_blank" rel="noopener noreferrer">skills.sh</a>{asOf&&', read on '+asOf}. Token costs are estimates.</p>
  <p>Each skill belongs to its maker, under the licence on its page. Logos belong to their companies.</p>
  <p>Typefaces and code: <a href="/licences.txt" target="_blank">licences</a>.</p></Frame>
 return <dialog id="pane"/>
}
