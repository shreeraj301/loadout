// From the impeccable art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const x=cos(v)*cu,y=cos(v)*su,z=sin(v),k=11
    const d=[-z,...[0,2*PI/3,4*PI/3].map(a=>(z+2.828427124746*(x*cos(a)+y*sin(a)))/3)]
    const h=max(...d)
    let r=1/(h+Math.log(d.reduce((s,q)=>s+Math.exp(k*(q-h)),0))/k)
    r*=1+.009*cos(52*r)
    return [x*r,y*r,z*r]}
