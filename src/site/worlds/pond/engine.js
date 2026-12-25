// Herbarium's pond, seen from straight above: every flower floats on it, your kit floats in a ring, and an opened flower
// comes up to you. One scene for the Library, a flower's own page and the kit, so a page change is only things drifting.
// The water is a real one: a small height field that rings wherever something lands, moves or is touched.
// Same controls as Porcelain's spiral (spiral/bridge.ts), and the same motion underneath (spiral/motion.js).
import * as T from 'three'
import {PLANTS} from '../../plants.generated.js'
import {Turn,Trip,ease} from '../spiral/motion.js'
import {LOOP} from '../spiral/bridge'

const PI=Math.PI,TAU=PI*2,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const hash=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)}
// The Library is a loop: after the last flower comes the first again. A list shorter than LOOP has ends, because one flower
// cannot float in two places at once.
// how far apart the flowers float along the water, how far to either side, and how high above it you are
const LANE=[0,1.12,-.94,.55,-.56],UP=6.2,FOV=34,HALF=Math.tan(FOV*PI/360),NEAR=4,FAR=8
// the ring your kit floats in: its thickness, and how far out its flowers sit
const SEATS=.62,TURN=TAU/6

const VIEW='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,Z,1.);}'
// Light and dark are both on the water at once while they change: night is a pool that spreads from the switch and drains
// back into it. spill: where the switch is, in pixels, and how far night reaches. Each drawing asks light() where it stands.
const NIGHT=`uniform vec3 spill;uniform vec2 res;uniform float px,time;float night,shore;void light(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px-spill.xy;float a=atan(p.y,p.x);shore=length(p)+(sin(a*7.+time*2.1)+sin(a*12.-time*2.7))*4.-spill.z;night=1.-smoothstep(-12.,12.,shore);}
`
// the ground under the water, light and dark
const GROUND=NIGHT+`uniform float dim;vec3 ground(){vec2 q=(gl_FragCoord.xy/res-vec2(.5,.56))*vec2(1.,.86);float d=smoothstep(0.,.86,length(q));vec3 a=mix(vec3(.972,.976,.98),vec3(.80,.812,.83),d),b=mix(vec3(.168,.172,.182),vec3(.045,.046,.05),d);return mix(a,b,night)*mix(1.,mix(.985,.82,night),dim);}
`
// Where the page's words are, a flower lets the water through. words: the block at the top left (right edge, bottom edge),
// name: under the flower at the front (middle, half width, top), edges: above and below on a tall screen, in pixels.
const HUSH=`uniform vec4 words,edges;uniform vec3 name;uniform float wide,veil;
float hush(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px;float low=res.y/px-p.y;
 float side=(1.-smoothstep(words.x-90.,words.x+50.,p.x))*(1.-smoothstep(words.y-30.,words.y+70.,p.y));
 float under=(1.-smoothstep(name.y-30.,name.y+90.,abs(p.x-name.x)))*(1.-smoothstep(name.z-14.,name.z+56.,low));
 float ends=max(1.-smoothstep(edges.x,edges.y,p.y),1.-smoothstep(edges.z,edges.w,low));
 return mix(ends,max(side,under)*(1.-dim),wide);}
`
const FLOWER_V='uniform vec2 mid;varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(uv-vec2(mid.x,1.-mid.y),0.,1.);}'
const FLOWER_F=GROUND+HUSH+`uniform sampler2D map;uniform float blur,fade,fog,thin,own,lod;uniform vec3 tint;varying vec2 v;
vec4 look(vec2 p){if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return vec4(0.);return blur<.0012?texture2D(map,p):textureLod(map,p,max(0.,log2(blur*lod*.62)));}
void main(){light();vec4 c=look(v);if(blur>=.0012){for(int i=1;i<14;i++){float a=float(i)*2.39996,r=sqrt(float(i)/13.)*blur;c+=look(v+vec2(cos(a),sin(a))*r);}c/=14.;}
 c.rgb*=tint;c*=1.-.8*(1.-smoothstep(thin-.06,thin+.02,v.y));
 c.rgb=mix(c.rgb,ground()*c.a,max(fog,veil*own*(1.-smoothstep(.27,.5,gl_FragCoord.x/res.x))));gl_FragColor=c*fade*(1.-hush()*.93*own);}`

