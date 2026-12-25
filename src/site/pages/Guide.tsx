'use client'
// How the MCP works, and its privacy note, terms and support: one page of plain words, linked from the directories.
import {useSite} from '../store'
import {Btn,Outside} from '../ui'
import {WAYS} from '../Mcp'
import {CopyLine} from './Skill'
import {useSpiral} from '../worlds/spiral/bridge'

export const MAIL='shreerajnarwade301@gmail.com'
const ASKS:[string,string][]=[['Use Loadout to pick a kit for a landing page.','build_kit'],['Is the brainstorming skill safe, and what does it cost?','check_skill'],['Find me skills for testing in a browser.','find_skills']]
export function Guide(){
 const {mode,visit}=useSite(),spiral=useSpiral()
 const body=<article>
  <div className="guideHead"><h1 style={{['--ems' as string]:5.4}}>How it works</h1>
  <p className="intro">Loadout’s MCP lets your agent choose from the same hand-picked skills you see here. You say what you are building. It answers with up to six skills, what they cost in tokens, and one line for each to install them.</p>
  <Btn href="/mcp" className="xbtn solid" onClick={()=>visit('mcp')}>Try it here</Btn></div>
  <section><h2>Set it up</h2>{WAYS.filter(w=>w.name!=='Other').map(w=><div className="setup" key={w.name}><h3>{w.name}</h3><p>{w.hint}{w.href&&<> <a href={w.href}>Add to Cursor</a></>}</p><CopyLine text={w.line} line name={'the line for '+w.name}/></div>)}
   <p>Any other app that takes a remote MCP server can use the same address. There is no account and no key.</p></section>
  <section><h2>Ask it</h2><ul className="asks">{ASKS.map(([q,t])=><li key={t}><span>{q}</span><small>{t}</small></li>)}</ul></section>
  <section><h2>How a kit is chosen</h2>
   <p>By fixed rules, not by another AI, so the same question always gets the same kit. Two skills that do the same job are never in one kit, and the ones left out are named with the reason.</p>
   <p>Loadout’s own picks come first. It can also look up any skill on skills.sh, and says those are not checked by Loadout.</p>
   <p>A skill that fails a security check on skills.sh is kept out of kits. If I have read the report and found it harmless, the skill is allowed and the note says what was flagged.</p>
   <p>It never installs anything. Your agent gets a command and should ask you before running it. Chat apps can’t run commands, so there you paste it into a terminal yourself.</p></section>
  <section id="privacy"><h2>Privacy</h2>
   <p>The MCP receives what your agent sends it: a short description of the task and, if your agent includes them, the names of your installed skills, the names of your project’s packages, and which agent you use. It never needs your code or files, and asks your agent not to send them.</p>
   <p>None of that is stored. I count how often each tool and each Loadout skill is used, without the words and without who asked. Your internet address is used for a moment to limit how many requests one visitor can make.</p>
   <p>When you search for or check a skill that is not on Loadout, the search words or the skill’s name go to skills.sh through a small helper on Vercel, and the answer is kept for an hour. Loadout runs on Cloudflare. Both companies handle the connection itself under their own policies.</p>
   <p>What you type on this site’s MCP page stays in your browser.</p></section>
  <section id="terms"><h2>Terms</h2>
   <p>Loadout is free and comes as it is, without a guarantee. Token costs are estimates, and security checks are other companies’ findings on the day they were read.</p>
   <p>Each skill belongs to its maker and has its own licence. Read a skill before you install it: it can tell your agent what to do. What you install, and what your agent then does, is your decision.</p>
   <p>Please don’t flood the MCP with requests or use it to break the law. I may change it, limit it or stop it.</p></section>
  <section id="support"><h2>Support</h2>
   <p>Something wrong, or a skill that should not be here? Write to <a href={'mailto:'+MAIL}>{MAIL}</a>, or <Outside href="https://github.com/shreeraj301/loadout/issues">open an issue on GitHub</Outside>.</p>
   <p><small>Last changed on 25 December 2026.</small></p></section>
 </article>
 return <div className="wrap guide">{(mode===1||mode===2)&&!spiral.failed?<div className="turnStudy">{body}</div>:body}</div>
}
