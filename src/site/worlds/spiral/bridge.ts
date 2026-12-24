// Where a 3D world (Porcelain's spiral, Herbarium's pond) and the pages meet: which piece is at the front, which one the pointer is on, and the controls.
import {useSyncExternalStore} from 'react'
export type Api={order(ks:number[],top?:boolean):void,kit(ks:number[],now?:boolean):void,show(view:string,j:number,now?:boolean):void,go(j:number):void,step(v:number):void,end(v:number):void,lift(j:number):void,night(b:boolean):void,calm(b:boolean):void,scroll(y:number):void,edges(e:number[]|null):void,words?(block:number[],name:number[]):void,size():void,wake():void,warm():Promise<void>,destroy():void,
 where(j:number):{base:number[],top:number[]},seat(i:number):{back?:boolean,top?:number[],at?:number[],out:number[],dir?:number[]},state():Record<string,unknown>,run(n:number,dt?:number):void,probe:number[]|null}
export const spiral={api:null as Api|null,on:false,failed:false,hot:-1,over:-1,list:[] as number[]}
let snap={...spiral};const ears=new Set<()=>void>()
export function tell(p:Partial<typeof spiral>){Object.assign(spiral,p);snap={...spiral};ears.forEach(f=>f())}
const listen=(f:()=>void)=>{ears.add(f);return ()=>{ears.delete(f)}}
const first=snap
export const useSpiral=()=>useSyncExternalStore(listen,()=>snap,()=>first)
// the piece next to this one on the ramp, or -1 at either end
export const beside=(j:number,by:number)=>spiral.list[spiral.list.indexOf(j)+by]??-1
