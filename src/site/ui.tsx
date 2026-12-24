'use client'
// Small shared pieces. Markup and class names match the old reader exactly, so experience.css applies unchanged.
import {MAKERS} from './makers'
import NumberFlow from '@number-flow/react'
import type {ReactNode,MouseEvent,CSSProperties} from 'react'
import {useSite} from './store'

const P=(d:string)=>`<path d="${d}"/>`,circle=(x:number,y:number,r:number)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`
export const rep=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const GLYPHS:Record<string,string>={sun:circle(12,12,4)+rep(8,i=>'<g transform="rotate('+i*45+' 12 12)">'+P('M12 2v2')+'</g>'),moon:P('M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z'),left:P('M15 6l-6 6 6 6'),right:P('M9 6l6 6-6 6'),arrow:P('M4 12h16m-7-7 7 7-7 7'),up:P('M12 20V4m-7 7 7-7 7 7'),search:circle(10.5,10.5,7)+P('m16 16 5 5'),play:P('M6 4l13 8-13 8Z'),pause:P('M8 5v14M16 5v14'),add:P('M5 12h14M12 5v14'),minus:P('M5 12h14'),check:P('M4 12l5 5L20 6'),close:P('M5 5l14 14M19 5 5 19'),menu:P('M2 9h20M2 15h20'),out:P('M5 19 19 5M5 5h14v14'),copy:'<rect x="8" y="8" width="13" height="13" rx="3"/>'+P('M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1'),library:P('m16 6 4 14M12 6v14M8 8v12M4 4v16'),kit:P('M3 8l9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5'),
 sort:P('M5 5v14m-4-4 4 4 4-4M18 19V5m-4 4 4-4 4 4'),lens:circle(10.5,10.5,7)+P('m16 5 5 5M8 10.5h5M10.5 8v5'),spare:circle(16,16,13)+P('M11 16h10M16 11v10')}

export function Icon({inner,size=20,box=24,dash}:{inner:string,size?:number,box?:number,dash?:boolean}){
 return <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" strokeDasharray={dash?'2.4 2.4':undefined} dangerouslySetInnerHTML={{__html:inner}}/>
}
export const Glyph=({name,size=20}:{name:string,size?:number})=><Icon inner={GLYPHS[name]} size={size}/>

// A skill's mark, from art/marks/<id>.svg (already inlined in the snapshot). -1 is the empty slot.
export function Seal({j,size=24}:{j:number,size?:number}){
 const {m}=useSite()
 if(j<0)return <Icon inner={GLYPHS.spare} size={size} box={32} dash/>
 const svg=m.rows[j].art.mark
 const inner=svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'))
 return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{__html:inner}}/>
}
// The maker's own logo, or nothing when they don't have an official one-colour version. The name beside it says who it is.
export function MakerLogo({repo}:{repo:string}){
 const l=MAKERS[repo.split('/')[0]];if(!l)return null
 return <svg className="makerLogo" width={l.w} height={l.h} viewBox={l.box} fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{__html:l.art}}/>
}

// A button that leads to another page is a real link (`href`): search engines can follow it, and it opens in a new tab like any
// link. A plain click still moves inside the site. A disabled one has nowhere to go, so it stays a button.
// With no label, the button is named by the words in it. `tip` shows the label in the site's own tooltip, for buttons that are only an icon.
export function Btn({label,onClick,children,className='',tip=false,tipText,href,...rest}:{label?:string,href?:string,tip?:boolean,tipText?:string,onClick?:(e:MouseEvent<HTMLElement>)=>void,children?:ReactNode,className?:string,style?:CSSProperties,disabled?:boolean,'aria-pressed'?:boolean,'aria-current'?:'page','data-id'?:number,tabIndex?:number,onPointerEnter?:(e:any)=>void,onFocus?:()=>void}){
 const tag={'aria-label':label,'data-tip':tip?tipText??label:undefined}
 if(href&&!rest.disabled){
  const {disabled,...link}=rest
  return <a href={href} draggable={false} {...tag} className={'btn '+className} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();onClick?.(e)}} {...link}>{children}</a>}
 return <button type="button" {...tag} className={className} onClick={onClick} {...rest}>{children}</button>
}

export const small=(src:string)=>src.replace('/objects/','/objects/small/')
// One skill picture in the current world (or a given one). The browser picks the small file or the full one by how large
// it is shown, and fetches it when it comes near the screen. `now` is for the one picture a page is about.
export function Pic({j,cls='',world,now=false}:{j:number,cls?:string,world?:number,now?:boolean}){
 const {m,mode}=useSite(),w=world??mode,src=m.pic(j,w),wide=m.rows[j].art.wide?.[w]
 if(now&&wide){ // the small file is usually here already, so it stands in until the full one arrives
  const done=(e:HTMLImageElement|null)=>{if(e?.complete&&e.naturalWidth)e.style.background='none'}
  return <img key={src} ref={done} onLoad={e=>done(e.currentTarget)} alt="" draggable={false} className={'pic '+cls} src={src} style={{background:`url(${small(src)}) center/contain no-repeat`}}/>}
 if(!wide)return <img alt="" draggable={false} className={'pic '+cls} src={src}/>
 return <img alt="" draggable={false} className={'pic '+cls} loading="lazy" sizes="auto, 180px" srcSet={small(src)+' 360w, '+src+' '+wide+'w'} src={src}/>
}

export const Kv=({n,children}:{n:string,children:ReactNode})=><div className="kv"><span>{n}</span><span>{children}</span></div>
export const Outside=({href,children}:{href:string,children:ReactNode})=><a className="outside" href={href} target="_blank" rel="noopener noreferrer">{children}<Glyph name="out" size={14}/></a>

// Numbers roll with NumberFlow when the value changes while on screen; first render is still. Unknown stays words.
const FMT={compact:{notation:'compact',maximumFractionDigits:1},k:{minimumFractionDigits:1,maximumFractionDigits:1},int:{},pad:{minimumIntegerDigits:2}} as const
const PACE:[number,string][]=[[420,'cubic-bezier(.2,.7,.2,1)'],[640,'cubic-bezier(.22,.75,.22,1)'],[720,'cubic-bezier(.16,.76,.25,1)'],[980,'cubic-bezier(.34,1.18,.42,1)']]
export function Num({v,f='int',k=false}:{v:number|null|undefined,f?:keyof typeof FMT,k?:boolean}){
 const {mode,still}=useSite()
 if(v==null)return <>Not listed</>
 const [ms,easing]=PACE[Math.max(0,mode)]
 // under 100 the thousands round away to 0, so show the count itself (an empty kit reads 0)
 const small=k&&v<.1
 return <NumberFlow value={small?Math.round(v*1000):k?Math.round(v*10)/10:v} format={FMT[k&&!small?'k':f] as any} locales="en-US" suffix={k&&!small?'k':undefined}
  animated={!still} transformTiming={{duration:ms,easing}} spinTiming={{duration:ms,easing}} opacityTiming={{duration:Math.round(ms/2),easing:'ease-out'}}/>
}

export function Equip({j,large=false}:{j:number,large?:boolean}){
 const {kit,toggle,m}=useSite(),on=kit.includes(j)
 return <Btn label={(on?'Remove ':'Equip ')+m.names[j]+(on?' from kit':'')} tipText={on?'Remove':'Equip'} tip={!large} onClick={()=>toggle(j)} className={large?'xbtn '+(on?'':'solid'):'disc '+(on?'on':'off')}>
  <Glyph name={on?large?'check':'minus':'add'} size={16}/>{large?(on?'Equipped':'Equip'):null}</Btn>
}

// Steps through the skills in listing order.
export function Step({by}:{by:1|-1}){
 const {m,current,visit,mode}=useSite(),n=m.rows.length,to=(current+by+n)%n
 return <Btn label={by<0?'Previous':'Next'} href={m.link(to)} className={'step '+(by<0?'prev':'next')} onClick={()=>visit('skill',to,true)}><Glyph name={by<0?'left':'right'} size={mode===0?24:16}/></Btn>
}
export function PageNo(){
 const {m,current}=useSite()
 return <span className="pageNo"><Num v={current+1} f="pad"/><i>/</i>{m.pad(m.rows.length-1)}</span>
}
