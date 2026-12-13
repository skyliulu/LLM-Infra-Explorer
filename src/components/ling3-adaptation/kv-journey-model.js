export const KV_REV = '49c9d75462ff8b7192c20f117bbd861d4dffd3ad';
export const KV_DEFAULT = 'warm';
export const KV_SCENARIOS = ['warm', 'cold', 'kv_only'];
export const validKVScenario = (value) => KV_SCENARIOS.includes(value);
export const KV_CAPACITY = Object.freeze({
  requests: 4,
  context: 8,
  rowWidth: 12,
  tokens: 16,
  pageSize: 4,
  states: 8,
  tp: 4,
  heads: 32,
  headDim: 128,
  latent: 512,
  rope: 64,
});
export const KV_LAYERS = Array.from({ length: 42 }, (_, id) => ({
  id,
  kind: (id + 1) % 6 === 0 ? 'mla' : 'kda',
}));
const events = [];
const add = (kind, phase = 'init', pass = 0, layer = null) =>
  events.push({ index: events.length, kind, phase, pass, layer, key: [kind, pass, layer ?? ''].join(':') });
['capacity', 'reqpool', 'statepool', 'mlapool', 'freelist'].forEach((kind) => add(kind));
add('history', 'history');
['receive', 'match', 'bind', 'reserve', 'map', 'cow', 'metadata', 'embed'].forEach((kind) =>
  add(kind, 'extend'),
);
function layerPass(pass) {
  for (const layer of KV_LAYERS) {
    for (const kind of layer.kind === 'kda' ? ['conv', 'state', 'merge'] : ['mla_write', 'mla_read', 'merge'])
      add(kind, pass ? 'decode' : 'extend', pass, layer.id);
  }
}
layerPass(0);
add('logits', 'extend');
add('sample', 'extend');
add('emit', 'extend');
['receive', 'reserve', 'map', 'metadata', 'embed'].forEach((kind) => add(kind, 'decode', 1));
layerPass(1);
add('logits', 'decode', 1);
add('finish', 'done', 1);
export const KV_EVENTS = Object.freeze(events);
export const KV_LAST = KV_EVENTS.length - 1;
export const kvStep = (kind, pass = 0, layer = null) =>
  KV_EVENTS.find((e) => e.kind === kind && e.pass === pass && (layer === null || e.layer === layer))?.index ??
  0;
export const KV_FIRST_VIEW = kvStep('conv', 0, 0);
export const KV_LANDMARKS = [
  ['init', 0],
  ['hit', kvStep('match')],
  ['allocate', kvStep('reserve')],
  ['mapping', kvStep('map')],
  ['kda', kvStep('state', 0, 0)],
  ['mla', kvStep('mla_read', 0, 5)],
  ['merge', kvStep('merge', 0, 5)],
  ['sample', kvStep('sample')],
  ['emit', kvStep('emit')],
  ['decode', kvStep('reserve', 1)],
  ['done', KV_LAST],
];
export const KV_NODE_SOURCE = {
  parallel: 'tp_layer',
  merge: 'tp_sum',
  dispatch: 'dispatch',
  capacity: 'capacity',
  reqpool: 'request_init',
  statepool: 'state_init',
  mlapool: 'mla_init',
  freelist: 'pages_init',
  request: 'request',
  radix: 'radix',
  freePages: 'pages_alloc',
  reqmap: 'map',
  csr: 'csr',
  pages: 'mla_write',
  mlaKernel: 'mla_read',
  stateAlloc: 'state_alloc',
  stateMap: 'state_map',
  stateTensor: 'cow',
  conv: 'conv_extend',
  temporal: 'state_extend',
  kdaKernel: 'state_extend',
  embedding: 'embedding',
  head: 'head',
  output: 'sample',
  addresses: 'map',
  decoder: 'decoder',
};
const range = (start, end) => Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);
export const vector = (values) => '[' + values.join(', ') + ']';
export const KV_SHAPES = {
  request: '[5,12]',
  stateMap: '[5]',
  mla: '7\\times[20,1,576]',
  temporal: '[35,9,8,128,128]',
  conv: '[35,9,3,3072]',
  latent: '512\\;\\mathrm{BF16}',
  rope: '64\\;\\mathrm{BF16}',
  headState: '[8,128,128]',
  headConv: '[3,3072]',
};
export const stateLabel = (length) => (length ? `S_{\\mathrm{${'ABCDEF'.slice(0, length)}}}` : 'S_{0}');

