// A sculpture's formula becomes a mesh: places, normals and its baked soft shading. Runs in a worker; also used by
// ops/porcelain.mjs. Pieces are 1 tall (or 1 wide, if wider), stand on y = 0 and face +z.
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const w=Math.hypot(...a)||1;return a.map(z=>z/w)},knot=z=>[(1.32+.45*Math.cos(3*z))*Math.cos(2*z),(1.32+.45*Math.cos(3*z))*Math.sin(2*z),.57*Math.sin(3*z)]
export const HELP={minus,cross,norm,knot}
const TAU=Math.PI*2
export const point=(f,open,s,j,nv)=>{const t=open?j/(nv-1):j/nv;return f(s*TAU,t,open?Math.PI*(t-.5):t*TAU,HELP)}
// the piece's own turn (x, then y, then z), from z-up to y-up
export const turned=([a,b,c])=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
 return p=>{const y=p[1]*ca-p[2]*sa,z=p[1]*sa+p[2]*ca,X=p[0]*cb+z*sb;return [X*cc-y*sc,-p[0]*sb+z*cb,-(X*sc+y*cc)]}}
// verts is a budget; the piece's own grid is never exceeded. ao is its 72 by 48 shading, sign which way it faces.
export function build(f,g,verts,ao,sign,AU=72,AV=48){
 const s=Math.min(1,Math.sqrt(verts/(g.U*g.V))),nu=Math.max(40,Math.round(g.U*s)),nv=Math.max(24,Math.round(g.V*s)),n=nu*nv,P=new Float32Array(n*3),N=new Float32Array(n*3),A=new Float32Array(n),rot=turned(g.turn),open=g.open
 let x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9,q=0
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const [x,y,z]=rot(point(f,open,i/nu,j,nv));P[q++]=x;P[q++]=y;P[q++]=z;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
 const k=1/Math.max(y1-y0,x1-x0),mx=(x0+x1)/2,mz=(z0+z1)/2
 for(let i=0;i<n;i++){P[i*3]=(P[i*3]-mx)*k;P[i*3+1]=(P[i*3+1]-y0)*k;P[i*3+2]=(P[i*3+2]-mz)*k}
 const at=(i,j)=>(i*nv+j)*3
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const jj=open?Math.min(nv-2,Math.max(1,j)):j,l=at((i+1)%nu,jj),m=at((i+nu-1)%nu,jj),o=at(i,(jj+1)%nv),r=at(i,(jj+nv-1)%nv),ax=P[l]-P[m],ay=P[l+1]-P[m+1],az=P[l+2]-P[m+2],bx=P[o]-P[r],by=P[o+1]-P[r+1],bz=P[o+2]-P[r+2]
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,w=sign/(Math.hypot(nx,ny,nz)||1),e=at(i,j);N[e]=nx*w;N[e+1]=ny*w;N[e+2]=nz*w
  const fu=i/nu*AU,iu=fu|0,du=fu-iu,fv=open?j/(nv-1)*(AV-1):j/nv*AV,iv=fv|0,dv=fv-iv,S=(a,b)=>ao[(a%AU)*AV+(open?Math.min(AV-1,b):b%AV)]
  A[i*nv+j]=((S(iu,iv)*(1-du)+S(iu+1,iv)*du)*(1-dv)+(S(iu,iv+1)*(1-du)+S(iu+1,iv+1)*du)*dv)/255}
 if(open)for(const j of[0,nv-1]){let x=0,y=0,z=0;for(let i=0;i<nu;i++){const e=at(i,j);x+=N[e];y+=N[e+1];z+=N[e+2]}const w=1/(Math.hypot(x,y,z)||1);for(let i=0;i<nu;i++){const e=at(i,j);N[e]=x*w;N[e+1]=y*w;N[e+2]=z*w}}
 const J=open?nv-1:nv,I=n<65536?new Uint16Array(nu*J*6):new Uint32Array(nu*J*6);q=0
 for(let i=0;i<nu;i++)for(let j=0;j<J;j++){const a=i*nv+j,b=(i+1)%nu*nv+j,c=(i+1)%nu*nv+(j+1)%nv,d=i*nv+(j+1)%nv;if(sign>0){I[q++]=a;I[q++]=b;I[q++]=c;I[q++]=a;I[q++]=c;I[q++]=d}else{I[q++]=a;I[q++]=c;I[q++]=b;I[q++]=a;I[q++]=d;I[q++]=c}}
 return {P,N,A,I}
}
