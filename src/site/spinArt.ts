// The Porcelain 3D inspector (WebGL2), moved as is from the old reader. Each sculpture's surface comes from
// art/porcelain/<id>.js through the generated FORMS module.
// @ts-nocheck
import {FORMS} from './forms.generated.js'
import type {Model} from './model'
export function spinArt(canvas:HTMLCanvasElement,j:number,m:Model):{paint:(x:number,y:number,z:number)=>void,stop:()=>void}|null{
 const lim=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v)),min=Math.min,max=Math.max
 const sampleRows=m.rows
 let gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
 if(!gl)return null
 const prog=gl.createProgram()
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(prog,sh)}
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 uniform vec3 turn;
 uniform vec3 size;
 uniform vec2 drag;
 out vec3 n;out vec3 coord;out vec3 wp;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 rotate(vec3 p){
 p.yz=rot(turn.x)*p.yz;p.zx=rot(turn.y)*p.zx;p.xy=rot(turn.z+drag.x)*p.xy;
 p.yz=rot(-.13-drag.y)*p.yz;return vec3(p.x,p.z,-p.y);}
 void main(){n=rotate(normal);wp=rotate(pos);coord=pos;gl_Position=vec4(wp.xy*size.xy,-wp.z*.16,1.);}`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 n;in vec3 coord;in vec3 wp;out vec4 color;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 void main(){
 vec3 N=normalize(n);if(N.z<0.)N=-N;
 vec3 L=normalize(vec3(-.68,.84,.52)),R=normalize(vec3(.36,.65,-.72));
 float grain=hash(floor(coord*193.));
 float fine=hash(floor(coord*430.));
 float shade=.12+.68*max(0.,dot(N,L)*.78+.22)+.29*max(0.,dot(N,R)+.06)+.055*max(0.,N.x);
 float ao=clamp(.4+.27*dot(wp,N)+.09*wp.y,.19,1.);
 float rim=pow(1.-N.z,3.);
 float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),14.);
 float tone=sqrt(shade*(.39+.61*ao))+.1*rim+.07*spec+.043*(grain+fine-1.)-(grain<.016?.14:0.);
 color=vec4(tone*vec3(.98,.985,1.),1.);
 }`)
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
 const {sin,cos,PI,hypot}=Math,tau=PI*2
 const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let w=hypot(...a)||1;return a.map(z=>z/w)}
 const knot=z=>[(1.32+.45*cos(3*z))*cos(2*z),(1.32+.45*cos(3*z))*sin(2*z),.57*sin(3*z)]
 // each sculpture's surface comes from art/porcelain/<id>.js, its grid and turn from art/registry.json
 const form=FORMS[sampleRows[j].id],{U,V,open,turn}=sampleRows[j].porcelain,helpers={knot,norm,cross,minus}
 let data=new Float32Array(U*V*6),elements=new Uint32Array(U*(V-Number(open))*6),q=0
 for(let i=0;i<U;i++){
 let u=i*tau/U
 for(let k=0;k<V;k++){
 let t=k/(open?V-1:V),v=open?PI*(lim(t,.00001,.99999)-.5):t*tau
 data.set(form(u,t,v,helpers),(i*V+k)*6)
 }}
 const pt=(i,k)=>{let b=((i+U)%U*V+(open?lim(k,0,V-1):(k+V)%V))*6;return data.subarray(b,b+3)}
 for(let i=0;i<U;i++)for(let k=0;k<V;k++){
 let a=i*V+k,b=(i+1)%U*V+k,c=i*V+(k+1)%V,d=(i+1)%U*V+(k+1)%V
 data.set(norm(cross(minus(pt(i+1,k),pt(i-1,k)),minus(pt(i,k+1),pt(i,k-1)))),a*6+3)
 if(open&&k===V-1)continue
 elements.set([a,b,c,c,b,d],q);q+=6
 }
 for(let [type,arr] of [[gl.ARRAY_BUFFER,data],[gl.ELEMENT_ARRAY_BUFFER,elements]]){
 gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,arr,gl.STATIC_DRAW)}
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
 const uni=k=>gl.getUniformLocation(prog,k)
 gl.uniform3fv(uni('turn'),turn)
 const scale=uni('size'),rot=uni('drag')
 return {paint(x,y,z){
 let k=min(2,window.devicePixelRatio,1500/max(canvas.clientWidth,canvas.clientHeight)),w=Math.round(k*canvas.clientWidth),h=Math.round(k*canvas.clientHeight)
 if(!w||!h)return
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const unit=min(w,h)*z*.396
 gl.uniform3f(scale,unit/w,unit/h,0);gl.uniform2f(rot,x,y);gl.drawElements(gl.TRIANGLES,elements.length,gl.UNSIGNED_INT,0)
 },stop(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
