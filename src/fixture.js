// The five preview records are compiled into this module by ops/assemble.mjs.
const sampleRows=__LOCAL_SNAPSHOT__
const skills=sampleRows.map(r=>[r.id,r.maker,r.installs??'Not listed',r.stars??'Not listed',r.tokens.total/1000,r.repo,new RegExp(r.matcher,'i'),r.summary])
const records=sampleRows.map(r=>[r.first??'Not listed',r.category,r.intro,r.example,r.ships,r.shell,r.network,r.audits,r.history])
const directory=sampleRows.map(r=>r.source)
const stamps=sampleRows.map(r=>r.revision)
const changes=sampleRows.map(r=>r.history)
const principles=sampleRows.map(r=>r.rules)
const medals=['/objects/seal0.webp','/objects/seal1.webp','/objects/seal2.webp','/objects/seal3.webp','/objects/seal4.webp','/objects/seal5.webp','/objects/seal6.webp','/objects/seal7.webp']

