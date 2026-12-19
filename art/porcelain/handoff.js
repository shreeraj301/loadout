// One ribbon passes round itself and back, the way work changes hands.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const w=2*u,x=.55*cos(v),y=.22*sin(v)*(1+.05*cos(36*v)),r=1.22+x*cos(w)-y*sin(w)+0.12*cos(2*u),z=x*sin(w)+y*cos(w)+0.24*sin(3*u);return [r*cos(u),r*sin(u),z]}
