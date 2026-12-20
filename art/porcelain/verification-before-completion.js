// From the verification-before-completion art drop, 20 Dec.
(()=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,trunc,acos,tanh,log}=Math;const ss=(a,b,x)=>{const q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)},frac=x=>x-Math.floor(x);const STAMP_P = { disc: 1.52, stem: 0.42, foot: 1.02, height: 3.25, discT: 0.4, ring: 0.02 };return (u,t,v,helpers)=>{const cu=cos(u),su=sin(u);const p = STAMP_P, q = t, h = p.height; let r, z, w
    if (q < .04) { w = q / .04; r = p.foot * sin(PI / 2 * w ** .7); z = -h / 2 + .05 * w }
    else if (q < .2) {
      w = (q - .04) / .16; r = p.stem + (p.foot - p.stem) * (1 - w) ** 2.3; z = -h / 2 + .05 + (h * .17) * w
      r += .008 * cos(2 * PI * 7 * w)
    } else if (q < .6) {
      w = (q - .2) / .4; r = p.stem * (1 + .09 * sin(PI * w)); z = -h / 2 + .05 + h * .17 + (h * .42) * w
      r += .009 * cos(2 * PI * 16 * w)
    } else if (q < .73) {
      w = (q - .6) / .13; r = p.stem + (p.disc * .97 - p.stem) * ss(0, 1, w) ** 1.4; z = -h / 2 + .05 + h * .59 + (h * .1) * w
    } else if (q < .86) {
      w = (q - .73) / .13; r = p.disc * (.97 + .03 * sin(PI * w)); z = -h / 2 + .05 + h * .69 + p.discT * w
      r += .008 * cos(2 * PI * 9 * w)
    } else {
      w = (q - .86) / .14; r = p.disc * .97 * (1 - w) ** .92; z = -h / 2 + .05 + h * .69 + p.discT + .09 * sin(PI / 2 * w)
      z += p.ring * cos(r * 21) * (1 - w) * ss(0, .25, w)
      z -= .05 * exp(-(((r - .95) / .16) ** 2))
    }
    return [r * cu, r * su, z]}})()
