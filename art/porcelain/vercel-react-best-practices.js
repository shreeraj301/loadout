// From the vercel-react-best-practices art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const a=cos(v)*cu
    const b=cos(v)*su
    const c=sin(v)
    const h=1-.45*abs(a)**.72
    const q=.051*cos(58*a+3*b)*c
    return [2*a,1.36*b*h+.65*a*a,1.16*c*h+.9*a*a+q]}
