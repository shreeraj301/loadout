// A jelly column caught mid-bounce, four lobes swelling and pinching as it rises (re-made 23 Dec: the drop's zigzag repeated review-animations).
(u,t,v,helpers)=>{const {sin,cos,max,abs}=Math;const env=max(0,cos(v))**.5,r=env*(.62+.42*abs(cos(2*u))**1.5)*(1+.38*sin(3.2*v+.9))+.01*cos(80*u)*env,tw=.35*sin(v);return [r*cos(u+tw),r*sin(u+tw),1.75*sin(v)]}
