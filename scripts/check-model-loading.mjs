import assert from 'node:assert/strict';
import {FILES,FOLDERS,TENSORS,deriveLoading,deriveExperts,layerType,validConfig} from '../src/components/model-loading/model.js';
import {i18n} from '../src/components/model-loading/content.js';
import {sanitizeSettings} from '../src/lib/experiment-sharing.js';
assert.equal(FILES.length,119);assert.equal(new Set(FILES.map(f=>f.name)).size,119);
assert.equal(FILES.filter(f=>f.kind==='shard').length,96);
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const f of [...FILES,...FOLDERS])for(const lang of ['zh','en'])assert(i18n[lang].fileDescriptions[f.kind]?.length===2,f.name);
assert.equal(Array.from({length:93},(_,i)=>layerType(i)).filter(x=>x==='MLA').length,24);
assert.equal(layerType(0),'KDA');assert.equal(layerType(3),'MLA');assert.equal(layerType(92),'MLA');
let cases=0;
for(const tensor of Object.keys(TENSORS))for(const tp of [1,2,4,8,16]){
 const intervals=[];
 for(let rank=0;rank<tp;rank++)for(let step=0;step<5;step++)for(const missing of [false,true])for(const cache of [false,true])for(const warm of [false,true]){
  const m=deriveLoading({tensor,tp,rank},step,missing,cache,warm);cases++;
  assert.equal(m.localBytes*tp,m.globalBytes);
  assert.equal(m.end-m.start,m.t.rows/tp);
  assert.equal(m.targetRows,m.t.rows/tp*m.t.parts.length);
  assert.equal(m.ready,!missing&&step===4&&cache&&warm);
  if(m.blocked){assert.equal(m.phase,2);assert(!m.loaded&&!m.written&&!m.ready);}
  if(step===4&&!missing&&cache&&warm)assert(m.ready);
  if(step===4&&!missing&&!cache&&warm)assert(!m.ready&&!m.warm);
 }
 for(let rank=0;rank<tp;rank++){const m=deriveLoading({tensor,tp,rank});intervals.push([m.start,m.end]);}
 assert.equal(intervals[0][0],0);assert.equal(intervals.at(-1)[1],TENSORS[tensor].rows);
 for(let i=1;i<tp;i++)assert.equal(intervals[i-1][1],intervals[i][0]);
}
// Independent hand-calculated byte and row expectations from checkpoint header.
const q=deriveLoading({tensor:'q',tp:4,rank:2},3);
assert.deepEqual([q.start,q.end,q.shardRows,q.targetRows,q.localBytes/1048576],[6144,9216,3072,12288,42]);
assert.equal(deriveLoading({tensor:'embed',tp:8,rank:7}).start,143360);
assert.equal(deriveLoading({tensor:'embed',tp:4,rank:0}).filename,'model-00094-of-000096.safetensors');
for(const ep of [1,2,4,8])for(let id=0;id<896;id++){
 const m=deriveExperts(ep,id);assert.equal(m.ranks.filter(r=>r.selected).length,1);assert.equal(m.owner*m.local+m.localId,id);assert.equal(m.local*ep,896);cases++;
}
assert.deepEqual([deriveExperts(4,224).owner,deriveExperts(4,224).localId],[1,0]);
assert(!validConfig({tensor:'q',tp:4,rank:4}));assert(!validConfig({tensor:'q',tp:3,rank:0}));
assert(!validConfig({tensor:'q',tp:4,rank:0,step:4}));
assert.deepEqual(sanitizeSettings('modelloading',{'ModelLoading.config':{tensor:'q',tp:4,rank:4},'ModelLoading.ep':3,'ModelLoading.expert':896}),{});
console.log(`PASS model loading: ${cases} layout/readiness/failure cases; 119 file entries; K3 layer map; independent slice oracles; EP ownership; bilingual coverage; share validation.`);

