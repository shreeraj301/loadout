// From the supabase-postgres-best-practices art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const GEODE_P = { sx: 1.18, sy: 0.78, back: 1.45, rimR: 1.66, depth: 0.78, cells: 26, rings: 6, amp: 0.48, rimW: 0.11 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = GEODE_P, outline = 1 + .042 * cos(3 * u + 1.1) + .024 * cos(7 * u - .6) + .012 * cos(13 * u + 2); let r, z
    if (t < .52) {
      const q = t / .52; r = p.rimR * sin(PI / 2 * q ** .78); z = -p.back + (p.back + .34) * q ** 1.55
      r *= 1 + .010 * cos(26 * u + 4 * q) * sin(PI * q) + .006 * cos(47 * u - 3 * q) * sin(PI * q); z += .008 * cos(31 * u) * sin(PI * q)
    } else if (t < .52 + p.rimW) {
      const q = (t - .52) / p.rimW; r = p.rimR * (1 - .075 * q) * (1 + .006 * cos(84 * u) * sin(PI * q)); z = .34 - .05 * q
    } else {
      const q = (t - .52 - p.rimW) / (1 - .52 - p.rimW); r = p.rimR * .925 * (1 - q) ** .94
      const base = .29 - p.depth * sin(PI / 2 * q) ** 1.15
      const xx = r * cu / p.rimR * p.cells / 30, yy = r * su / p.rimR * p.cells / 30
      const ww = cos(26 * xx + 11 * yy) + cos(-17 * xx + 29 * yy + 1.3) + cos(35 * yy - 8 * xx + 2.1) + .55 * cos(47 * xx - 20 * yy + .7)
      const pp = min(1, max(0, (ww + 3.55) / 7.1)), peak = pp ** 3.8
      const env = ss(0, .12, q) * (1 - ss(.92, 1, q)) * (.70 + .45 * ss(.05, .7, q))
      const cluster = .85 + .25 * cos(5 * u + 2.2 * q)
      z = base + .20 * ss(.62, 1, q) + p.amp * peak * env * cluster; r *= 1 + .03 * peak * env - .02 * (1 - peak) * env
    }
    return [r * outline * p.sx * cu, r * outline * p.sy * su, z]}})()
