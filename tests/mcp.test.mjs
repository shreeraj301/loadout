// The MCP: what it suggests, what it refuses, and that both generations of the protocol get a proper answer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadSnapshot} from '../src/site/snapshot.server.ts'
import {mcpData} from '../src/mcp/build.ts'
import {engine} from '../src/mcp/engine.ts'
import {tools,TOOLS,LETTERS} from '../src/mcp/tools.ts'
import {answer,NOW} from '../src/mcp/server.ts'
import {readReport} from '../ops/daily.mjs'
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const rules=json('data/kits.json'),real=mcpData(loadSnapshot(),json('data/mine.json'),rules,json('data/stats.json').skills,'2026-12-25')
const passing=structuredClone(real);for(const s of passing.skills)for(const a of s.audits)a.status='Pass' // today's checks must not decide a test
const e=engine(passing),ids=k=>k.picked.map(p=>p.s.id)
const fake={find:async w=>w==='down'?null:[{id:'a/b/pricing',name:'pricing',source:'a/b',installs:1200}],skill:async id=>id==='x/y/none'?'none':id==='x/y/down'?null:{id,installs:5,files:[{path:'SKILL.md',letters:4400},{path:'go.sh',letters:9}],audits:[{provider:'Snyk',status:'fail'}]}}
const run=tools(e,fake).run

test('kits: the right skills for 60 written tasks',()=>{
 const {tune,blind}=json('tests/fixtures/kit-tasks.json'),bad=[]
 for(const t of [...tune,...blind]){
  const got=ids(e.kit({task:t.task}))
  if(!((t.want??[]).every(w=>got.includes(w))&&(!t.any||t.any.some(w=>got.includes(w)))&&!(t.not??[]).some(w=>got.includes(w))&&(!t.empty||!got.length)))bad.push(`${t.task} -> ${got}`)
 }
 assert.ok(bad.length<=3,bad.join('\n')) // 57 of 60
})
test('kits: a whole job gets a whole kit, one problem gets one or two skills',()=>{
 assert.ok(ids(e.kit({task:'build a landing page for my app'})).length>=4)
 for(const task of ['why is my site not showing up on Google','fix a crash in checkout','add subtitles to my video'])assert.ok(ids(e.kit({task})).length<=2,task)
})
test('kits: at most six, no job twice, nothing already installed, and the limits hold',()=>{
 for(const task of ['build a new saas website with animations, seo, copy, tests and a dashboard in react','ship a feature end to end']){
  const k=e.kit({task}),jobs=ids(k).map(i=>rules.skills[i].job);assert.ok(jobs.length<=6);assert.equal(new Set(jobs).size,jobs.length)
 }
 const have=e.kit({task:'build a landing page',installed:['frontend-design','nonsense']})
 assert.ok(!ids(have).includes('frontend-design')&&!ids(have).includes('hallmark'))
 assert.ok(e.kit({task:'build a landing page',max_tokens:3000}).total.all<=3000)
 assert.ok(!ids(e.kit({task:'build a landing page',leave_out:['copywriting']})).includes('copywriting'))
 assert.equal(ids(e.kit({task:'build a landing page',include:['tdd']}))[0],'tdd')
 assert.ok(!ids(e.kit({task:'my react app is slow',packages:['vue']})).includes('vercel-react-best-practices'))
})
test('safety: a failed check keeps a skill out, a clearance lets it in, and a new finding ends the clearance',()=>{
 const one=structuredClone(passing),s=one.skills.find(x=>x.id==='brainstorming'),kit=()=>engine(one).kit({task:'brainstorm a rough idea',include:['brainstorming']})
 s.audits=[{provider:'Snyk',status:'Fail',findings:['E004']}];assert.ok(ids(kit()).includes('brainstorming'));assert.match(kit().picked[0].note,/cleared by Loadout/)
 s.audits[0].findings=['E004','E999'];assert.ok(!ids(kit()).includes('brainstorming'))
 s.audits=[{provider:'Socket',status:'Fail'}];assert.ok(!ids(kit()).includes('brainstorming'))
 const t=one.skills.find(x=>x.id==='tdd');t.audits=[{provider:'Snyk',status:'Fail'}];assert.ok(!ids(engine(one).kit({task:'write tests first',include:['tdd']})).includes('tdd'))
})
test('commands: one line for each repository, for the agent that asked, and nothing that a shell could read as more',()=>{
 const c=e.install([e.get('copywriting'),e.get('seo-audit'),e.get('taste-skill')],'codex')
 assert.deepEqual(c,['npx skills add coreyhaines31/marketingskills --skill copywriting --skill seo-audit -a codex -y','npx skills add leonxlnx/taste-skill --skill design-taste-frontend -a codex -y'])
 for(const s of real.skills)assert.match(s.repo+' '+s.name,/^[\w.-]+\/[\w.-]+ [\w.-]+$/,s.id)
})
test('data: every skill on the site or waiting for its day has rules, so it can be put in a kit',()=>{
 for(const id of [...json('data/listing.json').skills,...json('data/queue.json').skills.map(q=>q.id),...json('data/mine.json').skills.map(s=>s.id)])assert.ok(rules.skills[id],`data/kits.json has no rules for ${id}`)
})
test('data: every rule names a kind that exists, and the estimate for unmeasured skills fits the measured ones',()=>{
 for(const [id,r] of Object.entries(rules.skills))for(const k of Object.keys(r.kinds))assert.ok(rules.kinds[k],`${id}: ${k}`)
 const of=json('core/data/catalog.json').skills.map(s=>[s.contents.files.find(f=>f.path==='SKILL.md')?.bytes,(s.usage.alwaysLoaded.tokens??0)+(s.usage.onTrigger.tokens??0)]).filter(([b,t])=>b&&t).map(([b,t])=>b/t).sort((a,b)=>a-b)
 assert.ok(Math.abs(of[of.length>>1]-LETTERS)<.2)
})
test('tools: skills.sh is labelled, and its absence is said out loud',async()=>{
 assert.match((await run('find_skills',{query:'pricing'})).text,/Not checked by Loadout[\s\S]*a\/b\/pricing/)
 assert.match((await run('find_skills',{query:'down'})).text,/could not be reached/)
 assert.match((await run('check_skill',{skill:'x/y/z'})).text,/roughly 1\.0k tokens[\s\S]*1 script[\s\S]*Snyk: FAIL[\s\S]*Read the report/)
 assert.match((await run('check_skill',{skill:'x/y/none'})).text,/Neither Loadout nor skills\.sh/);assert.match((await run('check_skill',{skill:'x/y/down'})).text,/could not be reached/)
 assert.match((await run('build_kit',{task:'knit me a sweater'})).text,/None of Loadout/)
})
test('reports: the findings are read from the page',()=>assert.deepEqual(readReport('<p>HIGH W007: x</p><b>E004</b><i>COMMAND_EXECUTION</i><script>W999</script> W007'),['COMMAND_EXECUTION','E004','W007']))

