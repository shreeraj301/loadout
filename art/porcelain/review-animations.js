// From the review-animations art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);v=PI*(t-.5)
    const q=sin(v)
    const h=max(0,cos(v))**0.6*(1+.026*cos(82*v))
    const x=0.76*sin(q*3.7)+h*0.99*cos(u)
    const y=h*(.76+.16*cos(3*u+q))*sin(u)
    const z=1.95*q
    return [x,y,z]}
