// Seven lenses of one motion stacked and drifting along an arc.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const n=7,z=1.95-3.9*t,kk=t>0?Math.trunc(t*n-1e-9):0,ph=t*n-kk,lens=abs(sin(PI*ph))**.42,end=(kk===0&&ph<.5)||(kk===n-1&&ph>=.5)
 let r=((end?0:.22)+(end?1.2:.98)*lens)*(1+.04*sin(3*u+kk));r+=.008*(.5+.5*cos(90*ph))*lens
 return [.42*sin(t*2.6-1.1)+r*cos(u),.18*cos(t*3.1)+r*sin(u)*.82,z+.06*r*cos(u)*(kk%2?1:-1)]}
