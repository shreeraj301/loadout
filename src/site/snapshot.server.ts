// Server only: reads core, data and art from disk and builds the snapshot (src/catalog.ts). Missing data or art
// stops the build with its name, as before. Marks are inlined as SVG text.
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {buildSnapshot,type Snapshot} from '../catalog.ts'

let cached:Snapshot|null=null
export function loadSnapshot(root=process.cwd()):Snapshot{
 if(cached&&root===process.cwd())return cached
 const json=(p:string)=>JSON.parse(readFileSync(join(root,p),'utf8'))
 const listing=json('data/listing.json')
 // LOADOUT_QUEUE=all shows the skills still waiting for their day, to look at them before they go out
 if(process.env.LOADOUT_QUEUE==='all')for(const q of json('data/queue.json').skills)if(!listing.skills.includes(q.id))listing.skills.push(q.id)
 const registry=json('art/registry.json')
 const editorial:Record<string,any>={}
 for(const id of listing.skills){const p=`data/editorial/${id}.json`;if(existsSync(join(root,p)))editorial[id]=json(p)}
 const snap=buildSnapshot({catalog:json('core/data/catalog.json'),stats:json('data/stats.json'),listing,editorial,art:registry.skills,mobile:json('art/mobile.json')})
 const missing:string[]=[]
 for(const s of snap.skills){
  for(const f of [s.art.seal,s.art.form,s.art.flower,s.art.weight])if(!existsSync(join(root,'public'+f)))missing.push(`${s.id}: public${f}`)
  const mark='art/'+s.art.mark
  if(!existsSync(join(root,mark))){missing.push(`${s.id}: ${mark}`);continue}
  const svg=readFileSync(join(root,mark),'utf8').trim()
  if(!/^<svg[^>]*viewBox="0 0 32 32"/.test(svg)||/<script|\son\w+=|href=/i.test(svg))missing.push(`${s.id}: ${mark} must be a plain <svg viewBox="0 0 32 32">`)
  s.art.mark=svg
  const mod='art/'+registry.skills[s.id].porcelain.module
  if(!existsSync(join(root,mod)))missing.push(`${s.id}: ${mod}`)
 }
 if(missing.length)throw new Error('Art is missing:\n - '+missing.join('\n - '))
 if(root===process.cwd())cached=snap
 return snap
}
