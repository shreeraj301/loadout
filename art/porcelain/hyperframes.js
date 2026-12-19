// Twelve leaves twist off one spine, like frames stacked on a timeline.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const cu=cos(u),su=sin(u);const b=sin(v),c=cos(v),p=u+.24*b*.55,q=(.5+.5*cos(12*p))**.48,w=c**.46*(1.02+.56*(2*q-1)+.018*cos(72*p))*(1+.23*b);return [w*cu+.68*(b*b-.45),w*su,1.54*b+.4*w*cos(u+.6)]}
