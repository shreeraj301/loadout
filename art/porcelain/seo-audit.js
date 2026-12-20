// From the seo-audit art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const TOWER_P = { base: 1.14, top: 0.7, height: 3.6, turns: 2.25, groove: 0.17, width: 0.44, plinth: 0.16 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = TOWER_P, q = t, h = p.height; let r, z, env, w
    if (q < .05) { w = q / .05; r = p.base * sin(PI / 2 * w ** .7); z = -h / 2 + .07 * w; env = 0 }
    else if (q < .93) {
      w = (q - .05) / .88; r = p.base + (p.top - p.base) * w ** 1.15
      r *= 1 + p.plinth * (1 - ss(.02, .15, w))
      z = -h / 2 + .07 + (h - .2) * w; env = ss(.03, .13, w) * (1 - ss(.88, .99, w))
    } else { w = (q - .93) / .07; r = p.top * cos(PI / 2 * w ** .8); z = h / 2 - .13 + .13 * sin(PI / 2 * w); env = 0 }
    if (env > 0) {
      const ph = u - p.turns * 2 * PI * w, d = atan2(sin(ph), cos(ph))
      r -= p.groove * exp(-((d / p.width) ** 2)) * env
      r += .38 * p.groove * exp(-(((d - p.width * 1.45) / (p.width * .55)) ** 2)) * env
      r += .003 * cos(2 * PI * 38 * w) * env + .0015 * cos(48 * u) * env
    }
    return [r * cu, r * su, z]}})()
