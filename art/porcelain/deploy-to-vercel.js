// A fluted spire that twists as it rises and narrows to a point (re-made 20 Dec: the drop's flat paper plane was too bright and too plain).
(u,t,v,helpers)=>{const {sin,cos,min}=Math;const h=3.4*t-1.7,env=(1-t)**.9*(1-(1-min(1,t*7))**2)**.5,r=1.05*env*(1+.22*cos(5*u+11*t)+.012*cos(84*u)),lean=.55*t*t;return [r*cos(u)+lean,r*sin(u),h]}
