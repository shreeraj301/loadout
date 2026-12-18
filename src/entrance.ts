import 'number-flow'
import 'number-flow/group'
import {worlds,gates,isIndex,decodePreference,identify,address, type Reader,type Position,type Preference} from './session'
declare global {
 interface Window {
  LoadoutHost:typeof host
  __solo?:boolean
  __art?:(key:string)=>string
  __boot?:()=>void
 }
}
const showcase=!!window.__solo
const storeKey=showcase?'loadout:entrance-lab:1':'loadout:visitor:1'
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const asset=(name:string)=>window.__art?.(name)||'/objects/'+name
const art=(id:string,css='')=>`<img class="${css}" draggable="false" alt="" src="${asset(id+'.webp')}">`
const objects=['tides','form1','leaf0','pivot']
const focusArt=['pleats','form4','leaf3','porbit']
const detailArt=['pleats','form0','leaf0','pivot']
const svg=(body:string,size=20,view=24)=>`<svg width="${size}" height="${size}" viewBox="0 0 ${view} ${view}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" fill="none" aria-hidden="true">${body}</svg>`
const icon=(name:string,n=20)=>svg(`<path d="${({left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',out:'M5 19 19 5M5 5h14v14',arrow:'M4 12h16m-7 7 7-7-7-7',close:'M5 5l14 14M5 19 19 5',pause:'M8 5v14M16 5v14',play:'M7 4v16l12-8Z',back:'M20 12H4m7-7-7 7 7 7',down:'M6 9l6 6 6-6',full:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'} as Record<string,string>)[name]}"/>`,n)
const petal=(active=-1,size=28)=>svg(worlds.map((_,i)=>`<path d="M15 15 C10 15 2 14 2 7.7 C2 .2 13 -1 14.25 9.7 Z" transform="rotate(${90*i} 16 16)" fill="${(active<0||i===active)?'currentColor':'none'}" stroke-width="1.5"/>`).join(''),size,32)
const controls=(action:string,name:string,body:string,cls='')=>`<button type="button" class="${cls}" title="${name}" aria-label="${name}" data-act="${action}">${body}</button>`
const go=(i:number,content:string,cl:string,att='')=>`<button type="button" class="gate-choice ${cl}" data-world="${i}" aria-label="Enter ${worlds[i]}" ${att}>${content}</button>`
const each=(cb:(i:number)=>string)=>worlds.map((_,i)=>cb(i)).join('')
const letter=(i:number)=>'ABCD'[i]
const byId=(id:string, html:string)=>{$(id).innerHTML=html}
const limit=(n:number,l:number,r:number)=>Math.min(r,Math.max(l,n))
const defaultMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
let stored:unknown
try{stored=JSON.parse(localStorage.getItem(storeKey)||'null')}catch{}
let prefs:Preference=decodePreference(stored,defaultMotion)
let entry=prefs.gate,focusWorld=0,angle=-45,loaded:Reader|null=null,choosing=true,busy=false
let target:Position|undefined,goBackToSite=false,historyEnabled=true,delayed:number|undefined
let resetPendulum:(()=>void)|undefined
let lastFocus:HTMLElement|null=null,edition=0
function store(){try{localStorage.setItem(storeKey,JSON.stringify(prefs))}catch{}}
function remember(){if(loaded)Object.assign(prefs,loaded.preferences());store()}
function position():Position{
 const record=history.state?.lx
 if(record?.point&&pathName()===address(record.point))return record.point
 return identify(pathName())
}
function pathName(){return showcase?location.hash.slice(1)||'/':location.pathname}
function historyFor(p:Position,push=false,inGate=false){
 if(!historyEnabled)return
 try {
  const original=history.state?.lx
  const prior=original?.steps||0
  const loc=(showcase?'#':'')+address(p)
  history[push?'pushState':'replaceState']({lx:{point:p,steps:push?prior+1:prior,gate:inGate}},'',loc)
 } catch {historyEnabled=false}
}
function record(push=false){
 if(!loaded||choosing)return
 historyFor(loaded.read(),push)
 remember()
}
const host={
 bind(r:Reader){loaded=r},
 blocked:()=>busy||choosing||$('worlds')?.hasAttribute('open'),
 asleep:()=>choosing&&!busy,
 button:(m:number)=>controls('switch','Switch experience',petal(m,22)+`<span>${worlds[m]}</span>`+icon('down',14),'switchWorld'),
 returnButton:()=>showcase?controls('gates','Entrances',icon('grid',15)+'<span>Entrances</span>','returnGate'):'',
 switchTo,remember,record,canBack:()=>historyEnabled&&history.state?.lx?.steps>0
}
const studio=()=>each(i=>go(i,`<span class="g-object">${i===3?pendulumArt():art(objects[i])}</span><span class="g-names">${worlds[i]}${icon('out',14)}</span>`,'g-display'))
const aperture=()=>each(i=>go(i,`<span class="shutter">${art(focusArt[i])}</span><span class="shootLabel"><span>${worlds[i]}</span>${icon('out',21)}</span>`,'g-film'))
const publication=()=>`<div class="atlasList">${each(i=>go(i,`<span>0${i+1}</span><strong>${worlds[i]}</strong>${icon('out',26)}`,'atlasLink'))}</div>
<div class="stackArt">${each(i=>`<button type="button" data-print="${i}" tabindex="-1" aria-label="Open ${worlds[i]}" class="photoPrint"><span>${art(detailArt[i])}</span></button>`)}</div>`
function rotor(){
 const ticks=Array.from({length:144},(_,i)=>{
 const long=i%18===0
 return `<path transform="rotate(${i*2.5} 300 300)" d="M300 9v${long?17:i%3===0?10:5}" stroke-width="${long?1.6:1}" stroke-opacity="${long?.96:i%3===0?.62:.3}"/>`
 }).join('')
 const ring=svg(ticks,600,600)
 const knurl=svg(Array.from({length:360},(_,i)=>`<path transform="rotate(${i} 300 300)" d="M300 23v3" stroke-width="1" stroke-opacity=".52"/>`).join(''),600,600)
 return `<div class="instrument"><div class="wheel" id="wheel">
 <div class="g-ticks">${ring}</div><div class="dialFace">${art('dial')}<div class="knurl">${knurl}</div></div>
 <div class="dialHandle" id="dialHandle"><b></b></div>
 <button class="dialGo" id="dialGo" data-act="select"><span id="dialCore">${each(i=>art(objects[i]))}</span><span>Enter ${icon('arrow',16)}</span></button>
 </div>${each(i=>`<button class="station" data-station="${i}" aria-label="Select ${worlds[i]}">${worlds[i]}<i></i></button>`)}</div>`
}
function footer(){
 if(!showcase)return ''
 return `<div class="g-review">${controls('overview','All entrances',icon('grid',17)+`<span>${gates[entry]}</span>`,'allGates')}
 <div class="g-tabs" role="group" aria-label="Entrance concepts">
 ${controls('prev','Previous entrance',icon('left',16))}${each(i=>`<button title="${gates[i]}" aria-label="Entrance ${letter(i)}, ${gates[i]}" data-act="gate${i}" aria-pressed="${entry===i}">${letter(i)}</button>`)}${controls('next','Next entrance',icon('right',16))}</div></div>`
}
function paint(i:number,anim=true){
 entry=(i+4)%4;prefs.gate=entry;store();const el=$('gates')
 resetPendulum=undefined;edition++;el.className='gate gate'+entry+(prefs.still?' g-still':'')+(showcase?' g-preview':'')
 el.hidden=false
 const hdr=`<div class="g-top"><div class="g-word">${petal(-1,27)}Loadout</div>
 <div class="g-help">${goBackToSite?controls('resume','Resume browsing',icon('back',16)+'Resume','g-resume'):''}
 ${controls('motion',prefs.still?'Play motion':'Pause motion',icon(prefs.still?'play':'pause',17))}
 ${controls('full','Toggle fullscreen',icon('full',18),'g-expand')}</div></div>`
 el.innerHTML=`<div class="g-light"></div>${hdr}<div class="gateMain"><h1>Choose your experience</h1><div class="gateUnits">${[studio,aperture,publication,rotor][entry]()}</div></div>${footer()}<div class="g-grain"></div>`
 el.setAttribute('aria-label',gates[entry]+' entrance')
 document.title='Loadout'+(showcase?' / '+gates[entry]:'')
 el.style.setProperty('--x','0');el.style.setProperty('--y','0')
 focusWorld=entry===2?2:prefs.mode<0?0:prefs.mode
 angle=-45+90*focusWorld
 if(entry===2)stack(focusWorld,true)
 if(entry===3)initDial()
 if(entry===1){
  el.querySelectorAll('.g-film').forEach((b,k)=>{
   const view=()=>{if(el.dataset.focus!==String(k))el.dataset.focus=String(k)}
   b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))view()})
   b.addEventListener('pointermove',e=>{if((e as PointerEvent).pointerType==='mouse')view()})
   b.addEventListener('pointerleave',()=>delete el.dataset.focus)
   b.addEventListener('blur',()=>delete el.dataset.focus)
  })
 }
 if(entry===0)balanceStudy()
 if(entry===0)el.querySelectorAll<HTMLElement>('.g-object>img,.tableMobile').forEach((b,k)=>{
  if(anim&&!prefs.still)b.animate([{transform:'translateY(16px)',opacity:0},{opacity:1,transform:'none'}],{duration:760,delay:64*k,fill:'backwards',easing:'cubic-bezier(.16,.76,.25,1)'})
 })
 if(entry===2){
  el.querySelectorAll<HTMLElement>('.atlasLink').forEach((b,j)=>{
   b.onpointerenter=e=>{if(e.pointerType==='mouse')stack(j)}
   b.onfocus=()=>{if(b.matches(':focus-visible'))stack(j)}
  })
  swipePrint()
 }
 if(!prefs.still&&anim)el.querySelector('.gateMain')?.animate([{opacity:.02},{opacity:1}],{duration:440,easing:'ease-out'})
 el.focus({preventScroll:true})
}
function stack(n:number,now=false){
 const prev=focusWorld;focusWorld=(n+4)%4
 document.querySelectorAll<HTMLElement>('.photoPrint').forEach((p,j)=>{
   const d=(j-focusWorld+4)%4
   p.style.setProperty('--tilt',[-5.5,4.5,10,-11][d]+'deg')
   p.style.setProperty('--sheet',String(d));p.style.zIndex=String(4-d)
   p.classList.toggle('shown',d===0)
   if(!prefs.still&&!now&&d===0&&prev!==n){
    p.getAnimations().forEach(a=>a.cancel())
    p.animate([{opacity:.5,transform:'translate(7%,-3%) rotate(7deg)'},{opacity:1,transform:'translate(0) rotate(-5.5deg)'}],{duration:500,easing:'cubic-bezier(.18,.78,.22,1)'})
   }
 })
 document.querySelectorAll('.atlasLink').forEach((p,j)=>p.classList.toggle('isOpen',j===focusWorld))
}
function swipePrint(){
 const deck=document.querySelector('.stackArt') as HTMLElement;let x=0,held=false,slid=false
 deck.onpointerdown=e=>{x=e.clientX;held=true;slid=false;deck.setPointerCapture(e.pointerId)}
 deck.onpointermove=e=>{if(held&&Math.abs(e.clientX-x)>32){held=false;slid=true;stack(focusWorld+Math.sign(x-e.clientX))}}
 deck.onpointerup=()=>{held=false}
 deck.onpointercancel=()=>{slid=true;held=false}
 deck.onclick=()=>{if(!slid)enter(focusWorld);slid=false}
}
function turn(i:number,immediate=false){
 const wheel=$('wheel')
 const diff=((i-focusWorld+6)%4)-2;angle+=90*diff;focusWorld=(i+4)%4
 const handle=$('dialHandle')
 handle.style.transition=(immediate||prefs.still)?'none':'transform .68s cubic-bezier(.22,.72,.17,1)'
 handle.style.transform='rotate('+angle+'deg)'
 wheel.dataset.place=String(focusWorld)
 $('dialGo').setAttribute('aria-label','Enter '+worlds[focusWorld])
 document.querySelectorAll<HTMLElement>('.station').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===focusWorld)))
 document.querySelectorAll('#dialCore img').forEach((b,j)=>b.classList.toggle('front',j===focusWorld))
}
function initDial(){
 turn(focusWorld,true)
 const w=$('wheel');let start=0,a0=0,holding=false,last=0,swept=0
 const polar=(e:PointerEvent)=>{let r=w.getBoundingClientRect();return Math.atan2(e.clientX-r.x-r.width/2,r.y+r.height/2-e.clientY)*180/Math.PI}
 w.onpointerdown=e=>{
  if(e.button!==0||(e.target as HTMLElement).closest('#dialGo'))return
  w.setPointerCapture(e.pointerId);holding=true;start=last=polar(e);a0=angle;swept=0;w.classList.add('holding')
 }
 w.onpointermove=e=>{
  if(!holding)return
  const v=polar(e)
  swept+=((v-last+540)%360)-180;last=v
  if(prefs.still)return
  $('dialHandle').style.transition='none'
  $('dialHandle').style.transform='rotate('+(a0+swept)+'deg)'
 }
 w.onpointerup=()=>{
  if(!holding)return
  holding=false;w.classList.remove('holding')
  if(Math.abs(swept)>4){
   const steps=Math.round(swept/90)
   angle=a0+steps*90;focusWorld=((focusWorld+steps)%4+4)%4;turn(focusWorld)
  }else turn((Math.floor((start+90)/90)+4)%4)
 }
 w.onpointercancel=()=>{holding=false;w.classList.remove('holding');turn(focusWorld)}
 let lock=false
 w.onwheel=e=>{e.preventDefault();if(lock||Math.abs(e.deltaY)<2)return;turn(focusWorld+Math.sign(e.deltaY));lock=true;setTimeout(()=>lock=false,340)}
}

