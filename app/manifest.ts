import type {MetadataRoute} from 'next'
export const dynamic='force-static'
// Web app manifest, from the brand kit's launcher icons (standard and maskable kept as separate entries).
export default function manifest():MetadataRoute.Manifest{
 return {
  name:'Loadout',short_name:'Loadout',description:'Skills worth equipping.',
  start_url:'/',display:'standalone',background_color:'#efefee',theme_color:'#efefee',
  icons:[
   {src:'/favicon/icon-192.png',type:'image/png',sizes:'192x192',purpose:'any'},
   {src:'/favicon/icon-512.png',type:'image/png',sizes:'512x512',purpose:'any'},
   {src:'/favicon/icon-maskable-512.png',type:'image/png',sizes:'512x512',purpose:'maskable'},
  ],
 }
}
