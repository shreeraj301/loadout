'use client'
// The one dialog (#pane): menu, about, the Lab's before-and-after demos, and the inspector.
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useSite} from './store'
import {Slider} from '@base-ui/react/slider'
import {Btn,Glyph,Icon,Pic,rep} from './ui'
import {spinArt} from './spinArt'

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
 if(pane.kind==='lab')return <Lab j={pane.j!}/>
 if(pane.kind==='inspect')return <Inspect j={pane.j!}/>
 return <dialog id="pane"/>
}

// The Lab: before and after for the skill's demo kind (data/editorial/<id>.json).
function Lab({j}:{j:number}){
 const {m}=useSite(),kind=m.rows[j].demo.kind
 const [stage,setStage]=useState<'before'|'after'>('after'),[width,setWidth]=useState(42),[drawer,setDrawer]=useState(false)
 const after=stage==='after',large=width>64
 const seed=useRef<string>('')
 if(!seed.current)seed.current=rep(89,()=>'<circle cx="'+(8+Math.random()*84).toFixed(1)+'" cy="'+(8+Math.random()*84).toFixed(1)+'" r="1.6"/>')
 const demo:Record<string,ReactNode>={
  cover:<div className="mock-cover"><Pic j={1} world={2}/><strong>Flowers<br/> at night</strong><span>Field notes</span></div>,
  summary:<div className="mock-summary"><Pic j={0} world={1}/><div><strong>Porcelain</strong><span>Unglazed stoneware</span></div><span className="mAction">Reserve <Glyph name="arrow" size={14}/></span></div>,
  drawer:<><button type="button" className="drawerControl" aria-expanded={drawer} onClick={()=>setDrawer(d=>!d)}><Glyph name="menu" size={20}/> Menu</button><div className="mock-drawer"><span>Collection</span><span>Journal</span><span>About</span></div></>,
  slider:<div className="mock-slider" style={{['--position' as string]:after?width/100:Math.round(width/50)/2}}>{[0,1,3].map(k=><Pic key={k} j={k} world={1}/>)}</div>,
  window:<div className="mock-window" style={{width:(52+width*.48)+'%'}}><div className={'mock-strip '+(large?'':'narrow')}><strong>Collection</strong><span>Exhibits　 Journal　 About</span><Glyph name="menu" size={20}/></div><Pic j={2} world={1}/></div>,
  seed:<div className="mock-seed"><svg className="loose" viewBox="0 0 100 100" aria-label="Unseeded dots" dangerouslySetInnerHTML={{__html:seed.current}}/><svg className="seeded" viewBox="0 0 100 100" aria-label="Seeded dots" dangerouslySetInnerHTML={{__html:rep(89,i=>{const r=4.6*Math.sqrt(i+.5),a=i*2.39996;return '<circle cx="'+(50+r*Math.cos(a)).toFixed(1)+'" cy="'+(50+r*Math.sin(a)).toFixed(1)+'" r="'+(.8+i*.016).toFixed(2)+'"/>'})}}/><span>Seed 1597</span></div>,
  dialog:<div className="mock-dialog"><div className="dlg"><div className="dlgHead"><strong>Delete draft?</strong><span className="xclose"><Glyph name="close" size={16}/><em>Close dialog</em></span></div><p>This removes it from every device.</p><div className="dlgActs"><span className="dBtn first">Cancel</span><span className="dBtn">Delete</span></div></div><span className="dNote">Tab</span></div>,
  frames:<div className="mock-frames" dangerouslySetInnerHTML={{__html:rep(13,i=>{const t=i/12,jit=[0,.02,-.05,.07,0,-.08,.05,0,.09,-.04,.03,-.06,0][i],e=t<.5?2*t*t:1-2*(1-t)*(1-t),x=8+84*t,y=74-56*Math.sin(Math.PI*e);return '<i style="--x:'+x.toFixed(1)+'%;--y:'+y.toFixed(1)+'%;--jx:'+(8+84*(t+jit)).toFixed(1)+'%;--o:'+(.25+.75*t).toFixed(2)+'"></i>'})+'<span>Frame 12 of 13</span>'}}/>,
 }
 return <Frame title={m.rows[j].demo.title} wide="labDialog">
  <div id="lab" className={after?'improved':''}>
   <div className="labControls"><span>Example</span><div className="switcher">{(['before','after'] as const).map((v,i)=><button key={v} type="button" data-stage={v} aria-pressed={stage===v} onClick={()=>{setStage(v);if(kind==='drawer')setDrawer(false)}}>{i?'After':'Before'}</button>)}</div></div>
   <div className={`labFrame ${after?'polished':''} ${drawer?'pushed':''} demo-${kind}`}>{demo[kind]}</div>
   {(kind==='slider'||kind==='window')&&<div className="labBar">{kind==='slider'?'Scroll':'Width'}<Slider.Root className="slide" value={width} onValueChange={v=>setWidth(v as number)} aria-label={kind==='slider'?'Scroll':'Width'}><Slider.Control className="slideHit"><Slider.Track className="slideTrack"><Slider.Indicator className="slideFill"/><Slider.Thumb className="slideThumb"/></Slider.Track></Slider.Control></Slider.Root></div>}
  </div>
 </Frame>
}

