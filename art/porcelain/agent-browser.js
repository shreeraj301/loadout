// A fluted hood that gathers in toward one point, like a listening ear. Twelve flutes only: extra harmonics tore its lip (fixed 19 Dec).
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const cu=cos(u),su=sin(u);const c=cos(v),b=sin(v),p=u+.26*c,ribs=.066*cos(12*p),w=c*(1.55+.24*su+.13*cos(3*u)+ribs);return [1.14*w*cu,w*su,1.16*c*c+.36*b+.24*c*c*sin(2*u)+ribs*c*.57]}
