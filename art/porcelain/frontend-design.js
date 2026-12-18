// Ribbed sphere.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const a=(.5+.5*cos(48*(u+v*.69)))**.4,w=cos(v)*(1.72+.15*a+.19*cos(5*u+v*3.6));return [w*cos(u),w*sin(u),(1.84+.1*a*cos(v))*sin(v)]}
