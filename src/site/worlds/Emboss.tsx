'use client'
// Blind Emboss home: the pressed-paper relief (a WebGL shader over a normal map), the task box and the dock.
// The shader and its loop are moved as they were; they start here and stop when the world changes.
import {useEffect,useRef} from 'react'
import {useSite} from '../store'
import {Btn,Glyph,Seal,Num} from '../ui'
import {SAMPLE_TASK} from '../model'

const FRAG=(n:number)=>`precision highp float;
varying vec2 uv;
uniform sampler2D map;
uniform float dark,t,focus,amount,tones[${n}];
uniform vec2 mouse;
void main(){
 vec2 pos=uv;
 pos.y=1.-(1.-uv.y)*(1.+.064*(1.-amount));
 vec3 p=texture2D(map,pos).rgb;
 vec2 m=(p.xy-.498)*2.0238;
 float z=sqrt(max(0.,1.-dot(m,m)));
 float d=p.z;
 float gx=focus<0.?-.75:focus;
 float dist=abs(gx-uv.x);
 float touch=exp(-dist*dist*56.); for(int j=0;j<${n};j++){float q=(float(j)+.5)/${n}.-uv.x;touch=max(touch,tones[j]*exp(-q*q*62.));}
 float dx=mouse.x*.28+.065*sin(t*.37)+.11*sin(uv.x*5.+t*.22);
 float light=dot(vec3(m,z),vec3(-.6+dx,.52+mouse.y*.18,.40));
 float l=(light-.47)*(.42+.45*d);
 float sky=0.977-.028*distance(uv,vec2(.42,.18));
 float a=clamp(.887+l*.47+.035*sin(t*.35+uv.x*3.)+touch*.108,.38,.995);
 float b=clamp(.159+l*.54+.014*sin(t*.35+uv.x*3.)+touch*.16,.041,.69);
 float fog=smoothstep(.002,.032,d)*smoothstep(.0,.25,d);
 float c=mix(mix(sky,.068+(sky-.96)*.45,dark),mix(a,b,dark),fog);
 vec3 col=vec3(c-.006,c,c+.008)+fog*vec3(-.015,0.,.013)*(1.-c);
 col+=touch*vec3(-.07,-.01,.06)*fog;
 gl_FragColor=vec4(col,1.);
}`

