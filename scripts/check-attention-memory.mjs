import assert from 'node:assert/strict';
import katex from 'katex';
import {MEMORY_DEFAULTS,MEMORY_FORMULAS,MEMORY_INPUTS,causalConvTrace,deriveMemoryProbe,lingStateShape,validMemoryConfig} from '../src/components/attention/memory-model.js';
import {derivePoolState} from '../src/components/model-loading/pool-model.js';
import {i18n} from '../src/components/attention/memory-content.js';
import {createShareHash,readSharedSettings,sanitizeSettings} from '../src/lib/experiment-sharing.js';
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
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const f of Object.values(MEMORY_FORMULAS))katex.renderToString(f,{throwOnError:true});
assert.deepEqual(MEMORY_INPUTS,x);
console.log(`PASS memory discussion: ${cases} convolution/Key/read cases; independent batch & closed-form oracles; causality, raw-window rollover, indirect persistence, TP pool shapes, sharing, i18n and math.`);
