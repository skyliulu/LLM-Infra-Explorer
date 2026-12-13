import assert from 'node:assert/strict';
import {derivePoolState,POOL_EVENTS,POOL_LAST,validPoolConfig,shapeLatex} from '../src/components/model-loading/pool-model.js';
import {i18n} from '../src/components/model-loading/pool-content.js';
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());assert.equal(POOL_LAST,138);
assert(shapeLatex([1,2]).includes('\\,'));
let cases=0;
for(const tp of [2,4,8])for(const pageSize of [1,4])for(const tokenCapacity of [4,8]){
 const cfg={tp,pageSize,tokenCapacity};assert(validPoolConfig(cfg));
 for(let step=0;step<=POOL_LAST;step++){
  cases++;const m=derivePoolState(step,cfg);
  assert.equal(m.ranks.length,tp);assert.equal(m.rowWidth,8+pageSize);
  assert.equal(m.allocatedTokens%pageSize,0);assert(m.allocatedTokens<=tokenCapacity);
  assert.equal(m.freePages+m.allocatedPages,tokenCapacity/pageSize);
  const state=m.ranks[0].pools.find(p=>p.id==='temporal');assert.deepEqual(state.shape,[35,5,32/tp,128,128]);assert.equal(state.dtype,'FP32');
  const conv=m.ranks[0].pools.find(p=>p.id==='conv');assert.deepEqual(conv.shape,[35,5,3,12288/tp]);assert.equal(conv.dtype,'BF16');
  const kv=m.ranks[0].pools.find(p=>p.id==='mla');assert.deepEqual(kv.shape,[tokenCapacity+pageSize,1,576]);assert.equal(kv.copies,7);
  for(const l of m.mlaLayers){assert.equal(l.cells.filter(c=>c.status==='valid').length,l.processed);assert.equal(l.cells.filter(c=>c.status==='padding').length,pageSize);assert.equal(l.cells.filter(c=>c.write).length,m.currentLayer?.id===l.id?(m.event.pass===0?3:1):0);}
  for(const l of m.kdaLayers){const seq=[11,12,13,201,202].slice(0,l.processed);assert.deepEqual(l.convSources,[null,null,null].concat(seq).slice(-3));}
  assert.equal(m.processedLength,Math.min(...m.mlaLayers.map(l=>l.processed),...m.kdaLayers.map(l=>l.processed)));
  assert.equal(m.mapping.filter(x=>x.valid).length,m.mappedLength);
  if(m.blocked){assert.equal(m.step,95);assert.equal(m.processedLength,4);assert.deepEqual(m.outputs,[201,202]);assert.equal(m.currentLayer,null);}
 }
}
const cfg={tp:4,pageSize:4,tokenCapacity:8};
const prepared=derivePoolState(5,cfg);assert(Object.values(prepared.poolReady).every(Boolean));assert.equal(prepared.mappedLength,0);assert.equal(prepared.storageBytes,95072768);
assert.deepEqual(derivePoolState(7,cfg).mapping.slice(0,3).map(x=>x.loc),[4,5,6]);
assert.equal(derivePoolState(7,cfg).mlaLayers[0].cells[4].status,'reserved');
const first=derivePoolState(50,cfg);assert.deepEqual(first.outputs,[201]);assert.equal(first.processedLength,3);assert(first.outputPending);
assert.equal(derivePoolState(51,cfg).newPages,0);assert(derivePoolState(51,cfg).outputPending);assert(!derivePoolState(52,cfg).outputPending);
assert.equal(derivePoolState(95,cfg).newPages,1);
const last=derivePoolState(138,cfg);assert.deepEqual(last.outputs,[201,202,203]);assert.equal(last.processedLength,5);assert(last.outputPending);
assert.equal(last.ranks[0].pools.find(p=>p.id==='temporal').capacityBytes,derivePoolState(5,{...cfg,tp:8}).ranks[0].pools.find(p=>p.id==='temporal').capacityBytes*2);
assert.equal(POOL_EVENTS.filter(e=>e.kind==='forward').length,126);
console.log('PASS Ling3 pools: '+cases+' snapshots; independent shape/precision, page allocation, per-layer history, recurrent/conv update, sampling feedback and exhaustion oracles.');
const {POOL_NATIVE,anatomyState,anatomyCopy}=await import('../src/components/model-loading/pool-anatomy.js');
for(const id of Object.keys(POOL_NATIVE))for(const lang of ['zh','en']){
 const a=anatomyState(first,id);assert.equal(a.axes.length,a.descriptor.shape.length);
 for(const axis of a.axes)assert(anatomyCopy[lang].axis[axis.key]?.length>10);
 for(const key of ['why','contents','reader','without'])assert(anatomyCopy[lang].pools[id][key]?.length>10);
}
assert.equal(anatomyState(last,'kvAllocator').liveShape[0],0);
assert.equal(anatomyState(last,'stateAllocator').example,'free_slots = [2, 3, 4]');
assert.equal(anatomyState(first,'request').example,'req_to_token[4, :] = [4, 5, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0]');
assert.equal(anatomyState(first,'temporal').field,'mamba_cache.temporal');
assert.deepEqual(anatomyState(first,'temporal').axes.map(a=>a.key),['kdaLayers','stateSlots','localHeads','valueDim','keyDim']);
console.log('PASS native pool anatomy: actual fields, axis order, all-pool bilingual purpose/content/writer/failure explanations, live allocator lists.');
const {deriveAddressState,ADDRESS_LOCS}=await import('../src/components/model-loading/slot-address.js');
const {reasoningCopy,reasoningMetrics}=await import('../src/components/model-loading/pool-reasoning.js');
for(let step=0;step<4;step++)for(let p=0;p<6;p++){
 const a=deriveAddressState(step,p);assert.equal(a.loc,ADDRESS_LOCS[p]);assert.equal(a.loc,a.page*4+a.offset);
 if(step<2)assert(a.mapping.every(x=>x===null));else assert.equal(a.mapping[p],a.loc);
 assert(a.slots.filter(x=>x.active).every(x=>x.id===a.loc&&step===3));
 assert(a.slots.filter(x=>x.hasKV).every(x=>x.kind==='prefix'));
}
for(const lang of ['zh','en'])for(const id of Object.keys(POOL_NATIVE))for(const key of ['why','alternative','tradeoff','condition'])assert(reasoningCopy[lang][id][key].length>25);
assert.equal(reasoningMetrics(first,'temporal').perLayerStateBytes,524288);
assert.equal(reasoningMetrics(first,'conv').perLayerConvBytes,18432);
assert.equal(reasoningMetrics(first,'mla').perMlaTokenBytes,1152);
console.log('PASS pool reasoning/addressing: page-table and flat-map equivalent locs, prefix vs pending suffix, native ID spaces, per-layer storage and alternative/condition coverage.');
