// Pierced wave.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const r=.61+.19*cos(3*u)+.055*cos(2*v+u*2),w=1.28+.08*sin(3*u)+r*cos(v);return [w*cos(u),w*sin(u),r*sin(v)+.66*sin(3*u)]}