export function createPond(host,{ids,flowers,on}){
 const small=Math.min(innerWidth,innerHeight)<620,NX=small?192:360,NY=small?192:225
 const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}),el=gl.domElement;host.append(el)
 gl.info.autoReset=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.05,40);cam.position.set(0,0,UP)
 {const e=new T.Scene();e.background=new T.Color(.16,.165,.175);const lamp=(x,y,z,w,h,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i*1.02),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
  lamp(-7,8,5,7,9,8);lamp(6,5,-7,3,9,4);lamp(9,1,4,1.6,9,2);const g=new T.PMREMGenerator(gl);scene.environment=g.fromScene(e,.04).texture;g.dispose()}
 const key=new T.DirectionalLight(0xffffff,2);key.position.set(-4,5,6);scene.add(key)
 const U={spill:{value:new T.Vector3(0,0,-40)},veil:{value:0},dim:{value:0},res:{value:new T.Vector2(1,1)},time:{value:0},px:{value:1},wide:{value:1},words:{value:new T.Vector4(0,0,0,0)},name:{value:new T.Vector3(0,0,0)},edges:{value:new T.Vector4(-9,-8,-9,-8)}}

 // ---- the water
 let W=1,H=1,ratio=Math.min(devicePixelRatio||1,small?2:1.75),asp=1,wide=true
 const flat=new T.PlaneGeometry(2,2),cc=new T.Camera(),rt=()=>new T.WebGLRenderTarget(NX,NY,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});let a=rt(),b=rt()
 const sim=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new T.Vector2(1/NX,1/NY)},s:{value:Array.from({length:10},()=>new T.Vector4(0,0,1,0))},asp:{value:1.6},sh:{value:0},front:{value:new T.Vector4(0,0,0,0)}},vertexShader:VIEW.replace('Z','0.'),
  fragmentShader:`uniform sampler2D t;uniform vec2 d;uniform vec4 s[10],front;uniform float asp,sh;varying vec2 v;void main(){vec2 u=v+vec2(sh,0.);vec4 c=texture2D(t,u)*step(0.,u.x)*step(u.x,1.);
   float n=texture2D(t,u+vec2(d.x,0.)).r+texture2D(t,u-vec2(d.x,0.)).r+texture2D(t,u+vec2(0.,d.y)).r+texture2D(t,u-vec2(0.,d.y)).r;float vel=(c.g+(n*.25-c.r)*1.1)*.975;float h=mix(c.r+vel,n*.25,.04)*.992;
   for(int i=0;i<10;i++){vec2 q=(v-s[i].xy)*vec2(asp,1.);h+=s[i].w*exp(-dot(q,q)/(s[i].z*s[i].z));}
   if(front.w!=0.){float q=(length((v-front.xy)*vec2(asp,1.))-front.z)/.035;h+=front.w*exp(-q*q);}
   vec2 e=min(v,1.-v);h*=smoothstep(0.,.09,min(e.x,e.y));gl_FragColor=vec4(clamp(h,-.16,.16),clamp(vel,-.1,.1),0.,1.);}`})
 const simS=new T.Scene();{const q=new T.Mesh(flat,sim);q.frustumCulled=false;simS.add(q)}
 const water=new T.Mesh(flat,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,t:{value:null},d:{value:new T.Vector2(1/NX,1/NY)},asp:{value:1.6},run:{value:0},surge:{value:0}},vertexShader:VIEW.replace('Z','.9999'),fragmentShader:GROUND+`uniform sampler2D t;uniform vec2 d;uniform float asp,run,veil,surge;varying vec2 v;
  float w(vec2 p){return sin(p.x*3.1+p.y*1.7+time*.5)*.5+sin(p.x*-2.3+p.y*4.1-time*.62)*.32+sin(p.x*7.3+p.y*5.9+time*.9)*.12+sin(p.x*-9.7+p.y*11.3-time*1.1)*.07;}
  float lamp(vec2 r){return smoothstep(.62,.0,length((r-vec2(-.42,.42))*vec2(.8,1.2)))+smoothstep(.16,.0,abs(r.x*.8+r.y*.6-.62))*.55+smoothstep(.5,0.,length((r-vec2(.7,-.6))*vec2(1.,1.3)))*.4;}
  void main(){light();vec2 p=(v-.5)*vec2(asp,1.),q=p*1.5+vec2(run,0.);float e=.02;vec2 g=vec2(w(q+vec2(e,0.))-w(q-vec2(e,0.)),w(q+vec2(0.,e))-w(q-vec2(0.,e)))/(2.*e)*.02;
   vec2 f=d*1.5,h=vec2(texture2D(t,v+vec2(f.x,0.)).r-texture2D(t,v-vec2(f.x,0.)).r,texture2D(t,v+vec2(0.,f.y)).r-texture2D(t,v-vec2(0.,f.y)).r)*9.;h/=1.+length(h)*3.4;vec2 n=(g+h)*mix(1.,.45,dim);
   // the edge of the night is a low wave that runs over the water
   vec2 o=normalize(vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px-spill.xy+.01)*vec2(1.,-1.);n+=o*surge*(exp(-shore*shore/900.)-.6*exp(-(shore+46.)*(shore+46.)/1600.))*.09;
   float l=lamp(p+n*5.),k=clamp(dot(n,vec2(-.6,.8))*9.,-1.,1.),s=pow(clamp(dot(normalize(vec3(-n*7.,1.)),normalize(vec3(-.42,.5,.76))),0.,1.),60.);
   vec3 dn=ground()*.5+vec3(.20,.207,.22)*l*.95+k*.17+s*.6,dd=mix(vec3(.80,.816,.835),vec3(.955,.962,.97),l*.75+.14)+k*.11+s*.12;
   vec3 c=mix(mix(dd,dn,night),mix(vec3(.845,.857,.873),vec3(.06,.062,.067),night),veil*.62*(1.-smoothstep(.26,.5,v.x)));gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.);}`}))
 water.renderOrder=-90;water.frustumCulled=false;scene.add(water)
 let drops=[],acc=0,due=0,next=0
 const splat=(x,y,r,s)=>{if(drops.length<10&&!st.calm)drops.push([x,y,r,s])},over=p=>[(p.x-cam.position.x)/(HALF*UP*asp)*.5+.5,(p.y-cam.position.y)/(HALF*UP)*.5+.5]
 const ripple=dt=>{due+=dt;const n=Math.min(4,Math.floor(due*110));due-=n/110;if(due>.05)due=0;if(!n)return
  const s=sim.uniforms.s.value;for(let i=0;i<10;i++)drops[i]?s[i].set(...drops[i]):s[i].set(0,0,1,0);drops=[];sim.uniforms.sh.value=acc;acc=0
  for(let i=0;i<n;i++){sim.uniforms.t.value=a.texture;gl.setRenderTarget(b);gl.render(simS,cc);[a,b]=[b,a];if(!i){s.forEach(v=>v.w=0);sim.uniforms.sh.value=0}}gl.setRenderTarget(null)}

 // ---- the flowers, each with its shadow on the water
 const blend={transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor},sheet=new T.PlaneGeometry(1,1)
 const petal=(k,shade)=>{const s=PLANTS[k],m=new T.Mesh(sheet,new T.ShaderMaterial({...blend,uniforms:{...U,map:{value:null},mid:{value:new T.Vector2(...s.mid)},blur:{value:0},fade:{value:0},fog:{value:0},thin:{value:1-s.thin},own:{value:1},lod:{value:512},tint:{value:new T.Vector3().setScalar(shade?0:1)}},vertexShader:FLOWER_V,fragmentShader:FLOWER_F}));m.frustumCulled=false;m.visible=false;scene.add(m);return m}
 const F=ids.map((_,k)=>({k,m:petal(k),shade:petal(k,1),span:PLANTS[k].span,pos:new T.Vector3,vel:{x:0,y:0,z:0},s:1,r:0,b:0,g:0,a:1,h:[1,61,121,181].map(n=>hash(k+n)),at:'',slot:-1,trip:null,want:null,here:0,in:0,sw:0,sv:0,ox:0,oy:0,vx:0,vy:0,up:{lift:0,vel:{}},tex:null,big:null,ask:0}))
 // pictures are unpacked off the main thread, and at most one goes to the graphics card per frame
 const made=[];let left=ids.length
 const fetchTo=async(k,url,big)=>{try{const r=await fetch(url);if(!r.ok)throw 0;const i=await createImageBitmap(await r.blob(),{premultiplyAlpha:'premultiply',colorSpaceConversion:'none',imageOrientation:'flipY'});if(dead){i.close();return}made.push([k,i,big]);wake()}catch{if(!big)left--}}
 // a full-size picture waits until nothing is travelling, so it never costs a moving frame
 const take=all=>{const busy=!all&&shown&&(turn.move||F.some(f=>f.trip)),n=made.findIndex(q=>!q[2]||!busy);if(n<0)return;const [k,i,big]=made.splice(n,1)[0],f=F[k],t=new T.Texture(i);t.flipY=false;t.premultiplyAlpha=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;gl.initTexture(t)
  const w=i.width;i.close();if(big){f.big?.dispose();f.big=t}else{f.tex=t;left--}const u=f.m.material.uniforms;u.map.value=t;u.lod.value=w;if(!big){f.shade.material.uniforms.map.value=t;f.shade.material.uniforms.lod.value=w}}
 const kept=[]
 const sharp=k=>{const f=F[k];if(!f||f.ask)return;f.ask=1;fetchTo(k,flowers[k],true);kept.push(k)
  // only the last dozen stay in full size
  while(kept.length>12){const o=F[kept.shift()];if(!o.big||o.at==='open'||o.at==='kit'){kept.push(o.k);break}o.m.material.uniforms.map.value=o.tex;o.m.material.uniforms.lod.value=512;o.big.dispose();o.big=null;o.ask=0}}

 // ---- the ring your kit floats in
 const bowl=new T.Group(),ring=new T.Mesh(new T.TorusGeometry(1,.03,20,120),new T.MeshPhysicalMaterial({roughness:.3,clearcoat:1,transparent:true}))
 const pool=new T.Mesh(new T.CircleGeometry(1,80),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{...U,show:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NIGHT+'uniform float dim,show;varying vec2 v;void main(){light();float r=length(v-.5)*2.;gl_FragColor=vec4(vec3(0.),(mix(.12,.6,night)+smoothstep(.72,1.,r)*mix(.16,.36,night)+dim*.12)*show);}'}))
 ring.renderOrder=39;pool.renderOrder=38;pool.position.z=-.01;ring.frustumCulled=pool.frustumCulled=false;bowl.add(ring,pool);scene.add(bowl)
 let toned=-1;const LIGHT=new T.Color(0xf1f2f3),DARK=new T.Color(0x1d1e21),tone=n=>{if(n===toned)return;toned=n;ring.material.color.lerpColors(LIGHT,DARK,n);scene.environmentIntensity=mix(1,.8,n);key.intensity=mix(2.4,1.8,n)}

 // ---- where everything is
 const st={view:'home',cur:-1,over:-1,kit:[],night:0,calm:false,scroll:0},C={open:0,kit:0,vel:{}},M={x:0,y:0,vx:0,vy:0,in:0,sx:0,sy:0,on:0,lx:0,ly:0,vel:{}},S={x:0,vel:{},at:[0,0]},turn=new Turn(ids.length),K={x:0,y:0,r:1,gx:0,gy:0,gr:1,vel:{},spin:0,v:0,goal:0,grip:0}
 // how far a place is from the front, the short way round
 const from=i=>{const t=i-turn.u,n=turn.n;return turn.loop?t-n*Math.round(t/n):t},round=i=>turn.u+from(i),front=()=>{const i=Math.round(turn.goal??turn.u),n=turn.n;return turn.loop?(i%n+n)%n:cl(i,0,turn.end())}
 let list=[],hot=-1,now=0,raf=0,last=0,gap=16.7,quiet=0,skip=0,shown=false,dirty=true,dead=false,fresh=true,grip=null,edges=null
 const GAP=()=>wide?1.1:.88,MID=()=>wide?.25:0
 const spot=(x,y,d)=>{const t=HALF*d;return {x:cam.position.x+x*t*asp,y:cam.position.y+y*t,z:UP-d}},tall=(f,d)=>f*2*HALF*d
 // the ring in pixels: small above the kit's total, and on the kit's page in the room between the title and what is below
 const small_=()=>{const r=wide?H*(H<480?.13:.155):Math.min(H*.095,W*.15),low=wide?H<480?68:H<=700?78:90:(edges?edges[2]+6:150);return [W-(wide?Math.max(24,Math.min(96,W*.0444)):20)-r*1.03,H-low-16-r*1.03,r]}
 let asideAt=[0,0,1],still_=false
 const dock=()=>{if(wide)return H<480?[W*.36,H*.52,H*.3]:[W/2*(1+asideAt[0]),(H-36)/2-H/2*asideAt[1],Math.min(H*.3,(H-164)/2-H*.07)*asideAt[2]];const a=(edges?edges[0]+6:120)+(W>760?44:12),b=H-(edges?edges[2]+6:H*.36)-(W>760?56:16),r=Math.max(56,Math.min((b-a)/2,W>760?W/2-190:W*.41));return [W/2,W>760?a+(b-a)*.44:(a+b)/2,r]}
 // how far night reaches, in pixels, and how dark a spot is, softened over its own size
 const reach=()=>{const [x,y]=S.at;return mix(-40,Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+40,S.x)},dark=(x,y,soft)=>1-sm(-soft,soft,Math.hypot(x-S.at[0],y-S.at[1])-reach())
 const V=new T.Vector3,project=(x,y,z)=>{V.set(x,y,z).project(cam);return [(V.x+1)/2*W,(1-V.y)/2*H]}
 const place=k=>st.view==='skill'&&st.cur===k?'open':st.kit.includes(k)?'kit':'home'
 const settle=now_=>{for(const f of F){const to=place(f.k);if(to===f.at)continue;const was=f.at;f.at=to;if(now_||!was||st.calm||to==='home'&&f.slot<0){f.trip=null;f.want=null;if(to==='home')f.here=0;continue}f.want={ms:was==='open'||to==='open'?1050:1100,lift:to==='kit'||was==='kit'?.35:.12}}}

 // its place on the open water: it drifts, gives way to the hand and to its neighbours, and comes back
 const home=(f,dt)=>{const i=f.slot,t=from(i),off=i<0||Math.abs(t)>FAR
  if(off){f.ox=f.oy=f.vx=f.vy=0;return {x:t*GAP(),y:0,z:0,s:1,off:true}}
  const c=sm(1.3,0,Math.abs(t)),x=t*GAP()+MID()+(f.h[0]-.5)*.3*(1-c),y=(LANE[i%5]+(f.h[1]-.5)*.46)*(1-c)*(wide?1:1.25)+(wide?mix(.1,H<480?.34:.14,c):mix(.18,.27,c)),still=st.calm?0:1
  if(still){let ax=-f.ox*5-f.vx*1.7,ay=-f.oy*5-f.vy*1.7;const dx=f.pos.x-M.px,dy=f.pos.y-M.py,d=Math.hypot(dx,dy)||1,hit=Math.exp(-d*d*1.5)*M.in;ax+=(cl(M.vx*asp,-5,5)*2.6+dx/d*1.4)*hit;ay+=(cl(M.vy,-5,5)*2.6+dy/d*1.4)*hit
   for(const g of F){if(g===f||g.at!=='home'||g.trip||g.slot<0||Math.abs(from(g.slot)-t)>4)continue;const X=f.pos.x-g.pos.x,Y=f.pos.y-g.pos.y,q=Math.hypot(X,Y)||1,r=(f.s*f.span+g.s*g.span)*.4;if(q<r){const w=(r-q)*13;ax+=X/q*w;ay+=Y/q*w}}
   f.vx+=ax*dt;f.vy+=ay*dt;f.ox+=f.vx*dt;f.oy+=f.vy*dt;f.sv+=((f.vx*.35-f.vy*.2)*hit*4-f.sw*1.2-f.sv*1.1)*dt;f.sw+=f.sv*dt}else f.ox=f.oy=f.sw=0
  const o=U.dim.value,n=now+i*2.1;return {x:x+f.ox+Math.sin(n*.31)*.03,y:y+f.oy+Math.sin(n*.43+1)*.03,z:0,s:(1.22+f.h[2]*.22)*(1+c*.34)*(wide?1:.86),r:(f.h[3]-.5)*.9*(1-c)+f.sw+Math.sin(n*.27)*.03+t*.05,b:o*.02,g:o*.78+sm(3.4,6,Math.abs(t))*.35,a:sm(FAR,6.4,Math.abs(t)),order:c>.5?5:f.h[1]}}
 // opened, it comes up out of the water; it still gives a little when you touch it
 const open=(f,dt)=>{const p=spot(wide?.42:0,wide?-.02:.42+st.scroll*2/H,NEAR);if(!st.calm){const d=Math.hypot((p.x-M.nx)/1.1,(p.y-M.ny)/1.1),hit=Math.exp(-d*d*2)*M.in;f.vx+=(-f.ox*9-f.vx*2.6+cl(M.vx*asp,-5,5)*1.1*hit)*dt;f.vy+=(-f.oy*9-f.vy*2.6+cl(M.vy,-5,5)*1.1*hit)*dt;f.ox+=f.vx*dt;f.oy+=f.vy*dt}else f.ox=f.oy=0
  return {x:p.x+f.ox*.5,y:p.y+f.oy*.5,z:p.z,s:tall(wide?.9:.5,NEAR),r:Math.sin(now*.35)*.05-f.ox*.14,order:20}}
 const seat=i=>{const n=PI*2/3-i*TURN+K.spin+(st.calm?0:Math.sin(now*.23)*.035),r=K.r*SEATS;return {x:K.x+Math.cos(n)*r,y:K.y+Math.sin(n)*r,z:UP-NEAR+.02+i*.002,s:K.r*.82,r:(st.calm?0:Math.sin(now*.4+i)*.06)+(i-2.5)*.1,order:i*.1,n}}

 function tick(dt){
  if(!st.calm)now+=dt;U.time.value=now;let any=false
  const u0=turn.u;turn.step(dt);const du=turn.u-u0;if(turn.loop&&!turn.move&&Math.abs(turn.u)>turn.n)turn.u%=turn.n;if(du||turn.move)any=true
  // night spreads or drains; its edge sets the water going as it passes
  const crest=sim.uniforms.front.value;let spreading=false;if(S.x!==st.night){spreading=true;any=true;if(st.calm){S.x=st.night;S.vel.x=0}else if(!ease(S,'x',st.night,4.2,dt))S.x=st.night
   const v=Math.min(1,Math.abs(S.vel.x||0)*.8),R=reach();water.material.uniforms.surge.value=v;crest.set(S.at[0]/W,1-S.at[1]/H,R/H,v>.05&&!st.calm?-.016*v:0)}
  if(!spreading){water.material.uniforms.surge.value=0;crest.w=0}
  U.spill.value.set(...S.at,reach())
  for(const [n,g] of[['open',st.view==='skill'],['kit',st.view==='kit']])if(st.calm){any||=C[n]!==+g;C[n]=+g}else if(ease(C,n,+g,5.2,dt))any=true
  U.dim.value=Math.max(C.open,C.kit);U.veil.value=wide?C.open:0
  if(st.calm){cam.rotation.set(0,0,0);M.sx=M.sy=0}else{ease(M,'sx',M.in?M.x:0,5,dt);ease(M,'sy',M.in?M.y:0,5,dt);cam.rotation.set(M.sy*.012,-M.sx*.016,0)}
  M.vx*=Math.exp(-dt*9);M.vy*=Math.exp(-dt*9);cam.updateMatrixWorld()
  {const p=spot(M.x,M.y,UP),q=spot(M.x,M.y,NEAR);M.px=p.x;M.py=p.y;M.nx=q.x;M.ny=q.y}
  acc+=du*GAP()/(HALF*UP*2*asp);water.material.uniforms.run.value+=du*GAP()*1.5/(HALF*UP*2)
  // the ring: small at the bottom right, large in the middle on your kit's page, out of the way behind an open flower
  {const [gx,gy,gr]=dock();for(const [n,g] of[['gx',gx],['gy',gy],['gr',gr]])if(st.calm||fresh)K[n]=g;else if(ease(K,n,g,7,dt))any=true;fresh=false
   const k=C.kit,h=small_(),x=mix(h[0],K.gx,k),y=mix(h[1],K.gy,k),r=mix(h[2],K.gr,k),p=spot(x/W*2-1,1-y/H*2-C.open*1.35,NEAR),s=r/H;K.x=p.x;K.y=p.y;K.r=tall(s,NEAR);bowl.position.set(p.x,p.y,p.z);bowl.scale.setScalar(K.r);bowl.visible=C.open<.98;tone(spreading?dark(x,y,r):st.night)
   if(!K.grip){if(Math.abs(K.v)>.4){K.spin+=K.v*dt;K.v*=Math.exp(-dt*1.9);K.goal=Math.round((K.spin+K.v*.4)/TURN)*TURN;any=true}else{const e={spin:K.spin,vel:{spin:K.v}};if(st.calm){K.spin=K.goal;K.v=0}else if(ease(e,'spin',K.goal,5,dt))any=true;K.spin=e.spin;K.v=e.vel.spin}}}
  // the hand leaves a wake
  if(M.in&&!st.calm){const v=Math.hypot(M.vx*asp,M.vy),x=M.x*.5+.5,y=M.y*.5+.5,n=M.on?Math.min(6,Math.ceil(Math.hypot((x-M.lx)*asp,y-M.ly)/.014)):1;if(v>.15)for(let i=1;i<=n;i++)splat(M.on?mix(M.lx,x,i/n):x,M.on?mix(M.ly,y,i/n):y,.022,-cl(v*.012,0,.05)/Math.sqrt(n));M.lx=x;M.ly=y}M.on=M.in
  if(now>next&&st.view==='library'){next=now+2.1;const f=F[list[front()]];if(f?.at==='home'&&!f.trip){const [x,y]=over(f.pos);splat(x,y,.05,-.055)}else splat(hash(now)*.8+.1,hash(now+3)*.8+.1,.02,-.05)}
  for(const f of F){
   const h=f.at==='open'?open(f,dt):f.at==='kit'?seat(st.kit.indexOf(f.k)):home(f,dt),q={x:h.x,y:h.y,z:h.z,s:h.s,r:h.r||0,b:h.b||0,g:h.g||0,a:h.a??1}
   if(f.want){const w=f.want;f.want=null;if(!h.off&&!f.off)f.trip=new Trip({x:f.pos.x-q.x,y:f.pos.y-q.y,z:f.pos.z-q.z,s:f.s-q.s,r:f.r-q.r,b:f.b-q.b,g:f.g-q.g,a:f.a-q.a},{...f.vel},w.ms,w.lift*tall(1,NEAR));else f.here=0}
   let up=0;if(f.trip){const t=f.trip;t.t+=dt;const s=t.at();for(const n in q)q[n]+=s.left(n);up=s.up;any=true;if(s.s>=1){f.trip=null;if(f.at==='home'){const [x,y]=over(q);splat(x,y,.075,-.16)}}}
   const ox=f.pos.x,oy=f.pos.y,oz=f.pos.z;f.pos.set(q.x,q.y+up,q.z);if(dt){f.vel.x=(f.pos.x-ox)/dt;f.vel.y=(f.pos.y-oy)/dt;f.vel.z=(f.pos.z-oz)/dt}f.s=q.s;f.r=q.r;f.b=q.b;f.g=q.g;f.a=q.a;f.off=h.off&&!f.trip
   if(f.at==='home'&&!f.trip&&!h.off&&!st.calm&&Math.abs(from(f.slot))<6){const v=Math.hypot(f.vel.x+du*GAP()/Math.max(dt,.001),f.vel.y);if(v>.25&&v<30&&hash(now*7+f.k)<.35){const [x,y]=over(f.pos);splat(x,y,.06,-cl(v*.003,0,.008))}}
   // it opens the first time its picture is there, and fades in or out when a search puts it on or off the water
   if(f.in<1&&f.tex&&shown){f.in=st.calm?1:Math.min(1,f.in+dt/(.7+.05*Math.min(8,Math.abs(from(f.slot)))));any=true}
   const here=h.off&&!f.trip||f.gone?0:1;if(f.here!==here){f.here=st.calm||h.off?here:here?Math.min(1,f.here+dt/.45):Math.max(0,f.here-dt/.2);any=true}
   const raise=st.over===f.k&&!f.trip&&st.view!=='skill'?1:0;if(st.calm)f.up.lift=raise;else if(ease(f.up,'lift',raise,14,dt))any=true
   const e=(1-(1-f.in)**3)*(.6+.4*f.here),show=(1-(1-f.in)**3)*f.here*cl(f.a,0,1),z=f.trip?.14:f.at==='open'?.16:.045,loose=f.at==='home'&&!f.trip
   f.m.visible=f.shade.visible=!!f.tex&&show>.004;if(!f.m.visible)continue
   f.m.position.copy(f.pos);f.m.rotation.z=f.r;f.m.scale.setScalar(f.s*(1+f.up.lift*.05)*(.75+.25*e));f.m.renderOrder=loose?h.order:f.at==='open'?60:40+h.order
   const m=f.m.material.uniforms,s=f.shade.material.uniforms;m.blur.value=f.b;m.fog.value=cl(f.g,0,1);m.fade.value=show;m.own.value=s.own.value=wide?+loose:f.at==='kit'?0:1
   f.shade.position.copy(f.m.position);f.shade.position.x+=z*.5*f.s;f.shade.position.y-=z*f.s;f.shade.rotation.z=f.r;f.shade.scale.copy(f.m.scale).multiplyScalar(1.02);f.shade.renderOrder=loose?-20:f.m.renderOrder-.5
   s.blur.value=.018+z*.12+f.b;s.fade.value=show*mix(.34,.72,spreading?dark(...project(f.pos.x,f.pos.y,f.pos.z),f.s*60):st.night)*(1-m.fog.value*.6)
  }
  const k=list[front()]??-1;if((st.over<0||st.view!=='library')&&k!==hot){hot=k;on.hot(k);if(st.view==='library'){clearTimeout(api.s);api.s=setTimeout(()=>sharp(hot),160)}}
  return any||!st.calm
 }
 function draw(dt){if(!st.calm)ripple(dt);water.material.uniforms.t.value=a.texture;gl.info.reset();gl.render(scene,cam)}

 // ---- Water never quite rests, so it keeps drawing, at half pace once nobody has touched it for a while. With motion
 // off it draws only when something changes.
 const wake=()=>{quiet=0;if(!raf&&!dead&&(st.view!=='home'||made.length)){last=0;raf=requestAnimationFrame(loop)}}
 function loop(t){raf=0;if(dead)return;take()
  if(st.view==='home'||!shown){if(made.length||!shown&&st.view!=='home')raf=requestAnimationFrame(loop);return}
  let dt=last?t-last:gap;if(quiet>12&&!st.calm&&dt<30){raf=requestAnimationFrame(loop);return}
  last=t;if(dt<30)gap=mix(gap,dt,.12);if(Math.abs(dt-gap)<gap*.3)dt=gap;dt=Math.min(.05,dt/1000);quiet+=dt
  const any=tick(dt);if(any||dirty||made.length){draw(dt);on.frame()}
  if(api.probe)api.probe.push(t)
  if(any||dirty||made.length)raf=requestAnimationFrame(loop);dirty=false}
 function size(){W=host.clientWidth||1;H=host.clientHeight||1;asp=W/H;wide=asp>1.02;gl.setPixelRatio(ratio);gl.setSize(W,H);cam.aspect=asp;cam.updateProjectionMatrix();cam.updateMatrixWorld();U.res.value.set(W*ratio,H*ratio);U.px.value=ratio;U.wide.value=+wide
  sim.uniforms.asp.value=water.material.uniforms.asp.value=asp;hushed();dirty=true;on.front(W/2+MID()/(HALF*UP*asp)*W/2);wake()}
 // the words' own boxes, measured by the page
 let box={words:[0,0],name:[0,0,0]};const hushed=()=>{U.words.value.set(...box.words,0,0);U.name.value.set(...box.name);edges?U.edges.value.set(...edges):U.edges.value.set(-9,-8,-9,-8)}

 // ---- hands
 const off=[],listen=(n,f,o)=>{el.addEventListener(n,f,o);off.push(()=>el.removeEventListener(n,f,o))};el.style.touchAction='none'
 const pick=(x,y)=>{let best=null,b=1e9;const ringed=inRing(x,y);for(const f of F){if(ringed&&f.at!=='kit'||!f.m.visible||f.trip||f.m.material.uniforms.fade.value<.3||f.at==='open'||st.view==='kit'&&f.at!=='kit')continue;const p=project(f.pos.x,f.pos.y,f.pos.z),e=project(f.pos.x,f.pos.y+f.s*f.span*.44,f.pos.z),r=Math.abs(e[1]-p[1]),d=Math.hypot(p[0]-x,p[1]-y);if(d<r){const z=-f.m.renderOrder*1e3+d;if(z<b){b=z;best=f}}}return best}
 const at=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},rim=()=>{const c=project(K.x,K.y,UP-NEAR),e=project(K.x+K.r,K.y,UP-NEAR);return [c[0],c[1],Math.abs(e[0]-c[0])]}
 const inRing=(x,y)=>{const [a,b,r]=rim();return st.view!=='skill'&&Math.hypot(x-a,y-b)<r*1.06}
 // on a skill's page: is this the open flower itself, and not the water round it?
 const onOpen=(x,y)=>{const f=F[st.cur];if(!f)return false;const p=project(f.pos.x,f.pos.y,f.pos.z),e=project(f.pos.x,f.pos.y+f.s*f.span*.5,f.pos.z);return Math.hypot(p[0]-x,p[1]-y)<Math.abs(e[1]-p[1])}
 const away=(x,y)=>!still_&&(st.view==='kit'?!inRing(x,y):st.view==='skill'&&!onOpen(x,y))
 const point=k=>{if(k!==st.over){st.over=k;if(k>=0&&st.view==='library'&&F[k].at==='home'&&hot!==k){hot=k;on.hot(k);clearTimeout(api.s);api.s=setTimeout(()=>sharp(k),160)}on.over(k)}}
 listen('pointerdown',e=>{if(e.button)return;const [x,y]=at(e);try{el.setPointerCapture(e.pointerId)}catch{};const f=pick(x,y);grip={x,y,f,far:0,touch:e.pointerType!=='mouse',kind:st.view==='kit'||f?.at==='kit'||!f&&inRing(x,y)?'ring':st.view==='library'?'water':'open'};if(grip.kind==='water')turn.grab();else if(grip.kind==='ring'){K.grip=1;K.v=0;const [a,b]=rim();grip.a=Math.atan2(b-y,x-a)}point(-1);wake()})
 listen('pointermove',e=>{const [x,y]=at(e),nx=x/W*2-1,ny=1-y/H*2,dt=Math.max(4,e.timeStamp-(M.t||0))/1000;if(M.in&&dt<.2){M.vx=mix(M.vx,(nx-M.x)/dt,.4);M.vy=mix(M.vy,(ny-M.y)/dt,.4)}M.t=e.timeStamp;M.x=nx;M.y=ny;M.in=e.pointerType==='mouse'||grip?1:0
  if(!grip){if(e.pointerType==='mouse'){const f=pick(x,y);point(f?f.k:-1);el.style.cursor=f||away(x,y)||st.view==='library'&&inRing(x,y)?'pointer':''}wake();return}
  const dx=x-grip.x,dy=y-grip.y;grip.x=x;grip.y=y;grip.far+=Math.hypot(dx,dy)
  if(grip.kind==='water')turn.drag(-dx/(H/(HALF*UP*2)*GAP()))
  else if(grip.kind==='ring'&&grip.far>4){const [a,b]=rim(),n=Math.atan2(b-y,x-a);let d=n-grip.a;d-=TAU*Math.round(d/TAU);grip.a=n;K.spin+=d;K.v=mix(K.v,cl(d/dt,-9,9),.4)}
  wake()})
 const up=e=>{const g=grip;if(!g)return;grip=null;if(e.pointerType!=='mouse')M.in=0;if(g.kind==='water')turn.release();if(g.kind==='ring'){K.grip=0;K.goal=Math.round((K.spin+K.v*.4)/TURN)*TURN}
  if(g.far<7&&e.type==='pointerup'){
   // a flower opens, wherever it floats. In the small ring in the Library a finger cannot tell them apart, so it opens the kit.
   if(g.f&&st.view!=='skill'&&!(g.touch&&g.kind==='ring'&&st.view==='library'))on.open(g.f.k)
   else if(g.kind==='ring'&&st.view==='library')on.kit()
   else if(away(...at(e)))on.leave()}
  wake()}
 listen('pointerup',up);listen('pointercancel',up);listen('pointerleave',()=>{if(!grip){point(-1);M.in=0}wake()})
 listen('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const d=cl((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?18:1),-240,240)
  if(st.view==='library')turn.wheel(d*.0085);else if(st.view==='kit')K.v=cl(K.v-d*.012,-6,6);point(-1);wake()},{passive:false})
 listen('webglcontextlost',e=>{e.preventDefault();on.fail()})

 // ---- what the page can ask for
 const api={
  probe:null,
  // everything is compiled and drawn once out of sight, and a slower machine gets a slightly softer picture instead of dropped frames
  async warm(){size();tone(st.night);while(!F.some(f=>f.tex)){if(dead||!left)throw 0;take();await new Promise(r=>setTimeout(r,16))}
   const f=F.find(f=>f.tex);f.m.visible=f.shade.visible=true;await gl.compileAsync(scene,cam);if(dead)return;splat(.5,.5,.02,0);due=.03;const px=new Uint8Array(4),c=gl.getContext(),full=()=>{due=.02;draw(0);c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,px)};full();const t=performance.now();for(let i=0;i<3;i++)full()
   api.ms=(performance.now()-t)/3;if(api.ms>9){ratio=Math.max(.8,Math.min(ratio,ratio*Math.sqrt(9/api.ms)));size()}
   gl.clear();shown=true;dirty=true;wake()},
  // `top`: a search or a sort starts from its first flower; otherwise the one you were at stays at the front
  order(ks,top){if(ks.length===list.length&&ks.every((k,i)=>list[i]===k))return
   const first=!list.length,cur=hot;list=ks.slice()
   // a different list: those that stay drift to their new places, the rest sink away and the new ones come up
   const deal=()=>{turn.loop=list.length>=LOOP;turn.set(list.length);const j=list.indexOf(cur);turn.jump(top?0:!first&&j>=0?j:turn.loop?0:Math.min(3,list.length-1));for(const f of F){f.gone=false;const i=list.indexOf(f.k);if(i===f.slot&&first)continue;const was=f.slot;f.slot=i;if(f.at!=='home')continue;f.trip=null;if(!first&&!st.calm&&was>=0&&i>=0&&!f.off&&Math.abs(from(i))<=FAR)f.want={ms:900,lift:0};else f.here=st.view==='library'&&!first?0:1}hot=-2;wake()}
   clearTimeout(api.t);if(first||st.calm||st.view!=='library')deal();else{for(const f of F)if(f.at==='home')f.gone=!list.includes(f.k);api.t=setTimeout(deal,190)}wake()},
  kit(ks,now_){if(ks.length===st.kit.length&&ks.every((k,i)=>st.kit[i]===k))return
   const before=new Map(F.filter(f=>f.at==='kit').map(f=>[f,st.kit.indexOf(f.k)]));st.kit=ks.slice();settle(now_)
   // when one is taken out the others move up to close the gap
   if(!now_&&!st.calm)for(const [f,i] of before)if(f.at==='kit'&&!f.trip&&st.kit.indexOf(f.k)!==i)f.want={ms:700,lift:0};wake()},
  show(view,j,now_){const was=st.view,first=now_||was==='home';st.view=view;st.scroll=0;point(-1);el.style.cursor='';if(view==='skill'){st.cur=j;const i=list.indexOf(j);if(i>=0)first?turn.jump(i):turn.to(Math.round(round(i)));sharp(j);clearTimeout(api.s);api.s=setTimeout(()=>{const n=list.length;sharp(list[(i+1)%n]);sharp(list[(i+n-1)%n])},700)}
   if(view==='kit'&&!small)st.kit.forEach(sharp);settle(first);if(first){fresh=true;C.open=+(view==='skill');C.kit=+(view==='kit');C.vel={};S.x=st.night;S.vel={}}dirty=true;wake()},
  go(k){const i=list.indexOf(k);if(i>=0){turn.to(Math.round(round(i)));point(-1);wake()}},
  step(v){turn.to(Math.round(turn.goal??turn.u)+v);point(-1);wake()},
  end(v){turn.to(Math.round(round(v<0?0:turn.end())));wake()},
  // a name being pointed at lifts its flower
  lift(k){if(st.over!==k){st.over=k;wake()}},
  // `at`: the middle of the switch, where night comes from and goes back to
  night(n,at){st.night=n?1:0;if(at)S.at=at;if(!shown||!at){S.x=st.night;S.vel={}}dirty=true;wake()},
  // how far night reaches while it is on the move, otherwise nothing
  spread:()=>S.x===st.night?null:reach(),
  calm(c){st.calm=c;dirty=true;wake()},
  scroll(y){if(!wide&&st.view==='skill'&&st.scroll!==y){st.scroll=y;dirty=true;wake()}},
  // on a page with words of its own the ring floats to one side: across, up, how large
  aside(a){asideAt=a??[0,0,1];still_=!!a;dirty=true;wake()},
  edges(e){edges=e;hushed();dirty=true;wake()},
  words(w,n){box={words:w,name:n};hushed();dirty=true;wake()},
  size,wake,
  // would a tap here leave the page?
  away:(x,y)=>away(...at({clientX:x,clientY:y})),
  where(k){const f=F[k],p=project(f.pos.x,f.pos.y,f.pos.z),t=project(f.pos.x,f.pos.y+f.s*f.span*.5,f.pos.z);return {base:p,top:t}},
  // a name sits just outside the ring, on the side its flower is on
  seat(i){const q=seat(i),[x,y,r]=rim(),c=Math.cos(q.n),s=-Math.sin(q.n);return {at:project(q.x,q.y,q.z),out:[x,y],at0:[x,y],far:r*1.03+20,dir:[c,s]}},
  state:()=>({u:turn.u,v:turn.v,goal:turn.goal,view:st.view,hot,ready:F.filter(f=>f.tex).length,ratio,ms:api.ms,asleep:!raf,calls:gl.info.render.calls}),
  // for the review scripts: run frames by hand
  run(n,dt=1/60){cancelAnimationFrame(raf);raf=1;while(made.length)take(1);for(let i=0;i<n;i++)tick(dt);draw(dt);on.frame()},
  destroy(){dead=true;cancelAnimationFrame(raf);clearTimeout(api.t);clearTimeout(api.s);off.forEach(f=>f());made.forEach(q=>q[1].close());scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});F.forEach(f=>{f.tex?.dispose();f.big?.dispose()});[a,b,sim,scene.environment].forEach(x=>x.dispose());gl.dispose();gl.forceContextLoss();el.remove()},
 }
 // the first ones you see come first
 ids.forEach((id,k)=>fetchTo(k,`/objects/pond/${id}.webp`))
 return api
}