const ask=(body,head={},method='POST')=>answer(new Request('https://l/mcp',{method,headers:{'content-type':'application/json',...head},...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})}),tools(e,fake))
const rpc=(method,params,id=1)=>({jsonrpc:'2.0',id,method,...(params?{params}:{})}),meta={_meta:{'io.modelcontextprotocol/protocolVersion':NOW}}
const now=(m,name)=>({'mcp-protocol-version':NOW,'mcp-method':m,...(name?{'mcp-name':name}:{})})
test('protocol, 2026-07-28: discover, list, call, and every header is held to the request',async()=>{
 const d=await (await ask(rpc('server/discover',meta),now('server/discover'))).json();assert.deepEqual(d.result.supportedVersions,[NOW]);assert.equal(d.result.resultType,'complete');assert.equal(d.result.cacheScope,'public')
 const call={...rpc('tools/call',{...meta,name:'build_kit',arguments:{task:'write tests first'}})}
 const ok=await (await ask(call,now('tools/call','build_kit'))).json();assert.equal(ok.result.isError,false);assert.match(ok.result.content[0].text,/tdd/)
 assert.equal((await (await ask(call,now('tools/call','=?base64?YnVpbGRfa2l0?='))).json()).result.isError,false)
 for(const h of [now('tools/list','build_kit'),now('tools/call','other'),now('tools/call'),{'mcp-protocol-version':'2025-11-25','mcp-method':'tools/call','mcp-name':'build_kit'}]){const r=await ask(call,h);assert.equal(r.status,400);assert.equal((await r.json()).error.code,-32020)}
 const v=await ask(rpc('tools/list',{_meta:{'io.modelcontextprotocol/protocolVersion':'2030-01-01'}}),{'mcp-protocol-version':'2030-01-01','mcp-method':'tools/list'});assert.equal(v.status,400);assert.deepEqual((await v.json()).error.data.supported,[NOW])
 const n=await ask(rpc('resources/list',meta),now('resources/list'));assert.equal(n.status,404);assert.equal((await n.json()).error.code,-32601)
})
test('protocol, the handshake before it: initialize, notifications, list and call',async()=>{
 const i=await (await ask(rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'t',version:'1'}}))).json();assert.equal(i.result.protocolVersion,'2025-06-18');assert.equal(i.result.resultType,undefined)
 assert.equal((await (await ask(rpc('initialize',{protocolVersion:'1999-01-01'}))).json()).result.protocolVersion,'2025-11-25')
 assert.equal((await ask({jsonrpc:'2.0',method:'notifications/initialized'})).status,202)
 assert.equal((await (await ask(rpc('tools/list'),{'mcp-protocol-version':'2025-06-18'})).json()).result.tools.length,TOOLS.length)
})
test('protocol: what it turns away',async()=>{
 assert.equal((await ask('{nope')).status,400);assert.equal((await ask([rpc('ping')])).status,400);assert.equal((await ask(null,{},'GET')).status,405)
 assert.equal((await ask(rpc('ping'),{origin:'null'})).status,403);assert.equal((await ask(rpc('ping'),{origin:'https://claude.ai'})).status,200)
 assert.equal((await ask('"'+'x'.repeat(70000)+'"')).status,413)
 for(const a of [{},{task:'ab'},{task:'x'.repeat(501)},{task:'fine task',agent:'vim'},{task:'fine task',max_tokens:1.5},{task:'fine task',installed:'tdd'},{task:'fine task',extra:1}]){
  const r=await (await ask(rpc('tools/call',{name:'build_kit',arguments:a}))).json();assert.equal(r.result.isError,true,JSON.stringify(a))
 }
})
