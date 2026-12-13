import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { deriveAdaptState, SGL_REV } from '../src/components/ling3-adaptation/model.js';
import { i18n } from '../src/components/ling3-adaptation/walkthrough-content.js';
import {
  weightView,
  loadPath,
  executionRefs,
  precisionRefs,
  debugRefs,
  serviceRefs,
  reading,
  qRecord,
} from '../src/components/ling3-adaptation/walkthrough.js';

const refs = new Set([
  ...loadPath.flatMap((row) => row.slice(1)),
  ...debugRefs.flat(),
  ...serviceRefs.flat(),
  ...Object.values(precisionRefs).flat(),
  'lesson/kda-projection',
  'class/BailingMoEGate',
  'class/TopK',
  'tp_sum',
  'class/KDAKernelDispatcher',
  'conv_decode',
  'state_decode',
]);
const widths = [4096, 4096, 4096, 32, 4096, 4096];
const keys = ['Q', 'K', 'V', 'B', 'F', 'G'];
assert.equal(qRecord.data_offsets[1] - qRecord.data_offsets[0], 4096 * 2560 * 2);
let cases = 0;
for (const tp of [2, 4, 8]) {
  const m = deriveAdaptState(0, { tp, layer: 0, mode: 'prefill' });
  for (let rank = 0; rank < tp; rank++) {
    let dst = 0;
    for (const [index, name] of keys.entries()) {
      for (let step = 0; step < 5; step++) {
        const view = weightView(m, name, rank, step),
          width = widths[index] / tp;
        assert.equal(view.shard, index);
        assert.equal(view.name, 'model.layers.0.attention.' + name.toLowerCase() + '_proj.weight');
        assert.deepEqual([view.part.start, view.part.end], [dst, dst + width]);
        assert.equal(view.worker.rank, rank);
        assert.deepEqual(view.perRank[rank], { rank, first: rank * width, end: (rank + 1) * width });
        assert.equal(view.perRank.at(-1).end, widths[index]);
        assert.equal(view.mapped, step >= 2);
        assert.equal(view.sliced, step >= 3);
        assert.equal(view.written, step === 4);
        assert.equal(!!view.file, index === 0);
        cases++;
      }
      dst += widths[index] / tp;
    }
    assert.equal(dst, 20512 / tp);
  }
  for (const mode of ['prefill', 'decode'])
    for (let layer = 0; layer < 42; layer++)
      for (let step = 0; step < 10; step++) {
        const m = deriveAdaptState(step, { tp, mode, layer });
        const mla = layer % 6 === 5;
        assert.equal(m.layer.stateIndex, mla ? Math.floor(layer / 6) : layer - Math.floor(layer / 6));
        const ids = executionRefs(m);
        if (step === 0) assert.equal(ids[1], mode === 'decode' ? 'lesson/backend' : 'extend');
        if (step === 3)
          assert.equal(ids[0], mla ? 'mla_write' : mode === 'decode' ? 'conv_decode' : 'conv_extend');
        if (step === 4)
          assert.equal(
            ids[0],
            (mla ? 'mla_' : 'state_') + (mode === 'decode' ? 'decode' : mla ? 'read' : 'extend'),
          );
        for (const id of ids) refs.add(id);
      }
}
assert.deepEqual(Object.keys(i18n.zh), Object.keys(i18n.en));
const checkout = process.env.SGLANG_CHECKOUT,
  files = new Map();
for (const lang of ['zh', 'en'])
  for (const id of refs) {
    const article = reading(id, lang);
    assert(article.cue && article.segments.length && article.rows.length, id);
    assert(
      article.rows.every((row) => row.body && row.title && row.segments.length),
      id,
    );
    assert.deepEqual(
      article.rows.flatMap((row) => row.segments.flatMap((s) => s.lines)),
      article.segments.flatMap((s) => s.lines),
      id,
    );
    if (!checkout) continue;
    if (!files.has(article.file))
      files.set(
        article.file,
        execFileSync('git', ['-C', checkout, 'show', SGL_REV + ':' + article.file], {
          encoding: 'utf8',
          maxBuffer: 10e6,
        }).split('\n'),
      );
    for (const { start, lines } of article.segments)
      assert.deepEqual(files.get(article.file).slice(start - 1, start - 1 + lines.length), lines, id);
  }
console.log(
  'PASS',
  cases,
  'weight placements, 2520 stage bindings,',
  refs.size,
  'bilingual readings and',
  files.size,
  'pinned files checked',
);
