// Porcelain's spiral, in 3D: one long ramp with every piece on it, the small table that holds your kit, and the plinth a
// piece comes forward to on its own page. One scene for all three, so going from page to page is the camera moving and a
// piece being carried, never a cut.
// Frames are drawn only while something moves. Behind an open piece the ramp is drawn once, blurred, and reused.
import * as T from 'three'
import {FORMS} from '../../forms.generated.js'
import {build} from './mesh.js'
import {Turn,Trip,ease} from './motion.js'

const PI=Math.PI,TAU=PI*2,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,wrap=a=>a-TAU*Math.round(a/TAU)
// the ramp: pieces per turn, drop between neighbours, radius they stand on, how steep it is there
const D=TAU/11,DROP=.196,R=2.55,STEEP=DROP/(D*R),INNER=1.93,OUTER=3.2
const TRAY=.92,SPOT=[0,-1.1,6.4],PLATE=1.2,CELL=72*48
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`
const OUT='#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'

export function createSpiral(host,{ids,shade,on}){
 const small=Math.min(innerWidth,innerHeight)<620,FINE=small?.55:(navigator.hardwareConcurrency||8)<=4?.72:1,SHADOW=small?1536:3072
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 gl.toneMapping=T.AgXToneMapping;gl.toneMappingExposure=1.3;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false;gl.autoClear=false
 const el=gl.domElement;host.append(el)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,1,70)
 {// the studio: one big soft light high on the left, a thin one behind, a little fill from the right
  const e=new T.Scene();e.background=new T.Color(.30,.305,.315)
  const lamp=(x,y,z,w,h,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i*1.01),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
  lamp(-7,9,5,8,9,7.5);lamp(4,6,-8,5,7,3.2);lamp(9,2,3,2,9,1.5);lamp(0,12,0,9,9,2.2)
  const f=new T.Mesh(new T.CircleGeometry(20,32),new T.MeshBasicMaterial({color:new T.Color(.42,.425,.435)}));f.rotation.x=-PI/2;f.position.y=-6;e.add(f)
  const g=new T.PMREMGenerator(gl);scene.environment=g.fromScene(e,.05).texture;g.dispose()}
 const key=new T.DirectionalLight(0xffffff,3.9);key.position.set(-10,14,8);key.target.position.set(0,0,1.5);key.castShadow=true;key.shadow.mapSize.set(SHADOW,SHADOW);key.shadow.radius=small?2.5:4.5;key.shadow.bias=-.0004;key.shadow.normalBias=.035
 {const c=key.shadow.camera;c.left=c.bottom=-7.6;c.right=c.top=7.6;c.near=4;c.far=36}
 scene.add(key,key.target);key.layers.enableAll()

 // ---- materials
 const clay=new T.MeshStandardMaterial({color:new T.Color(.79,.795,.805),roughness:.52})
 clay.onBeforeCompile=s=>{
  s.vertexShader='attribute float ao;varying float vAo;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;vO=position;')
  s.fragmentShader='varying float vAo;varying vec3 vO;\n'+NOISE+s.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat sp=n3(vO*96.)*.6+n3(vO*190.)*.4;diffuseColor.rgb*=mix(1.,.5,smoothstep(.735,.80,sp)*.55);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=.12*(n3(vO*60.)-.5);')
   .replace('#include <aomap_fragment>','float A=mix(.12,1.,vAo);reflectedLight.indirectDiffuse*=A;reflectedLight.indirectSpecular*=A*A;reflectedLight.directDiffuse*=mix(.55,1.,vAo);reflectedLight.directSpecular*=A;')}
 // the same clay, for a piece going in or out of focus: its sharp self fades over its blurred one
 const faded=[0,1].map(()=>{const m=clay.clone();m.onBeforeCompile=clay.onBeforeCompile;m.transparent=true;return m})
 const glaze=new T.MeshPhysicalMaterial({color:0xe9eaec,roughness:.34,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.85})
 const fadedGlaze=glaze.clone();fadedGlaze.transparent=true
 const none=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 // What the glaze shows: the piece standing on it, turned over. Each point finds where you would see it on the surface,
 // and is left out if that place is off the plate or behind something.
 const mirror=colour=>new T.ShaderMaterial({transparent:true,side:T.DoubleSide,colorWrite:colour,depthFunc:T.LessEqualDepth,
  uniforms:{o:{value:new T.Vector3()},n:{value:new T.Vector3()},hub:{value:new T.Vector4()},L:{value:key.position.clone().normalize()},g:{value:1},near:{value:cam.near},far:{value:cam.far}},
  vertexShader:`attribute float ao;uniform vec3 o,n;varying vec3 vN,vP;varying float vA,vH;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vA=ao;vH=dot(w.xyz-o,n);w.xyz-=2.*vH*n;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 o,n,L;uniform vec4 hub;uniform float g,near,far;varying vec3 vN,vP;varying float vA,vH;void main(){
   vec3 e=vP-cameraPosition;float d=dot(e,n),t=dot(o-cameraPosition,n)/d;if(t>1.||vH<0.)discard;vec3 h=cameraPosition+e*t;float r=length(h.xz-hub.xy);if(r<hub.z||r>hub.w)discard;
   float len=length(e),z=-(viewMatrix*vec4(h,1.)).z-.02+.015*clamp(len*(1.-t)/1.6,0.,1.);gl_FragDepth=(far*(z-near))/(z*(far-near));
   float c=abs(d)/len,l=max(0.,dot(normalize(vN),L)),a=mix(.16,.62,pow(1.-c,2.4))*(1.-smoothstep(0.,1.05,vH))*smoothstep(0.,.1,min(r-hub.z,hub.w-r));
   gl_FragColor=vec4(vec3(.74)*(l*.62+.34+.12*vN.y)*mix(.3,1.,vA)*g,a);\n${OUT}}`})
 const under=mirror(false),over=mirror(true);over.depthWrite=false;under.uniforms=over.uniforms
 // soft contact shadows and the ring that marks an empty place, all in one draw each
 const spots=(tex,geo,colour)=>{
  const mk=()=>{const g=geo.clone(),a=new T.InstancedBufferAttribute(new Float32Array(120),1);g.setAttribute('show',a);
   const m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{t:{value:tex},c:{value:new T.Color(colour)}},vertexShader:'attribute float show;varying float s;varying vec2 v;void main(){s=show;v=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:tex?'uniform sampler2D t;varying float s;varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,texture2D(t,v).a*s);}':'uniform vec3 c;varying float s;void main(){gl_FragColor=vec4(c,s);}'}),120)
   m.frustumCulled=false;m.count=0;m.add_=(mat,s)=>{if(s<.004)return;m.setMatrixAt(m.count,mat);a.array[m.count++]=s};m.done=()=>{m.instanceMatrix.needsUpdate=a.needsUpdate=true};scene.add(m);return m}
  const far=mk(),near=mk();near.layers.set(1);return {far,near}}
 const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=12;i++){const t=i/12;r.addColorStop(t,`rgba(0,0,0,${(.95*(1-t*t)**2.4).toFixed(3)})`)}g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})()
 const flat=new T.PlaneGeometry(1,1).rotateX(-PI/2),soft=spots(blob,flat),rings=spots(null,new T.RingGeometry(.945,1,72).rotateX(-PI/2),0x888b90)
 soft.far.renderOrder=soft.near.renderOrder=2;rings.far.renderOrder=rings.near.renderOrder=1

 // ---- what stands there
 const solid=(g,at=scene)=>{const m=new T.Mesh(g,glaze);m.castShadow=m.receiveShadow=true;at.add(m);return m}
 const turned=(pts,seg=72)=>new T.LatheGeometry(new T.SplineCurve(pts.map(([x,y])=>new T.Vector2(x,y))).getPoints(pts.length*9).map(p=>new T.Vector2(Math.max(.001,p.x),p.y)),seg)
 const disc=(r1,h,seg=160)=>{const e=Math.min(.09,h*.45),lip=.03,p=[[.001,0],[r1-.21,0],[r1-e-.075,lip*.2],[r1-e-.04,lip*.75]],arc=(y,s)=>{for(let i=0;i<=9;i++){const a=i/9*PI/2;p.push(s?[r1-e+Math.sin(a)*e,y-e+Math.cos(a)*e]:[r1-e+Math.cos(a)*e,y+e-Math.sin(a)*e])}};arc(lip,1);arc(-h,0);p.push([.001,-h]);return new T.LatheGeometry(p.reverse().map(([x,y])=>new T.Vector2(x,y)),seg)}
 const ramp=new T.Group();scene.add(ramp)
 {const top=-1.55,bottom=ids.length+.6,mid=(1.72+3.39)/2,lipIn=[1.8,0],lipOut=[3.32,0],pr=[]
  // the section: flat glaze between two rounded lips, thin underneath
  const round=(cx,cy,r,a0,a1,n)=>{for(let i=0;i<=n;i++){const a=mix(a0,a1,i/n);pr.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}}
  pr.push([2.5,-.115]);round(1.79,-.045,.07,-PI/2,-PI*1.5+.35,9);pr.push([1.89,.008],[1.95,0],[2.2,0],[2.55,0],[2.9,0],[3.17,0],[3.23,.008]);round(3.33,-.045,.07,PI/2+.35,-PI/2,9);pr.push([2.5,-.115])
  const V=[],I=[],n=pr.length,rows=[];for(let i=0;i<=24;i++)rows.push(top+.55*(1-Math.cos(i/24*PI/2)));const N=small?620:1000;for(let i=1;i<N;i++)rows.push(mix(top+.55,bottom-.55,i/N));for(let i=0;i<=24;i++)rows.push(bottom-.55*(1-Math.sin(i/24*PI/2)))
  // both ends of the ramp are rounded off, like a tongue
  rows.forEach((t,i)=>{const near=Math.min(t-top,bottom-t)/.55,w=near>=1?1:Math.sqrt(Math.max(0,1-(1-near)**2)),a=t*D,s=Math.sin(a),c=Math.cos(a)
   pr.forEach(([r,h],j)=>{const q=mid+(r-mid)*Math.max(.0004,w);V.push(q*s,h*mix(.35,1,w)-t*DROP,q*c);if(i&&j){const b=i*n+j,d=b-n;I.push(d-1,d,b-1,d,b,b-1)}})})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();solid(g,ramp)
  const L=-bottom*DROP-9;solid(turned([[.17,L],[.17,L/2],[.17,-1],[.17,.5],[.17,.9],[.2,1.1],[.33,1.2],[.33,1.28],[.12,1.4],[.19,1.58],[.12,1.74],[.001,1.8]]),ramp)
  // slim arms from the column to the inside edge
  const k=Math.floor((bottom+1)/(11/3)),arm=new T.InstancedMesh(new T.CylinderGeometry(.075,.04,1.72,18,1).translate(0,.9,0).rotateX(PI/2),glaze,k),m=new T.Matrix4();arm.castShadow=arm.receiveShadow=true;arm.frustumCulled=false
  for(let i=0;i<k;i++){const t=i*11/3-.5;m.makeRotationY(t*D).setPosition(0,-t*DROP-.075,0);arm.setMatrixAt(i,m)}ramp.add(arm)}
 const tray=new T.Group(),plinth=new T.Group();tray.sharp=0;plinth.down=1;plinth.vel={};scene.add(tray,plinth)
 solid(disc(1.3,.1),tray);solid(turned([[.62,-.1],[.4,-.16],[.13,-.34],[.1,-.8],[.12,-3],[.12,-9]]),tray)
 solid(disc(.92,.1),plinth);solid(turned([[.5,-.1],[.3,-.16],[.1,-.34],[.09,-.8],[.1,-3],[.1,-9]]),plinth)
 plinth.position.set(...SPOT);plinth.scale.setScalar(PLATE)

 // ---- the pieces
 const pieces=ids.map((id,k)=>{const g=new T.Group(),rock=new T.Group(),[fx,fz,reach,foot]=FORMS[id].foot;g.add(rock);g.visible=false;scene.add(g)
  return {k,g,rock,pos:new T.Vector3,was:new T.Vector3,vel:{x:0,y:0,z:0,yaw:0,s:0},yaw:0,s:1,tx:0,tz:0,vx:0,vz:0,lift:0,trip:null,tilt:0,sharp:0,at:'',slot:-1,born:null,in:0,ring:0,turn:0,spin:0,fx:fx*.8,fz:fz*.8,wide:reach*3.1,snug:cl(foot*2.6,.62,1.5),pivot:cl(foot,.1,.42)}})
 const attach=(p,name,g)=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(g.P,3));G.setAttribute('normal',new T.BufferAttribute(g.N,3));G.setAttribute('ao',new T.BufferAttribute(g.A,1));G.setIndex(new T.BufferAttribute(g.I,1));G.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.05)
  const m=new T.Mesh(G,clay);m.position.y=-.012;m.receiveShadow=true;p.rock.add(m);p[name]=m
  if(name==='low'){m.castShadow=true;m.material=none;p.refl=[under,over].map((mat,i)=>{const r=new T.Mesh(G,mat);r.position.y=-.012;r.renderOrder=3+i;r.visible=false;r.onBeforeRender=()=>{const u=mat.uniforms;u.o.value.copy(p.base);u.n.value.copy(p.up);u.hub.value.copy(p.hub);mat.uniformsNeedUpdate=true};p.rock.add(r);return r});p.base=new T.Vector3();p.up=new T.Vector3(0,1,0);p.hub=new T.Vector4()}
  if(name==='close'){m.visible=false}}
 // meshes are worked out away from the page, nearest to the front first, and handed over one per frame
 let worker=null,busy=0;const asked=new Set(),want=[],made=[]
 try{worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});worker.onmessage=e=>{busy--;made.push(e.data);feed();wake()};worker.onerror=()=>{worker?.terminate();worker=null;busy=0;asked.clear();want.length=0;pieces.forEach(p=>p.body||ask(p.k,'body'))}}catch{worker=null}
 const ask=(k,what)=>{const t=k+what;if(asked.has(t))return;asked.add(t);want.push({k,what});feed()}
 const feed=()=>{if(busy>1||!want.length)return
  want.sort((a,b)=>rank(a)-rank(b));const {k,what}=want.shift(),id=ids[k],ao=shade.slice(k*CELL,k*CELL+CELL),sign=FORMS[id].foot[4],[a,b]=FORMS[id].grid,at=n=>Math.sqrt(n/(a*b)),sizes=what==='body'?[FINE,Math.min(FINE,at(small?1400:2600))]:[cl(at(small?36000:110000),1,2.2)],job={id,key:{k,what},sizes,ao,sign};busy++
  if(worker)worker.postMessage(job);else setTimeout(()=>{busy--;made.push({key:job.key,made:sizes.map(n=>build(FORMS[id].f,FORMS[id],n,ao,sign))});feed();wake()},0)}
 const rank=({k,what})=>(k===st.cur&&st.view==='skill'?-9:0)+(st.kit.includes(k)?2:Math.abs((pieces[k].slot<0?60:pieces[k].slot)-turn.u))+(what==='close'?(st.view==='skill'?-1:30):0)
 const take=()=>{const x=made.shift();if(!x)return;const p=pieces[x.key.k]
  if(x.key.what==='body'){attach(p,'body',x.made[0]);attach(p,'low',x.made[1]);ready++}
  else{attach(p,'close',x.made[0]);close.push(p);while(close.length>9){const o=close.find(q=>q.k!==st.cur&&q!==p&&!(st.view==='kit'&&q.at==='kit'));if(!o)break;close.splice(close.indexOf(o),1);o.rock.remove(o.close);o.close.geometry.dispose();o.close=null;asked.delete(o.k+'close')}}}
 const close=[];let ready=0

 // ---- the state the page hands over
 const st={view:'home',cur:0,hot:-1,over:-1,kit:[],night:0,calm:false,scroll:0},turn=new Turn(1)
 let list=[],opened=false,hot=-1
 let dishA=PI/6,dishV=0,dishMove=null
 let W=1,H=1,tp={x:0,y:0,z:0,s:1}
 const wide=()=>W>H*1.02
 const home=p=>{const i=p.slot;if(i<0)return null;const a=(i-turn.u)*D;return {x:Math.sin(a)*R,y:-(i-turn.u)*DROP,z:Math.cos(a)*R,yaw:a,s:1,tilt:STEEP}}
 const seat=i=>{const a=i*TAU/6+dishA;return {x:tp.x+Math.sin(a)*TRAY*tp.s,y:tp.y,z:tp.z+Math.cos(a)*TRAY*tp.s,yaw:a,s:.56*tp.s,tilt:0}}
 const place=p=>p.at==='open'?{x:SPOT[0],y:SPOT[1],z:SPOT[2],yaw:p.turn,s:1.5,tilt:0}:p.at==='kit'?seat(st.kit.indexOf(p.k)):home(p)
 const belongs=p=>st.view==='skill'&&st.cur===p.k?'open':st.kit.includes(p.k)?'kit':'ramp'
 // send every piece to where it belongs now; the ones that change place are carried there
 function settle(now=false){for(const p of pieces){const to=belongs(p);if(to===p.at)continue
  const was=p.at;p.at=to;if(to==='open'){p.turn=0;p.spin=0;ask(p.k,'close')}
  const q=place(p);if(now||st.calm||!was||!q||p.in<1){p.trip=null;if(!q)p.gone=true;continue}
  const big=to==='open'||was==='open'
  p.trip=new Trip({x:p.pos.x-q.x,y:p.pos.y-q.y,z:p.pos.z-q.z,yaw:wrap(p.yaw-q.yaw),s:p.s-q.s,tilt:p.tilt-q.tilt},{x:p.vel.x,y:p.vel.y,z:p.vel.z,yaw:0,s:0},big?1050:980,big?.42:1.15)}wake()}

 // ---- the camera: a point, how far away, and where on the screen that point sits
 const C={x:0,y:0,z:0,pitch:0,d:20,fov:27,ax:0,ay:0,blur:0,vel:{}},M={x:0,y:0,sx:0,sy:0,vel:{}}
 const far=(w,h,fov)=>Math.max(h/2/Math.tan(fov*PI/360),w/2/(Math.tan(fov*PI/360)*W/H))
 // the kit's table can stand to one side and further back, for a page with words of its own: across, up, how large
 let asideAt=[0,0,1],still_=false
 function aim(){const w=wide()
  if(st.view==='skill')return {x:SPOT[0],y:SPOT[1]+.7,z:SPOT[2],pitch:-.1,d:w?Math.max(7.4,far(5.9,0,26)):far(2.15,4.7,26),fov:26,ax:w?-.4:0,ay:w?.05:.44,blur:1}
  if(st.view==='kit')return {x:tp.x,y:tp.y+.22*tp.s,z:tp.z,pitch:-.34,d:(w?1/asideAt[2]:1)*far(w?4.9*tp.s:3.05*tp.s,w?(H<480?3.2:2.95)*tp.s:3.9*tp.s,28),fov:28,ax:w?asideAt[0]+(H<480?-.24:0):0,ay:w?asideAt[1]+(H<480?.16:.1):.3+asideAt[1],blur:1}
  // on a short, wide window the words at the left need the same room, so the ramp moves over a little more
  return w?{x:0,y:-.45,z:0,pitch:-.2,d:far(12.6,7.5,27),fov:27,ax:cl(.12+(1.5-W/H)*.12,.08,.17),ay:0,blur:0}:{x:0,y:-.75,z:0,pitch:-.2,d:far(7.3,8.6,27),fov:27,ax:0,ay:.02,blur:0}}
 const F=new T.Vector3(),X=new T.Vector3(),U=new T.Vector3()
 function look(){const pull=st.view==='library'&&!st.calm?1:0,yaw=M.sx*.045*pull,pitch=C.pitch-M.sy*.02*pull,h=Math.tan(C.fov*PI/360)*C.d,w=h*W/H
  F.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));X.set(-F.z,0,F.x).normalize();U.crossVectors(X,F)
  cam.position.set(C.x,C.y,C.z).addScaledVector(F,-C.d).addScaledVector(X,-C.ax*w).addScaledVector(U,-(C.ay+2*st.scroll/H)*h);cam.fov=C.fov;cam.aspect=W/H;cam.up.set(0,1,0);cam.lookAt(U.copy(cam.position).add(F));cam.updateProjectionMatrix();cam.updateMatrixWorld()}

 // ---- drawing
 const tex=o=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,...o}),A=tex({samples:0}),B1=tex({depthBuffer:false}),B2=tex({depthBuffer:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.Camera();quad.frustumCulled=false;qs.add(quad)
 const full='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const blur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2}},depthTest:false,depthWrite:false,vertexShader:full,fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-8;i<=8;i++){float x=float(i)/8.,g=exp(-x*x*3.2);s+=texture2D(t,v+d*x)*g;w+=g;}gl_FragColor=s/w;}'})
 const lay=new T.ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:full,fragmentShader:`uniform sampler2D t;uniform float k;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(c.rgb/max(c.a,1e-4),c.a);\n${OUT}gl_FragColor*=vec4(vec3(gl_FragColor.a),1.)*k;}`})
 // thins the picture out under the words above and below it on a phone
 const thin=new T.ShaderMaterial({uniforms:{e:{value:new T.Vector4()}},transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.SrcAlphaFactor,vertexShader:full,fragmentShader:'uniform vec4 e;varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,smoothstep(e.x,e.y,1.-v.y)*smoothstep(e.z,e.w,v.y));}'})
 const pass=(m,to)=>{quad.material=m;gl.setRenderTarget(to);gl.render(qs,qc)}
 let backdrop=false,edges=null
 // what stands in front of the blur: the plinth or the kit's table, and what is on it
 const table=()=>st.view==='kit'||st.view!=='skill'&&lastOpen==='kit',wants=p=>table()?p.at==='kit':p.k===st.cur&&(p.at==='open'||st.view!=='skill')
 const front=()=>[...tray.sharp>0?[tray]:[],...plinth.visible?[plinth]:[],...pieces.filter(p=>p.sharp>0).map(p=>p.g)]
 let lastOpen='skill'
 function draw(moved){
  const b=C.blur,near=b>.004?front():[],mid=pieces.filter(p=>p.body&&p.sharp>0&&p.sharp<1),half=tray.sharp>0&&tray.sharp<1,still=b>.985&&!moved.back&&backdrop
  gl.info.reset()
  if(b<=.004){backdrop=false;gl.shadowMap.needsUpdate=moved.any;gl.setRenderTarget(null);gl.clear();cam.layers.set(0);cam.layers.enable(1);gl.render(scene,cam)}
  else{
   near.forEach(o=>o.traverse(x=>x.layers.set(1)));mid.forEach(p=>p.g.traverse(x=>x.layers.enable(0)));if(half)tray.traverse(x=>x.layers.enable(0))
   if(!still){
    gl.shadowMap.needsUpdate=true
    // while it goes out of focus the sharp picture stays underneath, so there is no moment where it switches
    const k=cl(b/.3,0,1)
    if(k<1){cam.layers.set(0);cam.layers.enable(1);gl.setRenderTarget(null);gl.clear();gl.render(scene,cam)}
    cam.layers.set(0);gl.setRenderTarget(A);gl.clear();gl.render(scene,cam)
    const r=b*A.height*.021;let src=A.texture;for(const [x,y,to] of[[r,0,B1],[0,r,B2],[r*.6,r*.6,B1],[r*.6,-r*.6,B2]]){blur.uniforms.t.value=src;blur.uniforms.d.value.set(x/A.width,y/A.height);pass(blur,to);src=to.texture}
    lay.uniforms.k.value=k;if(k===1){gl.setRenderTarget(null);gl.clear()}
    lay.uniforms.t.value=B2.texture;pass(lay,null);if(k===1)gl.clearDepth();backdrop=k===1&&b>.985
   }else{gl.setRenderTarget(null);gl.clear();lay.uniforms.k.value=1;lay.uniforms.t.value=B2.texture;pass(lay,null);gl.shadowMap.needsUpdate=true}
   mid.forEach((p,i)=>{const m=faded[Math.min(1,i)];m.opacity=p.sharp;p.body.material=m;if(p.close)p.close.material=m});if(half){fadedGlaze.opacity=tray.sharp;tray.children.forEach(m=>m.material=fadedGlaze)}
   cam.layers.set(1);gl.setRenderTarget(null);gl.render(scene,cam);mid.forEach(p=>{p.body.material=clay;if(p.close)p.close.material=clay});if(half)tray.children.forEach(m=>m.material=glaze);near.forEach(o=>o.traverse(x=>x.layers.set(0)))
  }
  const e=edges;if(e){const y=st.scroll;thin.uniforms.e.value.set(e[0]/H,e[1]/H,(e[2]+y)/H,(e[3]+y)/H);pass(thin,null)}
 }

 // ---- light and dark
 const day=new T.Color(0xe9eaec),dark=new T.Color(0x232427);let night=0
 const tone=()=>{const n=night;key.intensity=mix(3.9,2.3,n);scene.environmentIntensity=mix(.56,.2,n);glaze.color.lerpColors(day,dark,n);fadedGlaze.color.copy(glaze.color);over.uniforms.g.value=mix(.92,.6,n)}

 // ---- every frame
 const m4=new T.Matrix4(),eu=new T.Euler(0,0,0,'YXZ'),qt=new T.Quaternion(),v3=new T.Vector3(),sc=new T.Vector3(),wv=new T.Vector3()
 function tick(dt){
  let any=false,back=false;const calm=st.calm
  if(made.length){take();any=back=true}
  const u0=turn.u;if(calm&&turn.goal!=null)turn.jump(turn.goal);turn.step(dt);if(turn.u!==u0||turn.move)any=back=true
  ramp.rotation.y=-turn.u*D;ramp.position.y=turn.u*DROP
  // the kit's own table turns under the hand and comes to rest with a place at the front
  if(dishMove){const m=dishMove;if(m.hand){const x=m.at-dishA;dishV+=(x*1500-dishV*78)*dt;}else{const rest=PI/6+Math.round((dishA+dishV*.32-PI/6)/(TAU/6))*(TAU/6);m.to??=rest;dishV+=((m.to-dishA)*30-dishV*9)*dt;if(calm||Math.abs(m.to-dishA)<.0008&&Math.abs(dishV)<.002){dishA=m.to;dishV=0;dishMove=null}}dishA+=dishV*dt;any=back=true}
  tray.rotation.y=dishA;tray.position.set(tp.x,tp.y,tp.z);tray.scale.setScalar(tp.s)
  if(Math.abs(st.night-night)>.002){night=calm?st.night:mix(night,st.night,1-Math.exp(-dt*7));if(Math.abs(st.night-night)<=.002)night=st.night;tone();any=back=true}
  soft.far.count=soft.near.count=rings.far.count=rings.near.count=0
  const split=C.blur>.004,focus=(o,w)=>{if(o.sharp===w)return;o.sharp=calm||C.blur<.5?w:cl(o.sharp+(w?dt:-dt)/.3,0,1);any=back=true}
  focus(tray,split&&table()?1:0)
  // the plinth comes up from below when a piece is opened, and goes back down
  {const w=st.view==='skill'?0:1;if(calm||fresh)plinth.down===w||(plinth.down=w,any=back=true);else if(ease(plinth,'down',w,w?5:8.5,dt))any=back=true;fresh=false}
  plinth.visible=plinth.down<.999;plinth.position.y=SPOT[1]-plinth.down*3.4
  const along=turn.a*D*R*.04,out=turn.v*turn.v*D*D*R*.05
  
  for(const p of pieces){
   const q=place(p);if(!q){// not in this list: it lifts off and is gone until it is wanted again
    if(p.in>0){p.in=calm?0:Math.max(0,p.in-dt/.26);any=back=true;p.g.visible=!!p.body&&p.in>0;p.g.scale.setScalar(p.s*(.5+.5*p.in));p.g.position.y=p.pos.y+(1-p.in)*.5;p.born=null;if(p.refl)p.refl.forEach(r=>r.visible=false)}else p.g.visible=false;continue}
   if(!p.body)ask(p.k,'body')
   // set down one after another, from the front of the ramp outwards
   if(p.in<1&&p.body&&shown){p.born??=calm?0:Math.min(.7,.03*Math.abs(q.y/DROP));if(p.born>0){p.born-=dt;any=true}else{p.in=calm?1:Math.min(1,p.in+dt/.5);if(p.in===1&&!calm){p.vx+=(hash(p.k)-.5)*.9;p.vz+=(hash(p.k+7)-.5)*.9}}any=back=true}
   let up=0;if(p.trip){const t=p.trip;t.t+=dt;const a=t.at();q.x+=a.left('x');q.y+=a.left('y')+a.up;q.z+=a.left('z');q.yaw+=a.left('yaw');q.s+=a.left('s');q.tilt+=a.left('tilt');up=a.up
    if(a.s>=1){p.trip=null;const dx=t.off.x,dz=t.off.z,l=Math.hypot(dx,dz)||1;p.vx-=dx/l*.8;p.vz-=dz/l*.8;if(p.at==='kit')st.kit.forEach((k,i)=>{const o=pieces[k];if(o!==p&&!o.trip){o.vx+=(hash(i+3)-.5)*.5;o.vz+=(hash(i+9)-.5)*.5}})}
    any=back=true}
   const lx=p.pos.x,ly=p.pos.y,lz=p.pos.z;p.pos.set(q.x,q.y,q.z);if(dt){p.vel.x=(q.x-lx)/dt;p.vel.y=(q.y-ly)/dt;p.vel.z=(q.z-lz)/dt}p.yaw=q.yaw;p.s=q.s;p.tilt=q.tilt
   focus(p,split&&wants(p)?1:0)
   // only what can be seen is drawn; the ramp runs on above and below the picture
   const inView=p.at!=='ramp'||p.trip||Math.abs(q.y+.4)<reach
   p.g.visible=inView&&!!p.body&&p.in>0;if(!p.g.visible){p.tx=p.tz=p.vx=p.vz=0;continue}
   // it stands on its base: the base is carried along, the top would rather stay, so it leans, swings back and settles
   let ax=0,az=0;const s=Math.sin(q.yaw),c=Math.cos(q.yaw);if(p.at==='ramp'&&!p.trip){ax=along*c+out*s;az=-along*s+out*c}else if(p.at==='kit'){const o=dishV*dishV*.07;ax=o*s;az=o*c}
   if(!calm){const L=2.6,n=Math.hypot(ax,az)||1,lim=L*Math.tanh(n/L)/n;ax*=lim;az*=lim
    for(let left=dt;left>0;left-=.004){const h=Math.min(left,.004);p.vx+=(ax*14-p.tx*170-p.vx*4.2)*h;p.vz+=(az*14-p.tz*170-p.vz*4.2)*h;p.tx+=p.vx*h;p.tz+=p.vz*h}
    p.tx=cl(p.tx,-.22,.22);p.tz=cl(p.tz,-.22,.22);if(Math.abs(p.tx)+Math.abs(p.tz)+(Math.abs(p.vx)+Math.abs(p.vz))*.08>.0009)any=back=true;else p.tx=p.tz=p.vx=p.vz=0}else p.tx=p.tz=0
   const raise=st.over===p.k&&!p.trip&&st.view!=='skill'?.08:0;if(calm)p.lift=raise;else if(ease(p.up_||={lift:0,vel:{}},'lift',raise,17,dt)){any=back=true;p.lift=p.up_.lift}else p.lift=raise
   const e=1-(1-p.in)**3,drop=(1-e)*.75,air=up+drop+p.lift*1.6,size=q.s*(.8+.2*e)
   p.g.position.set(q.x,q.y+drop+.004,q.z);p.g.rotation.set(0,q.yaw,-q.tilt,'YXZ');p.g.scale.setScalar(size)
   const til=Math.hypot(p.tx,p.tz);if(til>1e-5){p.rock.rotation.set(p.tx*s+p.tz*c,0,-(p.tx*c-p.tz*s));p.rock.position.y=Math.sin(til)*p.pivot+p.lift}else{p.rock.rotation.set(0,0,0);p.rock.position.y=p.lift}
   const cl_=p.close&&(p.at==='open'||p.at==='kit'&&(st.view==='kit'||p.sharp>0));p.body.visible=!cl_;if(p.close)p.close.visible=!!cl_
   // contact shadow, and the piece's reflection in the glaze
   const onto=p.at==='ramp'?0:p.sharp;eu.set(0,q.yaw,-q.tilt,'YXZ');qt.setFromEuler(eu);const co=Math.cos(q.yaw),si=Math.sin(q.yaw),X_=(p.fx*co+p.fz*si)*size,Z_=(-p.fx*si+p.fz*co)*size
   const g1=(1-cl(air*2.4,0,1))*e,g2=(1-cl(air*1.6,0,1))*e
   const cast=k=>{soft.near.add_(m4,k*onto);if(onto<1)soft.far.add_(m4,k)};m4.compose(v3.set(q.x+X_,q.y+.006,q.z+Z_),qt,sc.setScalar(p.snug*size));cast(g1*.62);m4.compose(v3.set(q.x,q.y+.005,q.z),qt,sc.setScalar(p.wide*size));cast(g2*.24)
   const r=!p.trip&&p.in===1&&(p.at!=='ramp'||q.z>-1.4);p.refl.forEach(x=>x.visible=r);if(r){p.base.set(q.x,q.y+.002,q.z);p.up.set(Math.cos(q.yaw)*q.tilt,1,-Math.sin(q.yaw)*q.tilt).normalize();p.at==='ramp'?p.hub.set(0,0,INNER,OUTER):p.at==='kit'?p.hub.set(tp.x,tp.z,0,1.09*tp.s):p.hub.set(SPOT[0],SPOT[2],0,.71*PLATE)}
  }
  // rings: where a piece has been taken from, the empty places on the table, and the one at the front
  for(const p of pieces){const h=home(p),goal=!h||Math.abs(h.y+.4)>reach?0:p.at!=='ramp'?.5:hot===p.k&&st.view==='library'?.42:0
   if(p.ring!==goal){p.ring=calm?goal:mix(p.ring,goal,1-Math.exp(-dt*9));if(Math.abs(p.ring-goal)<.006)p.ring=goal;any=back=true}
   if(h&&p.ring){eu.set(0,h.yaw,-STEEP,'YXZ');m4.compose(v3.set(h.x,h.y+.006,h.z),qt.setFromEuler(eu),sc.setScalar(.36));rings.far.add_(m4,p.ring)}}
  for(let i=0;i<6;i++){const k=st.kit[i],free=k==null||pieces[k].trip;if(free){const h=seat(i);m4.compose(v3.set(h.x,h.y+.006,h.z),qt.identity(),sc.setScalar(.2*tp.s));rings.near.add_(m4,.55*tray.sharp);if(tray.sharp<1)rings.far.add_(m4,.55)}}
  for(const s of[soft,rings]){s.far.done();s.near.done()}
  // the open piece keeps turning a little, and with your hand
  const p=pieces[st.cur];if(p&&p.at==='open'&&!calm){if(!grip){p.spin=mix(p.spin,.13,1-Math.exp(-dt*1.5));p.turn+=p.spin*dt}any=true}
  if(!calm){for(const [n,g] of[['sx',M.x],['sy',M.y]])if(ease(M,n,g,5,dt)&&st.view==='library')any=back=true}
  const a=aim();for(const n in a){if(calm)C[n]===a[n]||(C[n]=a[n],any=back=true);else if(ease(C,n,a[n],n==='blur'?6.5:4.6,dt))any=back=true}
  if(st.view==='skill'||st.view==='kit')lastOpen=st.view
  look()
  const f=turn.goal??Math.round(cl(turn.u,0,turn.end())),k=list[Math.round(f)]??-1;if(st.over<0||st.view!=='library'){if(k!==hot){hot=k;on.hot(k)}}
  if(!made.length&&idle++>30&&hot>=0&&st.view==='library'&&!turn.move)ask(hot,'close')
  if(turn.move)idle=0
  return {any,back}
 }
 let fresh=true,idle=0,reach=4.6,shown=false,grip=null
 const hash=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)}

 // ---- the loop sleeps when nothing moves
 let raf=0,last=0,rest=0,dirty=true,gap=16.7
 const wake=()=>{rest=0;if(!raf&&!dead&&(st.view!=='home'||made.length)){last=0;raf=requestAnimationFrame(loop)}}
 function loop(t){raf=0;if(dead)return
  if(st.view==='home'){if(made.length){take();if(made.length||busy||want.length)raf=requestAnimationFrame(loop)}return}
  if(!shown){if(made.length)take();raf=requestAnimationFrame(loop);return}
  // steady steps: a late frame counts in full, tiny timer jitter does not
  let dt=last?(t-last):gap;last=t;if(dt<40)gap=mix(gap,dt,.12);if(Math.abs(dt-gap)<gap*.3)dt=gap
  const m=tick(Math.min(.05,dt/1000));rest=m.any||dirty?0:rest+1
  if(m.any||dirty){draw({any:true,back:m.back||dirty});on.frame()}dirty=false
  if(api.probe)api.probe.push(t)
  if(rest<20)raf=requestAnimationFrame(loop)}
 let dead=false
 function size(){W=host.clientWidth||1;H=host.clientHeight||1;gl.setPixelRatio(ratio);gl.setSize(W,H);const h=Math.min(720,Math.round(H*ratio/2)),w=Math.round(h*W/H);A.setSize(w,h);B1.setSize(w,h);B2.setSize(w,h)
  const w_=wide();tp=w_?{x:3.5,y:-2.05,z:2.9,s:.64}:{x:1.5,y:-1.75,z:4,s:.6};reach=w_?4.6:5.4;backdrop=false;dirty=true;const a=aim();if(st.view==='home'||!opened)Object.assign(C,a);wake()}
 let ratio=Math.min(devicePixelRatio||1,small?2:1.75)

 // ---- hands
 const V=new T.Vector3(),project=(x,y,z)=>{V.set(x,y,z).project(cam);return [(V.x+1)/2*W,(1-V.y)/2*H,V.z]}
 const pick=(x,y)=>{let best=null,b=1e9;for(const p of pieces){if(!p.g.visible||p.trip||p.in<1||p.at==='open'||st.view==='kit'&&p.at!=='kit')continue;const s=p.s,q=project(p.pos.x,p.pos.y+.5*s,p.pos.z),o=project(p.pos.x,p.pos.y+s,p.pos.z),r=Math.abs(o[1]-q[1])*1.02,d=Math.hypot(q[0]-x,q[1]-y);if(d<r){const z=q[2]*4000+d*.02;if(z<b){b=z;best=p}}}return best}
 const at=e=>{const b=el.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 const perUnit=()=>{const a=project(-.5,0,R),b=project(.5,0,R);return Math.max(20,b[0]-a[0])}
 // the kit's table as you see it, with a little room round it; in the kit view also the pieces' own surroundings
 const onDish=(x,y)=>{const r=1.3*tp.s,a=project(tp.x+r,tp.y,tp.z),b=project(tp.x-r,tp.y,tp.z),c=project(tp.x,tp.y-.1*tp.s,tp.z+r),d=project(tp.x,tp.y,tp.z-r),near=st.view==='kit'?1.05:1.3
  if(Math.hypot((x-(a[0]+b[0])/2)/((a[0]-b[0])/2),(y-(c[1]+d[1])/2)/((c[1]-d[1])/2))<near)return true
  return st.kit.some(k=>{const p=pieces[k].pos,o=project(p.x,p.y+.29*tp.s,p.z),t=project(p.x,p.y+.58*tp.s,p.z);return Math.hypot(o[0]-x,o[1]-y)<Math.abs(t[1]-o[1])*1.5})}
 // on a skill's page: is this the open piece itself, and not the room round it?
 const onOpen=(x,y)=>{const p=pieces[st.cur];if(!p)return false;const q=project(p.pos.x,p.pos.y+.5*p.s,p.pos.z),o=project(p.pos.x,p.pos.y+p.s,p.pos.z);return Math.hypot(q[0]-x,q[1]-y)<Math.abs(o[1]-q[1])*1.15}
 const away=(x,y)=>!still_&&(st.view==='kit'?!onDish(x,y):st.view==='skill'&&!onOpen(x,y))
 let rate=1
 const listen=(n,f,o)=>{el.addEventListener(n,f,o);off.push(()=>el.removeEventListener(n,f,o))},off=[]
 el.style.touchAction='none'
 const point=k=>{if(k!==st.over){st.over=k;if(k>=0&&st.view==='library'&&pieces[k].at==='ramp'&&hot!==k){hot=k;on.hot(k)}on.over(k);wake()}}
 listen('pointerdown',e=>{if(e.button)return;const [x,y]=at(e);el.setPointerCapture(e.pointerId);const p=pick(x,y);grip={x,y,p,far:0,t:e.timeStamp,touch:e.pointerType!=='mouse',kind:st.view==='skill'?'open':st.view==='kit'||p?.at==='kit'||!p&&onDish(x,y)?'dish':'ramp'}
  if(grip.kind==='ramp'){turn.grab();rate=1/(perUnit()*D*R)}else if(grip.kind==='dish'){dishMove={hand:1,at:dishA};rate=1/(perUnit()*TRAY*tp.s*(st.view==='kit'?1:1.05))}else pieces[st.cur].spin=0
  point(-1);wake()})
 listen('pointermove',e=>{const [x,y]=at(e);if(e.pointerType==='mouse'){M.x=x/W*2-1;M.y=y/H*2-1}
  if(!grip){if(e.pointerType==='mouse'){const k=pick(x,y)?.k??-1;point(k);el.style.cursor=k>=0||away(x,y)?'pointer':'';if(st.view==='library')wake()}return}
  const dx=x-grip.x,dy=y-grip.y,dt=Math.max(4,e.timeStamp-grip.t)/1000;grip.x=x;grip.y=y;grip.t=e.timeStamp;grip.far+=Math.hypot(dx,dy)
  if(grip.kind==='open'){const p=pieces[st.cur],a=dx*.0085;p.turn+=a;p.spin=cl(mix(p.spin,a/dt,.35),-9,9)}
  else if(grip.kind==='dish')dishMove&&(dishMove.at+=dx*rate)
  else turn.drag(-dx*rate-dy*rate*.55)
  wake()})
 const up=e=>{const g=grip;if(!g)return;grip=null;if(g.kind==='ramp')turn.release();else if(g.kind==='dish'&&dishMove)dishMove={};else if(e.timeStamp-g.t>90&&pieces[st.cur])pieces[st.cur].spin=0
  if(g.far<7&&e.type==='pointerup'){const p=g.p
   // a piece opens, wherever it stands. On the small table in the Library a finger cannot tell them apart, so it opens the kit.
   if(p&&st.view!=='skill'&&!(g.touch&&g.kind==='dish'&&st.view==='library'))on.open(p.k)
   else if(g.kind==='dish'&&st.view==='library')on.kit()
   else if(away(...at(e)))on.leave()}
  wake()}
 listen('pointerup',up);listen('pointercancel',up);listen('pointerleave',()=>{if(!grip)point(-1);M.x=M.y=0;wake()})
 listen('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const d=cl((Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?18:1),-240,240)
  if(st.view==='library')turn.wheel(d*.0095);else if(st.view==='skill'&&pieces[st.cur])pieces[st.cur].spin=cl(pieces[st.cur].spin+d*.012,-7,7);else if(st.view==='kit'){dishV+=d*.006;dishMove={}}
  point(-1);wake()},{passive:false})
 const lost=e=>{e.preventDefault();on.fail()};listen('webglcontextlost',lost)

 // ---- what the page can ask for
 const api={
  probe:null,
  // everything is compiled and drawn once out of sight, so the first real frame costs what every frame costs
  async warm(){size();const keep=st.view;look();tone();pieces.forEach(p=>{p.g.visible=!!p.body})
   while(!pieces.some(p=>p.body)){if(dead)return;take();if(!pieces.some(p=>p.body))await new Promise(r=>setTimeout(r,16))}
   const p=pieces.find(p=>p.body);p.g.visible=true;p.refl.forEach(r=>r.visible=true);soft.far.add_(m4,.5);soft.near.add_(m4,.5);rings.far.add_(m4,.5);rings.near.add_(m4,.5);for(const s of[soft,rings]){s.far.done();s.near.done()}
   p.body.material=faded[0];tray.children[0].material=fadedGlaze;await gl.compileAsync(scene,cam);p.body.material=clay;tray.children[0].material=glaze;await gl.compileAsync(scene,cam);if(dead)return
   const b=C.blur;C.blur=.15;draw({any:true,back:true});C.blur=1;draw({any:true,back:true});thin.uniforms.e.value.set(-1,-.5,-1,-.5);pass(thin,null);C.blur=b;backdrop=false
   // how fast is this machine? a slower one gets a slightly softer picture instead of dropped frames
   const px=new Uint8Array(4),c=gl.getContext(),read=()=>c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,px);ramp.updateMatrixWorld();const full=()=>{C.blur=0;draw({any:true,back:true});read()};full();let t=performance.now();for(let i=0;i<3;i++)full();const ms=(performance.now()-t)/3;C.blur=b
   api.ms=ms;if(ms>9){ratio=Math.max(.8,Math.min(ratio,ratio*Math.sqrt(9/ms)));size()}
   gl.setRenderTarget(null);gl.clear();shown=true;dirty=true;wake()},
  // `top`: a search or a sort starts from its first piece; otherwise the one you were at stays at the front
  order(ks,top){const same=ks.length===list.length&&ks.every((k,i)=>list[i]===k);if(same)return
   const first=!list.length,cur=hot;list=ks.slice();
   // a different list: everything lifts off, the ramp is dealt again, and the pieces come down in their new places
   const deal=()=>{backdrop=false;pieces.forEach(p=>{p.slot=list.indexOf(p.k);if(p.at==='ramp'){p.trip=null;p.in=0;p.born=null}});turn.set(list.length);const j=list.indexOf(cur);turn.jump(top?0:!first&&j>=0?j:Math.min(3,list.length-1));hot=-2;wake()}
   clearTimeout(api.t);if(first||st.calm||st.view!=='library'){const keep=st.view!=='library'&&!first;deal();if(keep)pieces.forEach(p=>{p.in=1})}
   else{pieces.forEach(p=>{if(p.at==='ramp')p.slot=-1});api.t=setTimeout(deal,270)}wake()},
  kit(ks,now){const same=ks.length===st.kit.length&&ks.every((k,i)=>st.kit[i]===k);if(same)return
   // when one is taken out the others move up to close the gap
   const before=new Map(pieces.filter(p=>p.at==='kit').map(p=>[p,seat(st.kit.indexOf(p.k))]));st.kit=ks.slice();settle(now)
   if(!now&&!st.calm)for(const [p,q] of before){if(p.at!=='kit'||p.trip)continue;const n=seat(st.kit.indexOf(p.k));if(Math.hypot(n.x-q.x,n.z-q.z)>.01)p.trip=new Trip({x:q.x-n.x,y:0,z:q.z-n.z,yaw:wrap(q.yaw-n.yaw),s:0,tilt:0},{},700,.12)}wake()},
  show(view,j,now){const was=st.view;st.view=view;st.scroll=0;point(-1);el.style.cursor='';if(view==='skill'){st.cur=j;const i=list.indexOf(j);if(i>=0&&(now||was==='home'))turn.jump(i);else if(i>=0)turn.to(i)}
   if(view==='kit'&&!small)st.kit.forEach(k=>ask(k,'close'));settle(now||was==='home');if(now||was==='home'){fresh=true;Object.assign(C,aim());C.vel={};backdrop=false}opened=true;dirty=true;wake()},
  go(k){const i=list.indexOf(k);if(i>=0){turn.to(i);point(-1);wake()}},
  step(v){turn.to(cl(Math.round(turn.goal??turn.u)+v,0,turn.end()));point(-1);wake()},
  // a name being pointed at lifts its piece
  lift(k){if(st.over!==k){st.over=k;wake()}},
  end(v){turn.to(v<0?0:turn.end());wake()},
  night(n){st.night=n?1:0;if(!shown){night=st.night;tone()}wake()},
  calm(b){st.calm=b;wake()},
  scroll(y){if(!wide()&&st.view==='skill'&&st.scroll!==y){st.scroll=y;dirty=true;wake()}},
  aside(a){asideAt=a??[0,0,1];still_=!!a;dirty=true;wake()},
  edges(e){edges=e;dirty=true;wake()},
  size,wake,
  // would a tap here leave the page?
  away:(x,y)=>away(...at({clientX:x,clientY:y})),
  where(k){const p=pieces[k];return {base:project(p.pos.x,p.pos.y,p.pos.z),top:project(p.pos.x,p.pos.y+p.s,p.pos.z)}},
  seat(i){const q=seat(i),n=6,a=q.yaw,back=q.z<tp.z+.4*tp.s;return {back,top:project(q.x,q.y+.58*tp.s,q.z),out:project(tp.x+Math.sin(a)*1.62*tp.s,tp.y-.05,tp.z+Math.cos(a)*1.62*tp.s)}},
  state:()=>({u:turn.u,v:turn.v,goal:turn.goal,view:st.view,hot,ready,blur:C.blur,ratio,ms:api.ms,asleep:!raf,calls:gl.info.render.calls,tris:gl.info.render.triangles}),
  // for the review scripts: run frames by hand
  run(n,dt=1/60){cancelAnimationFrame(raf);raf=1;for(let i=0;i<n;i++)tick(dt);const m={any:true,back:true};dirty=false;draw(m);on.frame()},
  destroy(){dead=true;cancelAnimationFrame(raf);clearTimeout(api.t);worker?.terminate();off.forEach(f=>f());scene.traverse(o=>{o.geometry?.dispose()});[clay,...faded,glaze,fadedGlaze,none,under,over,blur,lay,thin,blob,A,B1,B2,scene.environment].forEach(x=>x.dispose());gl.dispose();gl.forceContextLoss();el.remove()},
 }
 gl.info.autoReset=false
 list=[];pieces.forEach(p=>{p.at=''})
 const near=ids.map((_,k)=>k);near.forEach(k=>ask(k,'body'))
 return api
}
