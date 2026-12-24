'use client'
// No page at this address, in each world's layout: 404 pressed into the paper, an empty turntable, an empty ring on the
// water, and three digits hanging from the beam.
import {useSite} from '../store'
import {Btn,Glyph} from '../ui'
import {useSpiral} from '../worlds/spiral/bridge'

export function Missing(){
 const {mode,visit}=useSite(),spiral=useSpiral()
 const words=<><h1>Not found</h1><p>There is no page at this address.</p></>,out=<Btn label="Library" onClick={()=>visit('library')} className="xbtn solid">Library<Glyph name="arrow" size={16}/></Btn>
 if((mode===1||mode===2)&&!spiral.failed)return <div className="wrap turnKit gone"><h1>Not found</h1><div className="kitFoot"><p>There is no page at this address.</p>{out}</div></div>
 if(mode===3)return <div className="hangStudy gone"><div className="hangSide" aria-hidden="true"><div className="trio"><div className="rod"/>{['lighter','main','heavier'].map((c,i)=><div className={'spot '+c} key={c}><span className="hung digit"><b>{i===1?0:4}</b></span></div>)}</div></div><article>{words}{out}</article></div>
 return <div className="wrap gone pressed"><b aria-hidden="true">404</b>{words}{out}</div>
}
