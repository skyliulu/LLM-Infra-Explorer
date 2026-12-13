import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {deriveMlaModel,normalizeRms,MLA_DEFAULTS} from '../src/components/attention/history-model.js';
import {deriveGateProbe,REVIEW_DEFAULTS,REVIEW_FORMULAS,validReviewConfig} from '../src/components/attention/review-model.js';
import {i18n} from '../src/components/attention/review-content.js';
import katex from 'katex';

const eq=(a,b,tol=1e-10)=>Array.isArray(a)?(assert.equal(a.length,b.length),a.forEach((v,i)=>eq(v,b[i],tol))):assert(Math.abs(a-b)<tol,`${a} != ${b}`);
eq(normalizeRms([3,4],0).values,[3/Math.sqrt(12.5),4/Math.sqrt(12.5)]);
eq(normalizeRms([30,40],0).values,normalizeRms([3,4],0).values);
eq(normalizeRms([0,0]).values,[0,0]);

let mla=0;
for(const tokens of [1,3,6])for(const query of [-1,.6,1])for(const rope of [false,true])for(const scale of [1,10]){
 const m=deriveMlaModel({tokens,query,rope},scale);mla++;
 for(const r of m.records){
  const expectedRaw=[.7*r.h[0]-.2*r.h[1]+.3*r.h[2]+.1*r.h[3],.1*r.h[0]+.6*r.h[1]-.4*r.h[2]+.2*r.h[3]].map(x=>x*scale);
  eq(r.rawC,expectedRaw);
  eq(r.c,expectedRaw.map(x=>x/Math.sqrt((expectedRaw[0]**2+expectedRaw[1]**2)/2+1e-6)));
 }
 for(const h of m.heads){
  eq(h.scores,h.contentScores.map((s,i)=>s+h.positionScores[i]));
  eq(h.scores,h.absorbedScores);eq(h.expandedOutput,h.absorbedOutput);
  assert(h.weights.every(x=>x>=0));eq(h.weights.reduce((a,b)=>a+b),1);
 }
 assert.equal(m.latentBytes,tokens*8);assert.equal(m.expandedBytes,tokens*28);
}
const normal=deriveMlaModel(MLA_DEFAULTS,1),ten=deriveMlaModel(MLA_DEFAULTS,10);
eq(ten.records[0].rawC,normal.records[0].rawC.map(x=>x*10));
eq(normal.records[0].c,ten.records[0].c,1e-4);
eq(normal.records[0].kr,ten.records[0].kr);

let gates=0;
for(const f of [-4,-2,0,2,4])for(const g of [-4,-2,0,2,4]){
 const m=deriveGateProbe({...REVIEW_DEFAULTS,forgetRaw:f,outputRaw:g});gates++;
 const a0=Math.exp(-5/(1+Math.exp(-f))),a1=Math.exp(-5/(1+Math.exp(2)));
 // Closed-form hand oracle for this fixed orthogonal-key specimen.
 eq(m.state,[[a0,4*a1],[1,a1]]);eq(m.rawOutput,[a0,1]);
 eq(m.gate,[1/(1+Math.exp(-g)),1/(1+Math.exp(-g))]);
 eq(m.state,deriveGateProbe({...m.config,outputRaw:4}).state);
 assert(m.alpha.every(a=>a>Math.exp(-5)&&a<1));
}
assert.notDeepEqual(deriveGateProbe(REVIEW_DEFAULTS).state,deriveGateProbe({...REVIEW_DEFAULTS,forgetRaw:4}).state);
assert.notDeepEqual(deriveGateProbe(REVIEW_DEFAULTS).gated,deriveGateProbe({...REVIEW_DEFAULTS,outputRaw:4}).gated);
assert(!validReviewConfig({...REVIEW_DEFAULTS,state:[[1]]}));assert(!validReviewConfig({...REVIEW_DEFAULTS,latentScale:2}));
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const formula of Object.values(REVIEW_FORMULAS))katex.renderToString(formula,{displayMode:true,throwOnError:true});

const source=JSON.parse(fs.readFileSync(new URL('../src/components/attention/review-source.json',import.meta.url)));
const sourceRoot=process.env.SGLANG_SOURCE_ROOT;
if(sourceRoot){
 for(const entry of Object.values(source.entries)){
  const original=execFileSync('git',['show',source.revision+':'+entry.path],{cwd:sourceRoot,encoding:'utf8'}).split('\n');
  for(const segment of entry.segments)assert.deepEqual(segment.lines,original.slice(segment.start-1,segment.start-1+segment.lines.length));
 }
 console.log('PASS original excerpts against pinned SGLang '+source.revision.slice(0,8));
}else console.log('Source checkout not supplied; exact-source check requires SGLANG_SOURCE_ROOT.');
console.log(`PASS discussion review: ${mla} coupled MLA cases, ${gates} F/G cases, scale/zero/shape boundaries, bilingual copy and LaTeX.`);
