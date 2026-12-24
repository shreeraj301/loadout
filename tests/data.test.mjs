// Step 1 (18 Dec): the site's skills are data. These tests hold that line.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,cpSync,mkdtempSync,writeFileSync,symlinkSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {buildSnapshot,homeOrder,compact} from '../src/catalog.ts'

const root=fileURLToPath(new URL('..',import.meta.url))
const json=p=>JSON.parse(readFileSync(join(root,p),'utf8'))
const listing=json('data/listing.json'),registry=json('art/registry.json'),catalog=json('core/data/catalog.json')
const editorial=Object.fromEntries(listing.skills.map(id=>[id,json(`data/editorial/${id}.json`)]))
const inputs=(over={})=>({catalog,stats:json('data/stats.json'),listing,editorial,art:registry.skills,mobile:json('art/mobile.json'),...over})

test('Order and membership come from the listing, and identity travels with the id',()=>{
 const snap=buildSnapshot(inputs())
 assert.deepEqual(snap.skills.map(s=>s.id),listing.skills)
 const reversed=buildSnapshot(inputs({listing:{...listing,skills:[...listing.skills].reverse()}}))
 assert.deepEqual(reversed.skills.map(s=>s.id),[...listing.skills].reverse())
 for(const s of reversed.skills){
  const a=snap.skills.find(x=>x.id===s.id)
  assert.deepEqual(s.art,a.art,'art follows the id, not the position');assert.equal(s.installs,a.installs);assert.equal(s.compare,a.compare)
 }
})

test('Unknown numbers stay unknown and real ones are formatted, not invented',()=>{
 const stats=json('data/stats.json');delete stats.skills.squeeze // set here, because the daily job changes the real file
 stats.skills['emil-design-eng']={...stats.skills['emil-design-eng'],installs:547200,audits:[{provider:'Snyk',status:'warn'}]}
 const snap=buildSnapshot(inputs({stats}))
 const squeeze=snap.skills.find(s=>s.id==='squeeze')
 assert.equal(squeeze.installs,null);assert.equal(squeeze.stars,null);assert.equal(squeeze.first,null)
 const emil=snap.skills.find(s=>s.id==='emil-design-eng'),core=catalog.skills.find(r=>r.id==='emil-design-eng')
 assert.equal(emil.installs,'547.2K')
 assert.equal(emil.tokens.fires,core.usage.onTrigger.tokens)
 assert.ok(emil.audits.some(a=>a.status==='Warning'),'a warning from skills.sh shows as a warning')
 assert.equal(compact(547200),'547.2K');assert.equal(compact(1300000),'1.3M');assert.equal(compact(null),null)
})

test('Replacing the stats file changes the numbers without touching code',()=>{
 const stats=json('data/stats.json')
 stats.skills['emil-design-eng']={...stats.skills['emil-design-eng'],installs:600000,stars:70000}
 const emil=buildSnapshot(inputs({stats})).skills.find(s=>s.id==='emil-design-eng')
 assert.equal(emil.installs,'600K');assert.equal(emil.stars,'70K')
})

test('A gap in data or art fails the build, naming what is missing',()=>{
 const art={...registry.skills};delete art['taste-skill']
 assert.throws(()=>buildSnapshot(inputs({art})),/taste-skill: no entry in art\/registry.json/)
 const ed={...editorial,'squeeze':{...editorial.squeeze,compare:'nobody'}}
 assert.throws(()=>buildSnapshot(inputs({editorial:ed})),/squeeze: editorial "compare"/)
 assert.throws(()=>buildSnapshot(inputs({listing:{...listing,skills:[...listing.skills,'not-a-skill']}})),/not-a-skill: not in the catalogue/)
})

test("Herbarium's home: this week's three trending first, then by installs, ten at most",()=>{
 const snap=buildSnapshot(inputs())
 const byInstalls=[...snap.skills].sort((a,b)=>(b.installCount??-1)-(a.installCount??-1)).map(s=>s.id)
 assert.deepEqual(homeOrder(snap),byInstalls.slice(0,10))
 const home=homeOrder(snap)
 assert(!home.includes('squeeze')||home.at(-1)==='squeeze','unknown installs sort last')
 const trending=['squeeze','fixing-accessibility','taste-skill']
 const order=homeOrder({...snap,trending})
 assert.deepEqual(order.slice(0,3),trending);assert.equal(new Set(order).size,order.length)
 const many={skills:Array.from({length:14},(_,i)=>({...snap.skills[0],id:'s'+i,installCount:i})),trending:[]}
 assert.equal(homeOrder(many).length,10)
})

