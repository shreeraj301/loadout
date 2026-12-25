// Measures Shreeraj's own skills that are not on the site yet, the way core measures the others, for the MCP.
//   node --experimental-strip-types ops/mine.ts <a clone of shreeraj301/claude-skills>   ->   data/mine.json
import {writeFileSync} from 'node:fs'
import {execSync} from 'node:child_process'
import {analyzeSkill,TOKENIZER} from '../core/src/sync/analyze.ts'
const repo=process.argv[2],text:Record<string,[string,string]>={
 'state-sheet':['Design','List every state a screen needs, from empty to offline, with the words for each one.'],
 'drift-guard':['Design','Check new UI against the tokens, components and screens the product already has.'],
 'handoff-set':['Workflow','Turn a coded prototype into a handoff that says what is real, what is mock and what is dead.'],
 'taste-lock':['Design','Keep a record of the designs you approved and rejected, so rejected ones stay gone.'],
 'receipts':['Research','Check interview quotes word for word against the transcripts and recount claims like “most users”.'],
 'agent-legible':['AI & Agents','Run real tasks on a site the way an AI agent sees it, then fix what blocks it.'],
 'wayfind':['Frontend','Ask three things of every screen: where am I, how do I go on, and what does Back do.'],
 'real-case-study':['Writing & Marketing','Get interviewed for the cuts and failures a case study usually leaves out, then write it in your voice.'],
}
const commit=execSync('git rev-parse HEAD',{cwd:repo}).toString().trim(),measured=execSync('git log -1 --format=%cs',{cwd:repo}).toString().trim()
const seen=(f:{state:string,detail:string|null})=>f.state==='none-observed'?'None seen':(f.detail??'Observed').replace(/\s*\(.*\)\s*$/,'')
const skills=Object.entries(text).map(([id,[category,intro]])=>{
 const a=analyzeSkill(repo,`plugins/${id}/skills/${id}/SKILL.md`)
 return {id,maker:'Shreeraj Narwade',category,intro,summary:a.description,repo:'shreeraj301/claude-skills',install:`npx skills add shreeraj301/claude-skills --skill ${id}`,
  licence:a.licenceField,ships:`${a.files.length} files, ${a.files.filter(f=>f.kind==='script').length} scripts`,shell:seen(a.shell),network:seen(a.network),
  tokens:{always:a.tokens.alwaysLoaded,fires:a.tokens.onTrigger}}
})
writeFileSync('data/mine.json',JSON.stringify({commit,date:measured,tokenizer:TOKENIZER,skills},null,1)+'\n')
console.log(skills.map(s=>`${s.id} ${s.tokens.always}+${s.tokens.fires}, ${s.ships}, ${s.shell}, ${s.network}`).join('\n'))