function crossfade(el:Element,ms=420){
 if(!prefs.still)el.animate([{opacity:.12},{opacity:1}],{duration:ms,easing:'ease-out'})
}
function launchReader(){
 if(loaded)return Promise.resolve()
 if(window.__boot){window.__boot();return Promise.resolve()}
 return new Promise<void>((resolve,reject)=>{
  const s=document.createElement('script');s.src='/loadout-reader.js';s.onload=()=>loaded?resolve():reject(Error('Reader unavailable'));s.onerror=reject;document.body.append(s)
 })
}
async function enter(n:number,skip=false){
 if(busy||!isIndex(n))return
 busy=true;const gate=$('gates')
 const opening=entry,token=++edition
 gate.setAttribute('aria-busy','true')
 const chosen=gate.querySelector<HTMLElement>(`[data-world="${n}"]`)
 if(!skip)chosen?.classList.add('picked')
 if(opening===1)gate.dataset.focus=String(n)
 try {
  await launchReader()
  if(!loaded)throw Error()
  const reader=loaded as Reader
  const first=prefs.mode<0
  const prev=$('experience')
  prev.hidden=false;prev.inert=false
  prefs.mode=n
  reader.appearance(n,target,prefs)
  target=undefined
  goBackToSite=true
  remember()
  const scene=$('scene')
  const old=gate.querySelector<HTMLElement>(['.picked img','.picked img','.shown img','#dialCore .front'][opening])
  const reduced=prefs.still||skip
  gate.inert=true
  if(!reduced){
   const fly=opening===2?1.08:opening===1?1.18:opening===3?1.35:1.07
   if(old&&old.clientWidth){
    const rect=old.getBoundingClientRect()
    const x=limit((rect.left+rect.width/2)/innerWidth*100,0,100),y=limit((rect.top+rect.height/2)/innerHeight*100,0,100)
    gate.style.transformOrigin=x+'% '+y+'%'
   }
   scene.animate([{opacity:.02,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:840,easing:'cubic-bezier(.22,.75,.22,1)'})
   if(chosen&&opening===0)chosen.querySelector('.g-object')?.animate([{transform:'none'},{transform:'translateY(-12%) scale(1.35)'}],{duration:640,fill:'forwards'})
   await gate.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale('+fly+')'}],{duration:600,easing:'cubic-bezier(.54,0,.23,1)'}).finished.catch(()=>{})
  }
  if(token!==edition)return
  gate.hidden=true;gate.replaceChildren();gate.inert=false
  choosing=false
  historyFor(reader.read(),!skip&&(first||!!history.state?.lx?.gate))
  if(!skip)scene.focus({preventScroll:true})
  $('liveTitle').textContent=worlds[n]
 }catch{
  gate.inert=false;gate.hidden=false;choosing=true;paint(entry,false)
  $('gates').insertAdjacentHTML('beforeend','<div class="retryLink" role="alert">Couldn’t load this experience. Please try again.</div>')
 }finally{gate.removeAttribute('aria-busy');busy=false}
}
function showEntrance(i=entry,update=true){
 if(busy)return
 if($<HTMLDialogElement>('worlds').open)$<HTMLDialogElement>('worlds').close()
 delete $('gates').dataset.focus
 if(loaded&&!choosing){
  target=undefined
  remember()
  if(update){historyFor(loaded.read());historyFor(loaded.read(),true,true)}
  goBackToSite=true
 }
 choosing=true
 $('experience').inert=true;$('experience').hidden=true
 $('gates').inert=false
 paint(i)
}
function switchTo(n:number){
 if(!isIndex(n)||busy||choosing||!loaded)return
 const modal=$<HTMLDialogElement>('worlds');if(modal.open)modal.close()
 const actual=loaded.preferences().mode
 if(n===actual)return
 const modalWasOpen=($('pane') as HTMLDialogElement).open
 if(modalWasOpen)return
 const initial=lastFocus||document.activeElement as HTMLElement
 const input=initial?.id
 const caret=initial instanceof HTMLInputElement||initial instanceof HTMLTextAreaElement?[initial.selectionStart,initial.selectionEnd]:null
 lastFocus=null
 const change=()=>{
  if(!loaded)return
  loaded.appearance(n)
  record()
  if(input&&caret&&$(input)){
   let field=$<HTMLInputElement>(input);field.focus({preventScroll:true});field.setSelectionRange(caret[0],caret[1])
  }else if(!document.activeElement||document.activeElement===document.body)document.querySelector<HTMLElement>('.switchWorld')?.focus({preventScroll:true})
  $('liveTitle').textContent=worlds[n]
 }
 change()
 crossfade($('scene'),460)
}
function pop(which:'overview'|'switch'){
 const el=$<HTMLDialogElement>('worlds')
 if(el.open){el.close();return}
 const overview=which==='overview'
 const id=overview?entry:prefs.mode
 const names=overview?gates:worlds
 el.className=(overview?'contactSheet':'worldMenu')+((choosing?entry%2===1:document.body.classList.contains('night'))?' nocturne':'')
 el.innerHTML=`<div class="switchHead"><h2 id="switchName">${overview?'Entrances':'Switch experience'}</h2>${controls('close','Close',icon('close',18))}</div>
 <div class="switchGrid">${each(i=>`<button data-act="${overview?'gate':'world'}${i}" aria-pressed="${id===i}"><span class="g-thumb">${art(overview?'preview'+i:objects[i])}</span><span class="g-title">${overview?'<small>'+letter(i)+'</small>':''}${names[i]}${id===i?svg('<path d="M4 12l5 5L20 6"/>',16):''}</span></button>`)}</div>${!overview&&showcase?controls('gates','All entrance concepts',icon('grid',16)+'Entrances','fromWorld'):''}`
 el.showModal()
 el.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({preventScroll:true})
 crossfade(el,220)
}
function step(k:number){
 if(entry===3)turn(focusWorld+k)
 else if(entry===2){stack(focusWorld+k);document.querySelectorAll<HTMLElement>('.atlasLink')[focusWorld].focus({preventScroll:true})}
 else{focusWorld=(focusWorld+k+4)%4;document.querySelector<HTMLElement>(`[data-world="${focusWorld}"]`)?.focus()}
}
function perform(action:string){
 const panel=$<HTMLDialogElement>('worlds')
 if(action==='close')return panel.close()
 if(busy)return
 if(action==='switch'||action==='overview')return pop(action)
 if(action==='gates')return showEntrance()
 if(action.startsWith('gate')){if(panel.open)panel.close();return showEntrance(Number(action.at(-1)))}
 if(action.startsWith('world'))return switchTo(Number(action.at(-1)))
 if(action==='select')return enter(focusWorld)
 if(action==='resume')return enter(prefs.mode)
 if(action==='prev'||action==='next')return showEntrance(entry+(action==='next'?1:-1))
 if(action==='full'){try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}}
 if(action==='motion'){
  prefs.still=!prefs.still;store();resetPendulum?.()
  $('gates').classList.toggle('g-still',prefs.still)
  let b=document.querySelector<HTMLButtonElement>('[data-act="motion"]')!
  b.title=prefs.still?'Play motion':'Pause motion';b.setAttribute('aria-label',b.title);b.innerHTML=icon(prefs.still?'play':'pause',17)
 }
}
function inputHandling(){
 document.addEventListener('pointerdown',e=>{
  if((e.target as HTMLElement).closest('.switchWorld'))lastFocus=document.activeElement as HTMLElement
 },true)
 document.addEventListener('click',e=>{
  const t=e.target as HTMLElement,b=t.closest<HTMLElement>('[data-act],[data-world],[data-station]')
  if(!b)return
  const {act,world,station}=b.dataset
  if(act)perform(act)
  if(world!==undefined&&choosing)enter(+world)
  if(station!==undefined&&choosing){
   const v=Number(station)
   if(v===focusWorld)enter(v);else turn(v)
  }
 })
 const panel=$<HTMLDialogElement>('worlds')
 panel.onclick=e=>{if(e.target===panel){let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||busy)return
  const k=e.key.toLowerCase()
  if(panel.open){
   if(k==='escape') {e.preventDefault();panel.close()}
   if(['arrowright','arrowleft','arrowdown','arrowup'].includes(k)){
    const list=[...panel.querySelectorAll<HTMLElement>('.switchGrid button')];let n=list.indexOf(document.activeElement as HTMLElement)
    list[(n+(['arrowright','arrowdown'].includes(k)?1:-1)+4)%4].focus();e.preventDefault()
   }
   e.stopPropagation();return
  }
  if(!choosing){
   if((e.target as HTMLElement).matches('input,textarea,select')||$<HTMLDialogElement>('pane')?.open)return
   if(k==='v'||(showcase&&k==='g')){e.preventDefault();e.stopPropagation();perform(k==='v'?'switch':'gates')}
   return
  }
  if(showcase&&/^[abcd]$/.test(k)){showEntrance('abcd'.indexOf(k));return}
  if(showcase&&['[',']'].includes(k)){perform(k==='['?'prev':'next');return}
  if(showcase&&k==='g'){perform('overview');return}
  if(k==='escape'&&goBackToSite){enter(prefs.mode);return}
  if(k==='m'||k==='f'){perform(k==='m'?'motion':'full');return}
  if(['arrowright','arrowleft','arrowup','arrowdown'].includes(k)){
   e.preventDefault();step(k==='arrowright'||k==='arrowdown'?1:-1);return
  }
  if(/^[1234]$/.test(k)){enter(Number(k)-1);return}
  if(k==='enter'&&(!((e.target as HTMLElement).closest('button'))||(entry===3&&(e.target as HTMLElement).closest('.station')))){
   e.preventDefault();enter(focusWorld)
  }
 },true)
 const gate=$('gates')
 let frame=0,x=0,y=0
 gate.onpointermove=e=>{
  if(prefs.still||e.pointerType!=='mouse')return
  x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5
  if(frame)return
  frame=requestAnimationFrame(()=>{frame=0;gate.style.setProperty('--x',x.toFixed(3));gate.style.setProperty('--y',y.toFixed(3))})
 }
 gate.onpointerleave=()=>{gate.style.setProperty('--x','0');gate.style.setProperty('--y','0')}
 window.addEventListener('popstate',e=>{
  if(busy)return
  if(panel.open)panel.close()
  const prev=e.state?.lx
  if(prev?.gate){showEntrance(entry,false);return}
  target=position()
  if(loaded&&!choosing){loaded.appearance(prefs.mode,target);target=undefined}
  else if(prefs.mode>=0)enter(prefs.mode,true)
 })
 window.addEventListener('pagehide',()=>{if(loaded&&!choosing)record()})
 document.addEventListener('scroll',e=>{
  if((e.target as Element).id!=='pages'||busy||choosing)return
  clearTimeout(delayed);delayed=window.setTimeout(()=>record(),200)
 },true)
}
function init(){
 if(window.LoadoutHost)return
 window.LoadoutHost=host
 document.body.insertAdjacentHTML('beforeend','<div id="experience" hidden></div><main id="gates" tabindex="-1" hidden></main><dialog id="worlds" aria-labelledby="switchName"></dialog><div id="liveTitle" aria-live="polite"></div>')
 inputHandling()
 target=position()
 const review=showcase&&new URLSearchParams(location.search).get('gate')
 if(review&&/^[a-d]$/.test(review))entry='abcd'.indexOf(review)
 if(prefs.mode<0||review||history.state?.lx?.gate){
  historyFor(target,false,true)
  showEntrance(entry,false)
 }else enter(prefs.mode,true)
}
init()


