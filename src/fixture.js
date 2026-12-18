// The snapshot is compiled into this module by ops/assemble.mjs (step 1, 18 Dec): loadout-core's records, the daily
// stats, the site's own copy and the art registry, in data/listing.json's order. Nothing about a skill is written here.
const snapshot=__LOCAL_SNAPSHOT__
const sampleRows=snapshot.skills
const FORMS=__FORMS__
const FOCUS=snapshot.focus
const at=id=>sampleRows.findIndex(r=>r.id===id)
// tokens: what loads with the kit, plus what the skill adds when it fires (both estimates, in thousands)
const total=r=>((r.tokens.always??0)+(r.tokens.fires??0))/1000
const skills=sampleRows.map(r=>[r.id,r.maker,r.installs??'Not listed',r.stars??'Not listed',total(r),r.repo,new RegExp(r.matcher,'i'),r.summary])
const records=sampleRows.map(r=>[r.first??'Not listed',r.category,r.intro,r.example,r.ships,r.shell,r.network,r.audits.map(a=>a.status),r.history])
const directory=sampleRows.map(r=>r.source)
const stamps=sampleRows.map(r=>r.revision||r.id)
const changes=sampleRows.map(r=>r.history)
const principles=sampleRows.map(r=>r.rules.map(x=>x.text))
const medals=sampleRows.map(r=>r.art.seal)
// Visual weight (Equilibrium, the shelf, the earth shader): real token totals run from under 1k to near 30k,
// so the weights follow a log scale that keeps 700 and 6,200 both readable.
const weightOf=j=>Math.min(4,Math.max(.5,.7+.8*Math.log2(Math.max(1,skills[j][4]*1000)/700)))
