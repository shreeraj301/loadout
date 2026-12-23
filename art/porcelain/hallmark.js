// From the hallmark art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const h=sin(v)
    const r=(cos(u)**10+sin(u)**10)**(-.1)*max(0,1-h**10)**.1
    const x=r*cos(u)
    const y=r*sin(u)
    const a=1/(1+Math.exp(-17*(y-.35)))
    return [1.15*x,1.15*y+.14*a,h*(.36+.77*a)+1.83*a-.57+.12*x*x+.006*cos(76*x)]}})()
