// Twisted ribbed column.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const w=cos(v)**.45*(1.2+.28*cos(4*u+2.6*v)+.055*cos(60*(u+v*.65)))*(1-.26*cos(3.4*v));return [w*cos(u),w*sin(u),sin(v)*1.92]}
