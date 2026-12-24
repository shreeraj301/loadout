// Every picture as small as the lists need it. A list of 48 used to download 48 full pictures, 3.6 MB on a phone.
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
export const SMALL=360
const ENTRANCE=['pleats','form4','leaf3','porbit'] // the four pictures of the entrance (Gate.tsx), for phones
const MENU=['tides','form1','leaf0','pivot'] // the four pictures of the world menu (Shell.tsx)
export async function thumbs(skills){
 mkdirSync('public/objects/small',{recursive:true})
 const make=(name,w)=>sharp('public/objects/'+name+'.webp').resize(w).webp({quality:82,alphaQuality:90}).toFile('public/objects/small/'+name+'.webp')
 for(let i=0;i<skills.length;i+=6)await Promise.all(skills.slice(i,i+6).map(async s=>{
  const files=[s.art.seal,s.art.form,s.art.flower,s.art.weight].map(p=>p.match(/^\/objects\/(.+)\.webp$/)[1])
  s.art.wide=await Promise.all(files.map(async f=>(await sharp('public/objects/'+f+'.webp').metadata()).width))
  await Promise.all(files.filter(f=>!ENTRANCE.includes(f)).map(f=>make(f,SMALL)))}))
 await Promise.all(MENU.map(f=>make(f,SMALL)))
 await Promise.all(ENTRANCE.map(f=>make(f,960)))
}
