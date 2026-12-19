// From the brainstorming art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);let j=0
    v=PI*(t-.5)
    let w=u-PI*.5
    let a=[.94,.72,1.07][j]
    let x=cos(w-a)
    let y=cos(w+a)
    let d=cos(w)
    let r=.78+1.26*exp(18*(x-1))+1.26*exp(18*(y-1))+[1.14,.12,1.38][j]*exp(18*(d-1))+1.05*exp(9*(-d-1))
    r=r*(1+.012*cos(72*u))*max(0,cos(v))**.61
    let z=.63*sin(v)+.13*r*cos(3*u)*cos(v)**2+.019*cos(24*v)*cos(v)**2
    return [r*cos(u),r*sin(u),z]}
