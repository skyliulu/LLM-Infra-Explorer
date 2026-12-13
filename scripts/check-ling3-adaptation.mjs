import './check-ling3-config-trace.mjs';
import './check-ling3-walkthrough.mjs';
import assert from 'node:assert/strict';
import {ADAPT_DEFAULTS,DISPATCH_DEFAULTS,MOE_DEFAULTS,LAYERS,LAST,deriveAdaptState,deriveMoe,deriveDispatch,derivePrecision,validAdapt,validMoe,validDispatch,QUANT_REVISIONS} from '../src/components/ling3-adaptation/model.js';
import {i18n} from '../src/components/ling3-adaptation/content.js';
import {RELEASE} from '../src/components/model-loading/model.js';
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
assert.equal(LAYERS.filter(l=>l.kind==='mla').length,7);
assert.equal(LAYERS.filter(l=>l.kind==='kda').length,35);
assert.deepEqual(LAYERS.filter(l=>l.ffn==='dense').map(l=>l.id),[0,1]);
assert.deepEqual(LAYERS.filter(l=>l.routedLimit===4).map(l=>l.id),[35,36,37,38,39,40,41]);
assert.deepEqual(LAYERS.filter(l=>l.sharedLimit===5).map(l=>l.id),[34,35,36,37,38,39]);
assert.deepEqual(LAYERS.filter(l=>l.sharedLimit===7).map(l=>l.id),[40,41]);
let count=0;
for(const tp of [2,4,8])for(const mode of ['prefill','decode'])for(const layer of LAYERS)for(let step=0;step<=LAST;step++){
 const m=deriveAdaptState(step,{tp,mode,layer:layer.id}),h=32/tp;count++;
 assert.equal(m.ranks.length,tp);assert.equal(m.heads,h);
 const covered=m.ranks.flatMap(r=>Array.from({length:r.heads},(_,i)=>r.headStart+i));
 assert.deepEqual(covered,Array.from({length:32},(_,i)=>i));
 assert.deepEqual(m.forget,[m.n,h*128]);assert.deepEqual(m.forgetAttn,mode==='prefill'?[1,m.n,h,128]:[m.n,h*128]);assert.deepEqual(m.betaAttn,[1,m.n,h]);
 assert.equal(m.fusedRows*tp,5*4096+32);
 let at=0;for(const p of m.packing){assert.equal(p.start,at);at+=p.rows;assert.equal(p.end,at);}
 assert.equal(m.packing.find(p=>p.name==='B').rows,h);
 for(const r of m.ranks){
  assert.deepEqual(r.qRows,[r.rank*4096/tp,(r.rank+1)*4096/tp]);
  assert.equal((r.qRows[1]-r.qRows[0])*2560*2,20971520/tp,'global Q payload partition');
  assert.deepEqual(r.state,[h,128,128]);assert.deepEqual(r.conv,[3,3*h*128]);
  const before=mode==='decode'?3:0,after=mode==='decode'?4:3;
  assert.equal(r.stateAt,step<4?before:after);
  assert.equal(r.convAt,step<3?before:after);
  assert.equal(r.kvAt,step<3?before:after);
  assert.equal(r.kvBytes,r.kvAt*1152);
  assert.equal(r.temporalBytes*tp,32*128*128*4);
 }
 if(step===3)assert(m.ranks.every(r=>r.convAt>r.stateAt),'conv update must not prematurely commit temporal');
 assert.equal(m.done,step===LAST);
}
for(const ep of [2,4,8])for(const backend of ['standard','deepep']){
 const m=deriveMoe({ep,backend,duplicateShared:false});
 assert.equal(m.expected,12.25);assert.equal(m.observed,12.25);
 const ids=m.ranks.flatMap(r=>r.owned.map(e=>e.expert)).sort((a,b)=>a-b);
 const cfg=RELEASE.config;
 assert.equal(ids.length,cfg.num_experts_per_tok);
 assert.equal(new Set(ids).size,ids.length);
 const groups=new Set(ids.map(id=>Math.floor(id/(cfg.num_experts/cfg.n_group))));
 assert.equal(groups.size,cfg.topk_group);
 assert.deepEqual([...groups],[0,2,4,6]);
 if(ep===8)assert.equal(m.ranks.filter(r=>!r.owned.length).length,4);
 for(const r of m.ranks)for(const e of r.owned){assert(e.expert>=r.start&&e.expert<r.end);assert.equal(e.local,e.expert-r.start);}
 // Independent weighted scalar oracle, does not aggregate model-produced rank totals.
 assert.equal(m.routedTotal,[1,2,3,4,5,6,7,8].reduce((s,v)=>s+v,0)/8*2.5);
 if(backend==='standard')assert.equal(deriveMoe({ep,backend,duplicateShared:true}).error,ep-1);
}
for(const gpu of ['h20','b200'])for(const prefill of ['auto','triton','flashinfer'])for(const batch of [1,8,32]){
 const m=deriveDispatch({gpu,prefill,batch});
 assert.equal(m.blocked,gpu==='h20'&&prefill==='flashinfer');
 assert.equal(m.prefill,prefill==='auto'?(gpu==='h20'?'triton':'flashinfer'):prefill);
 assert.equal(m.tile.programs,4*batch*8);
 assert.equal(m.tile.logicalReadWrite,2*batch*8*128*128*4);
 assert.equal(m.tile.tileBytes,16*1024);
}
assert.equal(RELEASE.config.quantization_config,undefined);
// Independent expectations from inclusionAI/Ling-3.0-flash{suffix}/config.json.
// Keep only the release fields exercised here, so checks run without QA archives.
const variants = [
 ['bf16', '', null, null],
 ['fp8', '-fp8', 'fp8', '88d48c5a46e1b2f609144e83d95b8ac47528b12e'],
 ['int4', '-int4', 'compressed-tensors', '7a27e9eb8179b2c2eb71eb214f0dab14ec6a63f2'],
 ['mxfp4', '-fp4', 'fp8 + routed_experts_quant_method=mxfp4', '3bae1cf4011b48475b2cc038fff283af49053ebc'],
];
for (const [id, suffix, method, revision] of variants) {
 const p = derivePrecision(id);
 assert.equal(p.fusedRows, id === 'bf16' ? 5128 : 5120);
 assert.equal(p.fusedBeta, id === 'bf16');
 assert.equal(p.method, method);
 assert.equal(p.suffix, suffix);
 if (revision) {
  assert.equal(QUANT_REVISIONS[id], revision);
  assert.equal(p.source, 'https://huggingface.co/inclusionAI/Ling-3.0-flash' + suffix + '/blob/' + revision + '/config.json');
 }
}
for (const lang of ['zh','en']) {
 const formats = Object.fromEntries(i18n[lang].formatRows.map(([id,,text])=>[id,text]));
 assert.match(formats.int4, /group_size=32/);
 assert.match(formats.mxfp4, /routed_experts_quant_method=mxfp4/);
}
assert.deepEqual(derivePrecision('mxfp4').expertOrder,['up','gate']);
assert(validAdapt(ADAPT_DEFAULTS)&&validMoe(MOE_DEFAULTS)&&validDispatch(DISPATCH_DEFAULTS));
assert(!validAdapt({...ADAPT_DEFAULTS,layer:42}));assert(!validDispatch({...DISPATCH_DEFAULTS,batch:2}));assert(!validMoe({...MOE_DEFAULTS,backend:'deepep',duplicateShared:true}));
console.log('PASS Ling3 adaptation: '+count+' layer/mode/TP snapshots; native clamp map, Q/fused rows, history write order, EP ownership and independent sum oracle, backend eligibility/tiles, official quantization metadata and bilingual keys.');