const {deriveFleet,capacityEstimate,PACKAGE_BYTES,BF16_ESTIMATE_BYTES}=await import('../src/components/model-loading/model.js');
const {CODE_FILES}=await import('../src/components/model-loading/code-files.js');
const fleet=deriveFleet(3);
assert.equal(fleet.length,16);assert.equal(new Set(fleet.map(r=>`${r.node}:${r.gpu}`)).size,16);
assert.deepEqual(fleet.filter(r=>r.node===1).map(r=>r.rank),[8,9,10,11,12,13,14,15]);
assert.deepEqual(fleet[3].tensors.map(x=>[x.start,x.end,x.bytes/1048576]),[[2304,3072,10.5],[6336,8448,28.875],[30720,40960,140]]);
for(const key of ['q','gate','embed']){
 const entries=fleet.map(r=>r.tensors.find(x=>x.id===key));
 assert.equal(entries[0].start,0);assert.equal(entries.at(-1).end,TENSORS[key].rows);
 for(let i=1;i<entries.length;i++)assert.equal(entries[i-1].end,entries[i].start);
 assert.equal(entries.reduce((s,x)=>s+x.bytes,0),TENSORS[key].rows*TENSORS[key].cols*2);
}
assert(deriveFleet(0).every(r=>!r.allocated&&!r.written));assert(deriveFleet(3,true).every(r=>!r.written));
assert.equal(PACKAGE_BYTES,1560860324864);assert.equal(BF16_ESTIMATE_BYTES,5600000000000);
assert.equal(capacityEstimate(8).releaseFits,false);assert.equal(capacityEstimate(16).releaseFits,true);
assert.equal(capacityEstimate(16).bf16Fits,false);assert.equal(capacityEstimate(8).bf16Fits,false);
for(const f of CODE_FILES){for(const lang of ['zh','en'])assert(i18n[lang][f.note],f.note);for(const edge of f.edges){assert(CODE_FILES.some(t=>t.id===edge.to));for(const lang of ['zh','en'])assert(i18n[lang][edge.kind],edge.kind);}}
console.log('PASS TP16 fleet: two physical nodes, 16 unique GPUs, three independently calculated rank-3 slices, complete partition coverage; BF16 vs mixed payload capacity; cross-repository navigation targets.');
const {buildTensorTree,tensorChildren,OFFICIAL_CATALOG}=await import('../src/components/model-loading/tensor-tree.js');
const root=buildTensorTree();
assert.deepEqual([...root.children.keys()].sort(),['language_model','mm_projector','vision_tower']);
assert.equal([...root.children.values()].reduce((s,n)=>s+n.count,0),497220);
assert.deepEqual(OFFICIAL_CATALOG.dtypes,{F32:506,BF16:2122,U8:494592});
const lm=root.children.get('language_model'),layers=lm.children.get('model').children.get('layers');
assert.equal(layers.children.size,93);
assert.equal(layers.children.get('0').children.get('self_attn').children.get('A_log').record.dtype,'F32');
const group=layers.children.get('1').children.get('block_sparse_moe').children.get('experts');
const allExperts=tensorChildren(group);assert.equal(allExperts.length,896);
for(const expert of [allExperts[0],allExperts[895]]){
 const weights=tensorChildren(expert);assert.equal(weights.length,3);
 for(const w of weights)for(const leaf of tensorChildren(w)){assert.equal(leaf.record.dtype,'U8');assert(leaf.record.file>=1&&leaf.record.file<=96);}
}
const projected=root.children.get('mm_projector').children.get('proj').children.get('2').children.get('weight').record;
assert.deepEqual(projected.shape,[7168,4096]);assert.equal(projected.dtype,'BF16');
console.log('PASS official tensor directory: all 497,220 entries represented, 93 layers, 896 experts per MoE layer, exact dtype counts, F32 exceptions and official projector shape.');
const {decode4BitCode}=await import('../src/components/model-loading/model.js');
assert.deepEqual(decode4BitCode('mxfp4',5),{code:5,value:3,scale:.5,restored:1.5});
assert.equal(decode4BitCode('int4',5).restored,2.5);
assert.equal(decode4BitCode('mxfp4',15).value,-6);
assert.equal(decode4BitCode('int4',15).value,-1);
assert.equal(new Set(Array.from({length:16},(_,i)=>decode4BitCode('mxfp4',i).value)).size,15);
assert.equal(new Set(Array.from({length:16},(_,i)=>decode4BitCode('int4',i).value)).size,16);
console.log('PASS four-bit encodings: identical code 0101 differs as MXFP4 versus INT4; signed endpoints and duplicate signed zero.');

