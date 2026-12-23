// From the web-artifacts-builder art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const h=sin(v)
    const a=u+.41*h
    const w=1-.42*h-.63*Math.exp(-39*(h-.54)**2)+.37*Math.exp(-60*(h-.88)**2)
    const r=cos(v)**.7*w*(1+(.09+.07*h)*cos(11*a+.6*sin(3*u))+.009*cos(72*a))
    return [1.34*r*cos(u)+.21*h*h,1.12*r*sin(u),1.64*h]}})()
