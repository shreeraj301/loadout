// From the agentation art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const h=sin(v)
    const r=cos(v)**.72*(1-0.52*Math.exp(-80*h*h))
    const x=r*cos(u)
    const z=r*sin(u)
    const d=(x-.22)**2+(z-.13)**2
    return [1.39*x+.29*h,h*(1.19-.62*Math.exp(-13*d)+.014*cos(80*d)*Math.exp(-6*d)),1.67*z+1.03*h]}})()
