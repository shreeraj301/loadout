// The flowers as Herbarium's pond needs them: a smaller picture of each, and where its head, stem and cut end are.
// Read from the pictures themselves on every build, so a new flower needs nothing but its picture.
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
const W=512

function measure(a){ // a: opacity, W by W
 const rows=[];let x0=W,x1=0,y0=W,y1=0
 for(let y=0;y<W;y++){let l=W,r=-1,n=0;for(let x=0;x<W;x++)if(a[y*W+x]>90){n++;if(x<l)l=x;if(x>r)r=x}rows.push({l,r,n})}
 // the stem is where the picture stays thin all the way down
 let top=rows.findIndex(r=>r.n),end=W-1;while(end>0&&!rows[end].n)end--
 let thin=end;while(thin>top&&rows[thin].n<W*.045)thin--
 for(let y=top;y<=thin;y++){const r=rows[y];if(!r.n)continue;x0=Math.min(x0,r.l);x1=Math.max(x1,r.r);y0=Math.min(y0,y);y1=y}
 const at=y=>{const r=rows[Math.max(top,Math.min(end,y))];return (r.l+r.r)/2},has=end-thin>W*.03,back=Math.max(thin+1,end-Math.round(W*.05))
 const f=v=>+v.toFixed(3)
 return {mid:[f((x0+x1+1)/2/W),f((y0+y1+1)/2/W)],span:f(Math.max(x1-x0,y1-y0)/W),thin:f(thin/W),
  exit:has?[f(at(end)/W),f((end+1)/W),f(Math.max(-1.6,Math.min(1.6,(at(end)-at(back))/Math.max(1,end-back))))]:null}
}
// flowers: [{id, file}] in the site's order
export async function pond(flowers){
 mkdirSync('public/objects/pond',{recursive:true});const out=[]
 for(let i=0;i<flowers.length;i+=8)out.push(...await Promise.all(flowers.slice(i,i+8).map(async({id,file})=>{
  const small=sharp(file).resize(W,W,{fit:'fill'}).ensureAlpha()
  const [{data}]=await Promise.all([small.clone().raw().toBuffer({resolveWithObject:true}),small.clone().webp({quality:84,alphaQuality:90}).toFile(`public/objects/pond/${id}.webp`)])
  const a=new Uint8Array(W*W);for(let k=0;k<a.length;k++)a[k]=data[k*4+3]
  return measure(a)})))
 return out
}
