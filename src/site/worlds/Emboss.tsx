'use client'
// Blind Emboss home: the pressed-paper relief (a WebGL shader over a normal map), the task box and the dock.
// The shader and its loop are moved as they were; they start here and stop when the world changes.
import {useEffect,useRef,useState} from 'react'
import {Autocomplete} from '@base-ui/react/autocomplete'
import {useSite} from '../store'
import {Glyph,Pic,Seal} from '../ui'

const FRAG=`precision highp float;
varying vec2 uv;
uniform sampler2D map;
uniform float dark,t,amount;
uniform vec2 mouse;
void main(){
 vec2 pos=uv;
 pos.y=1.-(1.-uv.y)*(1.+.064*(1.-amount));
 vec3 p=texture2D(map,pos).rgb;
 vec2 m=(p.xy-.498)*2.0238;
 float z=sqrt(max(0.,1.-dot(m,m)));
 float d=p.z;
 float dx=mouse.x*.28+.065*sin(t*.37)+.11*sin(uv.x*5.+t*.22);
 float light=dot(vec3(m,z),vec3(-.6+dx,.52+mouse.y*.18,.40));
 float l=(light-.47)*(.42+.45*d);
 float sky=0.977-.028*distance(uv,vec2(.42,.18));
 float a=clamp(.887+l*.47+.035*sin(t*.35+uv.x*3.),.38,.995);
 float b=clamp(.159+l*.54+.014*sin(t*.35+uv.x*3.),.041,.69);
 float fog=smoothstep(.002,.032,d)*smoothstep(.0,.25,d);
 float c=mix(mix(sky,.068+(sky-.96)*.45,dark),mix(a,b,dark),fog);
 vec3 col=vec3(c-.006,c,c+.008)+fog*vec3(-.015,0.,.013)*(1.-c);
 gl_FragColor=vec4(col,1.);
}`

function Relief(){
 const s=useSite(),live=useRef(s);live.current=s
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const c=canvas.current!,source=new Image()
  let earth:any,raf=0,last=0,clock=0,dirty=true,mx=0,my=0,tx=0,ty=0,stopped=false
  const fit=(maxRatio=2)=>{const d=Math.min(devicePixelRatio||1,maxRatio,2400/innerWidth),w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d);if(w>0&&h>0&&(w!==c.width||h!==c.height)){c.width=w;c.height=h;return true}}
  source.onload=()=>{
   const gl=c.getContext('webgl',{alpha:false,antialias:true,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
   earth=false
   if(gl){
    const p=gl.createProgram()!
    for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 pair;varying vec2 uv;void main(){gl_Position=vec4(pair,0.,1.);uv=vec2(pair.x,-pair.y)*.5+.5;}'],[gl.FRAGMENT_SHADER,FRAG]] as [number,string][]){
     const sh=gl.createShader(type)!;gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader');gl.attachShader(p,sh)}
    gl.linkProgram(p);gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'pair');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
    const u=(k:string)=>gl.getUniformLocation(p,k)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    earth={gl,u}
   }
   dirty=true
  }
  let asked=false // the dunes are only on this world's home, so their picture waits until that is what is shown
  const dunes=()=>{
   if(earth===undefined)return
   const s=live.current
   if(earth){
    fit(1.65);const {gl,u}=earth;gl.viewport(0,0,c.width,c.height);gl.uniform1f(u('dark'),+s.night);gl.uniform1f(u('t'),clock);gl.uniform1f(u('amount'),s.m.heft(s.kit)/9.6);gl.uniform2f(u('mouse'),mx,my);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }else{
    if(!dirty)return
    const a=c.getContext('2d')!;c.width=Math.min(1728,innerWidth*1.5);c.height=Math.round(c.width*.63)
    a.drawImage(source,0,0,c.width,c.height);const img=a.getImageData(0,0,c.width,c.height),d=img.data
    for(let i=0;i<d.length;i+=4){const uu=(d[i]-127)/126,v=(d[i+1]-127)/126,w=Math.sqrt(Math.max(0,1-uu*uu-v*v)),t=d[i+2]/255
     const dot=-.6*uu+.52*v+.40*w-.47,p=(s.night?17:246),val=(s.night?42:227)+dot*(.42+.45*t)*128
     d[i]=d[i+1]=d[i+2]=p+(val-p)*Math.min(1,Math.max(0,t*6));d[i+2]+=3}
    a.putImageData(img,0,0)
   }
  }
  const loop=(ts:number)=>{
   if(stopped)return
   const s=live.current,dt=Math.min(.04,(ts-last)/1000),paneOpen=!!s.pane
   if(!asked&&s.ready&&s.mode===0&&s.route==='home'){asked=true;source.src='/objects/normal.webp'}
   if(!document.hidden&&s.mode===0&&s.route==='home'&&((!s.still&&!paneOpen&&dt>.027)||dirty)){
    last=ts;if(!s.still&&!paneOpen)clock+=dt
    mx+=(tx-mx)*.055;my+=(ty-my)*.055
    dunes();dirty=false
   }
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
  const move=(e:PointerEvent)=>{const s=live.current;if(!s.still&&!s.pane){tx=Math.min(1,Math.max(0,e.clientX/innerWidth))*2-1;ty=Math.min(1,Math.max(0,e.clientY/innerHeight))*2-1}}
  const resize=()=>{dirty=true}
  addEventListener('pointermove',move);addEventListener('resize',resize)
  ;(c as any).__dirty=()=>{dirty=true}
  return ()=>{stopped=true;cancelAnimationFrame(raf);removeEventListener('pointermove',move);removeEventListener('resize',resize)}
 },[])
 // anything that changes the picture redraws it, even in still mode
 useEffect(()=>{(canvas.current as any)?.__dirty?.()},[s.kit,s.night,s.still,s.mode,s.route])
 return <canvas className="view" id="relief" ref={canvas}/>
}