export function deriveKVJourney(rawStep, rawScenario = KV_DEFAULT) {
  const scenario = validKVScenario(rawScenario) ? rawScenario : KV_DEFAULT;
  const step = Math.max(0, Math.min(KV_LAST, Number.isFinite(rawStep) ? Math.trunc(rawStep) : 0)),
    event = KV_EVENTS[step],
    c = KV_CAPACITY;
  const hasHistory = scenario !== 'cold' && step >= kvStep('history');
  const hasCheckpoint = scenario === 'warm' && hasHistory;
  const prefix = scenario === 'warm' ? 4 : 0,
    workSlot = scenario === 'warm' ? 2 : 1,
    trackingSlots = [workSlot + 1, workSlot + 2];
  const ready = { request: step >= 1, state: step >= 2, mla: step >= 3, free: step >= 4 };
  const admitted = step >= kvStep('bind'),
    reserved = step >= kvStep('reserve'),
    mapped = step >= kvStep('map'),
    copied = hasCheckpoint && step >= kvStep('cow');
  const sampled = step >= kvStep('sample'),
    decodeStarted = step >= kvStep('receive', 1),
    decodeReserved = step >= kvStep('reserve', 1),
    decodeMapped = step >= kvStep('map', 1);
  const firstLocs = prefix ? [4] : [4, 5, 6, 7, 8],
    prefixLocs = prefix ? [12, 13, 14, 15] : [],
    decodeLoc = prefix ? 5 : 9;
  const newPages = prefix ? [1] : [1, 2];
  const requestLocs = [...prefixLocs, ...firstLocs, ...(decodeMapped ? [decodeLoc] : [])];
  const mapping = range(0, c.rowWidth).map((position) => ({
    position,
    loc: mapped && position < requestLocs.length ? requestLocs[position] : 0,
    mapped: mapped && position < requestLocs.length,
  }));
  const occupiedPages = new Set([...(hasHistory ? [3] : []), ...(reserved ? newPages : [])]);
  const freePages = ready.free ? range(1, 5).filter((page) => !occupiedPages.has(page)) : [];
  const stateOwners = range(0, 9).map((slot) => ({
    slot,
    owner:
      slot === 0
        ? 'padding'
        : hasCheckpoint && slot === 1
          ? 'checkpoint'
          : admitted && slot === workSlot
            ? 'working'
            : admitted && trackingSlots.includes(slot)
              ? 'tracking'
              : 'free',
  }));
  const freeStates = ready.free ? stateOwners.filter((s) => s.owner === 'free').map((s) => s.slot) : [];
  const completed = (kind, pass, layer) => step >= kvStep(kind, pass, layer);
  const currentPass = event.pass;
  const kdaLayers = KV_LAYERS.filter((l) => l.kind === 'kda').map((l) => {
    const initial = copied ? 4 : 0;
    const conv = completed('conv', 1, l.id) ? 6 : completed('conv', 0, l.id) ? 5 : initial;
    const temporal = completed('state', 1, l.id) ? 6 : completed('state', 0, l.id) ? 5 : initial;
    return { ...l, conv, temporal, active: event.layer === l.id };
  });
  const mlaLayers = KV_LAYERS.filter((l) => l.kind === 'mla').map((l) => {
    const written0 = completed('mla_write', 0, l.id),
      written1 = completed('mla_write', 1, l.id);
    const cells = range(0, 20).map((loc) => {
      let status = !ready.mla
          ? 'absent'
          : loc < 4
            ? 'padding'
            : occupiedPages.has(Math.floor(loc / 4))
              ? 'reserved'
              : 'free',
        token = null,
        origin = null;
      if (ready.mla && hasHistory && loc >= 12 && loc <= 15) {
        status = 'valid';
        token = 'ABCD'[loc - 12];
        origin = 'cached';
      }
      if (ready.mla && written0 && firstLocs.includes(loc)) {
        status = 'valid';
        token = (prefix ? 'E' : 'ABCDE')[firstLocs.indexOf(loc)];
        origin = 'request';
      }
      if (ready.mla && written1 && loc === decodeLoc) {
        status = 'valid';
        token = 'F';
        origin = 'request';
      }
      const read =
        event.kind === 'mla_read' &&
        event.layer === l.id &&
        [...prefixLocs, ...firstLocs, ...(currentPass ? [decodeLoc] : [])].includes(loc) &&
        status === 'valid';
      const write =
        event.kind === 'mla_write' &&
        event.layer === l.id &&
        (currentPass ? loc === decodeLoc : firstLocs.includes(loc));
      return {
        id: `mla:${l.id}:${loc}`,
        loc,
        page: Math.floor(loc / 4),
        offset: loc % 4,
        status,
        token,
        origin,
        read,
        write,
      };
    });
    return { ...l, cells, processed: written1 ? 6 : written0 ? 5 : hasHistory ? 4 : 0 };
  });
  const lastOfKind = (kind, fallback) =>
    KV_EVENTS.slice(0, step + 1)
      .filter((e) => e.layer !== null && KV_LAYERS[e.layer].kind === kind)
      .at(-1)?.layer ?? fallback;
  const focusMla = lastOfKind('mla', 5),
    focusKda = lastOfKind('kda', 0);
  const outLocs = event.pass ? (decodeReserved ? [decodeLoc] : []) : reserved ? firstLocs : [];
  const totalLength = event.pass ? 6 : 5,
    queryTokens = event.pass ? ['F'] : prefix ? ['E'] : 'ABCDE'.split('');
  const metadataReady = step >= kvStep('metadata', event.pass);
  const csr = metadataReady
    ? { indices: requestLocs, indptr: [0, totalLength], qo: [0, queryTokens.length] }
    : { indices: [], indptr: [], qo: [] };
  const workingLength = kdaLayers.length ? Math.min(...kdaLayers.map((l) => l.temporal)) : 0;
  const allProcessed = Math.min(...kdaLayers.map((l) => l.temporal), ...mlaLayers.map((l) => l.processed));
  const layers = KV_LAYERS.map((l) => ({
    ...l,
    active: l.id === event.layer,
    processed:
      (l.kind === 'mla' ? mlaLayers : kdaLayers).find((x) => x.id === l.id)?.[
        l.kind === 'mla' ? 'processed' : 'temporal'
      ] ?? 0,
  }));
  const sourceKey = {
    merge: 'tp_sum',
    capacity: 'capacity',
    reqpool: 'request_init',
    statepool: 'state_init',
    mlapool: 'mla_init',
    freelist: 'pages_init',
    history: 'radix',
    receive: 'request',
    match: 'radix',
    bind: 'state_map',
    reserve: event.pass ? 'pages_decode' : 'pages_alloc',
    map: 'map',
    cow: 'cow',
    metadata: event.pass ? 'csr_decode' : 'csr',
    embed: 'embedding',
    logits: 'head',
    conv: event.pass ? 'conv_decode' : 'conv_extend',
    state: event.pass ? 'state_decode' : 'state_extend',
    mla_write: 'mla_write',
    mla_read: event.pass ? 'mla_decode' : 'mla_read',
    sample: 'sample',
    emit: 'sample',
    finish: 'head',
  }[event.kind];
  const activeNodes = {
    merge: ['merge'],
    capacity: ['capacity'],
    reqpool: ['reqpool', 'reqmap'],
    statepool: ['statepool', 'stateTensor'],
    mlapool: ['mlapool', 'pages'],
    freelist: ['freelist', 'freePages', 'stateAlloc'],
    history: ['radix', 'pages', 'stateTensor'],
    receive: ['request'],
    match: ['radix'],
    bind: ['reqmap', 'stateMap', 'stateAlloc'],
    reserve: ['freePages'],
    map: ['reqmap'],
    cow: ['stateTensor'],
    metadata: ['csr', 'stateMap'],
    embed: ['embedding'],
    logits: ['head'],
    conv: ['conv', 'kdaKernel'],
    state: ['temporal', 'kdaKernel'],
    mla_write: ['pages', 'mlaKernel'],
    mla_read: ['pages', 'mlaKernel'],
    sample: ['sampler'],
    emit: ['output'],
    finish: ['output'],
  }[event.kind];
  const activeEdges =
    {
      match: ['request-radix', 'radix-mla', 'radix-kda'],
      reserve: ['alloc-map'],
      map: ['alloc-map'],
      cow: ['state-copy'],
      metadata: ['map-csr', 'state-map'],
      conv: ['state-kernel'],
      state: ['state-kernel', 'state-write'],
      mla_write: ['mla-write'],
      mla_read: ['pages-kernel'],
      receive: ['request-radix'],
    }[event.kind] || [];
  return {
    scenario,
    step,
    event,
    done: step === KV_LAST,
    phase: step === 0 ? 'idle' : step === KV_LAST ? 'done' : 'running',
    ready,
    hasHistory,
    hasCheckpoint,
    prefix,
    prefixFound: hasHistory ? 4 : 0,
    admitted,
    reserved,
    mapped,
    copied,
    sampled,
    decodeStarted,
    decodeReserved,
    decodeMapped,
    workSlot,
    trackingSlots,
    requestRow: 4,
    queryTokens,
    totalLength,
    inputLength: queryTokens.length,
    outLocs,
    prefixLocs,
    firstLocs,
    decodeLoc,
    mapping,
    occupiedPages: [...occupiedPages],
    freePages,
    freeStates,
    stateOwners,
    newPages: event.pass ? 0 : prefix ? 1 : 2,
    metadataReady,
    csr,
    kdaLayers,
    mlaLayers,
    focusMla,
    focusKda,
    layers,
    allProcessed,
    workingLength,
    sourceKey,
    activeNodes,
    activeEdges,
    ranks: range(0, c.tp).map((rank) => ({
      rank,
      gpu: rank,
      headStart: (rank * c.heads) / c.tp,
      headEnd: ((rank + 1) * c.heads) / c.tp,
    })),
    outputs: sampled ? ['F'] : [],
    pendingOutput: sampled && !decodeStarted,
  };
}
