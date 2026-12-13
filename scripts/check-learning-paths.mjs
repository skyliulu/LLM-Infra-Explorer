import {normalizeChapterHash} from '../src/lib/chapter-routing.js';
import assert from 'node:assert/strict';
import {READING_ORDER,LEARNING_PATHS,learningHref} from '../src/lib/chapter-learning.js';
import {MODULE_GROUPS} from '../src/lib/module-groups.js';
import {SHARE_SCHEMA} from '../src/lib/experiment-sharing.js';

assert.equal(new Set(READING_ORDER).size,30);
assert.deepEqual([...READING_ORDER].sort(),Object.keys(SHARE_SCHEMA).filter(id=>!['rmsnorm','residual','sglangwalkthrough'].includes(id)).sort());
assert.deepEqual(READING_ORDER,MODULE_GROUPS.flatMap(group=>group.chapters));
assert.deepEqual(READING_ORDER,['gpucudagraph','llm','modelarch','attention','rope','ffn','transformerlab','flash','flashdecode','sparseattn','linearattn','quantization','pagedkv','radixcache','mooncake','parallel','dpattention','commcollective','modelloading','scheduler','pdrouter','structuredoutput','ling3adaptation','vlmvision','epdserving','diffusiondit','speculative','engram','cachearch','deepinfer']);
for(const [id,path] of Object.entries(LEARNING_PATHS)) {
  for(const topic of path.before) {
    assert(READING_ORDER.indexOf(topic.chapter)<READING_ORDER.indexOf(id),'Foundations precede their dependent chapter');
    assert(topic.label.en&&topic.label.zh&&topic.section);
    assert.equal(new URLSearchParams(learningHref(topic).split('?')[1]).get('section'),topic.section);
  }
  if(path.next)assert(READING_ORDER.indexOf(path.next)>READING_ORDER.indexOf(id),'Continuations move forward without cycles');
}
assert.deepEqual(LEARNING_PATHS.cachearch.before.map(t=>t.chapter),['sparseattn','quantization','radixcache']);
assert(!LEARNING_PATHS.cachearch.before.some(t=>t.chapter==='linearattn'));
assert.equal(LEARNING_PATHS.parallel.next,'dpattention');
assert.deepEqual(LEARNING_PATHS.deepinfer.before.map(t=>t.section),['llminference-1','llminference-2'],'Framework entry needs generation/KV foundations; specialized algorithms remain optional deep dives');
assert.equal(LEARNING_PATHS.cachearch.next,'deepinfer');
assert.equal(LEARNING_PATHS.radixcache.next,'mooncake','HiCache continues into the shared L3 tier');
assert.deepEqual(LEARNING_PATHS.mooncake.before.map(t=>t.chapter),['radixcache','llm']);
assert.equal(LEARNING_PATHS.mooncake.before[0].section,'radix-hicache');
console.log('PASS learning order: 30 unique chapters, forward-only prerequisites/continuations, bilingual section links and CED / Mooncake / DeepInfer / Tier-1 / Tier-2 & Multimodal dependencies');

assert.deepEqual(MODULE_GROUPS[0].chapters,['gpucudagraph','llm']);
assert.equal(MODULE_GROUPS.find(group=>group.id==='attention').chapters[0],'flash','Attention techniques start with Flash Attention');
assert.equal(LEARNING_PATHS.llm.next,'modelarch');
assert.equal(LEARNING_PATHS.attention.next,'rope');

assert.deepEqual(MODULE_GROUPS.slice(0,3).map(group=>group.id),['foundations','algorithms','attention']);
assert.deepEqual(MODULE_GROUPS[1].chapters,['modelarch','attention','rope','ffn','transformerlab']);
assert.equal(MODULE_GROUPS[1].label.en,'Algorithm Basics');

assert.equal(LEARNING_PATHS.rope.next,'ffn');

assert.equal(LEARNING_PATHS.ffn.next,'transformerlab');

assert.equal(LEARNING_PATHS.modelarch.next,'attention');


assert.equal(LEARNING_PATHS.transformerlab.next,'flash');

assert.equal(normalizeChapterHash('#rmsnorm?section=rmsnorm-equation'),'#modelarch?section=modelarch-rmsnorm');
assert.equal(normalizeChapterHash('#residual?section=residual-attention-add'),'#modelarch?section=modelarch-residual');

assert.equal(normalizeChapterHash('#sglangwalkthrough?section=sw-coding'),'#transformerlab?section=lab-workspace');

assert.equal(LEARNING_PATHS.commcollective.next,'modelloading');
assert.equal(LEARNING_PATHS.modelloading.next,'ling3adaptation');
assert.equal(MODULE_GROUPS.find(g=>g.id==='serving').chapters[0],'modelloading');

assert.deepEqual(MODULE_GROUPS.find(g=>g.id==='ling3').chapters,['ling3adaptation']);
assert(!MODULE_GROUPS.find(g=>g.id==='serving').chapters.includes('ling3adaptation'));