const Mark=({text,q}:{text:string,q:string})=>{const i=text.toLowerCase().indexOf(q);return i<0?<>{text}</>:<>{text.slice(0,i)}<b>{text.slice(i,i+q.length)}</b>{text.slice(i+q.length)}</>}
// The home box finds skills. Suggestions grow out of the box as one sheet; Enter with nothing highlighted opens
// every match in the Library. What is typed stays in the page.
function Finder(){
 const {m,task,setTask,setQuery,setCategory,skill,visit}=useSite()
 const [open,setOpen]=useState(false),q=task.trim().toLowerCase()
 const found=m.find(task),named=found.filter(x=>x.k<3).slice(0,4),fit=found.filter(x=>x.k>2).slice(0,named.length?6-named.length:5)
 const shown=[...named,...fit],on=open&&!!q
 const all=()=>{setQuery(task.trim());setCategory('All');setOpen(false);visit('library')}
 const items=[...shown.map(x=>String(x.j)),...(found.length>shown.length?['all']:[])]
 const Row=({j}:{j:number})=><Autocomplete.Item value={String(j)} className="dropItem" onClick={()=>skill(j)}><Pic j={j} world={0}/><span><Mark text={m.names[j]} q={q}/></span><small>{m.rows[j].maker}</small></Autocomplete.Item>
 return <form className="finder" role="search" onSubmit={e=>{e.preventDefault();all()}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false)}}>
  <Autocomplete.Root inline open={on} onOpenChange={(o,d)=>{if(!o&&d.reason!=='item-press')setOpen(false)}} items={items} filter={null} mode="none" value={task} onValueChange={(v,d)=>{if(d.reason==='item-press')return;setTask(v);setOpen(true)}}>
   <div className={'entry sheet'+(on?' open':'')}>
    <div className="entryLine"><Glyph name="search" size={20}/>
     <Autocomplete.Input spellCheck={false} autoComplete="off" enterKeyHint="search" placeholder="Describe your next task" id="ask" aria-expanded={on} aria-label="Find a skill for your task" onFocus={()=>setOpen(true)} onKeyDown={e=>{if(e.key==='Escape'&&on){e.preventDefault();e.nativeEvent.stopImmediatePropagation();setOpen(false)}}}/>
     <button aria-label="Show matching skills" className="go"><Glyph name="arrow" size={20}/></button></div>
    {on&&<Autocomplete.List className="suggest" onPointerDown={e=>e.preventDefault()}>
     {named.length>0&&<Autocomplete.Group aria-label="By name">{named.map(x=><Row key={x.j} j={x.j}/>)}</Autocomplete.Group>}
     {fit.length>0&&<Autocomplete.Group><Autocomplete.GroupLabel className="dropLabel">Good for this task</Autocomplete.GroupLabel>{fit.map(x=><Row key={x.j} j={x.j}/>)}</Autocomplete.Group>}
     {found.length>shown.length&&<Autocomplete.Item value="all" className="dropItem" onClick={all}><i><Glyph name="arrow" size={16}/></i><span>See all in Library</span></Autocomplete.Item>}
     {!found.length&&<p className="dropLabel none">No matches yet. Try fewer words.</p>}
    </Autocomplete.List>}
   </div>
  </Autocomplete.Root>
 </form>
}

// The kit, bottom middle of every Blind Emboss page. Each icon opens its skill; the last tile opens the kit.
export function KitDock(){
 const {m,kit,task,route,openPane,toggle,skill,visit}=useSite()
 const hs=route==='home'?m.hits(task):[],empty=m.rows.findIndex((_,j)=>!kit.includes(j))
 return <div className="dock" id="dock" role="group" aria-label="Your kit">{Array.from({length:6},(_,i)=>{
   const j=kit[i]??-1,n=j===-1?(i===kit.length&&empty>=0?'Add '+m.names[empty]:'Browse library'):m.names[j]
   return <button key={i} aria-label={n} data-focus={j} className={j<0?'nil':hs.includes(j)?'hit':''}
    onClick={()=>j===-1?(i===kit.length&&empty>=0?toggle(empty):openPane('library')):skill(j)}>
    {j<0?<Glyph name="add" size={20}/>:<Seal j={j} size={26}/>}<span>{n}</span></button>})}
  <button className="toKit" aria-label="Open your kit" aria-current={route==='kit'?'page':undefined} onClick={()=>visit('kit')}><Glyph name="kit" size={22}/><span>Your kit</span></button></div>
}

export function EmbossHome(){
 const {route}=useSite(),Line=route==='home'?'h1':'p' // on the other pages this scene is only the ground, and they have their own heading
 return <><Relief/><div className="askbox"><Line className="line">Skills worth equipping.</Line><Finder/></div></>
}
