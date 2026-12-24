// How the spiral moves. `u` is the place at the front, counted in pieces: 3.5 is halfway between the fourth and fifth.
// Whatever starts a move takes over at the speed the ramp already has, so nothing ever jumps, and every move ends
// exactly on a piece.
const cl=(v,a,b)=>Math.max(a,Math.min(b,v))
export class Turn{
 constructor(n){this.n=n;this.loop=false;this.u=this.v=this.a=0;this.move=null;this.goal=null}
 end(){return Math.max(0,this.n-1)}
 // a loop has no ends; otherwise nothing goes past the first or the last
 lim(u,by=0){return this.loop?u:cl(u,-by,this.end()+by)}
 set(n){this.n=n;if(this.goal!=null)this.goal=this.lim(this.goal)}
 jump(u){this.u=this.lim(u);this.v=this.a=0;this.move=null;this.goal=null}
 // past either end it still follows the hand, but less and less
 soft(u){if(this.loop)return u;const e=this.end(),o=u<0?u:u>e?u-e:0;return o?(u<0?0:e)+Math.sign(o)*(1-1/(Math.abs(o)*.55+1))*1.6:u}
 grab(){this.goal=null;this.move={k:'hand',at:this.u}}
 drag(du){if(this.move?.k==='hand')this.move.at+=du}
 // let go: coast like something heavy on a good bearing, and stop on a piece
 release(){
  if(this.move?.k!=='hand')return
  const v=cl(this.v,-26,26),e=this.end(),c=.55,run=t=>t*Math.abs(v)-c*t*t*Math.log(1+Math.abs(v)/(c*t)),want=this.u+Math.sign(v)*run(.92),goal=this.lim(Math.round(want)),d=(goal-this.u)*Math.sign(v)
  if(Math.abs(v)>.8&&d>.25&&(this.loop||this.u>0&&this.u<e)){let a=.02,b=6;for(let i=0;i<34;i++){const m=(a+b)/2;run(m)<d?a=m:b=m}
   if(b<2.4&&b>.12){this.goal=goal;this.move={k:'coast',t:0,u:this.u,v,s:Math.sign(v),T:b,c,end:b*Math.log(1+Math.abs(v)/(c*b))};return}}
  this.to(goal)
 }
 // go to a piece: one smooth curve that starts at the present speed and ends at rest
 to(i){const g=this.lim(i),d=Math.abs(g-this.u);this.goal=g;if(d<1e-4&&Math.abs(this.v)<1e-3){this.jump(g);return}
  this.move={k:'plan',t:0,u:this.u,v:this.v,a:cl(this.a,-60,60),d:g-this.u,T:Math.min(2.5,.4+.3*Math.sqrt(Math.max(d,.3)))}}
 // the wheel moves a target, and the ramp follows it; when the wheel stops the target settles on a piece
 wheel(du){if(this.move?.k!=='wheel')this.move={k:'wheel',at:this.goal??this.u,rest:0};const m=this.move;this.goal=null;m.at=this.lim(m.at+du,.35);m.rest=0;m.dir=Math.sign(du)}
 step(dt){
  const m=this.move,v0=this.v;if(!m){this.a=0;return}
  const follow=(at,w)=>{const x=this.u-at,k=(this.v+w*x)*dt,e=Math.exp(-w*dt);this.u=at+(x+k)*e;this.v=(this.v-w*k)*e}
  if(m.k==='hand')follow(this.soft(m.at),42)
  else if(m.k==='wheel'){m.rest+=dt;if(m.rest>.13&&this.goal==null){this.goal=this.lim(Math.round(m.at+m.dir*.22));m.at=this.goal}follow(m.at,13)
   if(this.goal!=null&&Math.abs(this.u-m.at)<.0006&&Math.abs(this.v)<.004)this.jump(this.goal)}
  else if(m.k==='coast'){m.t+=dt;if(m.t>=m.end){this.jump(this.goal);return}
   const q=Math.abs(m.v)+m.c*m.T,x=Math.exp(-m.t/m.T);this.u=m.u+m.s*(q*m.T*(1-x)-m.c*m.T*m.t);this.v=m.s*(q*x-m.c*m.T)}
  else{m.t+=dt;const T=m.T,s=Math.min(1,m.t/T);if(s>=1){this.jump(this.goal);return}
   const c3=10*m.d-6*m.v*T-1.5*m.a*T*T,c4=-15*m.d+8*m.v*T+1.5*m.a*T*T,c5=6*m.d-3*m.v*T-.5*m.a*T*T
   this.u=m.u+m.v*T*s+.5*m.a*T*T*s*s+s*s*s*(c3+s*(c4+s*c5));this.v=(m.v*T+m.a*T*T*s+s*s*(3*c3+s*(4*c4+s*5*c5)))/T}
  this.a=dt?(this.v-v0)/dt:0
 }
}
// A value that eases to its goal without ever overshooting, whatever it was doing before.
export const ease=(o,k,goal,w,dt)=>{const v=o.vel[k]||0,x=o[k]-goal,q=(v+w*x)*dt,e=Math.exp(-w*dt);o[k]=goal+(x+q)*e;o.vel[k]=(v-w*q)*e;if(Math.abs(o[k]-goal)>1e-4||Math.abs(o.vel[k])>1e-3)return true;o[k]=goal;o.vel[k]=0;return false}
// A trip between two places that may themselves be moving: the distance still to go shrinks along one smooth curve.
export class Trip{
 constructor(off,vel,ms,lift){this.off=off;this.vel=vel;this.T=ms/1000;this.t=0;this.lift=lift}
 at(){const s=Math.min(1,this.t/this.T),T=this.T;return {s,left:k=>{const d=-this.off[k],v=(this.vel[k]||0)*T;return this.off[k]+v*s+s*s*s*((10*d-6*v)+s*((-15*d+8*v)+s*(6*d-3*v)))},up:this.lift*16*s*s*(1-s)*(1-s)}}
}
