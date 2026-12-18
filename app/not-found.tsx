'use client'
import {useSite} from '../src/site/store'
import {Btn,Glyph} from '../src/site/ui'
// A designed 404 comes with the launch pass; for now it says what happened and offers the way back.
export default function NotFound(){
 const {visit}=useSite()
 return <div className="wrap utility missing"><div className="utilityhead"><h1>Not found</h1></div><div className="workbench"><p>There is no page at this address.</p><Btn label="Library" onClick={()=>visit('library')} className="xbtn solid">Library<Glyph name="arrow" size={16}/></Btn></div></div>
}
