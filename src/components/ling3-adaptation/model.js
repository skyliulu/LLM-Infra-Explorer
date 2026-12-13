import { RELEASE, SGL_REV, source, hf, fullLayers } from '../model-loading/model.js';
export { source, hf, SGL_REV };
export const CONFIG = RELEASE.config;
export const ADAPT_DEFAULTS = Object.freeze({ tp: 4, layer: 0, mode: 'prefill' });
export const DISPATCH_DEFAULTS = Object.freeze({ gpu: 'h20', prefill: 'auto', batch: 1 });
export const MOE_DEFAULTS = Object.freeze({ ep: 4, backend: 'standard', duplicateShared: false });
const exact = (v, keys) =>
  v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === keys.sort().join();
export const validAdapt = (c) =>
  exact(c, ['tp', 'layer', 'mode']) &&
  [2, 4, 8].includes(c.tp) &&
  Number.isInteger(c.layer) &&
  c.layer >= 0 &&
  c.layer < 42 &&
  ['prefill', 'decode'].includes(c.mode);
export const validDispatch = (c) =>
  exact(c, ['gpu', 'prefill', 'batch']) &&
  ['h20', 'b200'].includes(c.gpu) &&
  ['auto', 'triton', 'flashinfer'].includes(c.prefill) &&
  [1, 8, 32].includes(c.batch);
export const validMoe = (c) =>
  exact(c, ['ep', 'backend', 'duplicateShared']) &&
  [2, 4, 8].includes(c.ep) &&
  ['standard', 'deepep'].includes(c.backend) &&
  typeof c.duplicateShared === 'boolean' &&
  (c.backend !== 'deepep' || !c.duplicateShared);