const {deriveLifecycle,placement,RECORDS,LAST_STEP}=await import('../src/components/model-loading/lifecycle.js');
// Hand-checked partition and residency oracles, plus copy/commit and failure boundaries.
assert.equal(LAST_STEP,24);
for(let s=0;s<=24;s++){
 const m=deriveLifecycle(s);
 assert.equal(m.ranks.length,16);
 assert.equal(m.ranks.filter(x=>x.receiving).length,[7,12,22].includes(s)?16:s===17?1:0);
 const committed=m.ranks.flatMap(g=>g.records.filter(x=>x.committed));
 assert.equal(committed.length,(s>=8?16:0)+(s>=13?16:0)+(s>=18?1:0)+(s>=23?16:0));
 const fault=deriveLifecycle(s,true);assert(fault.ranks.every(g=>g.records.every(x=>!x.committed)));
 assert.equal(fault.done,false);assert.equal(fault.blocked,s>=3);
}
assert.deepEqual(placement(RECORDS[0],3),{owned:true,start:2304,end:3072,shape:[768,7168],bytes:11010048});
assert.equal(placement(RECORDS[1],3).bytes/1048576,28.875);
assert.equal(placement(RECORDS[3],15).end,163840);
const expert=deriveLifecycle(18).ranks.flatMap(g=>g.records.filter(x=>x.id==='expert'&&x.committed).map(x=>[g.rank,x.localExpert,x.bytes/1048576]));
assert.deepEqual(expert,[[1,0,5.578125]]);
assert.equal(deriveLifecycle(17).ranks[1].records[2].committed,false);
assert.equal(deriveLifecycle(18).ranks[1].records[2].committed,true);
assert(deriveLifecycle(24).done);assert(!deriveLifecycle(24,true).done);
assert.deepEqual(Object.keys(i18n.zh.lifecycleOps).sort(),Object.keys(i18n.en.lifecycleOps).sort());
assert.deepEqual(Object.keys(i18n.zh.lifecycleCopy).sort(),Object.keys(i18n.en.lifecycleCopy).sort());
console.log('PASS lifecycle: copy precedes commit; 49 representative GPU slots; E56 packed+scale only rank1; missing shard prevents every write; independent TP16 row/byte oracles.');

const {deriveStartup}=await import('../src/components/model-loading/startup.js');
for(const graphs of [false,true])for(const delay of [false,true])for(let s=0;s<=11;s++){
 const boot=deriveStartup(s,graphs,delay);
 assert.equal(boot.ranks.length,16);
 assert.equal(boot.up,!delay&&s===11);
 assert.equal(boot.listener,!delay&&s>=9);
 assert.equal(boot.localReplies,s>=8?(delay?7:8):0);
 assert.equal(boot.remoteReplies,s>=8?8:0);
 if(s<4)assert(boot.ranks.every(r=>!r.weights));
 if(s<5)assert(boot.ranks.every(r=>!r.pools));
 if(!graphs)assert(boot.ranks.every(r=>!r.graphCaptured));
 assert.equal(boot.blocked,delay&&s>=8);
}
assert(deriveStartup(11,false).up);assert.equal(deriveStartup(8,true,true).ranks[3].reported,false);
assert.equal(deriveStartup(8,true,true).ranks[3].execution,true);
assert.equal(deriveStartup(9).listener,true);assert.equal(deriveStartup(9).up,false);
assert.equal(deriveStartup(10).warmup,true);assert.equal(deriveStartup(10).up,false);
for(const lang of ['zh','en']){assert.equal(i18n[lang].startupStage.length,12);assert.equal(i18n[lang].startupDetails.length,12);for(const r of RECORDS){assert(i18n[lang].weightNames[r.id]);assert(i18n[lang].weightRoles[r.id]);}}
assert.deepEqual(sanitizeSettings('modelloading',{'ModelLoading.startupGraphs':false}),{'ModelLoading.startupGraphs':false});
console.log('PASS startup: no listener before local initialization replies; server warmup after listener; Up after warmup; delayed rank3 leaves7/8 local replies; eager branch can reach Up; tensor identities localized.');
