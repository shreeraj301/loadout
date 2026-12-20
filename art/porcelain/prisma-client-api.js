// From the prisma-client-api art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const LOOP_P = { loopR: 1.34, tube: 0.42, width: 0.28, flat: 0.98, tear: 0.24, sx: 0.88, sz: 1.12, twist: 0.12, wave: 0.1 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = LOOP_P, vv = t * 2 * PI, up = PI / 2, d = Math.atan2(sin(u - up), cos(u - up)), g = Math.exp(-((d / p.width) ** 2))
    const rc = p.loopR * (1 + p.tear * cos(u - up + PI)), cx = rc * cu * p.sx * (1 - .09 * g), cz = (rc * su * p.sz + p.wave * cos(2 * u)) * (1 - .09 * g)
    const a = p.tube * (1 - p.flat * .82 * g), bb = p.tube * (1 - .45 * g) + .012, phi = p.twist * sin(u - up)
    const flute = 1 + .007 * cos(12 * vv + 3 * u) * (1 - .7 * g) + .004 * cos(60 * u) * (1 - g)
    const rad = a * cos(vv + phi) * flute, y = bb * sin(vv + phi) * flute
    return [cx + rad * cu, y, cz + rad * su]}})()
