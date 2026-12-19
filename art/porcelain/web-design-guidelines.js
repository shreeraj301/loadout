// A fluted, three-lobed vessel: one checklist, many fine rules round it.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const hh=sin(v),p=u+0.12*hh,r=cos(v)**.36*(1+0.13*cos(3*p)+.085*(.5+.5*cos(48*p))**.55)*(1+0.3*hh);return [r*cos(u),r*sin(u),1.12*hh]}
