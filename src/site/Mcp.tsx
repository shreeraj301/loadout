'use client'
// Connecting an agent to Loadout: the terminal button in the header with its panel, and the same box on the MCP page.
import {useState} from 'react'
import {Popover} from '@base-ui/react/popover'
import {RadioGroup} from '@base-ui/react/radio-group'
import {Radio} from '@base-ui/react/radio'
import {useSite} from './store'
import {Btn,Glyph} from './ui'
import {TerminalIcon} from './HeaderIcons'
import {CopyLine} from './pages/Skill'
import {SITE} from './share'

export const ADDRESS=SITE+'/mcp'
const cursor='cursor://anysphere.cursor-deeplink/mcp/install?name=loadout&config='+(typeof btoa==='function'?encodeURIComponent(btoa(JSON.stringify({url:ADDRESS}))):'')
export const WAYS:{name:string,line:string,hint:string,href?:string}[]=[
 {name:'Claude Code',line:`claude mcp add --scope user --transport http loadout ${ADDRESS}`,hint:'Paste it in your terminal.'},
 {name:'Codex',line:`codex mcp add loadout --url ${ADDRESS}`,hint:'Paste it in your terminal.'},
 {name:'Cursor',line:ADDRESS,hint:'Cursor asks before it adds anything.',href:cursor},
 {name:'Claude',line:ADDRESS,hint:'Add it as a custom connector.'},
 {name:'Other',line:ADDRESS,hint:'Add it as a remote MCP server.'},
]
// Pick your agent, copy one line. Every agent's version takes the same room, so nothing moves when you switch.
export function Connect(){
 const [at,setAt]=useState('Claude Code'),w=WAYS.find(x=>x.name===at)!
 return <div className="connect tone">
  <RadioGroup value={at} onValueChange={v=>setAt(v as string)} aria-label="Your agent" className="ways">{WAYS.map(x=><Radio.Root key={x.name} value={x.name} className="way"><i/><span>{x.name}</span></Radio.Root>)}</RadioGroup>
  <CopyLine text={w.line} line name={`the line for ${w.name==='Other'?'other agents':w.name}`}/>
  <p className="wayHint">{w.hint}{w.href&&<> <a href={w.href}>Add to Cursor</a></>}</p>
 </div>
}

// the panel ends on the page's right margin, wherever the button is
const toMargin=()=>{const b=document.querySelector('.mcpBtn')?.getBoundingClientRect(),l=document.getElementById('header')?.getBoundingClientRect();return b&&l?b.right-l.right:0}
export function McpMenu(){
 const {mode,still,visit,route}=useSite(),[open,setOpen]=useState(false),go=()=>{setOpen(false);visit('mcp')}
 return <Popover.Root open={open} onOpenChange={setOpen}>
  <Popover.Trigger className="mcpBtn" aria-current={route==='mcp'||route==='guide'?'page':undefined}><TerminalIcon still={still} open={open}/><span>MCP</span></Popover.Trigger>
  <Popover.Portal><Popover.Positioner className="worldPos" side="bottom" align="end" alignOffset={toMargin} sideOffset={mode===3?44:12} collisionPadding={16}>
   <Popover.Popup className={'drop mcpDrop mcp'+mode} initialFocus={false}>
    {mode===3&&<Popover.Arrow className="mcpCord"/>}{mode===2&&<i className="fig">For your agent</i>}
    <Popover.Title className="mcpTitle">Give your agent Loadout</Popover.Title>
    <Popover.Description className="mcpSay">It picks a kit for what you are building.</Popover.Description>
    <Connect/>
    <Btn href="/mcp" className="mcpMore" onClick={go}>Try it here<Glyph name="arrow" size={16}/></Btn>
   </Popover.Popup></Popover.Positioner></Popover.Portal>
 </Popover.Root>
}
