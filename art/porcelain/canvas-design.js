// From the canvas-design art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const a=10.4*t
    const b=.16+.71*t**2
    const r=b*(1+.057*cos(112*t)+.012*cos(336*t))*min(1,(min(t,1-t)*19)**.44)
    const l=.12+1.27*t**2+r*cos(u)
    return [l*cos(a),r*sin(u),l*sin(a)]}})()
