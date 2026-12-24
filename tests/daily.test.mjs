// The daily job must never put a wrong number, or a half-finished skill, on the site.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readPage,settle,release,readFront,worthAdding} from '../ops/daily.mjs'
import {buildSnapshot} from '../src/catalog.ts'

const read=p=>readFileSync(fileURLToPath(new URL('../'+p,import.meta.url)),'utf8'),json=p=>JSON.parse(read(p))
const page=read('tests/fixtures/skills-sh-page.html'),url='https://www.skills.sh/mattpocock/skills/tdd' // saved 24 Dec 2026

test('A skill page is read exactly',()=>{
 const p=readPage(page,url)
 assert.equal(p.installs,1392904);assert.equal(p.stars,356600);assert.equal(p.firstListed,'2026-02-10')
 assert.deepEqual(p.weekly,[35932,32876,28168,27037,28884,27625,27471,26329])
 assert.deepEqual(p.audits.map(a=>a.provider+' '+a.status),['Gen Agent Trust Hub pass','Socket pass','Snyk pass'])
 assert.equal(p.audits[2].report,'https://skills.sh/mattpocock/skills/tdd/security/snyk')
})

test('A page about another skill, or an empty one, gives nothing',()=>{
 assert.equal(readPage(page,'https://www.skills.sh/mattpocock/skills/other'),null)
 assert.equal(readPage('<title>not-a-skill</title>',url),null);assert.equal(readPage('',url),null)
})

test('A bad reading keeps the last good number and its date',()=>{
 const last={installs:900000,stars:10,firstListed:'2026-01-01',retrievedAt:'2026-12-23',audits:[]},p=n=>({...readPage(page,url),installs:n})
 assert.equal(settle(last,null,'now').row,last,'nothing read');assert.equal(settle(last,p(null),'now').row,last)
 assert.equal(settle(last,p(910000),'now').row.installs,910000)
 for(const n of [0,500000,9000000]){const s=settle(last,p(n),'now').row;assert.equal(s.installs,900000);assert.equal(s.retrievedAt,'2026-12-23')}
 let row=last;for(let d=0;d<3;d++)row=settle(row,p(500000+d*1000),'now').row
 assert.equal(row.installs,502000,'the same answer three days running is a correction');assert.equal(row.held,undefined)
 assert.equal(settle(undefined,null,'now').row,undefined,'never listed stays unknown, not zero')
})

test('Queued skills go out on their day and not before',()=>{
 const listing={skills:['a']},queue={skills:[{id:'c',on:'2026-12-29'},{id:'b',on:'2026-12-28'},{id:'d',on:'2026-12-30'}]}
 assert.deepEqual(release(listing,queue,'2026-12-27').out,[])
 const r=release(listing,queue,'2026-12-29');assert.deepEqual(r.listing.skills,['a','b','c']);assert.equal(r.waiting,1)
})

test('Every day of the queue builds: art, copy and record are all there',()=>{
 const queue=json('data/queue.json'),registry=json('art/registry.json')
 for(const day of new Set(queue.skills.map(q=>q.on))){
  assert.match(day,/^20\d\d-\d\d-\d\d$/)
  const {listing}=release(json('data/listing.json'),queue,day)
  const editorial=Object.fromEntries(listing.skills.map(id=>[id,json(`data/editorial/${id}.json`)]))
  buildSnapshot({catalog:json('core/data/catalog.json'),stats:json('data/stats.json'),listing,editorial,art:registry.skills,mobile:json('art/mobile.json')})
 }
})

test('The front page list survives quotes and brackets, and one repository cannot fill it',()=>{
 const s=(id,source,n)=>({source,skillId:id,name:id+' "[x]"',installs:n*10,weeklyInstalls:[0,0,1,n,n,n,n,n*2]})
 const list=[s('a','o/one',50),s('b','o/one',40),s('c','o/one',30),s('d','o/two',20),s('have','o/two',90)]
 const html=`<script>self.__next_f.push([1,${JSON.stringify('5:[{"initialSkills":'+JSON.stringify(list)+',"totalSkills":9}]')}])</script>`
 assert.deepEqual(readFront(html),list);assert.equal(readFront('<p>changed</p>'),null)
 const w=worthAdding(readFront(html),new Set(['have']))
 assert.deepEqual(w.map(x=>x.id),['a','b','d']);assert.equal(w[0].change,100);assert.equal(w[0].weeksListed,6)
})
