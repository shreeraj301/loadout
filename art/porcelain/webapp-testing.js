// From the webapp-testing art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const DRAPE_P = { shoulder: 1.28, flare: 0.62, height: 2.95, boxy: 4.2, folds: 14, foldAmp: 0.085, offset: 0.18, ridge: 0.18 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = DRAPE_P, hem = .16, ph = p.folds * u + .7 * sin(3 * u); let r, z, bf, cx
    if (t < hem) {
      const q = t / hem; r = (p.shoulder + p.flare) * sin(PI / 2 * q ** .72)
      r *= 1 + p.foldAmp * .92 * q ** 1.5 * (cos(ph - 1.8 * (1 - q)) + .35 * cos(2 * p.folds * u - 2.5 * (q - 1))) / 1.35
      z = -1.02 - .38 * sin(PI / 2 * q) + .10 * q ** 3 * cos(ph); bf = 1; cx = 0
    } else {
      const q = (t - hem) / (1 - hem)
      if (q < .55) { const w = q / .55; r = (p.shoulder + p.flare * Math.exp(-6.5 * q)) * (1 - .06 * w); z = -1.4 + (p.height - .25) * w ** 1.15 }
      else { const w = (q - .55) / .45; r = p.shoulder * .94 * (1 - w) ** .72; z = -1.4 + p.height - .25 + .22 * sin(PI / 2 * w) }
      const amp = p.foldAmp * (.25 + .75 * Math.exp(-(((q - .10) / .30) ** 2))) * (1 - ss(.38, .58, q))
      r *= 1 + amp * (cos(ph + 1.8 * q) + .35 * cos(2 * p.folds * u - 2.5 * q)) / 1.35
      z += .10 * Math.exp(-(((q - .02) / .10) ** 2)) * cos(ph)
      z += p.ridge * Math.exp(-(((q - .80) / .16) ** 2)) * (.5 + .5 * cos(u - .7)) ** 2 * (1 - ss(.88, 1, q))
      const bp = 2 + (p.boxy - 2) * ss(.08, .45, q) * (1 - ss(.82, 1, q)), au = u + PI / 4
      bf = (abs(cos(au)) ** bp + abs(sin(au)) ** bp) ** (-1 / bp); cx = p.offset * ss(.25, .85, q)
    }
    return [cx + r * bf * cu, .95 * r * bf * su, z]}})()
