// From the writing-plans art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);v=4*t
    const q=v-sin(2*PI*v)/6.28
    const p=t-sin(2*PI*v)/(2*PI*4)
    const a=u+0.78*p
    const b=(cos(u)**4+sin(u)**4)**(-1/4)
    const h=(1.86-1.41*p+.71*sin(2*PI*v)/4+.009*cos(344*t))*min(1,t*100,(1-t)*100)*b
    const x=h*cos(a)+.32*p
    const y=h*sin(a)
    const z=3.02*(t-.5)-.45*sin(2*PI*v)/4
    return [x,y,z]}
