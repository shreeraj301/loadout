// From the remotion-captions art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const q=sin(v), c=cos(v), phase=PI*4*t+.24*su*c
    const r=1.05*c**.78*(1-.31*cos(phase)**6+.024*cos(46*u+.9*q))
    return [1.95*q,r*cu,r*su+.83*(q*q-.5)]}})()
