// From the apple-design art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const a=3.55*PI*(t-.5)+.45
    const h=0.43*min(1,max(0,sin(PI*t))**.5*2.8)*(1+.036*cos(26*u))
    const q=1.19+0.08*cos(2*PI*t)+h*cos(u)
    const x=q*cos(a)+.23*sin(PI*t)
    const y=q*sin(a)
    const z=3.85*(t-.5)+h*sin(u)
    return [x,y,z]}
