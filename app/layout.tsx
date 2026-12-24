import type {ReactNode} from 'react'
import type {Metadata} from 'next'
import '../src/experience.css'
import '../src/entrance.css'
import Shell from '../src/site/Shell'
import snapshot from '../src/site/snapshot.generated.json'
import type {Snapshot} from '../src/catalog'
import {BAR,BAR_ENTRANCE} from '../src/site/model'
import {GUEST_WORLD,OWN_NIGHT} from '../src/site/prefs'
import {HOME,TITLE,facts,share,siteFacts} from '../src/site/share'

export const metadata:Metadata={
 ...share({title:TITLE.home,description:HOME,path:'/'}),alternates:{},
 metadataBase:new URL('https://loadout.shreerajnarwade.com'),
 title:{default:TITLE.home,template:'%s / Loadout'},
 // '32x32' and not the ico's full list: otherwise Chrome takes the ico, which is black and disappears on a dark tab
 icons:{
  icon:[{url:'/favicon/favicon.ico',sizes:'32x32'},{url:'/favicon/favicon.svg',type:'image/svg+xml',sizes:'any'}],
  apple:[{url:'/favicon/apple-touch-icon.png',sizes:'180x180'}],
 },
}
// The world is the visitor's own choice, kept in their browser. The page is built in Blind Emboss; this runs before
// the first paint so another world's colours are set at once, and the page stays hidden until it is that world.
// With no saved world (a first visit) it marks the home page for the Aperture entrance; any other page opens in Porcelain.
// It also adds the colour a phone gives its browser bar, which Shell.tsx then keeps in step with the world.
const early=`var c='${BAR_ENTRANCE}',h=document.documentElement,p=null;try{p=JSON.parse(localStorage.getItem('loadout:visitor:1')||'null')}catch(e){}if(!p||p.version!==1)p={};var m=p.mode>=0&&p.mode<4?p.mode:location.pathname==='/'?-1:${GUEST_WORLD};if(m<0){h.classList.add('gating')}else{var n=Array.isArray(p.themes)?p.themes[m]:${JSON.stringify(OWN_NIGHT)}[m];c=${JSON.stringify(BAR)}[m][n?1:0];if(m>0){h.classList.add('pending');h.style.background=n?'#0a0a0b':'#efefee'}}var b=document.createElement('meta');b.name='theme-color';b.content=c;document.head.appendChild(b)`

export default function Root({children}:{children:ReactNode}){
 const snap=snapshot as unknown as Snapshot
 return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:early}}/></head>
  <body className="plain"><Shell snap={snap}>{children}</Shell><script type="application/ld+json" dangerouslySetInnerHTML={{__html:facts(siteFacts)}}/></body></html>
}
