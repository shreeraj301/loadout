'use client'
// The one dialog (#pane): the menu and about.
import {useEffect,useRef,type ReactNode} from 'react'
import {useSite} from './store'
import {Btn,Glyph} from './ui'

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
 const {pane}=useSite()
 if(!pane)return <dialog id="pane"/>
 if(pane.kind==='menu')return <Frame title="Loadout">{[['home','Home'],['library','Library'],['about','About']].map(([k,l])=><NavLink key={k} to={k} label={l}/>)}</Frame>
 if(pane.kind==='about')return <Frame title="Loadout"><p>Hand-picked skills by <a href="https://shreerajnarwade.com" target="_blank" rel="noopener">Shreeraj Narwade</a>.</p><NavLink to="library" label="Library"/><p><small>Token costs are estimates.</small></p></Frame>
 return <dialog id="pane"/>
}
