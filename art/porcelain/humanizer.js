// From the humanizer art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const r=(cos(u)**6+sin(u)**6)**(-1/6)*cos(v)**.74
    const x=r*cos(u)
    const z=r*sin(u)
    const h=sin(v)
    const swell=1-.084*Math.exp(-600*h*h)+.013*sin(62*u+5*h+3*sin(9*u))*r**4
    return [1.56*x*swell,.79*h*(1+0.62*x*z)+.23*x*x-.18*z*z,1.21*z*swell+.19*x+.12*x*x]}})()
