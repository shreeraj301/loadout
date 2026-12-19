// One continuous slab folds into vertical slices, one passing test at a time.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const cu=cos(u),su=sin(u);const q=.5+.5*sin(v),cap=max(0,1-sin(v)**32)**.33,b=cap/(cu**12+su**12)**(1/12),z=su*b;const y=cu*b*(.215+.027*cos(108*PI*q));return [3.65*(q-.5),y+.26*cos(9*PI*q),1.50*z]}
