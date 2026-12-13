import { KV_CAPACITY as c, KV_NODE_SOURCE, KV_SHAPES, vector, kvStep } from './kv-journey-model.js';

export const KV_TOPICS = {
  parallel: 'parallel',
  merge: 'merge',
  capacity: 'capacity',
  reqpool: 'request',
  reqmap: 'request',
  statepool: 'state',
  stateTensor: 'state',
  mlapool: 'mla',
  pages: 'mla',
  freelist: 'allocators',
  freePages: 'kvAllocator',
  stateAlloc: 'stateAllocator',
  stateMap: 'stateMap',
  conv: 'conv',
  temporal: 'temporal',
  request: 'forward',
  radix: 'radix',
  csr: 'csr',
  mlaKernel: 'mlaKernel',
  kdaKernel: 'kdaKernel',
  dispatch: 'dispatch',
  embedding: 'embedding',
  head: 'head',
  output: 'sampling',
  addresses: 'addresses',
  decoder: 'decoder',
};
const shape = (id, latex, dtype, axes) => ({ id, latex, dtype, axes });
const REQUEST = shape('req_to_token', KV_SHAPES.request, 'int32', [
  ['requestRows', 5],
  ['requestWidth', 12],
]);
const STATE_MAP = shape('req_index_to_mamba_index_mapping', KV_SHAPES.stateMap, 'int32', [
  ['requestRows', 5],
]);
const MLA = shape('kv_buffer[i]', '[20,1,576]', 'BF16', [
  ['kvRows', 20],
  ['latentAxis', 1],
  ['latentWidth', 576],
]);
const CONV = shape('mamba_cache.conv[0]', KV_SHAPES.conv, 'BF16', [
  ['kdaLayers', 35],
  ['stateSlots', 9],
  ['convHistory', 3],
  ['convChannels', 3072],
]);
const TEMPORAL = shape('mamba_cache.temporal', KV_SHAPES.temporal, 'FP32', [
  ['kdaLayers', 35],
  ['stateSlots', 9],
  ['localHeads', 8],
  ['valueDim', 128],
  ['keyDim', 128],
]);

