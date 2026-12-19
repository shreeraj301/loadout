// From the to-spec art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const c=sin(v)
    const h=max(0,cos(v)-1e-15)**.4
    const r=h*(1+.062*cos(46*u+.4*c))
    return [r*cu*(.53+1.27*abs(c-.19)),r*su*(.66+.26*c),1.95*c+.16*r*cu]}
