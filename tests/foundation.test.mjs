import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decodePreference,address,identify,ids,worlds,gates,startingKit} from '../src/session.ts'
test('Both build modes address the same skill across every direction',()=>{
 assert.equal(worlds.length*gates.length,16)
 for(const [current,id] of ids.entries()){
  const key='/skills/'+id
  assert.equal(address({route:'skill',current}),key)
  for(const href of [key,'#'+key])assert.deepEqual(identify(href),{route:'skill',current})
 }
 assert.equal(identify('/skills/design-taste-frontend').current,ids.indexOf('taste-skill'))
})
test('Corrupt storage and unknown paths have safe defaults',()=>{
 for(const val of [null, false, {version:1,mode:19,gate:-1},'broken']){
  const p=decodePreference(val,true)
  assert.equal(p.mode,-1)
  assert.equal(p.gate,1)
  assert.equal(p.still,true)
 }
 assert.equal(identify('/skills/absent').route,'home')
 assert.equal(identify('/unknown').route,'home')
})
test('Private drafts never go in the preference object',()=>{
 const p=decodePreference({version:1,mode:3,task:'secret',stackText:'secret',kit:['squeeze','squeeze','absent']},false)
 assert.equal(p.mode,3)
 assert.deepEqual(p.kit,['squeeze'])
 assert(!JSON.stringify(p).includes('secret'))
 assert.deepEqual(decodePreference({...p,kit:[]},false).kit,[])
})
test('Added skills resolve everywhere and the review still starts with the starting kit',()=>{
 for(const id of ids)assert.equal(address(identify('/skills/'+id)),'/skills/'+id)
 assert.equal(identify('/skills/algorithmic-art').current,ids.indexOf('algorithmic-art'))
 assert.deepEqual(decodePreference(null,false).kit,[...startingKit])
 assert.deepEqual(decodePreference({version:1,kit:['algorithmic-art','squeeze']},false).kit,['algorithmic-art','squeeze'])
})
test('The reader refuses a seventh skill instead of evicting one',()=>{
 const src=readFileSync(new URL('../src/experience.js',import.meta.url),'utf8')
 assert.match(src,/kit\.length>=SLOTS\)\{fullKit\(j\);return false\}/)
 assert.match(src,/const SLOTS=6/)
})
