import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  KV_EVENTS,
  KV_SCENARIOS,
  KV_LAYERS,
  KV_CAPACITY as c,
  KV_REV,
  KV_LAST,
  KV_FIRST_VIEW,
  kvStep,
  validKVScenario,
  deriveKVJourney,
} from '../src/components/ling3-adaptation/kv-journey-model.js';
import { i18n } from '../src/components/ling3-adaptation/kv-journey-content.js';
import { SHARE_SCHEMA } from '../src/lib/experiment-sharing.js';
import {
  KV_TOPICS,
  deriveLayerFlow,
  deriveKVInspection,
  deriveKVFlow,
  poolAddress,
} from '../src/components/ling3-adaptation/kv-inspector-model.js';
import { inspectorI18n } from '../src/components/ling3-adaptation/kv-inspector-content.js';
import { flowI18n } from '../src/components/ling3-adaptation/kv-flow-content.js';
const source = JSON.parse(
  fs.readFileSync(new URL('../src/components/ling3-adaptation/kv-journey-source.json', import.meta.url)),
);
const keys = (o) =>
  Object.entries(o)
    .flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map((x) => k + '.' + x) : [k]))
    .sort();
assert.deepEqual(keys(i18n.zh), keys(i18n.en));
assert.deepEqual(keys(inspectorI18n.zh), keys(inspectorI18n.en));
assert.deepEqual(keys(flowI18n.zh), keys(flowI18n.en));
assert.equal(typeof i18n.zh.copy.map, 'string');
assert.equal(source.revision, KV_REV);
assert.equal(KV_LAYERS.filter((l) => l.kind === 'mla').length, 7);
assert.equal(KV_LAYERS.filter((l) => l.kind === 'kda').length, 35);
for (const bad of [null, undefined, {}, [], 0, '__proto__', 'invalid'])
  assert.equal(validKVScenario(bad), false);
