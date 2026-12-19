// From the skill-creator art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const z=sin(v),c=cos(v)
    let r=c*(.57+2.45*z*z/(.6+1.3*z*z))*(1+.13*z)
    r+=.026*c*(.5+.5*cos(112*v+6*c*cos(3*u)))**2
    return [r*cu+.22*z,r*su,1.82*z]}
