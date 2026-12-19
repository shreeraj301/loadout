// From the vercel-composition-patterns art drop, 19 Dec.
(u,t,v,helpers)=>{const {sin,cos,PI,max,min,abs,sqrt,exp,pow,atan2,hypot,floor,tanh,log}=Math;const cu=cos(u),su=sin(u);let j=1
    v=PI*(t-.5)
    let w=u+[0,.22,.48][j]*sin(v)
    let q=(.5+.5*cos(4*w))
    let r=(.92+[.94,1.12,.78][j]*q**[1.8,.88,3.1][j])*(1+.018*cos(64*w))*max(0,cos(v))**[.42,.68,.28][j]
    let z=sin(v)*(.85+.064*cos(26*v)*cos(v)**2)
    return [r*cos(u),r*sin(u),z]}
