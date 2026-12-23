// From the figma-use art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const c=cos(u)
    const b=sin(u)
    const r=(c**12+b**12)**(-1/12)*max(0,1-sin(v)**12)**(1/12)
    const k=(1+(min(abs(c),abs(b))*2.95)**10)**(-.1)
    const x=r*k*c
    const z=r*k*b
    const h=sin(v)
    return [x,.46*h*(1-.63*Math.exp(-9*cos(v)**2)+.018*cos(88*cos(v))),z]}})()
