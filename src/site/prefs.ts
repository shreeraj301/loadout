// The visitor's saved choices and the site's addresses, as pure rules the store uses and the tests check.
// Saved under loadout:visitor:1 in the visitor's own browser. Task and stack text are never part of it.
export const KEY='loadout:visitor:1'
export const SLOTS=6
export const OWN_NIGHT=[false,true,true,false]
// the world a first visit by a link opens in: Porcelain
export const GUEST_WORLD=1
const PAGES=['library','kit','mcp']

export type Saved={known:boolean,mode:number,gate:number,themes:boolean[],still:boolean,kit:string[]|null}

// Anything unreadable falls back to a first visit: no world yet (so the entrance shows), own theme per world,
// still mode from the system setting, and the starting kit (kit null).
export function decode(raw:unknown,reduce:boolean):Saved{
 const p=(raw&&typeof raw==='object'&&(raw as any).version===1?raw:{}) as any
 const known=Number.isInteger(p.mode)&&p.mode>=0&&p.mode<4
 return {
  known,mode:known?p.mode:0,gate:Number.isInteger(p.gate)?p.gate:1,
  themes:OWN_NIGHT.map((b,i)=>Array.isArray(p.themes)&&typeof p.themes[i]==='boolean'?p.themes[i]:b),
  still:typeof p.still==='boolean'?p.still:reduce,
  kit:Array.isArray(p.kit)?[...new Set(p.kit.filter((s:unknown)=>typeof s==='string') as string[])]:null,
 }
}
// What is written back: only these fields, so nothing typed on the site can end up in storage.
export function encode(s:{choosing:boolean,mode:number,gate:number,kit:string[],themes:boolean[],still:boolean}){
 return {version:1,mode:s.choosing?-1:s.mode,gate:s.gate,kit:s.kit,themes:s.themes,still:s.still}
}

// A shared kit is only the names in the address: /kit?with=tdd,humanizer. Anything that is not on Loadout is left out and
// counted, so the page can say so.
export function sharedKit(search:string,at:(id:string)=>number,aliases:Record<string,string>):{kit:number[],missing:number}|null{
 const names=[...new Set((new URLSearchParams(search).get('with')??'').split(',').map(s=>s.trim()).filter(Boolean))].slice(0,20)
 if(!names.length)return null
 const all=names.map(n=>at(aliases[n]||n)),kit=[...new Set(all.filter(j=>j>=0))].slice(0,SLOTS)
 return {kit,missing:all.filter(j=>j<0).length}
}

// Equipping refuses a seventh skill instead of evicting one; the caller says so to the visitor.
export function nextKit(kit:number[],j:number):{kit:number[],full:boolean}{
 if(kit.includes(j))return {kit:kit.filter(x=>x!==j),full:false}
 if(kit.length>=SLOTS)return {kit,full:true}
 return {kit:kit.concat(j),full:false}
}

// Address to page. An alias resolves to its skill (the skill page then redirects to the real address).
export function routeOf(path:string,at:(id:string)=>number,aliases:Record<string,string>,focus:number):{route:string,current:number}{
 const [key,slug]=path.replace(/^\//,'').split('/')
 if(key==='skills'){const j=at(aliases[slug]||slug);return j>=0?{route:'skill',current:j}:{route:'missing',current:focus}}
 if(!key)return {route:'home',current:focus}
 if(key==='mcp'&&slug)return {route:slug==='guide'?'guide':'missing',current:focus}
 return {route:PAGES.includes(key)?key:'missing',current:focus}
}
export const pathOf=(key:string,j:number,names:string[])=>key==='home'?'/':key==='skill'?'/skills/'+names[j]:key==='guide'?'/mcp/guide':'/'+key