for(const tp of [2,4,8])for(const id of ['bf16','fp8','int4','mxfp4']){const p=derivePrecision(id,tp);assert.equal(p.fusedRows*tp,id==='bf16'?20512:20480);assert.equal(p.betaRows*tp,32);}

// A single outline owns the directory, focused pages and stable shared section URLs.
const {LING_ADAPTATION_WORK:work,LING_ADAPTATION_OUTLINE:outline,outlineHref,resolveOutlineSection}=await import('../src/lib/chapter-outlines.js');
const {createShareHash,readSharedSettings}=await import('../src/lib/experiment-sharing.js');
assert.deepEqual(work.map(w=>w.id),['ling-architecture','ling-pack','ling-execution','ling-kv','ling-moe','ling-kernels','ling-precision','ling-serving','ling-debug']);
assert.equal(new Set(outline.map(w=>w.id)).size,11);
for(const lang of ['zh','en']){
 assert.deepEqual(Object.keys(i18n[lang].workRows),work.map(w=>w.id));
 for(const w of work){assert(w.label[lang]);for(const field of ['title','summary','problem','change','result'])assert(i18n[lang].workRows[w.id][field]);}
 assert.equal(i18n[lang].debugRows[4][2],'ling-precision');
}
for(const w of outline){
 assert.equal(resolveOutlineSection(outline,w.id),w.id);
 const href=outlineHref('ling3adaptation',w.id);
 assert.equal(new URLSearchParams(href.split('?')[1]).get('section'),w.id);
 const shared=createShareHash('ling3adaptation',{'LingAdapt.config':{tp:8,layer:5,mode:'decode'}},w.id);
 assert.equal(new URLSearchParams(shared.split('?')[1]).get('section'),w.id);
 assert.deepEqual(readSharedSettings('ling3adaptation',shared)['LingAdapt.config'],{tp:8,layer:5,mode:'decode'});
}
for(const invalid of ['',null,'not-a-work','__proto__'])assert.equal(resolveOutlineSection(outline,invalid),'ling-overview');
assert.equal(resolveOutlineSection([],null),'');
console.log('PASS Ling3 outline: nine work pages, bilingual contracts, all legacy anchors plus precision, adaptation map fallback and share restoration.');
