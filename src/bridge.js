
// This bridge maps the reader's positions to durable IDs; the order comes from data/listing.json.
// Drafts and search terms stay in memory and are excluded from navigation URLs.
const inPlaceVisit=visit,localBack=returnPage
let reading=null
const reader={
 read(){return {route,current,path:path.slice(-48),tab:detailTab,y:pages.scrollTop}},
 preferences(){return {mode,themes,still,kit:kit.map(i=>names[i])}},
 appearance(next,pos,prefs){
  const restoreMode=mode,prevH=pages.scrollHeight-pages.clientHeight,frac=prevH>1?pages.scrollTop/prevH:0
  const details=[...pages.querySelectorAll('details')].filter(v=>v.open).map(d=>d.id||d.className)
  let anchor=null,offset=0
  const tabs={'.timeline':'Changes','.trythis':'Try it','.facts':'Label'}
  if(route==='skill'&&!pos){
   const top=pages.getBoundingClientRect().top
   if(mode===1&&detailTab!=='Label'){
     anchor=detailTab==='Changes'?'.timeline':'.trythis';offset=24
   }else if(reading&&reading.skill===current&&reading.mode===mode&&Math.abs(pages.scrollTop-reading.scroll)<8){
     anchor=reading.anchor;offset=reading.offset
   }else if(pages.scrollTop>36){
     const point=top+Math.min(pages.clientHeight*.4,312)
     const visible=[...pages.querySelectorAll('.timeline,.facts,.trythis')].filter(b=>b.getBoundingClientRect().bottom>top)
     visible.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-point)-Math.abs(b.getBoundingClientRect().top-point))
     if(visible.length){const r=visible[0].getBoundingClientRect();if(r.top<top+pages.clientHeight){anchor='.'+visible[0].classList[0];offset=Math.max(16,r.top-top)}}
   }
   detailTab=tabs[anchor]||'Label'
  }
  if(mode===1)plant=idx
  if(mode===2)idx=plant
  if(prefs){themes=prefs.themes.slice();still=prefs.still;kit=prefs.kit.map(id=>names.indexOf(id)).filter(j=>j!==-1)}
  if(pos){
   route=Object.hasOwn(labelRoute,pos.route)?pos.route:'home'
   current=cat.includes(pos.current)?pos.current:FOCUS
   if(route==='skill')plant=idx=current
   detailTab=['Label','Changes','Try it'].includes(pos.tab)?pos.tab:'Label'
   path=Array.isArray(pos.path)?pos.path.filter(p=>Array.isArray(p)&&Object.hasOwn(labelRoute,p[0])&&cat.includes(p[1])):[]
  }
  design(next)
  if(!pos){
   pages.querySelectorAll('details').forEach(d=>{if(details.includes(d.id||d.className))d.open=true})
   const el=anchor&&pages.querySelector(anchor)
   const visible=pages.scrollHeight-pages.clientHeight
   pages.scrollTop=el?pages.scrollTop+el.getBoundingClientRect().top-pages.getBoundingClientRect().top-offset:Math.round(frac*visible)
   if(route==='skill'&&next!==1&&restoreMode===1&&detailTab!=='Label'&&!anchor){
    const section=pages.querySelector(detailTab==='Changes'?'.timeline':'.trythis')
    if(section)pages.scrollTop+=section.getBoundingClientRect().top-pages.getBoundingClientRect().top-24
   }
  }else pages.scrollTop=pos.y||0
  reading=route==='skill'&&anchor?{mode:next,skill:current,anchor,offset,scroll:pages.scrollTop}:null
 }
}
visit=function(key,j=current,replace=false){
 reading=null;const was=route
 LoadoutHost.record(false)
 inPlaceVisit(key,j,replace)
 LoadoutHost.record(was!==route&&!replace)
}
returnPage=function(){
 if(path.length&&LoadoutHost.canBack()){history.back();return}
 if(!path.length&&route==='skill'){visit('library',current,true);return}
 localBack();LoadoutHost.record(false)
}
const baseMotion=motion,baseTheme=theme,baseToggle=toggle
motion=function(){baseMotion();LoadoutHost.remember()}
theme=function(){baseTheme();LoadoutHost.remember()}
toggle=function(j){baseToggle(j);LoadoutHost.remember()}
startExperience();requestAnimationFrame(loop)