// Every page file under src/site: none may carry its own per-skill tables (ids, images, numbers, audit names).
const siteFiles=()=>execFileSync('git',['ls-files','src/site','app'],{cwd:root,encoding:'utf8'}).split('\n').filter(f=>/\.(ts|tsx)$/.test(f))
test('The pages hold no per-skill tables of their own',()=>{
 const ids=listing.skills
 for(const f of siteFiles()){
  const src=readFileSync(join(root,f),'utf8')
  for(const pattern of [/'\/objects\/form0\.webp'/,/'\/objects\/leaf\d/,/\[672,368/,/\[8,6,12,5,7/,/'Gen Agent Trust Hub','Socket','Snyk'/,/kit\.includes\(0\)/])
   assert.doesNotMatch(src,pattern,f)
  for(const id of ids)assert.doesNotMatch(src,new RegExp(`['"\`]${id}['"\`]`),`${f} names ${id}`)
 }
})

// The whole point: a new skill arrives as data and art files, and the build picks it up in all four worlds.
test('A skill added as files alone reaches all four worlds',{timeout:120000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'loadout-add-'))
 try{
  for(const p of ['src','ops','data','art','public','core/data'])cpSync(join(root,p),join(dir,p),{recursive:true})
  symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'junction')
  const id='3-statement-model',copy=(from,to)=>cpSync(join(dir,from),join(dir,to))
  const l=JSON.parse(readFileSync(join(dir,'data/listing.json'),'utf8'));l.skills.push(id)
  writeFileSync(join(dir,'data/listing.json'),JSON.stringify(l))
  writeFileSync(join(dir,`data/editorial/${id}.json`),JSON.stringify({intro:'Finds the right skill for a task.',example:'Find a skill for writing release notes',matcher:'find (a )?skill',compare:'squeeze',rules:['Search before installing.']}))
  copy('public/objects/seal0.webp','public/objects/seal-test.webp');copy('art/marks/squeeze.svg',`art/marks/${id}.svg`);copy('art/porcelain/squeeze.js',`art/porcelain/${id}.js`)
  const r=JSON.parse(readFileSync(join(dir,'art/registry.json'),'utf8'))
  r.skills[id]={...r.skills.squeeze,seal:'/objects/seal-test.webp',mark:`marks/${id}.svg`,porcelain:{...r.skills.squeeze.porcelain,module:`porcelain/${id}.js`}}
  writeFileSync(join(dir,'art/registry.json'),JSON.stringify(r))
  const build=()=>execFileSync(process.execPath,['--experimental-strip-types','--no-warnings','ops/build-data.mjs'],{cwd:dir,stdio:'pipe'})
  build()
  const snap=JSON.parse(readFileSync(join(dir,'src/site/snapshot.generated.json'),'utf8'))
  const added=snap.skills.find(s=>s.id===id)
  assert.ok(added,'it is in the snapshot every world reads')
  assert.match(JSON.stringify(added),/seal-test\.webp/)
  assert.match(readFileSync(join(dir,'src/site/forms.generated.js'),'utf8'),new RegExp(`"${id}":`),'its Porcelain form is in the inspector')
  // and a missing image stops the build
  rmSync(join(dir,'public/objects/seal-test.webp'))
  assert.throws(build,/seal-test\.webp/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('The rolling numbers read the same as the catalogue formats them',()=>{
 const f=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
 for(const n of [547200,1300000,914300,25100,108100,2500])assert.equal(f.format(n),compact(n))
 assert.match(readFileSync(join(root,'src/site/ui.tsx'),'utf8'),/v==null\)return <>Not listed<\/>/,'unknown stays words, never a rolling zero')
})

test('Skill pages stay still: every description and command fits its fixed space',()=>{
 for(const r of buildSnapshot(inputs()).skills){
  assert(r.intro.length<=100,`${r.id}: the description is ${r.intro.length} characters; two lines on a phone hold 100`)
  assert((r.install??'').length<=95,`${r.id}: the install command is ${r.install.length} characters; the box holds 95`)
 }
})