export const LAYERS = Array.from({ length: 42 }, (_, id) => ({
  id,
  kind: fullLayers.includes(id) ? 'mla' : 'kda',
  ffn: id < 2 ? 'dense' : 'moe',
  routedLimit: CONFIG.expert_swiglu_limit_list[id] || null,
  sharedLimit: CONFIG.share_expert_swiglu_limit_list[id] || null,
  stateIndex: fullLayers.includes(id)
    ? fullLayers.indexOf(id)
    : id - fullLayers.filter((i) => i < id).length,
}));
export const STAGES = [
  'metadata',
  'input',
  'project',
  'history',
  'core',
  'gate',
  'output',
  'attnExit',
  'ffn',
  'ffnExit',
];
export const LAST = STAGES.length - 1;
export function deriveAdaptState(rawStep = 0, raw = ADAPT_DEFAULTS) {
  const config = validAdapt(raw) ? raw : ADAPT_DEFAULTS,
    layer = LAYERS[config.layer],
    step = Math.max(0, Math.min(LAST, Math.trunc(Number(rawStep) || 0)));
  const n = config.mode === 'prefill' ? 3 : 1,
    prefix = config.mode === 'prefill' ? 0 : 3,
    heads = 32 / config.tp;
  const convAt = step >= 3 ? prefix + n : prefix,
    stateAt = step >= 4 ? prefix + n : prefix,
    kvAt = step >= 3 ? prefix + n : prefix;
  const q = 4096 / config.tp,
    b = 32 / config.tp,
    segments = [
      ['Q', q],
      ['K', q],
      ['V', q],
      ['B', b],
      ['F', q],
      ['G', q],
    ];
  let offset = 0;
  const packing = segments.map(([name, rows]) => {
    const s = { name, rows, start: offset, end: offset + rows };
    offset += rows;
    return s;
  });
  const ranks = Array.from({ length: config.tp }, (_, rank) => ({
    rank,
    headStart: rank * heads,
    headEnd: (rank + 1) * heads,
    heads,
    qRows: [rank * q, (rank + 1) * q],
    qWeight: [q, 2560],
    fusedWeight: [offset, 2560],
    state: [heads, 128, 128],
    conv: [3, 3 * heads * 128],
    kv: [kvAt, 1, 576],
    stateAt,
    convAt,
    kvAt,
    temporalBytes: heads * 128 * 128 * 4,
    convBytes: 3 * 3 * heads * 128 * 2,
    kvBytes: kvAt * 576 * 2,
    active: step >= 2 && step <= 6,
    historyWriting: step === 3,
    coreWriting: step === 4,
  }));
  return {
    config,
    layer,
    step,
    stage: STAGES[step],
    done: step === LAST,
    n,
    prefix,
    heads,
    packing,
    fusedRows: offset,
    ranks,
    mixedQkv: [n, 3 * heads * 128],
    beta: [n, heads],
    forget: [n, heads * 128],
    betaAttn: [1, n, heads],
    forgetAttn: config.mode === 'prefill' ? [1, n, heads, 128] : [n, heads * 128],
    core: [1, n, heads, 128],
    localOutput: [n, 2560],
  };
}
export const ROUTE_IDS = [0, 1, 128, 129, 256, 257, 384, 385];
export function deriveMoe(raw = MOE_DEFAULTS) {
  const config = validMoe(raw) ? raw : MOE_DEFAULTS,
    perRank = 512 / config.ep;
  const routes = ROUTE_IDS.map((expert, i) => ({
    expert,
    rank: Math.floor(expert / perRank),
    local: expert % perRank,
    weight: 1 / 8,
    value: i + 1,
    contribution: (2.5 * (i + 1)) / 8,
  }));
  const ranks = Array.from({ length: config.ep }, (_, rank) => {
    const owned = routes.filter((r) => r.rank === rank),
      routed = owned.reduce((s, r) => s + r.contribution, 0);
    return {
      rank,
      start: rank * perRank,
      end: (rank + 1) * perRank,
      owned,
      routed,
      shared: config.backend === 'standard' ? (config.duplicateShared ? 1 : 1 / config.ep) : 0,
      total: routed + (config.backend === 'standard' ? (config.duplicateShared ? 1 : 1 / config.ep) : 0),
    };
  });
  const routedTotal = routes.reduce((s, r) => s + r.contribution, 0),
    observed = config.backend === 'standard' ? ranks.reduce((s, r) => s + r.total, 0) : routedTotal + 1;
  return {
    config,
    perRank,
    routes,
    ranks,
    routedTotal,
    expected: routedTotal + 1,
    observed,
    error: observed - (routedTotal + 1),
    communication: config.backend === 'standard' ? 'sum' : 'dispatchCombine',
  };
}
export function deriveDispatch(raw = DISPATCH_DEFAULTS) {
  const config = validDispatch(raw) ? raw : DISPATCH_DEFAULTS,
    blackwell = config.gpu === 'b200',
    requested = config.prefill;
  const prefill = requested === 'auto' ? (blackwell ? 'flashinfer' : 'triton') : requested,
    blocked = prefill === 'flashinfer' && !blackwell;
  return {
    config,
    sm: blackwell ? 100 : 90,
    prefill,
    decode: 'triton',
    blocked,
    prefillKernel:
      prefill === 'triton' ? 'TritonKDAKernel.extend → chunk_kda' : 'FlashInferKDAPrefillKernel.extend',
    decodeKernel: 'causal_conv1d_update → fused_recurrent_kda_packed_decode',
    autoAllowed: blackwell,
    tile: {
      value: 32,
      key: 128,
      tilesPerHead: 4,
      heads: 8,
      programs: 4 * config.batch * 8,
      tileBytes: 32 * 128 * 4,
      stateBytes: config.batch * 8 * 128 * 128 * 4,
      logicalReadWrite: 2 * config.batch * 8 * 128 * 128 * 4,
    },
  };
}
export function derivePrecision(format = 'bf16', rawTp = 4) {
  const id = ['bf16', 'fp8', 'int4', 'mxfp4'].includes(format) ? format : 'bf16',
    tp = [2, 4, 8].includes(rawTp) ? rawTp : 4;
  return {
    id,
    quantized: id !== 'bf16',
    method: {
      bf16: null,
      fp8: 'fp8',
      int4: 'compressed-tensors',
      mxfp4: 'fp8 + routed_experts_quant_method=mxfp4',
    }[id],
    suffix: { bf16: '', fp8: '-fp8', int4: '-int4', mxfp4: '-fp4' }[id],
    fusedBeta: id === 'bf16',
    tp,
    betaRows: 32 / tp,
    fusedRows: (5 * 4096 + (id === 'bf16' ? 32 : 0)) / tp,
    linearMethod:
      id === 'bf16'
        ? 'UnquantizedLinearMethod'
        : id === 'int4'
          ? 'CompressedTensorsLinearMethod'
          : 'Fp8LinearMethod',
    moeMethod: {
      bf16: 'UnquantizedFusedMoEMethod',
      fp8: 'Fp8MoEMethod',
      int4: 'CompressedTensorsFusedMoEMethod → WNA16 scheme',
      mxfp4: 'Mxfp4FlashinferCutlassMoEMethod (SM90)',
    }[id],
    expertOrder: id === 'mxfp4' ? ['up', 'gate'] : ['gate', 'up'],
    source:
      id === 'bf16'
        ? hf('config.json')
        : 'https://huggingface.co/inclusionAI/Ling-3.0-flash' +
          { fp8: '-fp8', int4: '-int4', mxfp4: '-fp4' }[id] +
          '/blob/' +
          QUANT_REVISIONS[id] +
          '/config.json',
  };
}
export const QUANT_REVISIONS = {
  fp8: '88d48c5a46e1b2f609144e83d95b8ac47528b12e',
  int4: '7a27e9eb8179b2c2eb71eb214f0dab14ec6a63f2',
  mxfp4: '3bae1cf4011b48475b2cc038fff283af49053ebc',
};
export const F = {
  hidden: 'X\\in\\mathbb R^{T\\times2560}',
  kdaDims: 'Q,K,V,F,G:\\ T\\times H_{TP}\\times128,\\quad B:\\ T\\times H_{TP}',
  safe: 'g=\\ell\\,\\sigma(\\exp(A_{log})(f+dt_{bias})),\\quad \\alpha=\\exp(g),\\quad \\ell=-5',
  gateRange: '-5<g<0,\\qquad e^{-5}<\\alpha<1',
  normGate: 'y=\\operatorname{RMSNorm}(o)\\odot\\sigma(G)',
  mlaGate: 'y_h=\\operatorname{MLA}(q_h,c^{KV},k^R)\\,\\sigma(g_h)',
  clamp: 'u=\\operatorname{clip}(\\operatorname{SiLU}(a),-\\infty,L)\\odot\\operatorname{clip}(b,-L,L)',
  sum: 'y_{routed}=2.5\\sum_{e\\in\\mathrm{Top8}}p_eE_e(x),\\quad y=y_{routed}+E_{shared}(x)',
};