// The orthographic pivots come from the camera used to render the five separate
// meshes. Each mass hangs in world space while the crossbar rotates underneath.
function balanceStudy(){
 const beam=$('crossArm'),button=beam.closest('button')!
 const weights=[...beam.querySelectorAll<HTMLElement>('.pendant')]
 const freq=[22,17,36],swings=[0,0,0],speeds=[0,0,0]
 let a=0,v=0,desired=0,prev=0,t=0,scheduled=false
 const run=(ts:number)=>{
  scheduled=false
  if(!beam.isConnected)return
  let dt=prev?Math.min(.036,(ts-prev)/1000):.016
  prev=ts;t+=dt
  if(prefs.still){
    beam.style.transform='none';weights.forEach(el=>el.style.transform='none')
    return
  }
  if(!document.hidden&&!busy&&!$('worlds').hasAttribute('open')){
    let torque=desired+1.94*Math.sin(t*1.26)+.42*Math.cos(t*2.93)
    let accel=(torque-a)*15-v*4.1
    v+=dt*accel;a+=v*dt
    beam.style.transform='rotate('+a.toFixed(3)+'deg)'
    weights.forEach((el,i)=>{
      const force=accel*(i===0?-.26:.24)+1.8*Math.sin(t*1.8+2*i)
      speeds[i]+=dt*(force-freq[i]*swings[i]-speeds[i]*1.72)
      swings[i]+=speeds[i]*dt
      el.style.transform='rotate('+(swings[i]-a).toFixed(3)+'deg)'
    })
  }
  scheduled=true;requestAnimationFrame(run)
 }
 const begin=()=>{if(!scheduled&&!prefs.still){scheduled=true;requestAnimationFrame(run)}}
 button.onpointermove=e=>{
  const r=beam.parentElement!.getBoundingClientRect()
  desired=limit(((e.clientX-r.left)/r.width-.5)*18,-8,8)
 }
 button.onfocus=()=>{desired=-4.4}
 button.onblur=button.onpointerleave=()=>{desired=0}
 resetPendulum=()=>{if(prefs.still){beam.style.transform='none';weights.forEach(el=>el.style.transform='none')}else begin()}
 begin()
}
function pendulumArt(){
 return `<span class="tableMobile">${art('gstand')}<span id="crossArm">${art('gball','pendant ball')+art('gring','pendant ring')+art('gsilver','pendant little')+art('gbeam')}</span></span>`
}

