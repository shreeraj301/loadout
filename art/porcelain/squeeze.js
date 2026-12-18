// Ribbed torus.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const r=.49+.16*(.5+.5*cos(58*u))**.32+.15*cos(2*u),w=1.17+r*cos(v+u*.6);return [w*cos(u),w*sin(u),r*sin(v+u*.6)+.23*cos(2*u)]}
