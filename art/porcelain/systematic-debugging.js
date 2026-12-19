// From the systematic-debugging art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const c=cos(v),h=sin(v),q=max(0,h)
    const r=c*(1+.10*cos(3*u+.6)+.04*sin(5*u)+.15*h)
    let z=.79*h-1.24*q**9+.19*c*c*cos(u+.5)+.09*c*sin(3*u)
    z+=.015*c*sin(94*v+3*c*cos(u))
    return [1.18*r*cu+.29*q**3,r*su,z]}
