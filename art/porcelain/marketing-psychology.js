// From the marketing-psychology art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const x=2*sin(v)
    const ridge=2.6*Math.exp(-(((x+.94)/.62)**2))+1.45*Math.exp(-(((x-.94)/.56)**2))
    const w=cos(v)**.74*(1+.022*cos(84*v))
    return [x,w*cu*(1+.17*ridge),w*(.72*su+ridge*((1+su)*.5)**2)]}})()