export function deriveKVInspection(m, selection, rank = 0) {
  const requested = selection.node === 'operation' ? m.event.kind : selection.node;
  const eventNode = {
    history: 'radix',
    receive: 'request',
    match: 'radix',
    bind: 'stateMap',
    reserve: 'freePages',
    map: 'reqmap',
    cow: 'stateTensor',
    metadata: 'csr',
    embed: 'embedding',
    logits: 'head',
    state: 'temporal',
    mla_write: 'pages',
    mla_read: 'mlaKernel',
    sample: 'output',
    sampler: 'output',
    emit: 'output',
    finish: 'head',
  };
  const node = eventNode[requested] || requested;
  const layer =
    selection.layer ??
    (node === 'parallel' || node === 'merge' || node === 'decoder'
      ? m.event.layer
      : node === 'pages' || node === 'mlapool' || node === 'mlaKernel'
        ? m.focusMla
        : m.focusKda);
  const topic = KV_TOPICS[node];
  let source = selection.node === 'operation' ? m.sourceKey : KV_NODE_SOURCE[node];
  if (['conv', 'temporal', 'kdaKernel', 'mlaKernel', 'freePages', 'csr'].includes(node) && m.event.pass) {
    source = {
      conv: 'conv_decode',
      temporal: 'state_decode',
      kdaKernel: 'state_decode',
      mlaKernel: 'mla_decode',
      freePages: 'pages_decode',
      csr: 'csr_decode',
    }[node];
  }
  const hidden = shape('hidden_states', '[' + m.inputLength + ',2560]', 'BF16', [
    ['inputTokens', m.inputLength],
    ['hiddenWidth', 2560],
  ]);
  const shapes = {
    parallel: [hidden],
    merge: [hidden],
    addresses: [REQUEST, STATE_MAP],
    request: [REQUEST],
    stateMap: [STATE_MAP],
    state: [CONV, TEMPORAL],
    conv: [CONV],
    temporal: [TEMPORAL],
    mla: [MLA],
    mlaKernel: [MLA],
    kdaKernel: [CONV, TEMPORAL],
    kvAllocator: [
      shape('free_pages', '[' + m.freePages.length + ']', 'int64', [['freeEntries', m.freePages.length]]),
    ],
    stateAllocator: [
      shape('free_slots', '[' + m.freeStates.length + ']', 'int64', [
        ['freeStateEntries', m.freeStates.length],
      ]),
    ],
    allocators: [
      shape('free_pages', '[' + m.freePages.length + ']', 'int64', [['freeEntries', m.freePages.length]]),
      shape('free_slots', '[' + m.freeStates.length + ']', 'int64', [
        ['freeStateEntries', m.freeStates.length],
      ]),
    ],
    csr: [
      shape('kv_indices', '[' + m.csr.indices.length + ']', 'int32', [
        ['readPositions', m.csr.indices.length],
      ]),
    ],
    embedding: [
      shape('hidden_states', '[' + m.inputLength + ',2560]', 'BF16', [
        ['inputTokens', m.inputLength],
        ['hiddenWidth', 2560],
      ]),
    ],
  };
  const r = m.ranks[rank],
    projection = m.layers[layer]?.kind === 'mla' ? 'tp_mla' : 'tp_kda';
  const paths = {
    parallel: ['hidden_states', 'rank ' + rank + ' · heads ' + r.headStart + '–' + (r.headEnd - 1), 'o_proj'],
    merge: ['o_proj × 4', 'attn_boundary.finish', 'ffn_boundary.prepare'],
    addresses: ['free_pages / free_slots', 'out_cache_loc / work slot', 'req_to_token / state mapping'],
    request: [
      'req_pool_idx = 4',
      'req_to_token[4] = ' + vector(m.mapping.filter((x) => x.mapped).map((x) => x.loc)),
      'MLA · kv_indices',
    ],
    stateMap: ['req_pool_idx = 4', 'state slot ' + (m.admitted ? m.workSlot : '?'), 'mamba_cache_indices'],
    state: [
      'checkpoint ' + (m.hasCheckpoint ? '1' : '—'),
      'work slot ' + (m.admitted ? m.workSlot : '?'),
      'conv + temporal',
    ],
    conv: [m.queryTokens.join('') + ' · Q/K/V', 'conv[0][layer,slot]', 'causal_conv1d'],
    temporal: [
      'initial_state_indices ' + vector([m.workSlot]),
      'temporal[layer,slot]',
      'KDA · read / update',
    ],
    mla: ['kv_buffer[layer]', 'loc ' + (selection.loc ?? vector(m.outLocs)), 'latent[512] + key[64]'],
    kvAllocator: ['free_pages ' + vector(m.freePages), 'out_cache_loc ' + vector(m.outLocs), 'req_to_token'],
    stateAllocator: [
      'free_slots ' + vector(m.freeStates),
      'work ' + m.workSlot + ' / tracking ' + vector(m.trackingSlots),
      'MambaPool',
    ],
    allocators: ['token page IDs', 'independent IDs', 'whole state slot IDs'],
    forward: [m.queryTokens.join(''), 'input_ids / positions', 'ForwardBatch'],
    radix: ['ABCD · token IDs', 'MLA + KDA validators', 'usable prefix = ' + (m.hasHistory ? m.prefix : 0)],
    csr: ['req_to_token[4]', 'kv_indices ' + vector(m.csr.indices), 'FlashInfer plan'],
    mlaKernel: [
      m.queryTokens.join('') + ' · query',
      'kv_indices ' + vector(m.csr.indices),
      'kv_buffer[layer]',
    ],
    kdaKernel: [m.queryTokens.join('') + ' · Q/K/V', 'state slot ' + m.workSlot, 'conv + temporal'],
    capacity: ['model / memory budget', 'KVCacheConfigurator', 'R4 · N16 · M8 · P4'],
    dispatch: ['no-prefix EXTEND', 'ragged disabled', 'paged MLA'],
    embedding: [m.queryTokens.join('') + ' · input_ids', 'word_embeddings', 'hidden_states'],
    head: ['hidden_states', 'RMSNorm / lm_head', 'logits'],
    sampling: ['logits', 'Sampler', 'F · token ID'],
  };
  const cell =
    selection.loc === undefined ? null : m.mlaLayers.find((x) => x.id === layer)?.cells[selection.loc];
  const slot = selection.slot === undefined ? null : m.stateOwners[selection.slot];
  return {
    node,
    topic,
    source,
    sourceKeys:
      node === 'kdaKernel'
        ? m.event.pass
          ? ['conv_decode', 'state_decode']
          : ['conv_extend', 'state_extend']
        : node === 'parallel' || node === 'merge'
          ? ['tp_layer', projection, 'tp_sum']
          : node === 'addresses'
            ? [m.event.pass ? 'pages_decode' : 'pages_alloc', 'map', 'state_map', 'state_alloc']
            : [source],
    layer,
    rank,
    shapes: shapes[topic] || [],
    path: paths[topic] || [],
    cell,
    slot,
    requestRow: m.requestRow,
    workSlot: m.workSlot,
    tracking: m.trackingSlots,
    queryTokens: m.queryTokens,
    ready: m.ready,
    formula:
      topic === 'merge'
        ? 'Y=\\sum_{r=0}^{3} O_r W^O_r'
        : topic === 'request'
          ? '[R+1,C+P]=[4+1,8+4]'
          : topic === 'conv'
            ? 'K_{\\mathrm{conv}}-1=3,\\quad3H_{\\mathrm{TP}}d=3\\cdot8\\cdot128=3072'
            : topic === 'temporal'
              ? 'H_{\\mathrm{TP}}=32/4=8,\\quad S_h\\in\\mathbb{R}^{128\\times128}'
              : topic === 'mla'
                ? 'd_c+d_R=512+64=576'
                : topic === 'capacity'
                  ? 'R=4,\\quad N=16,\\quad M=8,\\quad P=4'
                  : null,
  };
}

