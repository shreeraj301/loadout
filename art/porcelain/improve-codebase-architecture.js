// A deep square tray: rounded walls, a sunken floor, layers of structure stepping down inside.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const q=cos(v)**.48,d=(cos(u)**8+sin(u)**8)**(-.125),r=q*d*(1+.009*cos(64*u)*q+.005*cos(128*u)*q*q),hh=sin(v),z=hh*(1.1-.16*cos(v))-1.35*max(0,hh)**2*Math.exp(-((1.52*q)**6));return [r*cos(u),r*sin(u),z]}
