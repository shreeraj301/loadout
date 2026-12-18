import type {ReactNode} from 'react'
import type {Metadata} from 'next'
import '../src/experience.css'
import '../src/entrance.css'
import Shell from '../src/site/Shell'
import snapshot from '../src/site/snapshot.generated.json'
import type {Snapshot} from '../src/catalog'

export const metadata:Metadata={
 metadataBase:new URL('https://loadout.shreerajnarwade.com'),
 title:{default:'Loadout',template:'%s / Loadout'},
 description:'Skills worth equipping.',
 icons:{
  icon:[{url:'/favicon/favicon.ico',sizes:'16x16 32x32 48x48'},{url:'/favicon/favicon.svg',type:'image/svg+xml',sizes:'any'}],
  apple:[{url:'/favicon/apple-touch-icon.png',sizes:'180x180'}],
 },
 openGraph:{type:'website',siteName:'Loadout',images:[{url:'/og/default.png',width:1200,height:630,alt:'Loadout. Skills worth equipping.'}]},
 twitter:{card:'summary_large_image'},
}
// The world is the visitor's own choice, kept in their browser. The page is built in Blind Emboss; this runs before
// the first paint so another world's colours are set at once, and the page stays hidden until it is that world.
// With no saved world (a first visit) it marks the page for the Aperture entrance instead.
const early=`try{var p=JSON.parse(localStorage.getItem('loadout:visitor:1')||'null');if(!(p&&p.version===1&&p.mode>=0&&p.mode<4)){document.documentElement.classList.add('gating')}else if(p.mode>0){document.documentElement.classList.add('pending');var n=Array.isArray(p.themes)?p.themes[p.mode]:[false,true,true,false][p.mode];document.documentElement.style.background=n?'#0a0a0b':'#efefee'}}catch(e){}`

export default function Root({children}:{children:ReactNode}){
 const snap=snapshot as unknown as Snapshot
 return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:early}}/></head>
  <body className="plain"><Shell snap={snap}>{children}</Shell></body></html>
}
