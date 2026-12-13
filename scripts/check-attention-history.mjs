import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import katex from 'katex';
import {derivePoolState} from '../src/components/model-loading/pool-model.js';
import {createShareHash,readSharedSettings,sanitizeSettings} from '../src/lib/experiment-sharing.js';
import {
  delta, deriveMlaModel, deriveKdaModel, validMlaConfig, validKdaConfig, MLA_DEFAULTS, KDA_DEFAULTS,
  normalizeRms, deriveGateProbe, REVIEW_DEFAULTS, REVIEW_FORMULAS, validReviewConfig,
  MEMORY_DEFAULTS, MEMORY_FORMULAS, MEMORY_INPUTS, causalConvTrace, deriveMemoryProbe, lingStateShape, validMemoryConfig,
} from '../src/components/attention/history-model.js';
import {historyCopy, reviewCopy, memoryCopy} from '../src/components/attention/history-content.js';

function checkHistory() {
  const eq=(a,b)=>{if(Array.isArray(a)){assert.equal(a.length,b.length);a.forEach((v,i)=>eq(v,b[i]));}else assert(Math.abs(a-b)<1e-11,a+' != '+b);};
  const mm=(a,b)=>a.map(r=>b[0].map((_,j)=>r.reduce((s,v,k)=>s+v*b[k][j],0)));
  const transpose=a=>a[0].map((_,j)=>a.map(r=>r[j]));
  let n=0;
  for(const tokens of [1,2,3,4,5,6])for(const query of [-1,-.4,0,.6,1])for(const rope of [false,true]){
   const m=deriveMlaModel({tokens,query,rope});n++;
   assert.equal(m.expandedCache.length,tokens);assert(m.expandedCache.every(r=>r.length===14));assert(m.latentCache.every(r=>r.length===4));
   assert.equal(m.expandedBytes,tokens*28);assert.equal(m.latentBytes,tokens*8);eq(m.scale,Math.sqrt(5));
   for(const h of m.heads){eq(h.scores,h.absorbedScores);eq(h.expandedOutput,h.absorbedOutput);eq(h.weights.reduce((a,b)=>a+b),1);assert(h.maxError<1e-12);
    const c=m.records.map(r=>r.c),keys=mm(c,transpose(m.weights.uk[h.id]));
    eq(keys,h.expanded.map(r=>r.k)); // independent batched multiplication path
    const headValues=mm(c,transpose(m.weights.uv[h.id])),out=mm([h.weights],headValues)[0];
    eq(out,h.expandedOutput);
    if(!rope)eq(h.badUp[0],h.badUp[1]);else assert(h.badUp[0].some((r,i)=>r.some((v,j)=>Math.abs(v-h.badUp[1][i][j])>.01)));
   }
  }
  let cases=0;
  for(const alpha0 of [.05,.3,.8,1])for(const alpha1 of [.05,.3,.95,1])for(const beta of [0,.5,1])for(const readKey of [0,1])for(let step=0;step<18;step++){
   const m=deriveKdaModel(step,{alpha0,alpha1,beta,readKey});cases++;
   for(const l of m.lanes){
    const k=l.k,v=l.v,b=l.beta,D=[[l.alpha[0],0],[0,l.alpha[1]]],IminusK=k.map((x,i)=>k.map((y,j)=>(i===j?1:0)-b*x*y));
    const baseline=mm(mm(l.before,D),IminusK).map((row,i)=>row.map((x,j)=>x+b*v[i]*k[j]));
    eq(baseline,l.after);
    eq(l.state,m.stage>=4?l.after:l.before);
    assert.equal(l.outputVisible,m.stage===5);
   }
   assert.equal(m.completed,m.token+(m.stage===5?1:0));assert.equal(m.written,m.token+(m.stage>=4?1:0));
  }
  const last=deriveKdaModel(17,KDA_DEFAULTS);eq(last.lanes[0].after,[[-1,0],[0,.3]]);eq(last.lanes[1].after,[[-1,0],[0,.95]]);
  eq(last.lanes[0].output,[0,.3]);eq(last.lanes[1].output,[0,.95]);
  assert(!validMlaConfig({...MLA_DEFAULTS,playing:true}));assert(!validKdaConfig({...KDA_DEFAULTS,beta:2}));
  assert.deepEqual(Object.keys(historyCopy.zh).sort(),Object.keys(historyCopy.en).sort());
  console.log('PASS attention history: '+n+' MLA absorption/cache/rotation fixtures; '+cases+' KDA staged states against transposed compact recurrence; independent hand oracles and bilingual/config coverage.');

  // Non-basis keys make D and kk^T noncommutative: catch transposition/order regressions.
  for (const k of [[.6,.8],[-.8,.6]]) for (const beta of [.2,.65,1]) {
   const before=[[.4,.7],[-.2,.3]],alpha=[.2,.9],v=[-.5,1.2],q=[.8,-.6];
   const d=[[alpha[0],0],[0,alpha[1]]],b=k.map((x,i)=>k.map((y,j)=>(i===j?1:0)-beta*x*y));
   const expected=mm(mm(before,d),b).map((row,i)=>row.map((x,j)=>x+beta*v[i]*k[j]));
   eq(delta(before,k,v,alpha,beta,q).after,expected);
   const wrong=mm(mm(before,b),d).map((row,i)=>row.map((x,j)=>x+beta*v[i]*k[j]));
   assert(expected.some((r,i)=>r.some((x,j)=>Math.abs(x-wrong[i][j])>.01)));
  }
  console.log('PASS 6 nonorthogonal KDA fixtures distinguish decay/update order.');
}

