// Combed pleats gathered into a narrow foot.
(u,t,v,h)=>{const {sin,cos,PI,max}=Math;const cu=cos(u),su=sin(u);const s=sin(v),a=cos(v)*cu,b=cos(v)*su,p=9*PI*a,f=(.5+.5*cos(p))**.56,r=2.6+1.81*s+.23*f*(.5+.5*s),q=.94*a-.21*s;return [r*sin(q)+.3*s,b*(.64+.246*f+.034*(.5+.5*cos(5*p))**1.7)+.68*a*a+.28*a,r*cos(q)-2.6]}
