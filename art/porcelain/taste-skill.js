// Trefoil knot with fine ribs.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;const p=h.knot(u),d=h.norm(h.minus(h.knot(u+.001),h.knot(u-.001))),g=h.norm(h.cross(d,[0,0,1])),k=h.cross(d,g),r=.463+.018*sin(14*v+u*12);return p.map((z,l)=>z+r*(g[l]*cos(v)+k[l]*sin(v)))}
