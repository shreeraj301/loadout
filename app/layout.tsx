import type {ReactNode} from 'react'
import type {Metadata} from 'next'
import '../src/experience.css'
import '../src/entrance.css'
import Shell from '../src/site/Shell'
import snapshot from '../src/site/snapshot.generated.json'
import type {Snapshot} from '../src/catalog'
import {BAR,BAR_ENTRANCE} from '../src/site/model'
import {facts,share,siteFacts} from '../src/site/share'

export const metadata:Metadata={
 ...share({title:'Loadout',description:'Skills worth equipping.',path:'/'}),alternates:{},
 metadataBase:new URL('https://loadout.shreerajnarwade.com'),
 title:{default:'Loadout',template:'%s / Loadout'},
 // '32x32' and not the ico's full list: otherwise Chrome takes the ico, which is black and disappears on a dark tab
 icons:{
  icon:[{url:'/favicon/favicon.ico',sizes:'32x32'},{url:'/favicon/favicon.svg',type:'image/svg+xml',sizes:'any'}],
  apple:[{url:'/favicon/apple-touch-icon.png',sizes:'180x180'}],
 },
}
// The world is the visitor's own choice, kept in their browser. The page is built in Blind Emboss; this runs before
// the first paint so another world's colours are set at once, and the page stays hidden until it is that world.
// With no saved world (a first visit) it marks the page for the Aperture entrance instead.
// It also adds the colour a phone gives its browser bar, which Shell.tsx then keeps in step with the world.
const early=`var c='${BAR_ENTRANCE}';try{var p=JSON.parse(localStorage.getItem('loadout:visitor:1')||'null');if(!(p&&p.version===1&&p.mode>=0&&p.mode<4)){document.documentElement.classList.add('gating')}else{var n=Array.isArray(p.themes)?p.themes[p.mode]:[false,true,true,false][p.mode];c=${JSON.stringify(BAR)}[p.mode][n?1:0];if(p.mode>0){document.documentElement.classList.add('pending');document.documentElement.style.background=n?'#0a0a0b':'#efefee'}}}catch(e){}var b=document.createElement('meta');b.name='theme-color';b.content=c;document.head.appendChild(b)`

export default function Root({children}:{children:ReactNode}){
 const snap=snapshot as unknown as Snapshot
 return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:early}}/></head>
  <body className="plain"><Shell snap={snap}>{children}</Shell><script type="application/ld+json" dangerouslySetInnerHTML={{__html:facts(siteFacts)}}/></body></html>
}