function Relief(){
 const s=useSite(),live=useRef(s);live.current=s
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const c=canvas.current!,n=s.m.rows.length,source=new Image()
  let earth:any,raf=0,last=0,clock=0,beam=-.5,dirty=true,mx=0,my=0,tx=0,ty=0,stopped=false
  const fit=(maxRatio=2)=>{const d=Math.min(devicePixelRatio||1,maxRatio,2400/innerWidth),w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d);if(w>0&&h>0&&(w!==c.width||h!==c.height)){c.width=w;c.height=h;return true}}
  source.onload=()=>{
   const gl=c.getContext('webgl',{alpha:false,antialias:true,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
   earth=false
   if(gl){
    const p=gl.createProgram()!
    for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 pair;varying vec2 uv;void main(){gl_Position=vec4(pair,0.,1.);uv=vec2(pair.x,-pair.y)*.5+.5;}'],[gl.FRAGMENT_SHADER,FRAG(n)]] as [number,string][]){
     const sh=gl.createShader(type)!;gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader');gl.attachShader(p,sh)}
    gl.linkProgram(p);gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'pair');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
    const u=(k:string)=>gl.getUniformLocation(p,k)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    earth={gl,u}
   }
   dirty=true
  }
  source.src='/objects/normal.webp'
  const dunes=()=>{
   if(earth===undefined)return
   const s=live.current,hs=s.m.hits(s.task),h=s.hover>=0?s.hover:hs[0],f=h!=null?(h+.5)/n:-.5
   beam+=((s.still||f<0||beam<0)?1:.1)*(f-beam)
   if(earth){
    fit(1.65);const {gl,u}=earth;gl.viewport(0,0,c.width,c.height);gl.uniform1f(u('dark'),+s.night);gl.uniform1f(u('t'),clock);gl.uniform1f(u('amount'),s.m.heft(s.kit)/9.6);gl.uniform1f(u('focus'),beam);gl.uniform1fv(u('tones[0]'),s.m.rows.map((_,i)=>hs.includes(i)?1:0));gl.uniform2f(u('mouse'),mx,my);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   }else{
    if(!dirty)return
    const a=c.getContext('2d')!;c.width=Math.min(1728,innerWidth*1.5);c.height=Math.round(c.width*.63)
    a.drawImage(source,0,0,c.width,c.height);const img=a.getImageData(0,0,c.width,c.height),d=img.data
    for(let i=0;i<d.length;i+=4){const uu=(d[i]-127)/126,v=(d[i+1]-127)/126,w=Math.sqrt(Math.max(0,1-uu*uu-v*v)),t=d[i+2]/255
     const dot=-.6*uu+.52*v+.40*w-.47,p=(s.night?17:246),x=i/4%c.width/c.width,val=(s.night?42:227)+dot*(.42+.45*t)*128+32*Math.exp(-32*(f-x)**2)
     d[i]=d[i+1]=d[i+2]=p+(val-p)*Math.min(1,Math.max(0,t*6));d[i+2]+=3}
    a.putImageData(img,0,0)
   }
  }
  const loop=(ts:number)=>{
   if(stopped)return
   const s=live.current,dt=Math.min(.04,(ts-last)/1000),paneOpen=!!s.pane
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
 useEffect(()=>{(canvas.current as any)?.__dirty?.()},[s.task,s.hover,s.kit,s.night,s.still,s.mode,s.route])
 return <canvas className="view" id="relief" ref={canvas}/>
}

const CREST=Array.from({length:6},(_,i)=>`<path fill="currentColor" d="M${2+i*8.4} 46 l${5+i*2} -${13+i*5.8} q.5 -1.7 2.3 -1.7h5.6l-${5.5+i*2} ${14+i*5.8}q-.5 1.4 -2 1.4h-5.6Z"/>`).join('')

export function TaskEntry({id}:{id:string}){
 const {task,setTask}=useSite()
 return <><Glyph name="search" size={20}/><input spellCheck={false} autoComplete="off" enterKeyHint="search" placeholder="Describe your next task" id={id} value={task} aria-label="Will it fire?" onChange={e=>setTask(e.target.value)}/><button aria-label="Test task" title="Will it fire?" className="round"><Glyph name="arrow" size={20}/></button></>
}

export function EmbossHome(){
 const s=useSite(),{m,kit,task,setTask,openPane,toggle,skill,setHover}=s,CLASH_word=m.CLASH?.word
 const hs=m.hits(task),clash=!!m.CLASH&&m.CLASH.pair.every(j=>kit.includes(j))&&new RegExp(m.CLASH.word,'i').test(task)
 const empty=m.rows.findIndex((_,j)=>!kit.includes(j))
 return <>
  <Relief/>
  <div className="askbox"><div id="crest"><svg width="52" height={52*.8} viewBox="0 0 64 52" aria-hidden="true" dangerouslySetInnerHTML={{__html:CREST}}/></div><h1>Skills worth equipping.</h1>
   <form className="entry" id="task" onSubmit={e=>{e.preventDefault();if(!task.trim())setTask(SAMPLE_TASK);openPane('test')}}><TaskEntry id="ask"/></form>
   <button className="sample" id="example" onClick={()=>{if(task.trim())openPane('test');else{setTask(SAMPLE_TASK);openPane('test')}}}>
    {task.trim()?<>{clash?'Clash on “'+CLASH_word+'”':hs.length?<><Num v={hs.length}/>{' match'+(hs.length>1?'es':'')}</>:'No match'}<Glyph name="arrow" size={14}/></>:<>Will it fire? <Glyph name="out" size={12}/></>}
   </button>
  </div>
  <div className="dock" id="dock">{Array.from({length:6},(_,i)=>{
   const j=kit[i]??-1,n=j===-1?(i===kit.length&&empty>=0?'Add '+m.names[empty]:'Browse library'):m.names[j]
   return <button key={i} aria-label={n} data-focus={j} className={j<0?'nil':hs.includes(j)?'hit':''}
    onClick={()=>j===-1?(i===kit.length&&empty>=0?toggle(empty):openPane('library')):skill(j)}
    onPointerEnter={()=>setHover(j)} onFocus={()=>setHover(j)} onPointerLeave={()=>setHover(-1)} onBlur={()=>setHover(-1)}>
    {j<0?<Glyph name="add" size={20}/>:<Seal j={j} size={26}/>}<span>{n}</span></button>})}</div>
 </>
}
