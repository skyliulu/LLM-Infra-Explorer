import { guideSource } from './startup-guide.js';
import { source } from './model.js';
import kv from './kv-journey-source.json' with { type: 'json' };
import extra from './walkthrough-source.json' with { type: 'json' };
import release from '../model-loading/ling-release.json' with { type: 'json' };
import { i18n } from './walkthrough-content.js';

export const qRecord = release.records.find((r) => r.name === 'model.layers.0.attention.q_proj.weight');
export const loadPath = [
  ['allocate', 'class/DefaultModelLoader', 'allocateWeight', 'lesson/kda-projection'],
  ['read', 'iterator'],
  ['route', 'lesson/mapping'],
  ['narrow', 'class/MergedColumnParallelLinear'],
  ['write', 'class/MergedColumnParallelLinear', 'split'],
];
// The checkpoint contains separate matrices. shard_id addresses a destination
// region. TP rank only moves the start of the view in the source matrix.
export function weightView(model, projection, rank, phase) {
  const part = model.packing.find((p) => p.name === projection) ?? model.packing[0];
  const index = model.packing.indexOf(part);
  const worker = model.ranks[rank] ?? model.ranks[0];
  const step = loadPath[phase] ? phase : 0;
  const name = qRecord.name.replace('.q_proj.', '.' + part.name.toLowerCase() + '_proj.');
  return {
    name,
    part,
    worker,
    step,
    shard: index,
    rows: part.rows * model.config.tp,
    mapped: step >= 2,
    sliced: step >= 3,
    written: step === 4,
    perRank: model.ranks.map((r) => ({
      rank: r.rank,
      first: r.rank * part.rows,
      end: (r.rank + 1) * part.rows,
    })),
    file: part.name === 'Q' ? qRecord : null,
  };
}

export function executionRefs(m) {
  const kda = m.layer.kind === 'kda',
    decode = m.config.mode === 'decode';
  return [
    [
      'metadata',
      decode ? 'lesson/backend' : 'extend',
      'lesson/hybrid',
      'lesson/state',
      'class/ForwardBatch',
    ],
    ['prepare'],
    kda ? ['split', 'lesson/kda'] : ['mlaProj', 'class/DsV3MLA'],
    kda ? [decode ? 'conv_decode' : 'conv_extend'] : ['mla_write', decode ? 'csr_decode' : 'csr'],
    kda
      ? [decode ? 'state_decode' : 'state_extend', 'class/TritonKDAKernel']
      : [decode ? 'mla_decode' : 'mla_read'],
    kda ? ['outGate'] : ['class/DsV3MLA'],
    kda ? ['outGate', 'tp_kda'] : ['mlaOut'],
    ['finish', 'tp_sum'],
    [m.layer.ffn === 'dense' ? 'class/BailingMLP' : 'class/BailingMoE:ling-moe'],
    ['ffnEnd', 'tp_sum'],
  ][m.step];
}
export const serviceRefs = [
  ['class/reasoning_parser.Ling3Detector', 'lesson/parser'],
  ['lesson/nextn', 'class/BailingMoeForCausalLMNextN'],
  ['class/Scheduler', 'send', 'wait', 'listen', 'warm', 'up'],
  ['class/UnifiedRadixCache', 'cow'],
];
export const debugRefs = [
  ['lesson/mapping', 'class/MergedColumnParallelLinear'],
  ['cow', 'state_map'],
  ['lesson/moe', 'tp_sum'],
  ['lesson/kernel', 'class/KDAKernelDispatcher'],
  ['lesson/precision', 'class/Mxfp4FlashinferCutlassMoEMethod'],
  ['send', 'wait', 'warm', 'up'],
  ['lesson/validation', 'entry'],
  ['lesson/kda-projection', 'split'],
  ['lesson/backend', 'class/HybridLinearAttnBackend:ling-debug'],
];
export const precisionRefs = {
  bf16: ['allocateWeight', 'lesson/kda-projection'],
  fp8: ['fp8', 'class/Fp8MoEMethod'],
  int4: ['scheme', 'lesson/kda-projection'],
  mxfp4: ['lesson/precision', 'class/Mxfp4FlashinferCutlassMoEMethod'],
};
const groups = {
  prepare: ['tp_layer', 1142],
  finish: ['tp_layer', 1168],
  ffnEnd: ['tp_layer', 1176],
  mlaOut: ['tp_mla', 2268],
  mlaProj: ['tp_mla', 2169, 2180, 2198],
};
export function reading(ref, lang) {
  const [id, ...starts] = groups[ref] ?? [ref];
  const block = extra.entries[id] ?? kv.entries[id];
  if (!block) return guideSource(ref, lang);
  const segments = block.segments.filter((s) => !starts.length || starts.includes(s.start));
  const [cue, body] = i18n[lang].notes[ref];
  return {
    file: block.path,
    url: source(block.path.replace('python/sglang/srt/', '')),
    segments,
    cue,
    rows: [{ segments, title: cue, body }],
  };
}
