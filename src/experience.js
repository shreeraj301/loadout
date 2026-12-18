

const $=s=>document.getElementById(s),all=s=>document.querySelectorAll(s),min=Math.min,max=Math.max,lim=(v,a=0,b=1)=>min(b,max(a,v)),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const pics=['/objects/form0.webp','/objects/form1.webp','/objects/form2.webp','/objects/form3.webp','/objects/form4.webp','/objects/form5.webp','/objects/form6.webp','/objects/form7.webp'],studies=['Blind Emboss','Porcelain','Herbarium','Equilibrium'],ids=['emboss','objects','garden','balance']
const sample='redo my pricing page so it feels premium',qBrand='Loadout',pane=$('pane')
let mode=-1,themes=[false,true,true,false],night=false,still=matchMedia('(prefers-reduced-motion: reduce)').matches,kit=[0,1,2,3,4],task='',hover=-1,active='',clock=0,last=0,raf=0,dirty=true,mx=0,my=0,tx=0,ty=0
const hits=()=>skills.map((s,j)=>s[6].test(task)?j:-1).filter(j=>j>=0),clash=()=>kit.includes(0)&&kit.includes(1)&&/premium/i.test(task),tok=v=>v.toFixed(1)+'k',cost=()=>kit.reduce((v,j)=>v+skills[j][4],0)
function prog(el,vert,frag,points){
 const gl=el.getContext('webgl',{alpha:false,antialias:true,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
 if(!gl)return null
 const p=gl.createProgram()
 for(let [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'pair');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
 const u=n=>gl.getUniformLocation(p,n)
 return {gl,u}
}
let earth,source=new Image(),normalPixels,calc=skills.map(()=>1/skills.length),weights=skills.map(()=>1/skills.length)
function fit(canvas,maxRatio=2){let d=min(devicePixelRatio||1,maxRatio,2400/innerWidth),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d)
 if(w>0&&h>0&&(w!==canvas.width||h!==canvas.height)){canvas.width=w;canvas.height=h;return true}}
source.onload=()=>{
let g=prog($('relief'),'attribute vec2 pair;varying vec2 uv;void main(){gl_Position=vec4(pair,0.,1.);uv=vec2(pair.x,-pair.y)*.5+.5;}',`precision highp float;
varying vec2 uv;
uniform sampler2D map;
uniform float dark,t,focus,amount,tones[${skills.length}];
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
 float touch=exp(-dist*dist*56.); for(int j=0;j<${skills.length};j++){float q=(float(j)+.5)/${skills.length}.-uv.x;touch=max(touch,tones[j]*exp(-q*q*62.));}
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
}`,[-1,-1,1,-1,-1,1,1,1])
 earth=g||false
 if(g){const {gl}=g;gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)}
 dirty=true
}
const reliefSource='/objects/normal.webp'
let beam=-.5
function dunes(){
 if(earth===undefined)return
 let h=hover>=0?hover:hits()[0],c=$('relief'),f=h!=null?(h+.5)/skills.length:-.5
 beam+=((still||f<0||beam<0)?1:.1)*(f-beam)
 if(earth){
 fit(c,1.65);let {gl,u}=earth;gl.viewport(0,0,c.width,c.height);gl.uniform1f(u('dark'),+night);gl.uniform1f(u('t'),clock);gl.uniform1f(u('amount'),cost()/9.6);gl.uniform1f(u('focus'),beam);gl.uniform1fv(u('tones[0]'),skills.map((_,i)=>hits().includes(i)?1:0));gl.uniform2f(u('mouse'),mx,my);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 }else{
 if(!dirty)return
 let a=c.getContext('2d');c.width=min(1728,innerWidth*1.5);c.height=Math.round(c.width*.63)
 a.drawImage(source,0,0,c.width,c.height);let img=a.getImageData(0,0,c.width,c.height),d=img.data
 for(let i=0;i<d.length;i+=4){let u=(d[i]-127)/126,v=(d[i+1]-127)/126,w=Math.sqrt(max(0,1-u*u-v*v)),t=d[i+2]/255;
 let dot=-.6*u+.52*v+.40*w-.47;let p=(night?17:246),x=i/4%c.width/c.width
 let val=(night?42:227)+dot*(.42+.45*t)*128+32*Math.exp(-32*(f-x)**2)
 d[i]=d[i+1]=d[i+2]=p+(val-p)*lim(t*6);d[i+2]+=3}
 a.putImageData(img,0,0)
 }}
function loop(ts){
 let dt=min(.04,(ts-last)/1000)
 if(!document.hidden&&!LoadoutHost.asleep()&&((!still&&!pane.open&&dt>((mode===0)?.027:.014))||dirty)){
 last=ts;if(!still&&!pane.open)clock+=dt
 mx+=(tx-mx)*.055;my+=(ty-my)*.055
 let blend=still?1:1-Math.exp(-dt*4.2)
 for(let k=0;k<skills.length;k++)weights[k]+=(calc[k]-weights[k])*blend
 if(mode===0&&route==='home')dunes()
 if(mode>=2&&(route==='home'||(mode===3&&route==='kit')))animateStudy(dt)
 dirty=false
 }
 raf=requestAnimationFrame(loop)
}
window.addEventListener('pointermove',e=>{if(!still&&!pane.open&&!LoadoutHost.blocked()){tx=lim(e.clientX/innerWidth)*2-1;ty=lim(e.clientY/innerHeight)*2-1}})
window.addEventListener('resize',()=>{dirty=true;place()})

const icon=(s,size=20,b=24,style='')=>`<svg width="${size}" height="${size}" viewBox="0 0 ${b} ${b}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${style}>${s}</svg>`,P=d=>'<path d="'+d+'"/>',circle=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`,rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const glyph=(name,size)=>icon(({sun:circle(12,12,4)+rep(8,i=>'<g transform="rotate('+i*45+' 12 12)">'+P('M12 2v2')+'</g>'),moon:P('M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z'),left:P('M15 6l-6 6 6 6'),right:P('M9 6l6 6-6 6'),arrow:P('M4 12h16m-7-7 7 7-7 7'),up:P('M12 20V4m-7 7 7-7 7 7'),search:circle(10.5,10.5,7)+P('m16 16 5 5'),play:P('M6 4l13 8-13 8Z'),pause:P('M8 5v14M16 5v14'),add:P('M5 12h14M12 5v14'),minus:P('M5 12h14'),check:P('M4 12l5 5L20 6'),close:P('M5 5l14 14M19 5 5 19'),menu:P('M2 9h20M2 15h20'),out:P('M5 19 19 5M5 5h14v14'),copy:'<rect x="8" y="8" width="13" height="13" rx="3"/>'+P('M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1'),kit:P('M3 8l9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5')})[name],size)
function seal(j,size=24){
 const n=[8,6,12,5,7,0,0,0][j]
 if(j===6)return icon(rep(10,i=>{const a=i*Math.PI/5;return [[0,0],[1,1]].map(([c,r])=>'<circle cx="'+(16+11*Math.cos(a)+(c-.5)*2.6*Math.sin(a)-(1-r)*2.6*Math.cos(a)).toFixed(2)+'" cy="'+(16+11*Math.sin(a)-(c-.5)*2.6*Math.cos(a)-(1-r)*2.6*Math.sin(a)).toFixed(2)+'" r="1.25" fill="currentColor" stroke="none"/>').join('')})+circle(16,16,2.4),size,32)
 if(j===7)return icon(rep(7,i=>'<g transform="rotate('+(150-i*17)+' 16 16)" opacity="'+(.3+i*.1).toFixed(2)+'"><ellipse cx="16" cy="7.6" rx="2.3" ry="6.4" fill="currentColor" stroke="none"/></g>'),size,32)
 if(j===5)return icon(rep(34,i=>{const r=2.05*Math.sqrt(i+1),a=i*2.39996;return '<circle cx="'+(16+r*Math.cos(a)).toFixed(2)+'" cy="'+(16+r*Math.sin(a)).toFixed(2)+'" r="'+(.55+i*.028).toFixed(2)+'" fill="currentColor" stroke="none"/>'}),size,32)
 if(j===-1)return icon(circle(16,16,13)+P('M11 16h10M16 11v10'),size,32,'stroke-dasharray="2.4 2.4"')
 let form=['<path d="M16 14L12 4L18 1L19 13Z" fill="currentColor" stroke="none"/>','<ellipse cx="16" cy="9" rx="4.6" ry="7.6" stroke-width="1.9"/>','<path d="M16 10V2" stroke-width="3"/>','<path d="M15 17C5 5 20 -7 18 14L18 15Z" stroke-width="1.8"/>','<path d="M16 13Q28 -1 13 4L16 13" fill="currentColor" stroke="none"/>'][j]
 return icon(rep(n,i=>'<g transform="rotate('+360*i/n+' 16 16)">'+form+'</g>'),size,32)
}
function crest(size){return `<svg width="${size}" height="${size*.8}" viewBox="0 0 64 52" aria-hidden="true">${rep(6,i=>`<path fill="currentColor" d="M${2+i*8.4} 46 l${5+i*2} -${13+i*5.8} q.5 -1.7 2.3 -1.7h5.6l-${5.5+i*2} ${14+i*5.8}q-.5 1.4 -2 1.4h-5.6Z"/>`)}</svg>`}
const lettering=`<svg width="100" height="26" viewBox="0 0 110 28" fill="none" stroke="currentColor" stroke-width="3.65" aria-label="Loadout"><path d="M2 3v21h13M47 12c0-6-12-6-12 0m12-1v13m0-11c0 3-13 0-13 7 0 6 12 5 13-2M65 2v22M87 8v10c0 9 11 7 11-1m0-9v16M105 3v16q0 5 5 5M101 9h10"/><ellipse cx="24" cy="16" rx="7" ry="8"/><ellipse cx="58.4" cy="16" rx="6.6" ry="8"/><ellipse cx="76" cy="16" rx="7" ry="8"/></svg>`
function btn(label,fn,body,cls=''){return `<button type="button" title="${label}" aria-label="${label}" class="${cls}" onclick="${fn}">${body}</button>`}
function nav(){
 let nav=['Library','Rules','Map'].map((n,i)=>btn(n,"openPane('"+n.toLowerCase()+"')",n,'underline')).join('')
 let brands=[lettering,seal(1,24)+'Loadout', '<span>loadout</span>'+icon(P('M12 0V24M0 12h24M3 3l18 18M21 3L3 21'),15),icon('<path d="M2 7H22M12 2V7M5 7V16M18 7V13" stroke-width="1.5"/><circle cx="5" cy="19" r="3.2" fill="currentColor"/><circle cx="18" cy="16" r="4"/>',28)+'Loadout']
 $('header').innerHTML=btn('Loadout',route==='home'?"openPane('about')":"visit('home')",brands[mode],'brand')+'<nav class="nav">'+nav+'</nav><div class="right row">'+LoadoutHost.button(mode)+btn('Your kit',"openPane('kit')",glyph('kit',16)+' Kit <span>'+kit.length+'/6</span>','kitbtn')+btn('Menu',"openPane('menu')",glyph('menu'),'quick')+'</div>'
 $('tools').innerHTML=btn(night?'Light theme':'Dark theme','theme()',glyph(night?'sun':'moon',18))+btn(still?'Play motion':'Still mode','motion()',glyph(still?'play':'pause',17))+(mode>0||route!=='home'?btn('Will it fire?', "openPane('test')",glyph('search',16)+'Will it fire?','askshort'):'')
 $('returnGate').innerHTML=LoadoutHost.returnButton()
}
const entry=(id,text)=>glyph('search',20)+`<input spellcheck="false" autocomplete="off" enterkeyhint="search" placeholder="Describe your next task" id="${id}" value="${esc(text)}" aria-label="Will it fire?" oninput="updateTask(this.value)"><button aria-label="Test task" title="Will it fire?" class="round">${glyph('arrow',20)}</button>`
function updateTask(s){task=s;if($('ask')&&$('ask').value!==task)$('ask').value=task;syncArt();syncScene();}
function tryExample(){updateTask(sample);openPane('test')}
$('crest').innerHTML=crest(52)
$('task').innerHTML=entry('ask','')
$('task').onsubmit=e=>{e.preventDefault();if(!task.trim())updateTask(sample);openPane('test')}
function syncArt(){
 let hs=hits()
 calc=skills.map((s,j)=>(kit.includes(j)?(.28+s[4]*.24):-.64)+(hs.includes(j)?.84:0)+(j===hover?.62:0))
 let empty=skills.findIndex((s,j)=>!kit.includes(j))
 $('dock').innerHTML=rep(6,i=>{
 let j=kit[i]??-1,n=j===-1?(i===kit.length&&empty>=0?'Add '+skills[empty][0]:'Browse library'):skills[j][0]
 return `<button aria-label="${n}" data-focus="${j}" class="${j<0?'nil':hs.includes(j)?'hit':''}" onclick="${j===-1?(i===kit.length&&empty>=0?'toggle('+empty+')':"openPane('library')"):'skill('+j+')'}">${j<0?glyph('add',20):seal(j,26)}<span>${n}</span></button>`})
 $('example').innerHTML=task.trim()?(clash()?'Clash on “premium”':hs.length?hs.length+' match'+(hs.length>1?'es':''):'No match')+glyph('arrow',14):'Will it fire? '+glyph('out',12)
 $('example').onclick=()=>task.trim()?openPane('test'):tryExample()
 all('[data-focus]').forEach(b=>{b.onpointerenter=b.onfocus=()=>light(+b.dataset.focus);b.onpointerleave=b.onblur=()=>light(-1)})
 dirty=true
}
function light(j){
 hover=j;let hs=hits()
 calc=skills.map((s,i)=>(kit.includes(i)?.28+s[4]*.24:-.64)+(hs.includes(i)?.84:0)+(i===j?.62:0))
 dirty=true
}
let idx=0,pan=0,startX=null,dragging=false,downT
function loadStudio(){if($('stage').childElementCount)return
$('stage').innerHTML=pics.map((p,i)=>`<div class="form" data-j="${i}"><img src="${p}" draggable="false" alt="${skills[i][0]}"></div>`).join('')
}
let unit=()=>innerWidth*(innerWidth<760?.79:.445)
function place(){
 const n=all('.form')
 n.forEach((o,i)=>{
 let N=skills.length,half=N>>1,x=((i-idx+half)%N+N)%N-half+pan,d=Math.abs(x),wrap=Math.abs((o.px??x)-x)>2.5
 o.px=x;o.style.transition=still||dragging||wrap?'none':'transform .76s cubic-bezier(.22,.76,.2,1),opacity .6s,filter .68s'
 o.style.zIndex=d<.51?'2':'1'
 o.style.opacity=lim(1.12-d*.62)
 o.style.filter='blur('+min(10,d**1.7*4.4)+'px)'
 o.style.transform='translate3d('+(x*unit())+'px,'+(-min(1,d)*32)+'px,0) scale('+(1-min(1.8,d)*.24)+')'
 })
}
function piece(j=idx){
 idx=(j%skills.length+skills.length)%skills.length;place()
 let [name,maker,n]=skills[idx]
 $('piece').innerHTML=`<h1><button onclick="skill(${idx})">${name}</button></h1><p>${maker}${n==='Not listed'?'':'　·　'+n+' installs'}</p><div class="pick">${btn('Previous skill','piece(idx-1)',glyph('left'),'navcircle')}${btn(kit.includes(idx)?'Remove from kit':'Add to kit','toggle(idx)',kit.includes(idx)?glyph('check',16)+'Equipped':glyph('add',16)+'Equip','pill')}${btn('Next skill','piece(idx+1)',glyph('right'),'navcircle')}</div>`
}
let stage=$('stage')
stage.onpointerdown=e=>{startX=e.clientX;downT=performance.now();stage.setPointerCapture(e.pointerId);dragging=true;stage.classList.add('drag')}
stage.onpointermove=e=>{if(!dragging)return;pan=lim((e.clientX-startX)/unit(),-1,1);place()}
stage.onpointerup=e=>{
 let dx=e.clientX-startX;dragging=false;pan=0;stage.classList.remove('drag')
 if(Math.abs(dx)>min(80,unit()*.18)||Math.abs(dx)>20&&performance.now()-downT<300)piece(idx-Math.sign(dx))
 else if(Math.abs(dx)<8){if(Math.abs(e.clientX-innerWidth/2)>unit()*.55)piece(idx+Math.sign(e.clientX-innerWidth/2));else skill(idx)}
 else place()
}
stage.onpointercancel=()=>{dragging=false;pan=0;place()}
const artwork={"flower0": "/objects/leaf0.webp", "flower1": "/objects/leaf1.webp", "flower2": "/objects/leaf2.webp", "flower3": "/objects/leaf3.webp", "flower4": "/objects/leaf4.webp", "lacquer": "/objects/lacquer.webp", "ring": "/objects/ring.webp", "shell": "/objects/shell.webp", "silver": "/objects/silver.webp", "stone2": "/objects/stone2.webp", "flower5": "/objects/leaf5.webp", "die": "/objects/die.webp", "flower6": "/objects/leaf6.webp", "flower7": "/objects/leaf7.webp", "puck": "/objects/puck.webp", "top": "/objects/top.webp"};
const flowers=skills.map((_,j)=>artwork['flower'+j]),pad=i=>String(i+1).padStart(2,'0')
let plant=0,spin=0,track=0,playing=false,dragDial=false
function newFrames(){
 if(mode===2)$('bloom').innerHTML=flowers.map((url,i)=>'<img src="'+url+'" alt="" draggable="false" class="'+(i===plant?'visible':'')+'">').join('')
 $('book').style.setProperty('--rows',skills.length);$('book').innerHTML=skills.map(([name],j)=>`<button aria-label="View ${name}" onpointerenter="if(event.pointerType==='mouse')grow(${j})" onfocus="grow(${j})" onclick="if(innerWidth>760)skill(${j});else grow(${j})"><strong>${pad(j)}</strong><span>${name}</span>${glyph('out',20)}</button>`).join('')
 $('bloom').onclick=()=>grow((plant+1)%skills.length)

 if(mode===3)mobileBuild();
}
function grow(j){
 plant=j
 all('#bloom img').forEach((p,i)=>p.classList.toggle('visible',j===i))
 all('#book button').forEach((p,i)=>{p.classList.toggle('open',j===i);p.setAttribute('aria-pressed',String(i===j))})
 $('specimen').innerHTML=btn('Open '+skills[j][0],'skill('+j+')','<span class="meta">'+(innerWidth<761?skills[j][0]:skills[j][1])+'</span>')+btn(kit.includes(j)?'Remove from kit':'Add to kit','toggle('+j+')',kit.includes(j)?glyph('check',16)+'Equipped':glyph('add',16)+'Equip','underline')
}
let ba=[0,0,0,0,0,0],vel=[0,0,0,0,0,0],sw=skills.map(()=>0),sv=skills.map(()=>0),pin=-1,bx,by,distance,pressed,rotating=false
const pendula=[[224,160,345,226,'ring',.419],[398,177,308,138,'shell',.415],[720,356,446,212,'stone2',.139],[363,526,667,176,'lacquer',.43],[575,606,739,192,'silver',.418],[880,582,700,184,'die',.397],[224,446,512,150,'puck',.312],[930,344,475,200,'top',.444]]
// which rod each weight hangs from: 0 roda, 2 rodc, 3 rodd, 5 rodf. The puck hangs on a short wire below the ring.
const parentRod=[0,0,5,2,3,3,0,5]
function mobileBuild(){
 function disk(x,y,r=6){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#steel)"/>'}
 function beam(x1,y1,x2,y2,x3,y3){return '<path class="rod" d="M'+x1+' '+y1+'L'+x2+' '+y2+'"/>'+disk(x3,y3,8)+disk(x1,y1)+disk(x2,y2)}
 function pend(j){
 let [x,y,cy,w,img,gap]=pendula[j],fy=cy-w*gap
 return `<g id="swing${j}" class="current" tabindex="0" role="button" aria-label="${skills[j][0]}" onpointerdown="grab(event,${j})" onpointerenter="if(event.pointerType==='mouse')mobileLabel(${j})" onpointerleave="if(pin<0)mobileLabel(-1)" onfocus="mobileLabel(${j})" onblur="mobileLabel(-1)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle(${j})}">
 <path class="wire" d="M${x} ${y}V${fy}"/><circle cx="${x}" cy="${fy}" r="4" class="hook"/>${disk(x,fy+1,3)}
 <g class="weight" id="weight${j}"><image x="${x-w/2}" y="${cy-w/2}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet" href="${artwork[img]}"/></g>
 <circle class="focusring" fill="transparent" cx="${x}" cy="${cy}" r="${w*.42}"/></g>`
 }
 $('hanger').innerHTML=`<svg id="kinetic" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid meet">
 <defs>
 <linearGradient id="barfill" x2="0%" y2="100%"><stop stop-color="#1a1a1b"/><stop offset=".28" stop-color="#73777c"/><stop offset=".56" stop-color="#333538"/><stop offset="1" stop-color="#101011"/></linearGradient>
 <radialGradient id="steel" cx="34%" cy="24%" r="76%"><stop stop-color="#f4f4f5"/><stop offset=".29" stop-color="#9c9d9e"/><stop offset=".45" stop-color="#292b2b"/><stop offset=".83" stop-color="#101010"/><stop offset="1" stop-color="#5c5c5c"/></radialGradient>
 </defs>
 <path class="wire" d="M538 -520V190"/><g id="roda">${beam(224,160,733,209,538,190)}${pend(0)}${pend(6)}${pend(1)}
 <g id="linkb"><path class="wire" d="M733 209V326"/><g id="rodb">${beam(503,375,808,310,733,326)}
 <g id="linkf"><path class="wire" d="M808 310V350"/><g id="rodf">${beam(720,356,930,344,808,350)}${pend(2)}${pend(7)}</g></g>
 <g id="linkc"><path class="wire" d="M503 375V538"/><g id="rodc">${beam(363,526,651,550,503,538)}${pend(3)}
 <g id="linkd"><path class="wire" d="M651 550V594"/><g id="rodd">${beam(575,606,880,582,651,594)}${pend(4)}${pend(5)}</g></g></g></g></g></g></g></svg>`
}
function mobileLabel(j){
 let label=$('hoverName');label.hidden=j<0;if(j<0)return
 label.textContent=skills[j][0]+ ' · '+tok(skills[j][4])+' est.'
 let r=$('weight'+j).getBoundingClientRect()
 label.style.left=lim(r.left+r.width/2,112,innerWidth-112)+'px';label.style.top=min(innerHeight-112,r.top+r.height*(j===2?.68:.94))+'px'
}
function grab(e,j){
 if(e.button!==0)return
 pin=j;distance=0;bx=e.clientX;by=e.clientY;pressed=e.currentTarget;pressed.setPointerCapture(e.pointerId);mobileLabel(j)
}
document.addEventListener('pointermove',e=>{
 if(pin>=0){
 distance=Math.abs(e.clientX-bx)+Math.abs(e.clientY-by)
 if(distance>6&&!still){let r=$('kinetic').getBoundingClientRect()
 sw[pin]=lim(-100*(e.clientX-bx)/r.width,-22,22);sv[pin]=0
 vel[parentRod[pin]]+=lim((e.clientY-by)*.008,-.45,.45)
 mobileLabel(pin)}
 }})
window.addEventListener('pointerup',e=>{if(pin>=0){let j=pin;pin=-1;if(distance<=6)toggle(j);mobileLabel(-1)}dragDial=false})
window.addEventListener('pointercancel',()=>{pin=-1;dragDial=false;mobileLabel(-1)})
function mobileScene(){
 if(!$('kinetic'))mobileBuild();
 let a=kit.map(i=>skills[i][4]);let t=cost()
 $('counter').innerHTML='<strong>'+tok(t)+'</strong><small>tokens · est.</small><i>'+rep(6,i=>'<b class="'+(i<kit.length?'on':'')+'"></b>')+'</i>'
 for(let i=0;i<skills.length;i++){$('weight'+i).toggleAttribute('data-out',!kit.includes(i));$('swing'+i).setAttribute('aria-pressed',kit.includes(i))}
}
function moveMobile(dt){
 // Level for the starting kit. A removal lightens its side, an addition (weighted .45) loads it; sub-arms pass their total up.
 let m=skills.map((s,i)=>((kit.includes(i)?0:1)-(i<5?0:1))*s[4]),t=clock,lowD=m[4]+.45*m[5],lowA=m[0]+.45*m[6],lowF=m[2]+.45*m[7]
 let target=[lowA*1.25+.65*m[1]-1.5*lowF-.65*m[3]-.9*lowD,m[3]*1.5+lowD*1.2-1.9*lowF,m[3]*4.8-lowD*7.2,m[4]*1.6-m[5]*1.9,0,m[2]*1.6-m[7]*1.9]
 for(let i=0;i<6;i++){
 if(still){ba[i]=target[i];vel[i]=0;continue}
 let ideal=target[i]+Math.sin(t*(.49+i*.13)+2*i)*1.28+mx*(i===1?-2:1.5)
 vel[i]+=(ideal-ba[i])*14*dt;vel[i]*=Math.exp(-dt*3.6);ba[i]=lim(ba[i]+vel[i]*dt,-8,8)
 }
 let rot=(name,a,x,y)=>$(name).setAttribute('transform','rotate('+a+' '+x+' '+y+')')
 let [a,b,c,d,e,f]=ba
 rot('roda',a,538,190);rot('linkb',-a,733,209);rot('rodb',b,733,326);rot('linkc',-b,503,375);rot('rodc',c,503,538);rot('linkd',-c,651,550);rot('rodd',d,651,594);rot('linkf',-b,808,310);rot('rodf',f,808,350)
 for(let j=0;j<skills.length;j++){
 let [x,y]=pendula[j]
 if(still)sw[j]=sv[j]=0
 else if(pin!==j){let equilibrium=1.25*Math.sin(t*(.71+.075*j)+j*1.37)+mx*1.3+vel[parentRod[j]]*.14
 sv[j]+=(equilibrium-sw[j])*(21+2*j)*dt;sv[j]*=Math.exp(-dt*1.74);sw[j]+=sv[j]*dt}
 if(j===6)$('swing6').setAttribute('transform','rotate('+(sw[0]-a)+' 224 160) rotate('+(sw[6]-sw[0])+' '+x+' '+y+')') // follows the ring it hangs from
 else rot('swing'+j,sw[j]-ba[parentRod[j]],x,y)
 }
}
function syncScene(){
 if(mode===2)grow(plant)
 if(mode===3)mobileScene()


 dirty=true
}
function animateStudy(dt){
 if(mode===2){
 const x=still?0:mx*5,y=still?0:my*4
 $('bloom').style.translate=x+'px '+y+'px'
 }
 if(mode===3)moveMobile(dt)
}
function design(n){
 if(n<0||n>3)return
 if(pane.open)closePane()

 mode=n;night=themes[n];pin=-1;
 if(n===0&&!source.getAttribute('src'))source.src=reliefSource
 if(n===1)loadStudio()
 if(n===2&&!$('bloom').childElementCount)newFrames()
 if(n===3&&!$('kinetic'))mobileBuild()
 rotating=false;dragDial=false;dragging=false;pan=0
 $('hoverName').hidden=true
 document.body.className=['plain','obj','botany','bal'][mode]+(night?' night':'')+(still?' frozen':'')
 ids.forEach((id,i)=>$(id).hidden=i!==n)
 document.title='Loadout / '+studies[n];hover=-1;nav();syncArt();piece();syncScene()
 if(!still)$(ids[n]).animate([{opacity:.3},{opacity:1}],{duration:460,easing:'ease-out'})
}
function theme(){themes[mode]=!night;design(mode)}
function motion(){still=!still;tx=ty=mx=my=0;document.body.classList.toggle('frozen',still);nav();dirty=true}
window.addEventListener('resize',()=>{if(mode===2)grow(plant);})
newFrames()

const command=j=>j===4?'npx skills add https://github.com/shreeraj301/claude-skills/tree/main/plugins/squeeze/skills/squeeze':'npx skills add '+skills[j][5]+' --skill '+(j===1?'design-taste-frontend':skills[j][0]),whole=()=>kit.map(command).join(' && ')
const kv=(n,v)=>'<div class="kv"><span>'+n+'</span><span>'+v+'</span></div>'
function show(title,body,wide=''){
 const opened=pane.open;pane.className=wide;pane.innerHTML='<div class="heading spread"><h2 id="paneTitle">'+title+'</h2>'+btn('Close','closePane()',glyph('close',18))+'</div>'+body
 pane.setAttribute('aria-labelledby','paneTitle');if(!opened)pane.showModal();pane.scrollTop=0
 if(!still&&!opened)pane.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.7,.3,1)'})
}
function closePane(){pane.close();if(document.activeElement.tagName==='INPUT')document.activeElement.blur();active='';light(-1)}
pane.addEventListener('click',e=>{if(e.target===pane){let r=pane.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePane()}})
pane.oncancel=e=>{e.preventDefault();closePane()}
function navLink(key,label,extra=''){return btn(label,"openPane('"+key+"')",label+extra+glyph('right',16),'menuitem')}
async function copyInstall(b,j){
 let text=j<0?whole():command(j)
 try{await navigator.clipboard.writeText(text);let temp=b.innerHTML;b.innerHTML=glyph('check',16)+'Copied';setTimeout(()=>b.innerHTML=temp,1600)}
 catch{let el=$('code');el.open=true;let r=document.createRange();r.selectNodeContents(el.querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Select and copy'}
}
let noteTime
const SLOTS=6
function toggle(j){
 if(!kit.includes(j)&&kit.length>=SLOTS){fullKit(j);return false}
 kit=kit.includes(j)?kit.filter(x=>x!==j):kit.concat(j)
 hover=-1;nav();syncArt();piece();syncScene()
 if(active==='skill')skill(j)
 else if(active){let y=pane.scrollTop,last=$('find')?.value;openPane(active);if(last&&$('find')){$('find').value=last;filter(last)}pane.scrollTop=y}
 else if(mode===3&&route==='home'){clearTimeout(noteTime);$('notice').hidden=false;$('notice').textContent=skills[j][0]+(kit.includes(j)?' added':' removed');noteTime=setTimeout(()=>$('notice').hidden=true,1200)}
}
// Nothing is evicted silently: a full kit refuses and says what to do.
function fullKit(j){flash('Kit is full. Remove a skill to equip '+skills[j][0]+'.')}
function openPane(k){active=k
 switch(k){
 case 'menu':show('Loadout',navLink('home','Home')+navLink('duel','Duel')+navLink('scan','Stack scan')+navLink('library','Library')+navLink('rules','Rules')+navLink('map','Map')+navLink('test','Will it fire?')+navLink('about','About'));break
 case 'about':show('Loadout','<p>Hand-picked skills by <a href="https://shreerajnarwade.com" target="_blank" rel="noopener">Shreeraj Narwade</a>.</p>'+navLink('library','Library')+'<p><small>Five sample records. Token costs are estimates.</small></p>');break
 }}

let messager
function flash(text){clearTimeout(messager);$('notice').textContent=text;$('notice').hidden=false;messager=setTimeout(()=>$('notice').hidden=true,1800)}
const go=d=>LoadoutHost.switchTo((mode+d+4)%4)
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{flash('Use your browser’s fullscreen control')}}
document.addEventListener('keydown',e=>{
 if(LoadoutHost.blocked()||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return
 if(['INPUT','TEXTAREA'].includes(e.target.tagName)){if(e.key==='Escape'&&!pane.open)e.target.blur();return}
 let k=e.key.toLowerCase()
 if(pane.open||LoadoutHost.blocked())return
 if(k.length===1&&'1234'.includes(k)){LoadoutHost.switchTo(Number(k)-1);return}
 if(k==='t')theme();if(k==='m')motion();if(k==='f')full();if(k==='k')openPane('kit')
 if(k==='/'||k==='l'){e.preventDefault();openPane('library');$('find').focus()}
 if(k==='[')go(-1);if(k===']')go(1)
 if(k==='escape'&&route!=='home'){returnPage();return}
 if(k==='arrowleft'||k==='arrowright'){
 if(route!=='home'){if(route==='skill'){e.preventDefault();advanceSkill(k==='arrowleft'?-1:1)}return}e.preventDefault();let v=k==='arrowleft'?-1:1;if(mode===1)piece(idx+v);else if(mode===2)grow((plant+skills.length+v)%skills.length);else go(v)}
})


const spinEnabled='WebGL2RenderingContext' in window
const cat=skills.map((_,j)=>j), pages=$('pages'), names=skills.map(s=>s[0])
const prevDesign=design,prevOpen=openPane,prevNav=nav,prevToggle=toggle,prevUpdate=updateTask
let route='home',current=2,query='',category='All',order='Installs',partners=[0,1],phrase='',stackText='',gardenFocus=0
let path=[],detailTab='Label',lastRoute='',focusGroup='',inspectOff=()=>{}
const labelRoute={home:'Home',library:'Library',skill:'Skill',test:'Will it fire?',map:'Clash map',rules:'Rules',duel:'Duel',scan:'Stack scan',kit:'Kit'}
const goTo=(key,label=labelRoute[key],cl='',extra='')=>btn(label,`visit('${key}')`,label+extra,cl)
const link=(u,label)=>`<a class="outside" href="${u}" target="_blank" rel="noopener noreferrer">${label}${glyph('out',14)}</a>`
const pic=(j,m=mode)=>[medals[j],pics[j],flowers[j],artwork[pendula[j][4]]][m]
const img=(j,cl='',m=mode)=>`<img alt="" draggable="false" class="pic ${cl}" src="${pic(j,m)}">`
const mark=(j,size=24)=>`<span class="imprint" style="rotate:${[...stamps[j]].reduce((v,c)=>v+c.charCodeAt(0),0)%32}deg">${seal(j,size)}</span>`
const equip=(j,large=false)=>{const on=kit.includes(j);return btn((on?'Remove ':'Equip ')+names[j]+(on?' from kit':''),`toggle(${j})`,glyph(on?large?'check':'minus':'add',16)+(large?(on?'Equipped':'Equip') :''),large?'xbtn '+(on?'':'solid'):'disc '+(on?'on':'off'))}
const dockTools=()=>''
function skill(j){visit('skill',j)}
function advanceSkill(v){visit('skill',(current+skills.length+v)%skills.length,true)}
function visit(key,j=current,replace=false){
 if(!(key in labelRoute))return
 if(pane.open)closePane()
 if(key!==route&&!replace)path.push([route,current,pages.scrollTop,detailTab])
 if(key==='home')path=[]
 if(key==='skill'&&route!=='skill')detailTab='Label'
 if(key==='skill'){idx=j;plant=j}
 route=key;current=j
 design(mode)
}
function returnPage(){
 const [r,j,y,t]=path.pop()||['home',current,0,'Label']
 route=r;current=j;detailTab=t;design(mode);pages.scrollTop=y
}
function returnLink(){
 const what=path.at(-1)?.[0]||'home'
 return btn('Back to '+labelRoute[what],'returnPage()',glyph('left',16)+(what==='skill'?names[path.at(-1)[1]]:labelRoute[what]),'xback')
}
openPane=function(k){
 if(k in labelRoute){visit(k);return}
 prevOpen(k)
}
nav=function(){
 $("xbottom")?.remove();prevNav()
 let h=$('header')
 h.querySelectorAll('.nav button').forEach((b,i)=>{if(['library','rules','map'][i]===route||i===0&&route==='skill')b.setAttribute('aria-current','page')})
 h.querySelector('.right').insertAdjacentHTML('afterbegin',goTo('library','Library','smalllib'))
 h.querySelector('.nav').insertAdjacentHTML('beforeend',goTo('duel','Duel','underline')+goTo('scan','Stack scan','underline'))
 if(route!=='home')$('returnGate').insertAdjacentHTML('beforebegin','<div id="xbottom">'+(route==='skill'?btn('Previous skill','advanceSkill(-1)',glyph('left',16))+pad(current)+' / '+pad(skills.length-1)+btn('Next skill','advanceSkill(1)',glyph('right',16)):returnLink())+'</div>')
}
function detachMobile(){
 if($('hanger').parentNode!==$('balance')){$('balance').append($('hanger'),$('hoverName'));$('hoverName').hidden=true}
}
design=function(n){
 document.querySelectorAll('.transit').forEach(e=>e.getAnimations().forEach(a=>a.finish()));let y=pages.scrollTop,tab=lastRoute===route?detailTab:'Label'
 detachMobile();inspectOff();$('xbottom')?.remove()
 prevDesign(n)
 document.body.classList.toggle('sub',route!=='home')
 renderPage(false)
 if(lastRoute===route&&sameSkill===current&&tab===detailTab)pages.scrollTop=y
 lastRoute=route;sameSkill=current
}
let sameSkill=-1
function renderPage(keep=true){
 let y=keep?pages.scrollTop:0
 detachMobile()
 pages.dataset.page=route
 pages.innerHTML=route==='home'?'':({library:renderLibrary,skill:renderDetail,kit:renderKit,test:renderTest,rules:renderRules,map:renderMap,duel:renderDuel,scan:renderScan})[route]()
 if($('hangSpot')){$('hangSpot').append($('hanger'),$('hoverName'));moveMobile(.015)}
 pages.scrollTop=y
 if(!keep&&!still&&route!=='home')pages.animate([{opacity:.18,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.68,.24,1)'})
 document.title=(route==='home'?'Loadout':route==='skill'?names[current]:labelRoute[route])+' / '+studies[mode]
 if(!keep&&route!=='home')pages.focus({preventScroll:true})
}
toggle=function(j){
 if(prevToggle(j)===false)return;if(route!=='home'){renderPage();flash(names[j]+(kit.includes(j)?' equipped':' removed'))}
}
updateTask=function(v){prevUpdate(v);if(route==='test'&&$('xresult'))$('xresult').innerHTML=trial()}
function startExperience(){
window.addEventListener('scroll',()=>{document.querySelectorAll('.transit').forEach(e=>e.getAnimations().forEach(a=>a.finish()))},true)
 LoadoutHost.bind(reader)
}


function choices(){
 let terms=query.trim().toLowerCase().split(/\s+/)
 return cat.filter(j=>(category==='All'||category===records[j][1]||category==='Equipped'&&kit.includes(j))&&terms.every(q=>[...skills[j].slice(0,4),skills[j][5],j===1?'design-taste-frontend':'',...records[j].slice(1,4)].join(' ').toLowerCase().includes(q))).sort((a,b)=>order==='Lightest'?skills[a][4]-skills[b][4]:order==='Name'?names[a].localeCompare(names[b]):a-b)
}
function setFilter(v){
 category=v;renderPage()
}
function queryChange(value){query=value;$('shelf').innerHTML=libraryItems();$('clearLib').hidden=!query;$('numLib').textContent=choices().length}
function look(){return `<label class="locate">${glyph('search',20)}<input type="search" id="find" spellcheck="false" autocomplete="off" value="${esc(query)}" aria-label="Search skills" placeholder="Search skills or makers" oninput="queryChange(this.value)"><button type="button" title="Clear" id="clearLib" ${query?'':'hidden'} onclick="queryChange('');$('find').value='';$('find').focus()">${glyph('close',16)}</button></label>`}
function facets(){return `<div class="facets"><div class="filters">${['All','Design','Motion','Testing','Equipped'].map(k=>btn(k,`setFilter('${k}')`,k,category===k?'chosen':'')).join('')}</div><label class="sortby">${icon(P('M5 5v14m-4-4 4 4 4-4M18 19V5m-4 4 4-4 4 4'),16)}<select aria-label="Sort skills" onchange="order=this.value;queryChange(query)">${['Installs','Lightest','Name'].map(k=>`<option ${order===k?'selected':''}>${k}</option>`).join('')}</select></label></div>`}
function renderLibrary(){
 let title=`<h1>Library<sup id="numLib">${choices().length}</sup></h1>`,panel=`<div id="shelf">${libraryItems()}</div>`
 return `<div class="directory wrap">${mode===2?`<div class="fieldhead">${title}${look()}${facets()}</div>${panel}`:`<div class="libhead">${title}${look()}${mode===3?goTo('kit',tok(cost())+' in kit','toCost',glyph('out',16)):''}</div>${facets()}${panel}`}${dockTools()}</div>`
}
function leafOver(j){if(gardenFocus===j)return;gardenFocus=j
 all('.fieldfigure button').forEach(b=>{b.classList.toggle('held',+b.dataset.id===j);b.tabIndex=+b.dataset.id===j?0:-1})
 all('.ledger>div').forEach(b=>b.classList.toggle('held',+b.dataset.id===j))
}
function libraryItems(){
 const set=choices()
 if(!set.length)return `<div class="emptylib">No matching skills${btn('Reset filters',`query='';setFilter('All')`,'Show all '+glyph('arrow',16),'underline')}</div>`
 const each=fn=>set.map(j=>fn(j,...skills[j])).join('')
 const open=(j,content,cl='')=>btn('Open '+names[j],`skill(${j})`,content,'openSkill '+cl)
 if(mode===0)return `<div class="indexline headings"><span>Skill</span><span>Maker</span><span>Installs</span><span>Repo stars</span><span>Tokens est.</span><span>Kit</span></div>`+each((j,n,m,a,r,t)=>`<div class="indexline">${open(j,img(j)+`<span>${n}<small>${m}</small></span>`)}<span>${m}</span><span>${a}</span><span>${r}</span><span>${tok(t)}</span>${equip(j)}</div>`)
 if(mode===1)return `<div class="exhibit" style="--count:${set.length};--per:${perRow(set.length)}">${each((j,n,m,a)=>`<div class="plinth">${open(j,`<span class="sculpt">${img(j)}</span><strong>${n}</strong><small>${m}</small>`)}<div class="pedestal">${equip(j,true)}</div></div>`)}</div>`
 if(mode===2){
 if(!set.includes(gardenFocus))gardenFocus=set[0]
 return `<div class="ledger">${each((j,n,m)=>`<div data-id="${j}" class="${j===gardenFocus?'held':''}" onpointerenter="if(event.pointerType==='mouse')leafOver(${j})" onfocusin="leafOver(${j})">${open(j,`<small>${pad(j)}</small>${img(j,'leaflet')}<span>${n}<small>${m}</small></span>${glyph('out',20)}`)}${equip(j)}</div>`)}</div><div class="fieldfigure">${each((j,n,m)=>`<button data-id="${j}" title="${n}" tabindex="${j===gardenFocus?0:-1}" class="${j===gardenFocus?'held':''}" onclick="skill(${j})">${img(j)}<span>Fig. ${pad(j)} 　${m}</span></button>`)}</div>`
 }
 return `<div class="balanceRack" style="--per:${perRow(set.length)}">${each((j,n,m,a,r,t)=>`<div class="scaleEntry" style="--drop:${Math.round(t*10)*4}px;--idx:${j};--wt:${t};--hook:${(0.5-pendula[j][5])*100}%">${open(j,`<span class="weightCase"><span class="suspended">${img(j)}</span></span><span class="reading">${tok(t)} <small>est.</small></span><span class="ruler"><i style="width:${t*25}%"></i></span><strong>${n}</strong><small>${m}</small>`)}${equip(j)}</div>`)}</div>`
}
// up to five in one row, then two balanced rows
const perRow=n=>n<=5?Math.max(1,n):Math.ceil(n/2)
function cta(j=-1){
 if(j<0&&!kit.length)return goTo('library','Browse skills','xbtn solid',glyph('arrow',16))
 return btn(j<0?'Copy kit command':'Copy install command',`copyInstall(this,${j})`,glyph('copy',16)+'Copy install','xbtn solid')
}
function commandLine(j=-1){
 return j===-1&&!kit.length?'':`<details id="code"><summary>Install command</summary><code>${esc(j<0?whole():command(j))}</code></details>`
}
function duelOf(j){partners=[j,[1,0,3,2,0,0,4,3][j]];visit('duel')}
function testPhrase(j){updateTask(j<0?sample:records[j][3]);visit('test')}
function descHead(j){
 let [name,maker,a,r]=skills[j]
 return `<div class="authorship">${mark(j,20)}${link('https://github.com/'+skills[j][5],maker)}</div><h1>${name}</h1><p class="intro">${records[j][2]}</p><div class="actset">${cta(j)}${equip(j,true)}</div>${commandLine(j)}`
}
function labelTable(j){
 const [,maker,n,s,t]=skills[j],[date,,,,ship,shell,network,audit]=records[j]
 let summary=!audit.length?'Not listed':audit.filter(v=>v==='Pass').length+' pass'+(audit.includes('Fail')?', 1 fail':'')+(audit.includes('Warning')?', 1 warning':'')
 const always=sampleRows[j].tokens.baseline
 return `<div class="facts">${kv('Installs',n)}${kv('Repo stars',s)}${kv('First seen',link(directory[j],date))}${kv('Always loaded',always+' tokens est.')}${kv('On trigger','+ '+tok(t-always/1000)+' tokens est.')}${kv('Ships',ship)}${kv('Shell',shell)}${kv('Network',network)}${audit.length?`<details class="audit"><summary>Security <span>${summary} ${glyph('right',14)}</span></summary>${audit.map((s,i)=>kv(['Gen Agent Trust Hub','Socket','Snyk'][i],s)).join('')}${link(directory[j],'View audits')}</details>`:kv('Security','Not listed')}</div>`
}
function chronology(j){
 return `<div class="timeline"><h3>${j===3?'Repository changes':'What changed'}</h3>${changes[j].map(([date,title,url])=>`<a href="${url}" target="_blank" rel="noopener"><span>${date}</span><span>${title}</span>${glyph('out',14)}</a>`).join('')}</div>`
}
function scenarios(j){
 return `<div class="trythis"><h3>Try a task</h3>${btn('Test this task',`testPhrase(${j})`,records[j][3]+glyph('arrow',16))}${btn('Before and after','lab('+j+')','Before &amp; after '+glyph('out',14),'sampleAction underline')}</div>`
}
function related(j){let k=[1,0,3,2,0,0,4,3][j];return `<div class="relations">${btn('Compare these skills',`duelOf(${j})`,'Duel with '+names[k]+glyph('arrow',16),'underline')}${goTo('kit','View kit','underline',glyph('kit',16))}</div>`}
function detailImage(j){
 return `<button class="viewer" aria-label="Inspect ${names[j]}" onclick="inspect(${j})"><span class="specArt" style="--hook:${(0.5-pendula[j][5])*100}%">${img(j)}</span><span class="inspectIcon">${icon(circle(10.5,10.5,7)+P('m16 5 5 5M8 10.5h5M10.5 8v5'),16)}${mode===1&&spinEnabled?'Inspect in 3D':'Inspect'}</span></button>`
}
function detailTabs(j){return `<div class="dTabs">${['Label','Changes','Try it'].map(v=>btn(v,`detailTab='${v}';renderPage()`,v,detailTab===v?'chosen':'')).join('')}</div>`+(detailTab==='Changes'?chronology(j):detailTab==='Try it'?scenarios(j):labelTable(j))}
function renderDetail(){
 let j=current,[n,m,a,r,t]=skills[j]
 const back=`<div class="detailNav">${path.at(-1)?.[0]==='library'?returnLink():goTo('library','Library','xback',glyph('out',14))}${btn('Compare with another skill',`duelOf(${j})`,'Duel '+glyph('out',14),'xback')}</div>`, art=detailImage(j)
 let body=mode===0?`<div class="stampHero">${art}<div>${descHead(j)}</div></div><div class="spreadsheet"><div><h3>Skill label</h3>${labelTable(j)}</div><div>${scenarios(j)}${chronology(j)}${related(j)}</div></div>`:mode===1?`<div class="objectStudy"><div class="artColumn">${art}</div><article>${descHead(j)}${detailTabs(j)}${related(j)}</article></div>`:mode===2?`<div class="folioStudy"><div class="artColumn">${art}<i>Fig. ${pad(j)}</i></div><article>${descHead(j)}${scenarios(j)}<h3>Skill label</h3>${labelTable(j)}${chronology(j)}${related(j)}</article></div>`:`<div class="loadStudy"><article>${descHead(j)}${scenarios(j)}${labelTable(j)}${chronology(j)}${related(j)}</article><div class="artColumn">${art}<div class="weightMeasure"><div>${tok(t)}<small> tokens est.</small></div><div class="ruler"><i style="width:${t*100/12}%"></i></div><div class="pair"><span>${Math.round(t*100/12)}% of budget</span><span>12k</span></div></div></div></div>`
 return `<div class="wrap profile">${back}${body}</div>`
}


const listSkill=(j,meta='',action=true)=>`<div class="xline">${btn('Open '+names[j],`skill(${j})`,img(j)+`<span>${names[j]}<small>${meta||skills[j][1]}</small></span>`)}${action?equip(j):glyph('right',16)}</div>`
function budget(){return `<div class="pair totals"><div>${tok(cost())}<small> / 12k tokens est.</small></div><small>${kit.length} / 6 slots</small></div><div class="budget">${kit.map(j=>`<span style="width:${100*skills[j][4]/12}%" title="${names[j]}"></span>`).join('')}</div>`}
function renderKit(){
 const next=cat.find(j=>!kit.includes(j))
 const extra=next===undefined?goTo('library','Browse library','vacant',glyph('add',16)):btn('Add '+names[next],`toggle(${next})`,'Add '+names[next]+glyph('add',16),'vacant')
 let kitart=mode===3?`<div id="hangSpot"></div>`:`<div class="arrangement">${Array.from({length:6},(_,i)=>kit[i]==null?btn('Browse skills',`visit('library')`,seal(-1,36),'spare'):btn(names[kit[i]],`skill(${kit[i]})`,img(kit[i]))).join('')}</div>`
 return `<div class="wrap kitpage"><div class="kitVisual"><h1>Your kit</h1>${kitart}${budget()}</div><div class="kitEdit">${kit.map(j=>listSkill(j,tok(skills[j][4])+' tokens est.')).join('')}${extra}<div class="kitBottom">${kit.includes(0)&&kit.includes(1)?btn('Resolve clash',`visit('map')`,'Clash on “feels premium” '+glyph('out',16),'clashlink'):goTo('test','Will it fire?','underline',glyph('arrow',16))}${cta()}</div>${commandLine()}${dockTools()}</div></div>`
}
function utility(k,body,extra=''){
 return `<div class="wrap utility ${k}"><div class="utilityhead"><h1>${labelRoute[k]}</h1><div class="utilityLinks">${['rules','test','map','duel','scan'].filter(v=>v!==k).map(v=>goTo(v,labelRoute[v],'underline')).join('')}</div>${extra}</div><div class="workbench">${body}</div></div>`
}
function renderTest(){
 return utility('test',`<form class="entry" onsubmit="event.preventDefault();$('question').blur()">${entry('question',task)}</form><div id="xresult" aria-live="polite">${trial()}</div><div class="pair minor"><small>Local keyword preview</small>${goTo('kit','View kit','underline',glyph('out',16))}</div>`)
}
function useTask(j){updateTask(j<0?sample:j<skills.length?records[j][3]:'');$('question').value=task}
function trial(){
 let h=hits(),inKit=h.filter(j=>kit.includes(j)),other=h.filter(j=>!kit.includes(j))
 if(!task.trim())return [-1,2,3,4].map(j=>btn('Test example',`useTask(${j})`,(j===-1?sample:records[j][3])+glyph('arrow',16),'trigger')).join('')
 let msg=clash()?btn('View clash',`visit('map')`,'Clash on “feels premium”'+glyph('arrow',16),'clashlink'):inKit.length?inKit.length+(inKit.length===1?' skill':' skills')+' would fire':'No match in your kit'
 const list=ids=>ids.map(j=>listSkill(j,'“'+esc(task.match(skills[j][6])?.[0]||'')+'”')).join('')
 return `<div class="pair resulthead">${msg}${btn('Clear task','useTask(99)','Clear','underline')}</div>${list(inKit)}${other.length?'<h3>Available in Library</h3>'+list(other):''}`
}
function ruleList(){
 let q=phrase.toLowerCase().trim()
 return cat.filter(j=>[...principles[j],names[j],records[j][3]].join(' ').toLowerCase().includes(q)).map(j=>`<article>${btn('Read '+names[j],`skill(${j})`,img(j)+names[j]+glyph('out',16),'readrule')}${principles[j].map(v=>`<p>${v}</p>`).join('')}${btn('Try example',`testPhrase(${j})`,records[j][3]+glyph('arrow',16),'trigger')}</article>`).join('')||'<p>No matching rules.</p>'
}
function renderRules(){
 return utility('rules',`<label class="locate">${glyph('search',16)}<input type="search" aria-label="Search rules" placeholder="Search rules" value="${esc(phrase)}" oninput="phrase=this.value;$('ruledata').innerHTML=ruleList()"></label><div id="ruledata">${ruleList()}</div>`)
}
function renderMap(){
 let shared=[0,1].filter(j=>kit.includes(j))
 return utility('map',`<div class="conflict"><div>${[0,1].map(j=>`<article class="${kit.includes(j)?'included':'absent'}">${btn('Open '+names[j],`skill(${j})`,img(j)+names[j])}${equip(j,true)}</article>`).join('')}</div><div class="join"></div>${btn('Test the phrase','testPhrase(-1)','“feels premium” '+glyph('arrow',16))}<p>${shared.length===2?'Both skills would fire.':shared.length===1?'Only '+names[shared[0]]+' would fire.':'Neither skill is equipped.'}</p></div><div class="pair">${btn('Compare','duelOf(0)','Compare '+glyph('out',16),'underline')}${goTo('kit','View kit','xbtn solid')}</div>`)
}
function setPeer(i,j){
 if(partners[1-i]===j)partners.reverse();else partners[i]=j
 renderPage()
}
function renderDuel(){
 let cards=partners.map((j,i)=>`<article><select aria-label="Skill ${i+1}" onchange="setPeer(${i},+this.value)">${names.map((n,k)=>`<option value="${k}" ${k===j?'selected':''}>${n}</option>`).join('')}</select>${btn('Open '+names[j],`skill(${j})`,img(j),'duelArt')}${equip(j,true)}<p>${skills[j][7]}</p></article>`).join('')
 let data=['Maker','Installs','Repo stars','Tokens est.','Security','Ships'].map((v,i)=>`<div class="duelRow"><small>${v}</small>`+partners.map(j=>`<span>${[skills[j][1],skills[j][2],skills[j][3],tok(skills[j][4]),records[j][7].includes('Fail')?'1 fail, 1 warning':records[j][7].includes('Warning')?'1 warning':j===4?'Not listed':'3 pass',records[j][4]][i]}</span>`).join('')+'</div>').join('')
 return utility('duel',`<div class="faceoff">${cards}</div>${data}<div class="pair minor">${goTo('library','Library','underline',glyph('out',16))}${goTo('kit','View kit','underline',glyph('out',16))}</div>`)
}
function scanHits(){return cat.filter(j=>stackText.toLowerCase().includes(names[j])||j===1&&/design-taste-frontend/i.test(stackText))}
function stackResult(){
 let found=scanHits()
 if(!stackText.trim())return ''
 if(!found.length)return '<p>No match among these five skills.</p>'
 let added=found.filter(j=>!kit.includes(j))
 return found.map(j=>listSkill(j,kit.includes(j)?'Equipped':'Available')).join('')+`<div class="pair minor">${added.length?btn('Equip all matches','addStack()','Equip '+added.length,'xbtn solid'):''}${goTo('kit','View kit','underline',glyph('out',16))}</div>`
}
function addStack(){scanHits().filter(j=>!kit.includes(j)).forEach(j=>toggle(j))}
function renderScan(){
 return utility('scan',`<textarea id="stackbox" aria-label="Paste a skill list" placeholder="Paste skill names or install commands" oninput="stackText=this.value;$('detected').innerHTML=stackResult()">${esc(stackText)}</textarea><div class="pair minor"><small>Checked locally against ${skills.length} skills</small>${btn('Use sample stack',`stackText=[command(1),command(4)].join(String.fromCharCode(10));renderPage()`,'Use example','underline')}</div><div id="detected">${stackResult()}</div>`)
}
const simpleKit=renderKit
renderKit=function(){
 if(mode===0||mode===3)return simpleKit()
 let next=cat.find(j=>!kit.includes(j))
 const points=[[12,48,42,-36],[27,28,44,-12],[51,14,52,1],[73,36,50,22],[46,52,46,6]]
 const kitControl=()=>`<div class="kitBottom">${kit.includes(0)&&kit.includes(1)?btn('See clash',`visit('map')`,'Clash on “feels premium”'+glyph('out',16),'clashlink'):goTo('test','Will it fire?','underline',glyph('out',16))}${cta()}</div>${commandLine()}`
 if(mode===1)return `<div class="wrap kitShelf"><div class="pair"><h1>Your kit</h1><div class="shelfBudget">${budget()}</div></div><div class="collectionKit">${Array.from({length:6},(_,i)=>{
 let j=kit[i]
 return j===undefined?`<div class="unused">${i===kit.length&&next!==undefined?btn('Add '+names[next],`toggle(${next})`,seal(-1,48)+names[next]):goTo('library','Library','',seal(-1,40))}</div>`:`<article>${btn('View '+names[j],`skill(${j})`,`<span class="sculpt">${img(j)}</span><span>${names[j]}</span><small>${tok(skills[j][4])} tokens est.</small>`)}${equip(j)}</article>`}).join('')}</div><div class="shelfActions">${kitControl()}</div></div>`
 let forms=cat.map(j=>{
 const [x,y,size,rot]=points[j]
 return `<button aria-label="${names[j]}" title="${names[j]}" style="left:${x}%;top:${y}%;width:${size}%;rotate:${rot}deg" class="${kit.includes(j)?'picked':''}" onclick="skill(${j})" ${kit.includes(j)?'':'disabled'}>${img(j)}</button>`
 }).join('')
 return `<div class="wrap kitpage bouquet"><div class="kitVisual"><div class="flowersKit">${forms}${!kit.length?goTo('library','Browse skills','underline',glyph('out',16)):''}</div></div><div class="kitEdit"><h1>Your kit</h1>${budget()}${kit.map(j=>listSkill(j,tok(skills[j][4])+' tokens est.')).join('')}${next!==undefined?btn('Add '+names[next],`toggle(${next})`,'Add '+names[next]+glyph('add',16),'vacant'):goTo('library','Browse library','vacant',glyph('add',16))}${kitControl()}</div></div>`
}


let testStage='after',testWidth=42,drawerOpen=false
function sampleDemo(j) {
 const after=testStage==='after',large=testWidth>64
 let example=[
 `<div class="mock-cover">${img(1,'',2)}<strong>Flowers<br> at night</strong><span>Field notes</span></div>`,
 `<div class="mock-summary">${img(0,'',1)}<div><strong>Porcelain</strong><span>Unglazed stoneware</span></div><span class="mAction">Reserve ${glyph('arrow',14)}</span></div>`,
 `<button type="button" class="drawerControl" aria-expanded="${drawerOpen}" onclick="drawerOpen=!drawerOpen;this.setAttribute('aria-expanded',drawerOpen);this.parentNode.classList.toggle('pushed',drawerOpen)">${glyph('menu',20)} Menu</button><div class="mock-drawer"><span>Collection</span><span>Journal</span><span>About</span></div>`,
 `<div class="mock-slider" style="--position:${after?testWidth/100:Math.round(testWidth/50)/2}">${[0,1,3].map(k=>img(k,'',1)).join('')}</div>`,
 `<div class="mock-window" style="width:${52+testWidth*.48}%"><div class="mock-strip ${large?'':'narrow'}"><strong>Collection</strong><span>Exhibits　 Journal　 About</span>${glyph('menu',20)}</div>${img(2,'',1)}</div>`,
 `<div class="mock-seed"><svg class="loose" viewBox="0 0 100 100" aria-label="Unseeded dots">${rep(89,()=>'<circle cx="'+(8+Math.random()*84).toFixed(1)+'" cy="'+(8+Math.random()*84).toFixed(1)+'" r="1.6"/>')}</svg><svg class="seeded" viewBox="0 0 100 100" aria-label="Seeded dots">${rep(89,i=>{const r=4.6*Math.sqrt(i+.5),a=i*2.39996;return '<circle cx="'+(50+r*Math.cos(a)).toFixed(1)+'" cy="'+(50+r*Math.sin(a)).toFixed(1)+'" r="'+(.8+i*.016).toFixed(2)+'"/>'})}</svg><span>Seed 1597</span></div>`,
 `<div class="mock-dialog"><div class="dlg"><div class="dlgHead"><strong>Delete draft?</strong><span class="xclose">${glyph('close',16)}<em>Close dialog</em></span></div><p>This removes it from every device.</p><div class="dlgActs"><span class="dBtn first">Cancel</span><span class="dBtn">Delete</span></div></div><span class="dNote">Tab</span></div>`,
 `<div class="mock-frames">${rep(13,i=>{const t=i/12,jit=[0,.02,-.05,.07,0,-.08,.05,0,.09,-.04,.03,-.06,0][i],e=t<.5?2*t*t:1-2*(1-t)*(1-t),x=8+84*t,y=74-56*Math.sin(Math.PI*e);return '<i style="--x:'+x.toFixed(1)+'%;--y:'+y.toFixed(1)+'%;--jx:'+(8+84*(t+jit)).toFixed(1)+'%;--o:'+(.25+.75*t).toFixed(2)+'"></i>'})}<span>Frame ${pad(11)} of 13</span></div>`
 ][j]
 return `<div class="labFrame ${after?'polished':''} ${drawerOpen?'pushed':''} demo${j}">${example}</div>`
}
function replay(j,v){
 testStage=v
 let el=$('lab')
 el.classList.toggle('improved',v==='after')
 el.querySelectorAll('button[data-stage]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stage===v))
 el.querySelector('.labFrame').classList.toggle('polished',v==='after')
 if(j===2){drawerOpen=false;let m=el.querySelector('.labFrame');m.classList.remove('pushed');m.querySelector('.drawerControl').setAttribute('aria-expanded','false')}
 if(j===3)updateDemo(j,testWidth)
}
function updateDemo(j,v){
 testWidth=+v
 if(j===3){document.querySelector('.mock-slider').style.setProperty('--position',testStage==='after'?v/100:Math.round(v/50)/2)}
 if(j===4){document.querySelector('.mock-window').style.width=(52+v*.48)+'%';document.querySelector('.mock-strip').classList.toggle('narrow',v<=64)}
}
function lab(j){
 testStage='after';drawerOpen=false;testWidth=42;active='lab'
 show(['Landing page','Visual hierarchy','Menu easing','Scroll scrubbing','Responsive header','Seeded pattern','Dialog focus','Frame-driven motion'][j],`<div id="lab"><div class="labControls"><span>Example</span><div class="switcher">${['before','after'].map((v,i)=>`<button data-stage="${v}" aria-pressed="${i===1}" onclick="replay(${j},'${v}')">${i?'After':'Before'}</button>`).join('')}</div></div>${sampleDemo(j)}${j>=3&&j<5?`<label class="labBar">${j===3?'Scroll':'Width'}<input type="range" min="0" max="100" value="${testWidth}" oninput="updateDemo(${j},this.value)"></label>`:''}</div>`,'labDialog')
}


copyInstall=async function(button,j){
 const text=j<0?whole():command(j),initial=button.innerHTML
 if(!text||button.disabled)return
 button.disabled=true
 let ok=false
 try{await navigator.clipboard.writeText(text);ok=true}catch{}
 if(!ok&&document.execCommand){
 const el=document.createElement('textarea')
 el.readOnly=true;el.value=text;el.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none'
 document.body.appendChild(el)
 try{el.focus({preventScroll:true});el.select();ok=!!document.execCommand('copy')}catch{}
 el.remove()
 }
 if(!button.isConnected)return
 if(ok){button.innerHTML=glyph('check',16)+'Copied';setTimeout(()=>{button.innerHTML=initial;button.disabled=false},1250)}
 else{
 button.disabled=false
 const el=$('code')
 if(!el)return
 el.open=true
 let r=document.createRange();r.selectNodeContents(el.querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(r)
 el.scrollIntoView({block:'nearest'})
 flash('Command selected. Copy with '+(/mac/i.test(navigator.platform)?'⌘C':'Ctrl+C'))
 }
}
const plainSkill=skill
skill=function(j){
 let source=null
 if(!still&&!pane.open&&route==='library'&&innerWidth>760){
 let i=choices().indexOf(j)
 let object=mode===2&&innerWidth>760?document.querySelector(`.fieldfigure button[data-id="${j}"] .pic`):all('#shelf .openSkill .pic')[i]
 if(object?.clientWidth&&object.clientHeight)source=object.getBoundingClientRect()
 }
 plainSkill(j)
 if(source){
 const photo=pages.querySelector('.viewer .pic'),target=photo.getBoundingClientRect()
 if(!target.width||!target.height)return
 const scale=min(source.width,source.height)/min(target.width,target.height)
 let dx=source.x+source.width/2-target.x-target.width/2,dy=source.y+source.height/2-target.y-target.height/2
 if(!isFinite(scale)||scale<.02)return
 const stand=document.createElement('img')
 stand.src=photo.src
 stand.className='transit'
 stand.style.cssText=`position:fixed;z-index:4;pointer-events:none;object-fit:contain;top:${target.y}px;left:${target.x}px;width:${target.width}px;height:${target.height}px`
 document.querySelectorAll('.transit').forEach(p=>p.remove())
 document.body.appendChild(stand);photo.style.opacity='0'
 const from=`translate(${dx}px,${dy}px) scale(${scale})`
 const travel=stand.animate([{transform:from},{transform:'none'}],{duration:540,easing:'cubic-bezier(.22,.74,.23,1)'})
 travel.finished.finally(()=>{stand.remove();photo.style.opacity=''})
 }
}



function inspect(j){
 active='inspect'
 show(names[j],`<div id="loupe">${img(j,'originalView')}<canvas id="spinView"></canvas></div><div class="lensCtrls">${btn('Zoom out','seeScale(-1)',glyph('minus',20))}${btn('Reset view','seeScale(0)','Reset')}${btn('Zoom in','seeScale(1)',glyph('add',20))}</div>`,'xInspect')
 const l=$('loupe'),image=l.querySelector('.originalView'),canvas=$('spinView')
 let zoom=1,x=0,y=0,down=null,scene3=null
 if(mode===1)try{scene3=spinArt(canvas,j)}catch(err){console.warn(String(err))}
 if(!scene3)canvas.remove();else image.hidden=true
 const paint=()=>{
 if(scene3){scene3.paint(x,y,zoom);return}
 let r=l.getBoundingClientRect()
 x=lim(x,-r.width*(zoom-1)*.5,r.width*(zoom-1)*.5)
 y=lim(y,-r.height*(zoom-1)*.5,r.height*(zoom-1)*.5)
 image.style.transform=`translate(${x}px,${y}px) scale(${zoom})`
 }
 window.seeScale=v=>{if(!v){zoom=1;x=y=0}else zoom=lim(zoom*(v>0?1.4:1/1.4),scene3?.6:1,3.5);paint()}
 l.onpointerdown=e=>{down=[e.clientX,e.clientY,x,y];l.setPointerCapture(e.pointerId);l.classList.add('held')}
 l.onpointermove=e=>{
 if(!down)return
 x=down[2]+(e.clientX-down[0])*(scene3?.012:1)
 y=down[3]+(e.clientY-down[1])*(scene3?.012:1)
 paint()}
 l.onpointerup=e=>{
 if(!scene3&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){
 let box=l.getBoundingClientRect(),target=zoom>1?1:2.4
 x=(box.x+box.width/2-e.clientX)*(target-1);y=(box.y+box.height/2-e.clientY)*(target-1);zoom=target;paint()}
 l.classList.remove('held');down=null}
 l.onpointercancel=()=>{down=null;l.classList.remove('held')}
 l.onwheel=e=>{e.preventDefault();zoom=lim(zoom*Math.exp(-e.deltaY*.001),scene3?.6:1,3.5);paint()}
 l.tabIndex=0;l.setAttribute('aria-label',scene3?'Drag or use arrow keys to rotate':'Tap to zoom, drag to pan')
 l.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();let step=scene3?.24:40;x+=step*(+(e.key==='ArrowRight')-(e.key==='ArrowLeft'));y+=step*(+(e.key==='ArrowDown')-(e.key==='ArrowUp'));paint()}
 l.focus({preventScroll:true})
 const observer=new ResizeObserver(paint);observer.observe(l);paint()
 inspectOff=()=>{observer.disconnect();if(scene3)scene3.stop();inspectOff=()=>{}}
}
const dialogClose=closePane
closePane=function(){inspectOff();dialogClose()}
// The 26 seeded sites of the algorithmic-art sculpture (seed 1789), shared with its Blender source.
const SITES=[[0.255949,0.06326,0.964618],[-0.167309,0.436465,0.884028],[0.278809,-0.503269,0.817915],[0.264141,0.582958,0.768368],[-0.760882,-0.237171,0.603993],[0.701069,-0.322487,0.636007],[0.065592,0.828493,0.556145],[0.005859,-0.867728,0.497004],[0.886133,0.373641,0.274156],[-0.927107,0.186957,0.324839],[0.664888,-0.692872,0.279021],[0.242478,0.962232,0.12375],[-0.981504,-0.177919,0.070673],[0.917629,-0.3974,-0.00557],[-0.585777,0.783839,-0.206062],[-0.229534,-0.959336,-0.164283],[0.556008,0.771095,-0.310269],[-0.936025,-0.014998,-0.351614],[0.773041,-0.430132,-0.466256],[-0.086346,0.850357,-0.519074],[-0.526209,-0.600924,-0.601659],[0.744198,0.002254,-0.667955],[-0.660281,0.283517,-0.695448],[0.037704,-0.601918,-0.797667],[0.341174,0.348702,-0.87293],[-0.248629,-0.077106,-0.965525]]
function spinArt(canvas,j){
 let gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
 if(!gl)return null
 const prog=gl.createProgram()
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(prog,sh)}
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 uniform vec3 turn;
 uniform vec3 size;
 uniform vec2 drag;
 out vec3 n;out vec3 coord;out vec3 wp;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 rotate(vec3 p){
 p.yz=rot(turn.x)*p.yz;p.zx=rot(turn.y)*p.zx;p.xy=rot(turn.z+drag.x)*p.xy;
 p.yz=rot(-.13-drag.y)*p.yz;return vec3(p.x,p.z,-p.y);}
 void main(){n=rotate(normal);wp=rotate(pos);coord=pos;gl_Position=vec4(wp.xy*size.xy,-wp.z*.16,1.);}`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 n;in vec3 coord;in vec3 wp;out vec4 color;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 void main(){
 vec3 N=normalize(n);if(N.z<0.)N=-N;
 vec3 L=normalize(vec3(-.68,.84,.52)),R=normalize(vec3(.36,.65,-.72));
 float grain=hash(floor(coord*193.));
 float fine=hash(floor(coord*430.));
 float shade=.12+.68*max(0.,dot(N,L)*.78+.22)+.29*max(0.,dot(N,R)+.06)+.055*max(0.,N.x);
 float ao=clamp(.4+.27*dot(wp,N)+.09*wp.y,.19,1.);
 float rim=pow(1.-N.z,3.);
 float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),14.);
 float tone=sqrt(shade*(.39+.61*ao))+.1*rim+.07*spec+.043*(grain+fine-1.)-(grain<.016?.14:0.);
 color=vec4(tone*vec3(.98,.985,1.),1.);
 }`)
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
 const {sin,cos,PI,hypot}=Math,tau=PI*2
 const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let w=hypot(...a)||1;return a.map(z=>z/w)}
 const knot=z=>[(1.32+.45*cos(3*z))*cos(2*z),(1.32+.45*cos(3*z))*sin(2*z),.57*sin(3*z)]
 let U=[672,368,240,720,696,560,560,360][j],V=[108,104,96,132,92,280,220,700][j],open=j===0||j===3||j===5||j===7
 let data=new Float32Array(U*V*6),elements=new Uint32Array(U*(V-Number(open))*6),q=0
 for(let i=0;i<U;i++){
 let u=i*tau/U,cu=cos(u),su=sin(u),d,g,h,p
 if(j===1){p=knot(u);d=norm(minus(knot(u+.001),knot(u-.001)));g=norm(cross(d,[0,0,1]));h=cross(d,g)}
 for(let k=0;k<V;k++){
 let t=k/(open?V-1:V),v=open?PI*(lim(t,.00001,.99999)-.5):t*tau,r,w,a,co
 if(j===0){a=(.5+.5*cos(48*(u+v*.69)))**.4;w=cos(v)*(1.72+.15*a+.19*cos(5*u+v*3.6));co=[w*cu,w*su,(1.84+.1*a*cos(v))*sin(v)]}
 if(j===1){r=.463+.018*sin(14*v+u*12);co=p.map((z,l)=>z+r*(g[l]*cos(v)+h[l]*sin(v)))}
 if(j===2){r=.61+.19*cos(3*u)+.055*cos(2*v+u*2);w=1.28+.08*sin(3*u)+r*cos(v);co=[w*cu,w*su,r*sin(v)+.66*sin(3*u)]}
 if(j===3){w=cos(v)**.45*(1.2+.28*cos(4*u+2.6*v)+.055*cos(60*(u+v*.65)))*(1-.26*cos(3.4*v));co=[w*cu,w*su,sin(v)*1.92]}
 if(j===4){r=.49+.16*(.5+.5*cos(58*u))**.32+.15*cos(2*u);w=1.17+r*cos(v+u*.6);co=[w*cu,w*su,r*sin(v+u*.6)+.23*cos(2*u)]}
 if(j===5){let p=[cos(v)*cu,cos(v)*su,sin(v)],d=9,d2=9,n=0;SITES.forEach((q,m)=>{let e=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<d){d2=d;d=e;n=m}else if(e<d2)d2=e})
 let c=SITES[n],g=[cos(n*2.39996),sin(n*2.39996),cos(n*1.3)],ax=norm(cross(g,c)),st=norm([c[0]+ax[0]*.36,c[1]+ax[1]*.36,c[2]+ax[2]*.36]),ds=hypot(p[0]-st[0],p[1]-st[1],p[2]-st[2])
 let fade=min(1,(d2-d)/.05)**.8*(1-min(1,max(0,(ds-.5)/.4)))
 r=.88+.12*min(1,d/.5)**1.6+.0019*sin(ds*74+n)*fade;let x=p[0]*r,y=p[1]*r,z=p[2]*r
 co=[x*1.78*(1+.1*z),y*1.12*(1-.06*x),z+.06*x*x]}
 if(j===6){let cw=cos(v),sw=sin(v),h=1.02*sw,rad=1.3+.5*cw*(1-.18*sw*sw);if(cw<0)rad+=.36*cw*(1-sw*sw)**1.4;rad+=.012*(.5+.5*cos(70*u))**3*max(0,cw)**2;co=[rad*cu,rad*su,h*(1+.08*cw)]}
 if(j===7){let tt=k/(V-1),n=7,z=1.95-3.9*tt,kk=tt>0?Math.trunc(tt*n-1e-9):0,ph=tt*n-kk,lens=Math.abs(sin(PI*ph))**.42,end=(kk===0&&ph<.5)||(kk===n-1&&ph>=.5)
 r=((end?0:.22)+(end?1.2:.98)*lens)*(1+.04*sin(3*u+kk));r+=.008*(.5+.5*cos(90*ph))*lens
 co=[.42*sin(tt*2.6-1.1)+r*cu,.18*cos(tt*3.1)+r*su*.82,z+.06*r*cu*(kk%2?1:-1)]}
 data.set(co,(i*V+k)*6)
 }}
 const pt=(i,k)=>{let b=((i+U)%U*V+(open?lim(k,0,V-1):(k+V)%V))*6;return data.subarray(b,b+3)}
 for(let i=0;i<U;i++)for(let k=0;k<V;k++){
 let a=i*V+k,b=(i+1)%U*V+k,c=i*V+(k+1)%V,d=(i+1)%U*V+(k+1)%V
 data.set(norm(cross(minus(pt(i+1,k),pt(i-1,k)),minus(pt(i,k+1),pt(i,k-1)))),a*6+3)
 if(open&&k===V-1)continue
 elements.set([a,b,c,c,b,d],q);q+=6
 }
 for(let [type,arr] of [[gl.ARRAY_BUFFER,data],[gl.ELEMENT_ARRAY_BUFFER,elements]]){
 gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,arr,gl.STATIC_DRAW)}
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
 const uni=k=>gl.getUniformLocation(prog,k)
 gl.uniform3fv(uni('turn'),[[.02,-.32,.1],[1.54,.44,.05],[1.06,-.62,.05],[.05,0,.03],[1.43,.84,-.36],[.5,.35,.25],[1.05,.25,.45],[.12,-.15,.3]][j])
 const scale=uni('size'),rot=uni('drag')
 return {paint(x,y,z){
 let k=min(2,window.devicePixelRatio,1500/max(canvas.clientWidth,canvas.clientHeight)),w=Math.round(k*canvas.clientWidth),h=Math.round(k*canvas.clientHeight)
 if(!w||!h)return
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const unit=min(w,h)*z*.396
 gl.uniform3f(scale,unit/w,unit/h,0);gl.uniform2f(rot,x,y);gl.drawElements(gl.TRIANGLES,elements.length,gl.UNSIGNED_INT,0)
 },stop(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}


