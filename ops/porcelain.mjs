// The soft shading of each Porcelain piece: how much light reaches every part of it when it stands on a surface.
// Traced once per piece and kept in art/porcelain/shade.json, so a build only does the work for a piece that is new or
// whose formula changed. ops/build-data.mjs calls this and hands the result to the site.
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {HELP,point,turned} from '../src/site/worlds/spiral/mesh.js'
export const AU=72,AV=48
const FILE='art/porcelain/shade.json'

function trace(f,g){
 const nu=Math.round(Math.min(150,g.U/2)),nv=Math.round(Math.min(110,Math.max(40,g.V/2.5))),n=nu*nv,P=new Float64Array(n*3),rot=turned(g.turn)
 const lo=[9,9,9],hi=[-9,-9,-9]
 for(let i=0,q=0;i<nu;i++)for(let j=0;j<nv;j++)for(const [c,x] of rot(point(f,g.open,i/nu,j,nv)).entries()){P[q++]=x;lo[c]=Math.min(lo[c],x);hi[c]=Math.max(hi[c],x)}
 const k=1/Math.max(hi[1]-lo[1],hi[0]-lo[0]),mid=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
 for(let i=0;i<n*3;i++)P[i]=(P[i]-mid[i%3])*k
 const J=g.open?nv-1:nv,T=[]
 for(let i=0;i<nu;i++)for(let j=0;j<J;j++){const a=i*nv+j,b=(i+1)%nu*nv+j,c=(i+1)%nu*nv+(j+1)%nv,d=i*nv+(j+1)%nv;T.push([a,b,c],[a,c,d])}
 let vol=0;for(const [a,b,c] of T){const A=a*3,B=b*3,C=c*3;vol+=P[A]*(P[B+1]*P[C+2]-P[B+2]*P[C+1])+P[A+1]*(P[B+2]*P[C]-P[B]*P[C+2])+P[A+2]*(P[B]*P[C+1]-P[B+1]*P[C])}
 const sign=vol>0?1:-1
 // a box tree over the triangles
 const box=T.map(t=>{const b=[9,9,9,-9,-9,-9];for(const v of t)for(let c=0;c<3;c++){b[c]=Math.min(b[c],P[v*3+c]);b[c+3]=Math.max(b[c+3],P[v*3+c])}return b})
 const grow=ids=>{const b=[9,9,9,-9,-9,-9];for(const i of ids)for(let c=0;c<3;c++){b[c]=Math.min(b[c],box[i][c]);b[c+3]=Math.max(b[c+3],box[i][c+3])}
  if(ids.length<5)return {b,ids};const ax=[0,1,2].sort((x,y)=>(b[y+3]-b[y])-(b[x+3]-b[x]))[0];ids.sort((x,y)=>box[x][ax]+box[x][ax+3]-box[y][ax]-box[y][ax+3]);const h=ids.length>>1;return {b,l:grow(ids.slice(0,h)),r:grow(ids.slice(h))}}
 const root=grow(T.map((_,i)=>i)),FAR=.8
 const hit=(ox,oy,oz,dx,dy,dz)=>{let best=1.01,st=[root];const ix=1/dx,iy=1/dy,iz=1/dz
  while(st.length){const q=st.pop(),b=q.b;let a=(b[0]-ox)*ix,c=(b[3]-ox)*ix,t0=Math.min(a,c),t1=Math.max(a,c);a=(b[1]-oy)*iy;c=(b[4]-oy)*iy;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));a=(b[2]-oz)*iz;c=(b[5]-oz)*iz;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c))
   if(t1<0||t0>t1||t0>best)continue;if(q.l){st.push(q.l,q.r);continue}
   for(const i of q.ids){const [A,B,C]=T[i].map(v=>v*3),e1x=P[B]-P[A],e1y=P[B+1]-P[A+1],e1z=P[B+2]-P[A+2],e2x=P[C]-P[A],e2y=P[C+1]-P[A+1],e2z=P[C+2]-P[A+2],px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-12)continue
    const v=1/det,tx=ox-P[A],ty=oy-P[A+1],tz=oz-P[A+2],u=(tx*px+ty*py+tz*pz)*v;if(u<0||u>1)continue;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,w=(dx*qx+dy*qy+dz*qz)*v;if(w<0||u+w>1)continue;const t=(e2x*qx+e2y*qy+e2z*qz)*v;if(t>1e-5&&t<best)best=t}}
  return best>1?0:Math.min(1,Math.max(0,1.25-best/FAR))}
 const N=160,out=new Float64Array(AU*AV)
 for(let i=0;i<AU;i++)for(let j=0;j<AV;j++){
  // four spots in each cell, so a finely ribbed piece averages out instead of catching one rib
  const at=(a,b)=>((a+nu)%nu*nv+(g.open?b:(b+nv)%nv))*3;let sum=0
  for(let q=0;q<4;q++){
   const iu=Math.floor((i+(q&1)/2)*nu/AU),iv=g.open?Math.min(nv-2,Math.max(1,Math.round((j+(q>>1)/2)*(nv-1)/(AV-1)))):Math.floor((j+(q>>1)/2)*nv/AV),o=at(iu,iv),d1=[0,1,2].map(c=>P[at(iu+1,iv)+c]-P[at(iu-1,iv)+c]),d2=[0,1,2].map(c=>P[at(iu,iv+1)+c]-P[at(iu,iv-1)+c])
   const nn=HELP.norm(HELP.cross(d1,d2)).map(x=>x*sign),t1=HELP.norm(HELP.cross(nn,Math.abs(nn[1])<.9?[0,1,0]:[1,0,0])),t2=HELP.cross(nn,t1),O=[0,1,2].map(c=>P[o+c]+nn[c]*.006)
   for(let r=q;r<N;r+=4){const z=Math.sqrt((r+.5)/N),s=Math.sqrt(1-z*z),a=r*2.399963,x=s*Math.cos(a),y=s*Math.sin(a),d=[0,1,2].map(c=>t1[c]*x+t2[c]*y+nn[c]*z+1e-9),fl=d[1]<-1e-3?.55*Math.min(1,Math.max(0,1.1+(O[1]+.02)/d[1]/.9)):0;sum+=Math.max(fl,hit(...O,...d))}
  }
  out[i*AV+j]=1-sum/N}
 const ao=Buffer.alloc(AU*AV);for(let i=0;i<AU;i++)for(let j=0;j<AV;j++)ao[i*AV+j]=Math.round(255*Math.min(1,Math.max(0,(out[(i+AU-1)%AU*AV+j]+2*out[i*AV+j]+out[(i+1)%AU*AV+j])/4)))
 let c=[0,0],m=0,reach=0,foot=0;for(let i=0;i<n;i++){reach=Math.max(reach,Math.hypot(P[i*3],P[i*3+2]));if(P[i*3+1]<.09){c[0]+=P[i*3];c[1]+=P[i*3+2];m++}}c=c.map(x=>x/m)
 for(let i=0;i<n;i++)if(P[i*3+1]<.09)foot=Math.max(foot,Math.hypot(P[i*3]-c[0],P[i*3+2]-c[1]))
 return {foot:[c[0],c[1],reach,foot].map(x=>+x.toFixed(3)).concat(sign),ao:ao.toString('base64')}
}
// How finely to divide a piece: the smallest grid that still shows its ribs and folds the way the formula has them. A
// smooth piece needs few points, a finely ribbed one many, and mostly across its ribs.
function divide(f,g){
 const at=(s,t)=>f(s*2*Math.PI,t,g.open?Math.PI*(t-.5):t*2*Math.PI,HELP),facing=(s,t,ds,dt)=>{const t0=g.open?Math.min(1-dt,Math.max(dt,t)):t;return HELP.norm(HELP.cross(HELP.minus(at(s+ds,t0),at(s-ds,t0)),HELP.minus(at(s,t0+dt),at(s,t0-dt))))}
 const spots=Array.from({length:700},(_,i)=>[(i*.754877666)%1,.03+.94*((i*.569840291)%1)]),real=spots.map(([s,t])=>facing(s,t,1e-4,1e-4))
 const off=(nu,nv)=>{let e=0;spots.forEach(([s,t],i)=>{const m=g.open?nv-1:nv,x=s*nu,y=t*m,a=Math.floor(x),b=Math.floor(y),p=x-a,q=y-b,n=[0,0,0];for(const [c,d,w] of[[0,0,(1-p)*(1-q)],[1,0,p*(1-q)],[0,1,(1-p)*q],[1,1,p*q]]){const v=facing((a+c)/nu,(b+d)/m,1/nu,1/m);for(let k=0;k<3;k++)n[k]+=v[k]*w}
  const v=HELP.norm(n);e+=Math.min(1,Math.max(0,1-(v[0]*real[i][0]+v[1]*real[i][1]+v[2]*real[i][2])))});return e/spots.length}
 let best=null
 for(const size of[5000,8000,12000,18000,26000,38000,54000]){let here=null
  for(let nu=56;nu<=1500&&size/nu>=28;nu*=1.32){const a=Math.round(nu),b=Math.round(size/nu),e=off(a,b);if(!here||e<here.e)here={e,grid:[a,b]}}
  if(!best||here.e<best.e*.82)best=here;if(best.e<.0035)break}
 return best
}
// pieces: [{id, src (the formula's text), g:{U,V,open,turn}}], in the site's order
export function shade(pieces){
 const kept=existsSync(FILE)?JSON.parse(read(FILE,'utf8')):{},next={},made=[]
 for(const {id,src,g} of pieces){
  const mark=createHash('sha256').update(src+JSON.stringify(g)).digest('hex').slice(0,12)
  if(kept[id]?.mark===mark){next[id]=kept[id];continue}
  const f=(0,eval)('('+src.replace(/^\s*\/\/.*$/gm,'').trim().replace(/;$/,'')+')'),d=divide(f,g);next[id]={mark,grid:d.grid,off:+d.e.toFixed(4),...trace(f,g)};made.push(id)
 }
 for(const id in kept)next[id]??=kept[id]
 if(made.length)write(FILE,JSON.stringify(next,null,1)+'\n')
 return {bytes:Buffer.concat(pieces.map(p=>Buffer.from(next[p.id].ao,'base64'))),feet:pieces.map(p=>next[p.id].foot),grids:pieces.map(p=>next[p.id].grid),made}
}
