// A three-lobed puck that sits the same on every side it lands on (re-made 23 Dec: the drop's square ring repeated improve-codebase-architecture).
(u,t,v,helpers)=>{const {sin,cos,max}=Math;const env=max(0,cos(v))**.38,r=.8*env*(1.2+.3*cos(3*u)+.012*cos(96*u));return [r*cos(u),r*sin(u),.62*sin(v)*(1+.12*cos(3*u))]}