for (const scenario of KV_SCENARIOS) {
  assert.equal(SHARE_SCHEMA.ling3adaptation['LingAdapt.kvScenario'](scenario), true);
  for (const event of KV_EVENTS) {
    const m = deriveKVJourney(event.index, scenario);
    const flow = deriveKVFlow(m),
      tp = deriveLayerFlow(m);
    if (event.layer === null) assert.equal(tp, null);
    else {
      const mla = [5, 11, 17, 23, 29, 35, 41].includes(event.layer);
      const tokens = event.pass ? 'F' : scenario === 'warm' ? 'E' : 'ABCDE';
      assert.equal(tp.mla, mla);
      assert.equal(tp.steps[tp.phase], event.index);
      assert.deepEqual(
        tp.ranks.map((r) => [r.rank, r.gpu, r.layer, r.tokens, r.headStart, r.headEnd - 1]),
        [0, 1, 2, 3].map((i) => [i, i, event.layer, tokens, i * 8, i * 8 + 7]),
      );
      for (const r of tp.ranks) {
        assert.equal(r.heads, 8);
        assert.equal(r.slot, mla ? null : scenario === 'warm' ? 2 : 1);
        assert.equal(r.recordWidth, mla ? 576 : null);
        assert.equal(r.partialWidth, event.kind === 'merge' ? 2560 : null);
      }
      const detail = deriveKVInspection(m, { node: 'parallel' }, 2);
      assert(detail.sourceKeys.includes(mla ? 'tp_mla' : 'tp_kda'));
      if (mla) {
        assert.deepEqual(
          tp.visible.map((x) => x.history),
          event.pass ? ['ABCDEF'] : scenario === 'warm' ? ['ABCDE'] : ['A', 'AB', 'ABC', 'ABCD', 'ABCDE'],
        );
        assert.deepEqual(tp.reads, m.csr.indices);
      } else {
        assert.deepEqual(tp.reads, []);
        assert.equal(tp.beforeWindow, event.pass ? 'CDE' : scenario === 'warm' ? 'BCD' : '000');
        assert.equal(tp.afterWindow, event.pass ? 'DEF' : 'CDE');
      }
      if (event.kind === 'merge') {
        const next = KV_EVENTS[event.index + 1];
        assert.equal(next.layer, tp.next?.id ?? null);
        if (!tp.next) assert.equal(next.kind, 'logits');
        assert.deepEqual(flow.access, []);
      }
    }
    assert.equal(flow.stages.filter((s) => s.active).length, flow.arrived ? 1 : 0);
    if (event.kind === 'embed') {
      assert.equal(flow.index, 3);
      assert.equal(flow.vector, true);
    }
    if (event.layer !== null) {
      assert.equal(flow.index, 4);
      assert.equal(flow.vector, true);
      assert.equal(flow.layer, event.layer);
    }
    assert.deepEqual(
      flow.stages.slice(5).map((s) => s.id),
      event.pass ? ['head', 'output'] : ['head', 'sampler', 'output'],
    );
    if (event.kind === 'logits') assert.deepEqual(flow.carrier, ['logits']);
    if (event.kind === 'emit') {
      assert.equal(flow.index, 7);
      assert.deepEqual(flow.carrier, ['F']);
      assert.equal(m.allProcessed, 5);
      assert.equal(m.pendingOutput, true);
    }
    if (event.kind === 'sample') {
      assert.deepEqual(flow.carrier, ['F']);
      assert.equal(flow.index, 6);
      assert.equal(flow.inputCode, 'logits');
      assert.equal(flow.operationCode, 'Sampler.forward');
    }
    if (event.kind === 'finish') {
      assert.equal(flow.inputCode, 'logits');
      assert.equal(flow.outputCode, 'logits');
    }
    if (event.kind === 'finish') {
      assert.deepEqual(flow.carrier, ['logits']);
      assert.equal(flow.output, 'logits');
    }
    if (event.kind === 'cow' && !m.hasCheckpoint) assert.deepEqual(flow.access, []);
    if (event.pass) {
      assert.deepEqual(flow.input, ['F']);
      assert.equal(flow.loop, true);
    }
    for (const node of ['operation', ...Object.keys(KV_TOPICS)]) {
      const detail = deriveKVInspection(m, { node }, 3);
      assert(source.entries[detail.source], node + ' source ' + detail.source);
      assert(
        detail.sourceKeys.every((key) => source.entries[key]),
        node + ' complete source set',
      );
      for (const lang of ['zh', 'en']) {
        const prose = inspectorI18n[lang].topics[detail.topic];
        assert(prose, node + ' topic ' + detail.topic);
        for (const field of ['title', 'why', 'contents', 'reader', 'without'])
          assert.equal(typeof prose[field], 'string');
        for (const shape of detail.shapes)
          for (const [axis, n] of shape.axes) {
            assert(inspectorI18n[lang].axis[axis]);
            assert(Number.isInteger(n) && n >= 0);
          }
      }
    }
    assert(source.entries[m.sourceKey], m.sourceKey);
    assert.equal(
      m.ranks.reduce((n, r) => n + r.headEnd - r.headStart, 0),
      32,
    );
    assert.equal(m.freePages.includes(0), false);
    assert.equal(m.freeStates.includes(0), false);
    assert(m.freePages.every((p) => !m.occupiedPages.includes(p)));
    assert(m.freeStates.every((s) => m.stateOwners[s].owner === 'free'));
    if (event.index < kvStep('map')) assert(m.mapping.every((p) => !p.mapped));
    for (const p of m.mapping.filter((p) => p.mapped)) {
      assert(m.occupiedPages.includes(Math.floor(p.loc / c.pageSize)));
      assert(p.loc >= c.pageSize && p.loc < c.tokens + c.pageSize);
    }
    for (const layer of m.mlaLayers) {
      for (const cell of layer.cells) {
        if (cell.read) {
          assert.equal(cell.status, 'valid');
          assert(m.csr.indices.includes(cell.loc));
        }
        if (cell.write) {
          assert(m.outLocs.includes(cell.loc));
          assert.equal(cell.status, 'valid');
        }
      }
    }
    for (const layer of m.kdaLayers) {
      assert(layer.conv >= layer.temporal);
      assert(layer.conv <= 6);
      assert(layer.temporal <= 6);
    }
    if (m.event.kind === 'sample') {
      assert.equal(m.allProcessed, 5);
      assert(m.mlaLayers.every((l) => !l.cells.some((x) => x.token === 'F')));
      assert(m.kdaLayers.every((l) => l.temporal === 5));
    }
    if (m.event.kind === 'finish') {
      assert.equal(m.allProcessed, 6);
      assert.deepEqual(m.outputs, ['F']);
    }
    if (scenario === 'kv_only' && m.hasHistory) {
      assert.equal(m.prefixFound, 4);
      assert.equal(m.prefix, 0);
      assert.equal(m.copied, false);
      assert(m.csr.indices.every((loc) => loc < 12 || loc > 15));
    }
    if (scenario === 'warm' && m.hasHistory) {
      assert.equal(m.stateOwners[1].owner, 'checkpoint');
      if (m.copied) assert(m.kdaLayers.every((l) => l.temporal >= 4));
    }
  }
  const allocated = deriveKVJourney(kvStep('reserve'), scenario),
    mapped = deriveKVJourney(kvStep('map'), scenario),
    dec = deriveKVJourney(kvStep('map', 1), scenario);
  const expectedNew = Math.ceil(5 / c.pageSize) - Math.ceil(allocated.prefix / c.pageSize);
  assert.equal(allocated.newPages, expectedNew);
  assert.equal(mapped.mapping.filter((p) => p.mapped).length, 5);
  assert.equal(dec.mapping.filter((p) => p.mapped).length, 6);
  assert.deepEqual(dec.occupiedPages, mapped.occupiedPages);
  assert.equal(dec.workSlot, mapped.workSlot);
  const firstMla = deriveKVJourney(kvStep('mla_read', 0, 5), scenario);
  assert.deepEqual(firstMla.csr.indices, scenario === 'warm' ? [12, 13, 14, 15, 4] : [4, 5, 6, 7, 8]);
  assert.equal(
    poolAddress(firstMla, 'pages'),
    scenario === 'warm' ? 'kv_buffer[0][[12, 13, 14, 15, 4]]' : 'kv_buffer[0][[4, 5, 6, 7, 8]]',
  );
  assert.deepEqual(firstMla.csr.qo, scenario === 'warm' ? [0, 1] : [0, 5]);
  const reserved = firstMla.mlaLayers[0].cells.filter((x) => x.status === 'reserved');
  assert.equal(reserved.length, scenario === 'warm' ? 3 : 3);
  assert.equal(deriveKVJourney(KV_LAST, scenario).allProcessed, 6);
}
for (const [key, entry] of Object.entries(source.entries)) {
  assert.match(entry.fileSha256, /^[a-f0-9]{64}$/);
  assert(
    entry.segments.every((s) => s.start > 0 && s.lines.length > 0),
    key,
  );
}
console.log(
  `PASS Ling3 KV: ${KV_EVENTS.length * KV_SCENARIOS.length} snapshots, independent page arithmetic, component-valid prefix, COW ownership, per-layer validity, ordered writes, decode tail reuse, bilingual keys, share validation and ${Object.keys(source.entries).length} pinned excerpts.`,
);
console.log(
  'PASS parallel flow / modal content: input IDs versus activations, ordered layer carrier, F feedback versus logits, every card and operation resolves explanatory topics, real shapes/axes and an existing pinned source.',
);

