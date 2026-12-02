import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import katex from 'katex';
import {deriveFFN,inspectFFN,validFFNConfig,normalizeFFNConfig,INPUTS,FFN_DEFAULTS,FORMULAS,matmul,DEEPSEEK,silu} from '../src/components/ffn/model.js';
import {i18n} from '../src/components/ffn/i18n.js';
import {SOURCE} from '../src/components/ffn/source.js';
const near=(a,b,t=1e-11)=>assert(Math.abs(a-b)<=t, a+' != '+b);
let count=0;
for(let layer=0;layer<61;layer++)for(const input of Object.keys(INPUTS))for(const delta of [-2,-1.5,-1,-.5,0,.5,1,1.5,2]){
 const c={layer,input,delta},m=deriveFFN(c),base=deriveFFN({...c,delta:0});
 assert(validFFNConfig(c));assert.equal(m.blocks.length,61);assert.equal(m.blocks.filter(b=>b.moe).length,58);
 assert.equal(m.moe,layer>=3);assert.equal(m.realWidth,m.moe?2048:18432);
 for(const calc of [m.dense,...m.experts]){
  const width=calc.kind==='dense'?6:3;assert.equal(calc.w.width,width);
  assert.equal(calc.g.length,3);assert.equal(calc.g[0].length,width);assert.equal(calc.f[0].length,4);
  const combined=calc.w.gate.map((r,i)=>[...r,...calc.w.up[i]]);
  assert.deepEqual(matmul(m.x,combined),calc.g.map((r,i)=>[...r,...calc.u[i]]));
  for(let i=0;i<3;i++)for(let j=0;j<width;j++){
   // Independent scalar expression using the tanh form of sigmoid.
   const expected=calc.g[i][j]*(1+Math.tanh(calc.g[i][j]/2))/2*calc.u[i][j];
   near(calc.z[i][j],expected);
  }
 }
 for(const r of [0,2]){assert.deepEqual(m.x[r],base.x[r]);assert.deepEqual(m.update[r],base.update[r]);assert.deepEqual(m.y[r],base.y[r]);}
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  near(m.y[i][j],m.r[i][j]+m.update[i][j]);
  if(m.moe)near(m.update[i][j],m.experts[0].f[i][j]+1.5*m.experts[1].f[i][j]+m.experts[2].f[i][j]);
 }
 const inspect=inspectFFN(m,{expert:'routed42',token:2,channel:5,output:3});
 assert.equal(inspect.calc.kind,m.moe?'routed42':'dense');assert.equal(inspect.col,m.moe?2:5);
 near(inspect.gateTerms.reduce((a,b)=>a+b,0),inspect.calc.g[2][inspect.col]);
 near(inspect.downTerms.reduce((a,b)=>a+b,0),inspect.calc.f[2][3]);
 count++;
}
for(const layer of [0,3])for(const row of deriveFFN({layer,input:'zero',delta:0}).y)assert(row.every(x=>x===0));
assert(silu(-1)<0);assert(silu(2)>1);assert(Math.abs(silu(2)*2-2*silu(1))>1);
for(const bad of [{...FFN_DEFAULTS,layer:-1},{...FFN_DEFAULTS,layer:1.5},{...FFN_DEFAULTS,delta:NaN},{...FFN_DEFAULTS,input:'bad'},{...FFN_DEFAULTS,playing:true},[],null])assert(!validFFNConfig(bad));
assert.deepEqual(normalizeFFNConfig({layer:99,input:'bad',delta:Infinity}),{...FFN_DEFAULTS,layer:60});
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const [key,value] of Object.entries(i18n.en))assert(!/[\u3400-\u9fff]/.test(value),'Untranslated English key: '+key);
for(const value of Object.values(FORMULAS))katex.renderToString(value,{throwOnError:true,strict:'error'});
// Compare original line identity if the sibling source checkout is available.
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),sg=process.env.SGLANG_SOURCE_DIR||path.resolve(repo,'../sglang');
if(fs.existsSync(sg))for(const s of Object.values(SOURCE)){
 const lines=fs.readFileSync(path.join(sg,'python/sglang/srt',s.path),'utf8').split('\n');
 s.code.forEach((line,i)=>assert.equal(line.trim(),lines[s.start+i-1].trim()));
}else console.log('Source checkout unavailable; exact-source check not run.');
assert.equal(DEEPSEEK.layers,61);assert.equal(DEEPSEEK.hidden,7168);
console.log('PASS FFN: '+count+' configs; packed/scalar arithmetic, row independence, Dense/MoE aggregation, zero/remap/validation, '+Object.keys(i18n.zh).length+' bilingual keys, strict math and available pinned source lines.');
