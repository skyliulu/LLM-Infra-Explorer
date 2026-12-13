import assert from 'node:assert/strict';
import {FILES,FOLDERS,TENSORS,layerType,PACKAGE_BYTES,RELEASE} from '../src/components/model-loading/model.js';
import {i18n} from '../src/components/model-loading/content.js';
import {CODE_FILES} from '../src/components/model-loading/code-files.js';
import {deriveLifecycle,placement,RECORDS,LAST_STEP} from '../src/components/model-loading/lifecycle.js';
import {deriveStartup} from '../src/components/model-loading/startup.js';
import {OFFICIAL_CATALOG,buildTensorTree,tensorChildren} from '../src/components/model-loading/tensor-tree.js';
import {sanitizeSettings} from '../src/lib/experiment-sharing.js';
assert.equal(FILES.length,39);assert.equal(new Set(FILES.map(f=>f.name)).size,39);
assert.equal(FILES.filter(f=>f.kind==='shard').length,24);
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const f of [...FILES,...FOLDERS])for(const lang of ['zh','en'])assert.equal(i18n[lang].fileDescriptions[f.kind]?.length,2,f.name);
assert.equal(RELEASE.config.hidden_size,2560);assert.equal(RELEASE.config.num_hidden_layers,42);
assert.deepEqual(Array.from({length:42},(_,i)=>i).filter(i=>layerType(i)==='MLA'),[5,11,17,23,29,35,41]);
assert.equal(PACKAGE_BYTES,254973142144);
const tree=buildTensorTree();let count=0,bytes=0,dtypes={};
function visit(n){if(n.kind==='tensor'){const r=n.record;count++;bytes+=r.shape.reduce((a,b)=>a*b)*({BF16:2,F32:4}[r.dtype]);dtypes[r.dtype]=(dtypes[r.dtype]||0)+1;assert(r.file>=1&&r.file<=24);}else for(const c of tensorChildren(n))visit(c);}
visit(tree);assert.equal(count,63783);assert.equal(bytes,PACKAGE_BYTES);assert.deepEqual(dtypes,{BF16:63672,F32:111});
assert.equal(OFFICIAL_CATALOG.tensorCount,count);
for(const r of RECORDS){
 assert.equal(r.data_offsets[1]-r.data_offsets[0],r.bytes);
 const locals=Array.from({length:4},(_,rank)=>placement(r,rank));
 assert.equal(locals.reduce((a,p)=>a+p.bytes,0),r.bytes);
 if(r.id==='expert'){assert.deepEqual(locals.map(p=>p.owned),[false,true,false,false]);assert.equal(locals[1].localExpert,0);}
 else{assert.equal(locals[0].start,0);assert.equal(locals.at(-1).end,r.shape[0]);for(let i=1;i<4;i++)assert.equal(locals[i-1].end,locals[i].start);}
}
assert.deepEqual(placement(RECORDS[0],2).shape,[1024,2560]);
assert.deepEqual([placement(RECORDS[0],2).start,placement(RECORDS[0],2).end],[2048,3072]);
assert.deepEqual(placement(RECORDS[0],2).targetShape,[5128,2560]);
assert.deepEqual(placement(RECORDS[0],2).regions.map(p=>p[2]-p[1]),[1024,1024,1024,8,1024,1024]);
assert.equal(placement(RECORDS[0],0).bytes,5242880);
assert.deepEqual(placement(RECORDS[1],0).shape,[1536,2560]);
assert.deepEqual(placement(RECORDS[3],3).shape,[39296,2560]);
assert.equal(8+RELEASE.firstShard.headerLength+TENSORS.q.data_offsets[0],889759328);
for(let s=0;s<=LAST_STEP;s++){
 const m=deriveLifecycle(s);assert.equal(m.ranks.length,4);assert.equal(m.done,s===24);
 if(m.op==='copy')assert.equal(m.ranks.filter(r=>r.receiving).length,m.record.id==='expert'?1:4);
 const blocked=deriveLifecycle(s,true);assert(blocked.step<=3);assert(blocked.ranks.every(r=>r.records.every(t=>!t.committed)));
}
for(const graphs of [false,true])for(const delayed of [false,true])for(let s=0;s<12;s++){
 const m=deriveStartup(s,graphs,delayed);assert.equal(m.ranks.length,4);
 assert.equal(m.localReplies,s>=8?(delayed?3:4):0);
 assert.equal(m.up,s===11&&!delayed);assert.equal(m.listener,s>=9&&!delayed);
 assert(m.ranks.every(r=>r.graphCaptured===(s>=7&&graphs)));
}
for(const f of CODE_FILES)for(const edge of f.edges)assert(CODE_FILES.some(x=>x.id===edge.to));
assert.deepEqual(sanitizeSettings('modelloading',{'ModelLoading.config':{tensor:'q',tp:4,rank:4},'ModelLoading.ep':16}),{});
console.log('PASS Ling3 loading: 39 files, all 63,783 tensor shapes/dtypes/bytes, 42-layer map, four parameter layouts, fusion regions, EP ownership, failure gates, startup and sharing.');
