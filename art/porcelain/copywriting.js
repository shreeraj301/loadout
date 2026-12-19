// From the copywriting art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const a=3.85*(t-.5)
    const h=max(0,sin(PI*t))**0.53*(.1+1.52*t**1.6)*(1+.022*cos(33*u+3*t))
    const q=1.15+h*cos(u)
    const x=q*cos(a)
    const y=h*sin(u)
    const z=q*sin(a)
    return [x,y,z]}
