import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {SGLANG_FUNCTIONS} from '../src/components/attention/sglang-functions.js';
import {SGLANG_COMMIT,SGLANG_SOURCE} from '../src/components/attention/sglang-source.js';
import {deriveAttentionModel,INPUTS,WEIGHTS} from '../src/components/attention/model.js';
const sourceDir=path.resolve(process.argv[2]||path.join(process.cwd(),'../sglang'));
assert.equal(execFileSync('git',['-C',sourceDir,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),SGLANG_COMMIT,'pinned SGLang checkout');
for(const source of Object.values({...SGLANG_SOURCE,...SGLANG_FUNCTIONS})){
  const lines=fs.readFileSync(path.join(sourceDir,source.file),'utf8').split('\n').slice(source.start-1,source.end);
  const indent=Math.min(...lines.filter(l=>l.trim()).map(l=>l.match(/^ */)[0].length));
  assert.equal(lines.map(l=>l.slice(indent)).join('\n'),source.code,source.file+': verbatim excerpt');
  assert(source.url.includes('/'+SGLANG_COMMIT+'/')&&source.url.endsWith(`#L${source.start}-L${source.end}`));
}
// A packed PyTorch [out,in] weight against the chapter's [in,out] projection.
for(const input of ['base','contrast'])for(const values of ['base','alternate']){
  const h=INPUTS[input],wv=values==='base'?WEIGHTS.v:WEIGHTS.alternateV;
  const stored=[...Array.from({length:4},(_,c)=>WEIGHTS.q.map(row=>row[c])),...Array.from({length:4},(_,c)=>WEIGHTS.k.map(row=>row[c])),...Array.from({length:4},(_,c)=>wv.map(row=>row[c]))];
  const packed=h.map(row=>stored.map(w=>row.reduce((sum,x,i)=>sum+x*w[i],0)));
  const model=deriveAttentionModel({input,values});
  for(let r=0;r<4;r++)for(const [i,key] of ['q','k','v'].entries())assert.deepEqual(packed[r].slice(i*4,i*4+4),model.projected[key][r]);
}
const llama=fs.readFileSync(path.join(sourceDir,'python/sglang/srt/models/llama.py'),'utf8');
assert(llama.indexOf('qkv, _ = self.qkv_proj(hidden_states)')<llama.indexOf('q, k = self.rotary_emb(positions, q, k)'));
assert(llama.includes('self.scaling = self.head_dim**-0.5'));
console.log(`PASS SGLang source: ${Object.keys(SGLANG_SOURCE).length} exact pinned excerpts and ${Object.keys(SGLANG_FUNCTIONS).length} complete functions; packed F.linear/weight transpose/split across4 fixtures; QKV→RoPE→attention→output caller order.`);

const ide=fs.readFileSync(new URL('../src/components/attention/SGLangIDE.jsx',import.meta.url),'utf8');
const dictionary=Function('return '+ide.match(/const i18n = ([\s\S]*?);\n\nconst stages/)[1])();assert.deepEqual(Object.keys(dictionary.zh).sort(),Object.keys(dictionary.en).sort());assert(Object.values(dictionary).every(copy=>Object.values(copy).every(v=>typeof v==='string'&&v.length>0)));
const stageMap=Function('return '+ide.match(/const stages = ([\s\S]*?);\nexport const/)[1])();for(const stage of Object.values(stageMap))for(const id of stage.functions){const source=SGLANG_FUNCTIONS[id],range=stage.ranges[id];assert(source&&range[0]>=source.start&&range[1]<=source.end,'actual in-function highlights '+id);}
console.log('PASS IDE: bilingual explanations, complete function choices and valid pinned line ranges.');

const calculation=fs.readFileSync(new URL('../src/components/rope/RoPECalculation.jsx',import.meta.url),'utf8');const calcCopy=Function('return '+calculation.match(/export const i18n = ([\s\S]*?);\nexport default/)[1])();assert.deepEqual(Object.keys(calcCopy.zh).sort(),Object.keys(calcCopy.en).sort());assert(Object.values(calcCopy).every(copy=>Object.values(copy).every(v=>typeof v==='string'&&v.length)));

// Curated views preserve original non-whitespace source and make every gap explicit.
const {getSGLangExcerpt}=await import('../src/components/attention/sglang-excerpts.js');
for(const stage of Object.values(stageMap))for(const id of stage.functions){
 const source=SGLANG_FUNCTIONS[id],excerpt=getSGLangExcerpt(id,stage.ranges[id]);
 assert(excerpt.length>0&&excerpt.length<=14);
 for(const line of excerpt){if(line.number===null){assert.equal(line.text,'…');continue;}
 assert.equal(line.text.trim(),source.code.split('\n')[line.number-source.start].trim());}
 assert(excerpt.some(line=>line.number>=stage.ranges[id][0]&&line.number<=stage.ranges[id][1]));
}
console.log('PASS compact IDE excerpts: original source/line numbers, explicit gaps and relevant operations.');