for (const pass of [0, 1]) {
  const merged = KV_EVENTS.filter((e) => e.pass === pass && e.kind === 'merge');
  assert.deepEqual(
    merged.map((e) => e.layer),
    Array.from({ length: 42 }, (_, i) => i),
  );
}
// Project concatenated heads directly, then compare with the sum of four row shards.
const x = Array.from({ length: 32 }, (_, h) => h - 10),
  weight = (h) => [h % 5, 1 - (h % 3)];
for (const col of [0, 1]) {
  const project = (begin, end) =>
    x.slice(begin, end).reduce((sum, v, i) => sum + v * weight(i + begin)[col], 0);
  const parts = deriveLayerFlow(deriveKVJourney(kvStep('merge', 0, 5))).ranks.map((r) =>
    project(r.headStart, r.headEnd),
  );
  assert.equal(
    parts.reduce((a, b) => a + b),
    project(0, 32),
  );
}
console.log(
  'PASS TP4: identical query rows at all 42 layers in both forwards, disjoint heads, local KDA state, replicated MLA records, causal visibility, reduction before advancement and independent projection sum.',
);

const initialLayer = deriveLayerFlow(deriveKVJourney(KV_FIRST_VIEW));
assert.equal(initialLayer.layer, 0);
assert.equal(initialLayer.mla, false);
assert.equal(initialLayer.phase, 0);
for (const pass of [0, 1]) {
  for (const layer of KV_LAYERS) {
    const start = kvStep(layer.kind === 'mla' ? 'mla_write' : 'conv', pass, layer.id);
    const opened = deriveLayerFlow(deriveKVJourney(start));
    assert.deepEqual([opened.layer, opened.pass, opened.phase], [layer.id, pass, 0]);
  }
}
