export const worlds = ['Blind Emboss','Porcelain','Herbarium','Equilibrium'] as const
export const gates = ['Still Life','Aperture','Atlas','Dial'] as const
import listing from '../data/listing.json' with {type:'json'}
// Which skills are on the site, and in what order, is data (data/listing.json), never code.
export const ids:readonly string[] = listing.skills
const aliases:Record<string,string> = listing.aliases
// The skill a world shows first when no skill is named (the listing's focus, else the first).
export const focus = Math.max(0, ids.indexOf(listing.focus))
// A first visit starts with the listing's starting kit equipped, leaving the sixth slot open.
export const startingKit:readonly string[] = listing.startingKit.filter(id=>ids.includes(id))
export type Position = {route:string, current:number, y?:number, tab?:string, path?:[string,number,number,string][]}
export type Preference = {version:1, mode:number, gate:number, kit:string[], themes:boolean[], still:boolean}
export const pages = ['home','library','skill','kit','test','rules','map','duel','scan'] as const
export const isIndex=(x:unknown):x is number=>Number.isInteger(x)&&Number(x)>=0&&Number(x)<4
export function decodePreference(value:unknown, initialStill:boolean):Preference {
 const p=(value && typeof value==='object' && (value as Preference).version===1 ? value : {}) as Partial<Preference>
 const validKit=Array.isArray(p.kit)?Array.from(new Set(p.kit.filter(s=>ids.some(id=>id===s)))):[...startingKit]
 return {version:1,mode:isIndex(p.mode)?p.mode:-1,gate:isIndex(p.gate)?p.gate:1,kit:validKit,
 themes:[false,true,true,false].map((b,i)=>typeof p.themes?.[i]==='boolean'?p.themes[i]:b),
 still:typeof p.still==='boolean'?p.still:initialStill}
}
export function address(p:Position) {
 if(p.route==='skill'&&ids[p.current])return '/skills/'+ids[p.current]
 return pages.some(k=>k===p.route)&&p.route!=='home'&&p.route!=='skill'?'/'+p.route:'/'
}
export function identify(path:string):Position {
 const [key,slug] = path.replace(/^#?\//,'').split(/[/?#]/)
 let n=ids.indexOf(aliases[slug]||slug)
 if(key==='skills'&&n>=0)return {route:'skill',current:n}
 return {route:pages.some(x=>x===key)&&key!=='skill'?key:'home',current:focus}
}
export type Reader = {
 read:()=>Position
 appearance:(mode:number, position?:Position, prefs?:Preference)=>void
 preferences:()=>Omit<Preference,'gate'|'version'>
}

