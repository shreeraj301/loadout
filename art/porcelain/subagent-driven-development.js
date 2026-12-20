// From the subagent-driven-development art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const PINE_P = { width: 1.26, height: 3.5, rows: 11, cols: 13, amp: 0.128, point: 0.78 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = PINE_P, q = t
    let r = p.width * (sin(PI * q ** p.point)) ** .72
    let z = -p.height / 2 + p.height * q
    const env = ss(.03, .15, q) * (1 - ss(.9, 1, q))
    const rowF = min(p.rows - .001, q * p.rows), rowI = floor(rowF), fv = rowF - rowI
    const fu = frac(u * p.cols / (2 * PI) + .5 * (rowI % 2))
    const scale = (sin(PI * fu) ** 1.3) * (.22 + .78 * (1 - fv) ** 1.5)
    const ridge = exp(-(((fu - .5) / .17) ** 2)) * (1 - fv)
    r += p.amp * scale * env + .35 * p.amp * ridge * env + .006 * cos(fu * 25) * scale * env
    z -= .035 * scale * env
    return [r * cu, r * su, z]}})()