// The inspector: Porcelain draws the sculpture in WebGL; every other world zooms the picture.
function Inspect({j}:{j:number}){
 const {m,mode}=useSite()
 const loupe=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),image=useRef<HTMLImageElement>(null)
 const view=useRef({zoom:1,x:0,y:0,scene:null as null|{paint:(x:number,y:number,z:number)=>void,stop:()=>void}})
 const [spin,setSpin]=useState(false)
 const paint=()=>{
  const v=view.current,l=loupe.current;if(!l)return
  if(v.scene){v.scene.paint(v.x,v.y,v.zoom);return}
  const r=l.getBoundingClientRect(),lim=(a:number,b:number,c:number)=>Math.min(c,Math.max(b,a))
  v.x=lim(v.x,-r.width*(v.zoom-1)*.5,r.width*(v.zoom-1)*.5);v.y=lim(v.y,-r.height*(v.zoom-1)*.5,r.height*(v.zoom-1)*.5)
  if(image.current)image.current.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.zoom})`
 }
 useEffect(()=>{
  const v=view.current,l=loupe.current!
  if(mode===1&&canvas.current)try{v.scene=spinArt(canvas.current,j,m);setSpin(!!v.scene)}catch(err){console.warn(String(err))}
  l.setAttribute('aria-label',v.scene?'Drag or use arrow keys to rotate':'Tap to zoom, drag to pan')
  const wheel=(e:WheelEvent)=>{e.preventDefault();v.zoom=Math.min(3.5,Math.max(v.scene?.6:1,v.zoom*Math.exp(-e.deltaY*.001)));paint()}
  l.addEventListener('wheel',wheel,{passive:false})
  const observer=new ResizeObserver(paint);observer.observe(l);paint();l.focus({preventScroll:true})
  return ()=>{observer.disconnect();l.removeEventListener('wheel',wheel);v.scene?.stop();v.scene=null}
 },[j,mode])
 const scale=(d:number)=>{const v=view.current;if(!d){v.zoom=1;v.x=v.y=0}else v.zoom=Math.min(3.5,Math.max(v.scene?.6:1,v.zoom*(d>0?1.4:1/1.4)));paint()}
 const down=useRef<number[]|null>(null)
 return <Frame title={m.names[j]} wide="xInspect">
  <div id="loupe" ref={loupe}
   onPointerDown={e=>{const v=view.current;down.current=[e.clientX,e.clientY,v.x,v.y];loupe.current!.setPointerCapture(e.pointerId);loupe.current!.classList.add('held')}}
   onPointerMove={e=>{const d=down.current,v=view.current;if(!d)return;v.x=d[2]+(e.clientX-d[0])*(v.scene?.012:1);v.y=d[3]+(e.clientY-d[1])*(v.scene?.012:1);paint()}}
   onPointerUp={e=>{const d=down.current,v=view.current;if(!v.scene&&d&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<6){const box=loupe.current!.getBoundingClientRect(),target=v.zoom>1?1:2.4;v.x=(box.x+box.width/2-e.clientX)*(target-1);v.y=(box.y+box.height/2-e.clientY)*(target-1);v.zoom=target;paint()}loupe.current!.classList.remove('held');down.current=null}}
   onPointerCancel={()=>{down.current=null;loupe.current!.classList.remove('held')}}
   tabIndex={0} onKeyDown={e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();const v=view.current,step=v.scene?.24:40;v.x+=step*(+(e.key==='ArrowRight')-+(e.key==='ArrowLeft'));v.y+=step*(+(e.key==='ArrowDown')-+(e.key==='ArrowUp'));paint()}}>
   <img ref={image} alt="" draggable={false} className="pic originalView" src={m.pic(j,mode)} hidden={spin}/>
   {mode===1&&<canvas id="spinView" ref={canvas}/>}
  </div>
  <div className="lensCtrls"><Btn label="Zoom out" onClick={()=>scale(-1)}><Glyph name="minus" size={20}/></Btn><Btn label="Reset view" onClick={()=>scale(0)}>Reset</Btn><Btn label="Zoom in" onClick={()=>scale(1)}><Glyph name="add" size={20}/></Btn></div>
 </Frame>
}
