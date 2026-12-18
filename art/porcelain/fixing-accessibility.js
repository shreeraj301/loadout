// A passage: a ring whose inside narrows like a throat and flares at both lips.
// One expression: (u, t, v, h) => [x, y, z]. u runs round (0..2pi); t runs 0..1; v is t as an angle
// (pi*(t-.5) for open forms, t*2pi otherwise). h holds knot, norm, cross, minus. Same formula as loadout-art's inspector.js.
(u,t,v,h)=>{const {sin,cos,PI,hypot,min,max,abs}=Math;let cw=cos(v),sw=sin(v),hh=1.02*sw,rad=1.3+.5*cw*(1-.18*sw*sw);if(cw<0)rad+=.36*cw*(1-sw*sw)**1.4;rad+=.012*(.5+.5*cos(70*u))**3*max(0,cw)**2;return [rad*cos(u),rad*sin(u),hh*(1+.08*cw)]}
