import assert from 'node:assert/strict';
import fs from 'node:fs';
import katex from 'katex';
import { ATTENTION_DEFAULTS, INPUTS, WEIGHTS, FORMULAS, deriveAttentionModel, deriveKeyInspection, normalizeAttentionConfig, validAttentionConfig, deriveProjectionInspection, deriveScalingComparison, deriveRoPEInspection, deriveVarianceExplanation } from '../src/components/attention/model.js';
import { ROPE_DEFAULTS } from '../src/components/rope/model.js';
import { createShareHash, readSharedSettings, sanitizeSettings } from '../src/lib/experiment-sharing.js';
import { normalizeChapterHash } from '../src/lib/chapter-routing.js';
const close = (a, b, label = '') => assert(Math.abs(a - b) < 1e-10, `${label}: ${a} vs ${b}`);
const vclose = (a, b, label) => a.forEach((value, i) => close(value, b[i], label));
// Scalar row-column oracle, then independent complex-number rotation and direct exponentials.
const projectCell = (h, w, m, column) => h[m][0]*w[0][column] + h[m][1]*w[1][column] + h[m][2]*w[2][column] + h[m][3]*w[3][column];
const complexRotate = ([re, im], angle) => {
  const radius = Math.hypot(re, im), phase = Math.atan2(im, re) + angle;
  return [radius*Math.cos(phase),radius*Math.sin(phase)];
};
let cases = 0;
for (const input of ['base','contrast']) for (const values of ['base','alternate']) for (const causal of [false,true]) for (const rope of [false,true]) for (const scaled of [false,true]) for (const shift of [0,7,32]) for (let query=0;query<4;query++) {
  const config={input,values,causal,rope,scaled,shift,query}, model=deriveAttentionModel(config), h=INPUTS[input], wv=values==='base'?WEIGHTS.v:WEIGHTS.alternateV;
  for (let headId=0;headId<2;headId++) {
    const expectedQ=[0,1].map(c=>projectCell(h,WEIGHTS.q,query,headId*2+c));
    const q=rope?complexRotate(expectedQ,query+shift):expectedQ;
    vclose(model.heads[headId].selected.q,q,'Independent projection and polar rotation');
    const scores=Array.from({length:4},(_,n)=>{
      const originalK=[0,1].map(c=>projectCell(h,WEIGHTS.k,n,headId*2+c));
      const k=rope?complexRotate(originalK,n+shift):originalK;
      return (q[0]*k[0]+q[1]*k[1])/(scaled?Math.sqrt(2):1);
    });
    const exp=scores.map((score,n)=>causal&&n>query?0:Math.exp(score)), denominator=exp.reduce((a,b)=>a+b,0), expectedWeights=exp.map(value=>value/denominator);
    const row=model.heads[headId].selected;
    vclose(row.scores,scores,'Independent logits');vclose(row.weights,expectedWeights,'Direct softmax oracle');close(row.weights.reduce((a,b)=>a+b,0),1,'Row sum');
    const output=[0,1].map(c=>exp.reduce((sum,value,n)=>sum+value/denominator*projectCell(h,wv,n,headId*2+c),0));
    vclose(row.output,output,'Vector-valued PV');
    for(let key=0;key<4;key++) {
      const inspected=deriveKeyInspection(model,headId,key);
      close(inspected.raw,Math.hypot(...inspected.q)*inspected.signedProjection,'Signed projection interpretation');
      close(inspected.q[0]*(inspected.k[0]-inspected.projection[0])+inspected.q[1]*(inspected.k[1]-inspected.projection[1]),0,'Perpendicular projection residual');
      assert.equal(inspected.masked,causal&&key>query);
      if(inspected.masked){assert.equal(inspected.weight,0);assert.equal(inspected.exponential,0);vclose(inspected.term,[0,0],'Masked contribution');}
    }
  }
  const concat=model.heads.flatMap(head=>head.selected.output);
  const expectedFinal=Array.from({length:4},(_,c)=>concat[0]*WEIGHTS.o[0][c]+concat[1]*WEIGHTS.o[1][c]+concat[2]*WEIGHTS.o[2][c]+concat[3]*WEIGHTS.o[3][c]);
  vclose(model.selectedOutput,expectedFinal,'Both heads and output projection');
  const shifted=deriveAttentionModel({...config,shift:shift===32?0:shift+1});
  model.heads.forEach((head,i)=>vclose(head.selected.weights,shifted.heads[i].selected.weights,'Common position shift'));
  vclose(model.selectedOutput,shifted.selectedOutput,'Output shift invariance');cases++;
}
for (const input of ['base','contrast']) for (const values of ['base','alternate']) {
  const model=deriveAttentionModel({input,values});
  for (const kind of ['q','k','v']) for(let row=0;row<4;row++) for(let column=0;column<4;column++) {
    const trace=deriveProjectionInspection(model,kind,row,column);
    close(trace.result,projectCell(model.hidden,model.weights[kind],row,column),'Input-row x parameter-column');
    close(trace.terms.reduce((a,b)=>a+b,0),model.projected[kind][row][column],'Graphical product cells sum');
  }
  for (let query=0;query<4;query++) for(const causal of [true,false]) {
    const state=deriveAttentionModel({input,values,query,causal,rope:false});
    for(let head=0;head<2;head++) for(const comparison of deriveScalingComparison(state,head)) {
      const divisor=comparison.mode==='none'?1:comparison.mode==='sqrt'?Math.sqrt(2):2;
      close(comparison.divisor,divisor,'Scale choices');close(comparison.theoreticalStd,Math.sqrt(2)/divisor,'Analytical standard deviation');
      const logits=state.heads[head].selected.raw.map(value=>value/divisor), exps=logits.map((value,j)=>causal&&j>query?0:Math.exp(value)), sum=exps.reduce((a,b)=>a+b,0);
      vclose(comparison.weights,exps.map(value=>value/sum),'Three-divisor direct softmax');
      if(comparison.mode==='sqrt')vclose(comparison.weights,state.heads[head].selected.weights,'Standard scale comparison matches main computation');
    }
  }
}
// Independently reconstruct the visible RoPE arithmetic, including bypass/application.
for(const input of ['base','contrast'])for(const rope of [false,true])for(const shift of [0,7,32])for(let query=0;query<4;query++){
 const state=deriveAttentionModel({input,rope,shift,query});
 for(let head=0;head<2;head++)for(let key=0;key<4;key++){
  const inspected=deriveRoPEInspection(state,head,key);
  for(const pair of [inspected.q,inspected.k]){
   const expected=complexRotate(pair.input,pair.token+shift);
   vclose(pair.rotated,expected,'Visible RoPE polar oracle');
   close(pair.angle,pair.position*pair.theta,'Position to radians');
   close(pair.terms[0][0]+pair.terms[0][1],expected[0],'First numeric component');
   close(pair.terms[1][0]+pair.terms[1][1],expected[1],'Second numeric component');
   close(Math.hypot(...pair.input),Math.hypot(...pair.rotated),'RoPE preserves norm');
  }
  close(inspected.rawAfter,inspected.q.rotated.reduce((sum,x,i)=>sum+x*inspected.k.rotated[i],0),'Rotated dot');
  close(inspected.activeRaw,rope?inspected.rawAfter:inspected.rawBefore,'Preview versus applied dot');
 }
}
const spread=deriveVarianceExplanation();close(spread.mean,0);close(spread.variance,2);close(spread.std,Math.sqrt(2));
const outcomes=[];for(const q0 of [-1,1])for(const k0 of [-1,1])for(const q1 of [-1,1])for(const k1 of [-1,1])outcomes.push(q0*k0+q1*k1);
close(outcomes.reduce((sum,x)=>sum+x*x,0)/outcomes.length,spread.variance,'All16 equally likely independent Q/K sign inputs');
for(const trial of spread.trials)assert.equal(outcomes.filter(x=>x===trial.sum).length,trial.sum===0?8:4);
for(const dimension of [2,4,8]){
 const values=Array.from({length:2**dimension},(_,mask)=>Array.from({length:dimension},(_,i)=>(mask>>i)&1?1:-1).reduce((a,b)=>a+b,0));
 close(values.reduce((sum,x)=>sum+x,0)/values.length,0,'Exact zero mean');
 close(values.reduce((sum,x)=>sum+x*x,0)/values.length,dimension,'Independent sum variance');
 close(Math.sqrt(values.reduce((sum,x)=>sum+(x/Math.sqrt(dimension))**2,0)/values.length),1,'Root dimension restores std');
}
for(const item of spread.growth){close(item.std**2,item.variance);close(item.std/Math.sqrt(item.dimension),item.scaledStd);close(item.std/item.dimension,item.dimensionDividedStd);}
const handComparisons=deriveScalingComparison(deriveAttentionModel({...ATTENTION_DEFAULTS,query:1,rope:false}),0);
for(const comparison of handComparisons)close(comparison.weights[1],Math.exp(2.25/comparison.divisor)/(1+Math.exp(2.25/comparison.divisor)),'Hand-computed sqrt2 versus2 softmax');
assert(handComparisons[1].weights[1]>handComparisons[2].weights[1],'Dividing by2 is more uniform than dividing bysqrt2');
const first=deriveAttentionModel({...ATTENTION_DEFAULTS,query:0,rope:false});
vclose(first.heads[0].selected.weights,[1,0,0,0],'Hand fixture causal first row');
vclose(first.selectedOutput,[1.75,.125,1.375,.5],'Hand fixture full head/WO output');
const second=deriveAttentionModel({...ATTENTION_DEFAULTS,query:1,rope:false,scaled:false});
close(second.heads[0].selected.weights[1],Math.exp(2.25)/(1+Math.exp(2.25)),'Hand fixture unscaled softmax');
const a=deriveAttentionModel(ATTENTION_DEFAULTS),b=deriveAttentionModel({...ATTENTION_DEFAULTS,values:'alternate'});
a.heads.forEach((head,i)=>vclose(head.selected.weights,b.heads[i].selected.weights,'Changing only V preserves weights'));
assert(a.selectedOutput.some((value,i)=>Math.abs(value-b.selectedOutput[i])>.01),'Changing only V changes content');
for(const input of ['base','contrast'])for(const causal of [false,true])for(const rope of [false,true]) {
 const scaled=deriveAttentionModel({input,causal,rope,scaled:true}),plain=deriveAttentionModel({input,causal,rope,scaled:false});
 scaled.heads.forEach((head,i)=>head.rows.forEach((row,m)=>assert(Math.max(...row.weights)<=Math.max(...plain.heads[i].rows[m].weights)+1e-12,'Scaling reduces or preserves peak probability')));
}
assert(validAttentionConfig({...ATTENTION_DEFAULTS}));
for(const bad of [{...ATTENTION_DEFAULTS,query:4},{...ATTENTION_DEFAULTS,shift:.5},{...ATTENTION_DEFAULTS,rope:'yes'},{...ATTENTION_DEFAULTS,stage:'score'},{...ATTENTION_DEFAULTS,values:'unknown'}])assert(!validAttentionConfig(bad));
assert(validAttentionConfig(normalizeAttentionConfig({query:Infinity,causal:null,shift:999,input:'bad',extra:1})));
const legacyValues={'RoPE.config':{...ROPE_DEFAULTS,angle:90,distance:6283}};
const legacy='#rope?setup='+encodeURIComponent(JSON.stringify({v:1,values:legacyValues}));
assert.equal(normalizeChapterHash('#rope'),'#rope');
const migrated=normalizeChapterHash(legacy);assert(migrated.startsWith('#rope?'));assert.deepEqual(readSharedSettings('rope',migrated),legacyValues);
assert(normalizeChapterHash('#attention?section=rope-position').startsWith('#rope?'));
assert(normalizeChapterHash('#attention?section=attention-rope-calculation').includes('section=rope-calculation'));
assert.equal(normalizeChapterHash('#flash?section=flashattention-1'),'#flash?section=flashattention-1');
assert.deepEqual(sanitizeSettings('rope',legacyValues),legacyValues);
assert(createShareHash('rope',legacyValues).startsWith('#rope?'));
const combined={...legacyValues,'Attention.config':{...ATTENTION_DEFAULTS,query:0,values:'alternate'}};
assert.deepEqual(readSharedSettings('attention',createShareHash('attention',combined,'rope-position')),combined);
const source=fs.readFileSync(new URL('../src/components/Attention.jsx',import.meta.url),'utf8');
const match=source.match(/export const i18n = ([\s\S]*?);\n\nconst STAGES/);assert(match);
const copy=Function(`return (${match[1]})`)();assert.deepEqual(Object.keys(copy.zh).sort(),Object.keys(copy.en).sort());
for(const formula of Object.values(FORMULAS))katex.renderToString(formula,{throwOnError:true});
console.log(`PASS Attention: ${cases} complete configurations, scalar/polar/direct-softmax oracles, both heads/WO, masked keys, V-only invariance, geometric projection, common shifts, strict config, legacy routes/shares and ${Object.keys(copy.zh).length} bilingual keys.`);