function checkReview() {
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
  assert.deepEqual(Object.keys(reviewCopy.zh).sort(),Object.keys(reviewCopy.en).sort());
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
}

function checkMemory() {
  const eq=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} != ${b}`);
  const x=[1,2,3,4,0,0,0,0];
  let cases=0;
  for(const filter of ['blend','difference'])for(const neighbor of [0,1])for(const readKey of [0,1])for(let t=0;t<8;t++){
   const cfg={filter,neighbor,readKey},m=deriveMemoryProbe(t,cfg);cases++;
   // Independent batch convolution and a closed-form recurrence oracle.
   const kernel=filter==='blend'?[1,2,3,4]:[0,0,-1,1];
   const z=x.map((_,i)=>kernel.reduce((sum,w,j)=>sum+w*(x[i-3+j]??0),0));
   eq(m.frame.z,z[t]);
   const state=z.slice(0,t+1).reduce((sum,value,i)=>sum+.5*(value/(1+Math.exp(-value)))*(.4**(t-i)),0);
   eq(m.frame.state,state);
   assert.deepEqual(m.frame.after.map(v=>v.value),[x[t-2]??0,x[t-1]??0,x[t]]);
   eq(Math.hypot(...m.key),1);
   if(neighbor===0)m.key.forEach(v=>eq(v,1/Math.sqrt(2)));else assert.deepEqual(m.key,[0,1]);
   assert.deepEqual(m.output,readKey===0?[10,20]:[30,40]);
  }
  const standard=causalConvTrace(x,[4,3,2,1]);
  assert.deepEqual(standard.map(f=>f.z),[4,11,20,30,20,11,4,0]);
  assert.deepEqual(standard[3].before.map(v=>v.value),[1,2,3]);
  assert.deepEqual(standard[3].after.map(v=>v.value),[2,3,4]);
  assert(!standard[3].after.some(v=>v.value===30));
  const futureChanged=causalConvTrace([1,2,3,4,99,98,97,96],[4,3,2,1]);
  assert.deepEqual(futureChanged.slice(0,4),standard.slice(0,4));
  const late=deriveMemoryProbe(7),removed=causalConvTrace([0,2,3,4,0,0,0,0],[4,3,2,1]);
  assert.equal(late.probeDirect,false);assert.equal(late.frame.z,0);assert(late.probeEffect>0);
  eq(late.probeEffect,standard[7].state-removed[7].state);
  assert.equal(standard[4].z,removed[4].z);assert.notEqual(standard[4].state,removed[4].state);
  assert.equal(deriveMemoryProbe(3,{...MEMORY_DEFAULTS,filter:'difference'}).probeDirect,false);
  assert.equal(deriveMemoryProbe(1,{...MEMORY_DEFAULTS,filter:'difference'}).probeDirect,true);
  for(const tp of [2,4,8]){
   const s=lingStateShape(tp),m=derivePoolState(5,{tp,pageSize:4,tokenCapacity:8});
   assert.deepEqual(s.temporal,[35,5,32/tp,128,128]);assert.deepEqual(s.conv,[35,5,3,12288/tp]);
   assert.deepEqual(s.temporal,m.ranks[0].pools.find(p=>p.id==='temporal').shape);
   assert.deepEqual(s.conv,m.ranks[0].pools.find(p=>p.id==='conv').shape);
   assert.equal(s.headBytes,65536);
  }
  eq(lingStateShape(4).temporalSlotBytes/1048576,17.5);eq(lingStateShape(4).convSlotBytes/1048576,.615234375);
  assert.equal(deriveMemoryProbe(-5).step,0);assert.equal(deriveMemoryProbe(Infinity).step,7);
  assert(!validMemoryConfig({...MEMORY_DEFAULTS,step:7}));assert(!validMemoryConfig({...MEMORY_DEFAULTS,readKey:3}));
  const share={'Attention.memoryConfig':{filter:'difference',neighbor:1,readKey:1}};
  assert.deepEqual(readSharedSettings('attention',createShareHash('attention',share,'attention-kda-conv')),share);
  assert.deepEqual(sanitizeSettings('attention',{'Attention.memoryConfig':{...MEMORY_DEFAULTS,step:3}}),{});
  assert.deepEqual(Object.keys(memoryCopy.zh).sort(),Object.keys(memoryCopy.en).sort());
  for(const f of Object.values(MEMORY_FORMULAS))katex.renderToString(f,{throwOnError:true});
  assert.deepEqual(MEMORY_INPUTS,x);
  console.log(`PASS memory discussion: ${cases} convolution/Key/read cases; independent batch & closed-form oracles; causality, raw-window rollover, indirect persistence, TP pool shapes, sharing, memoryCopy and math.`);
}

checkHistory();
checkReview();
checkMemory();
