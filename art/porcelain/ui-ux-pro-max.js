// A soft cube scored with one fine grid on every face (re-made 19 Dec: the drop's stepped stack repeated writing-plans).
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);const sg=(x,e)=>Math.sign(x)*Math.abs(x)**e,e=.42
    const x=sg(cos(v),e)*sg(cu,e),y=sg(cos(v),e)*sg(su,e),z=sg(sin(v),e)
    const g=(.5+.5*cos(9*PI*x))**10+(.5+.5*cos(9*PI*y))**10+(.5+.5*cos(9*PI*z))**10
    const k=1-.022*Math.min(g,1.4)
    return [1.25*x*k,1.25*y*k,1.25*z*k]}
