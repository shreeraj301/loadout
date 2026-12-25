// What the visitor's browser keeps, how addresses resolve, and the six-slot kit. Pure rules from src/site/prefs.ts.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode,nextKit,routeOf,pathOf,sharedKit,SLOTS} from '../src/site/prefs.ts'

const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const ids=json('data/listing.json').skills
const aliases=Object.fromEntries(json('core/data/catalog.json').skills.filter(s=>ids.includes(s.id)).flatMap(s=>(s.aliases||[]).map(a=>[a,s.id])))
const at=id=>ids.indexOf(id)
const route=p=>routeOf(p,at,aliases,0)

test('Every skill has one address, and the address leads back to it',()=>{
 for(const [j,id] of ids.entries()){
  assert.deepEqual(route('/skills/'+id),{route:'skill',current:j})
  assert.equal(pathOf('skill',j,ids),'/skills/'+id)
 }
 assert.ok(Object.keys(aliases).length,'the catalogue lists aliases')
 for(const [alias,id] of Object.entries(aliases))assert.equal(route('/skills/'+alias).current,at(id),alias)
 assert.equal(route('/skills/absent').route,'missing')
 assert.equal(route('/unknown').route,'missing')
 assert.equal(route('/').route,'home')
})
test('Corrupt storage is a first visit with safe defaults',()=>{
 for(const val of [null,false,'broken',{version:2,mode:1},{version:1,mode:19,gate:-1.5}]){
  const p=decode(val,true)
  assert.equal(p.known,false,'the entrance shows')
  assert.equal(p.mode,0);assert.equal(p.gate,1);assert.equal(p.still,true);assert.equal(p.kit,null)
  assert.deepEqual(p.themes,[false,true,true,false])
 }
 assert.equal(decode({version:1,mode:3},false).known,true)
})
test('Nothing typed on the site is ever saved',()=>{
 const p=decode({version:1,mode:3,task:'secret',stackText:'secret',kit:['squeeze','squeeze',7]},false)
 assert.deepEqual(p.kit,['squeeze'])
 const saved=encode({choosing:false,mode:p.mode,gate:p.gate,kit:p.kit,themes:p.themes,still:p.still,task:'secret'})
 assert.deepEqual(Object.keys(saved).sort(),['gate','kit','mode','still','themes','version'])
 assert(!JSON.stringify(saved).includes('secret'))
 assert.equal(encode({...saved,choosing:true}).mode,-1,'still choosing: the entrance shows next time too')
})
test('A seventh skill is refused, never swapped in for one',()=>{
 const full=[0,1,2,3,4,5]
 assert.equal(SLOTS,6)
 assert.deepEqual(nextKit(full,6),{kit:full,full:true})
 assert.deepEqual(nextKit(full,2),{kit:[0,1,3,4,5],full:false})
 assert.deepEqual(nextKit([0],1),{kit:[0,1],full:false})
})

test('every small picture the menu and the entrance ask for is made by the build',()=>{
 const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),names=(f,key)=>[...read(f).match(new RegExp(`const ${key}=\\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map(m=>m[1])
 assert.deepEqual(names('ops/thumbs.mjs','MENU'),names('src/site/Shell.tsx','SWITCH_ART'))
 assert.deepEqual(names('ops/thumbs.mjs','ENTRANCE'),names('src/site/Gate.tsx','ART'))
})

test('a shared kit is read from its address, and anything not on Loadout is counted, never shown',()=>{
 const ids=['a','b','c','d','e','f','g'],at=id=>ids.indexOf(id),read=q=>sharedKit(q,at,{old:'b'})
 assert.equal(read(''),null);assert.equal(read('?with='),null)
 assert.deepEqual(read('?with=a,old,a, c ,nope,<b>'),{kit:[0,1,2],missing:2})
 assert.deepEqual(read('?with=a,b,c,d,e,f,g').kit.length,SLOTS)
})
test('the MCP pages have their own addresses, and nothing else under them does',()=>{
 assert.equal(route('/mcp').route,'mcp');assert.equal(route('/mcp/guide').route,'guide');assert.equal(route('/mcp/x').route,'missing')
 assert.equal(pathOf('guide',0,[]),'/mcp/guide');assert.equal(pathOf('mcp',0,[]),'/mcp')
})