export const KV_FLOW_STAGES = [
  'input',
  'prefix',
  'addresses',
  'embedding',
  'decoder',
  'head',
  'sampler',
  'output',
];
export function deriveKVFlow(m) {
  const { kind, layer, pass } = m.event,
    arrived = m.step >= kvStep('receive');
  const index = !arrived
    ? -1
    : kind === 'receive'
      ? 0
      : kind === 'match'
        ? 1
        : ['bind', 'reserve', 'map', 'cow', 'metadata'].includes(kind)
          ? 2
          : kind === 'embed'
            ? 3
            : layer !== null
              ? 4
              : kind === 'logits'
                ? 5
                : kind === 'sample' || kind === 'finish'
                  ? 6
                  : 7;
  const input = pass ? ['F'] : 'ABCDE'.split(''),
    tokens = index <= 0 ? input : m.queryTokens;
  const carrier = index >= 6 ? (kind === 'finish' ? ['logits'] : ['F']) : index === 5 ? ['logits'] : tokens;
  const access =
    {
      bind: [
        ['stateAlloc', 'readwrite'],
        ['stateMap', 'write'],
      ],
      reserve: [['freePages', 'readwrite']],
      map: [['reqmap', 'write']],
      cow: [['stateTensor', 'readwrite']],
      metadata: [
        ['reqmap', 'read'],
        ['stateMap', 'read'],
      ],
      conv: [['conv', 'readwrite']],
      state: [['temporal', 'readwrite']],
      mla_write: [['pages', 'write']],
      mla_read: [['pages', 'read']],
    }[kind] || [];
  const validAccess = kind === 'cow' && !m.hasCheckpoint ? [] : access;
  const inputCode =
    {
      merge: 'o_proj · partial × 4',
      receive: 'input_ids',
      match: 'input_ids / radix tree',
      map: 'prefix_locs ' + vector(m.prefixLocs) + ' / out_cache_loc ' + vector(m.outLocs),
      cow: 'initial_state = 0',
      embed: 'word_embeddings.weight',
      logits: 'hidden_states / final_norm / lm_head.weight',
      emit: 'F · token ID',
      sample: 'logits',
      finish: 'logits',
    }[kind] || 'Q / K / V';
  const outputCode =
    {
      merge: 'FFN · hidden_states',
      receive: 'ForwardBatch',
      match: 'prefix_len = ' + (m.hasHistory ? m.prefix : 0),
      cow: 'initial_state = 0',
      metadata: 'kv_indices / mamba_cache_indices',
      embed: 'hidden_states',
      mla_read: 'attention_out',
      logits: 'logits',
      emit: 'F · token ID',
      sample: 'F · token ID',
      finish: 'logits',
    }[kind] || 'hidden_states';
  const operationCode =
    {
      merge: 'attn_boundary.finish',
      receive: 'ForwardBatch',
      match: 'match_prefix',
      bind: 'acquire / bind',
      reserve: pass ? 'alloc_decode' : 'alloc_extend',
      map: 'write_cache_indices',
      cow: m.hasCheckpoint ? 'copy_from' : 'skip COW',
      metadata: 'pack_read_stream',
      embed: 'word_embeddings',
      conv: pass ? 'causal_conv1d_update' : 'causal_conv1d',
      state: pass ? 'fused_recurrent_kda' : 'chunk_kda',
      mla_write: 'store_mla',
      mla_read: 'paged MLA Attention',
      logits: 'logits_processor',
      emit: 'next token',
      sample: 'Sampler.forward',
      finish: 'return logits',
    }[kind] || kind;

  return {
    index,
    arrived,
    inputCode,
    outputCode,
    operationCode,
    stages: KV_FLOW_STAGES.filter((id) => !pass || id !== 'sampler').map((id, i) => ({
      id,
      index: i,
      active: i === index,
      passed: arrived && i < index,
    })),
    input,
    tokens,
    carrier,
    vector: index >= 3 && index < 5,
    output: m.event.kind === 'finish' ? 'logits' : m.sampled ? 'F' : null,
    access: validAccess,
    layer,
    pass,
    loop: pass > 0,
    prefix: pass ? 5 : m.hasHistory ? m.prefix : 0,
  };
}

