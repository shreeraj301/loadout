// Paired ridges across a folded saddle.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const cu=cos(u),su=sin(u);const x=cos(v)*cu,y=cos(v)*su,p=13*PI*sin(v),rib=(.5+.5*cos(p-1))**6+(.5+.5*cos(p+1))**6,r=(1+.042*rib)*(1+.09*cos(4*u)*cos(v)**2);return [x*r*1.76,y*r*1.48,.966*(x*x-y*y)*r*r+sin(v)*.84]}
