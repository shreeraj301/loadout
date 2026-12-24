import {FORMS} from '../../forms.generated.js'
import {build} from './mesh.js'
onmessage=({data:{id,key,sizes,ao,sign}})=>{const g=FORMS[id],made=sizes.map(n=>build(g.f,g,n,ao,sign));postMessage({key,made},made.flatMap(m=>[m.P.buffer,m.N.buffer,m.A.buffer,m.I.buffer]))}