export function poolAddress(m, node, write = false) {
  const kl = m.kdaLayers.find((l) => l.id === m.focusKda),
    ki = m.kdaLayers.indexOf(kl),
    mi = m.mlaLayers.findIndex((l) => l.id === m.focusMla);
  return {
    freePages: 'free_pages ' + vector(m.freePages) + ' / out_cache_loc ' + vector(m.outLocs),
    stateAlloc: 'work slot ' + m.workSlot + ' / tracking ' + vector(m.trackingSlots),
    reqmap: 'req_to_token[4] = ' + vector(m.mapping.filter((x) => x.mapped).map((x) => x.loc)),
    stateMap: 'req_index_to_mamba_index_mapping[4] = ' + (m.admitted ? m.workSlot : '—'),
    stateTensor: (write ? 'work slot ' + m.workSlot : 'checkpoint slot 1') + ' · conv + temporal',
    conv: 'conv[0][' + ki + ',' + m.workSlot + ']',
    temporal: 'temporal[' + ki + ',' + m.workSlot + ']',
    pages: 'kv_buffer[' + mi + '][' + vector(write ? m.outLocs : m.csr.indices) + ']',
  }[node];
}

// One attention TP group, DP1/PP1. Each call describes a logical boundary,
// not the timing or number of NCCL launches.
export function deriveLayerFlow(m) {
  const { layer, kind, pass } = m.event;
  if (layer === null) return null;
  const mla = m.layers[layer].kind === 'mla';
  const phases = mla ? ['mla_write', 'mla_read', 'merge'] : ['conv', 'state', 'merge'];
  const phase = phases.indexOf(kind),
    prior = m.totalLength - m.inputLength;
  const local = mla ? m.mlaLayers : m.kdaLayers;
  const index = local.findIndex((l) => l.id === layer);
  const tokens = m.queryTokens.join('');
  const ranks = m.ranks.map((r) => ({
    ...r,
    layer,
    tokens,
    heads: r.headEnd - r.headStart,
    recordWidth: mla ? c.latent + c.rope : null,
    slot: mla ? null : m.workSlot,
    partialWidth: phase === 2 ? 2560 : null,
  }));
  return {
    layer,
    mla,
    phase,
    phases,
    pass,
    prior,
    tokens,
    index,
    ranks,
    next: m.layers[layer + 1],
    previous: m.layers[layer - 1],
    beforeWindow: 'ABCDEF'.slice(0, prior).slice(-3).padStart(3, '0'),
    afterWindow: 'ABCDEF'.slice(0, m.totalLength).slice(-3),
    reads: mla ? m.csr.indices : [],
    writes: mla ? m.outLocs : [],
    visible: mla ? m.queryTokens.map((q, i) => ({ q, history: 'ABCDEF'.slice(0, prior + i + 1) })) : [],
    steps: phases.map((k) => kvStep(k, pass, layer)),
  };
}
