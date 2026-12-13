import assert from 'node:assert/strict';
import {delta,deriveMlaModel,deriveKdaModel,validMlaConfig,validKdaConfig,MLA_DEFAULTS,KDA_DEFAULTS} from '../src/components/attention/history-model.js';
import {historyCopy} from '../src/components/attention/history-content.js';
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
