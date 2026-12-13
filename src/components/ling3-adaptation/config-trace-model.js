import { CONFIG, LAYERS } from './model.js';
import { deriveStartup } from '../model-loading/startup.js';

// Observed order through get_config(), followed by a conventional TP4 HTTP launch.
// A row is a milestone, not the duration of a call or the order of GPU execution.
export const milestones = [
  ['cli', 'ServerArgs', ['cli', 'main', 'serve', 'args', 'start', 'resolve']],
  ['register', 'AutoConfig.register', ['define', 'export', 'register', 'extra']],
  ['read', 'get_config', ['hook', 'probe', 'parser', 'read']],
  ['lookup', 'CONFIG_MAPPING', ['auto', 'extra']],
  ['init', 'cls(**config_dict)', ['make', 'init', 'types', 'defaults']],
  ['return', 'BailingHybridConfig', ['reload', 'make', 'defaults', 'copy']],
  ['spawn', 'Engine', ['http', 'reserve', 'spawn', 'worker', 'copy', 'mlaShape', 'hybrid'], 3],
  [
    'weights',
    'ModelRunner',
    ['runner', 'arch', 'entry', 'registry', 'build', 'forward', 'weights', 'shards'],
    4,
  ],
  ['pools', 'KVCacheConfigurator', ['allocate', 'size', 'types', 'state'], 7],
  ['reports', 'wait_for_ready', ['send', 'wait'], 8],
  ['listen', 'Uvicorn', ['listen', 'reserve', 'ready'], 9],
  ['warm', 'ServerStatus.Up', ['warm', 'up', 'ready'], 11],
].map(([key, symbol, sources, startup = 0]) => ({ key, symbol, sources, startup }));

export const faults = { missing: 3, late: 9 };
export function deriveTrace(rawStep, rawFault = 'none') {
  const fault = Object.hasOwn(faults, rawFault) ? rawFault : 'none';
  const limit = faults[fault] ?? milestones.length - 1;
  const step = Math.max(0, Math.min(Number.isInteger(rawStep) ? rawStep : 0, limit));
  const stage = milestones[step];
  const blocked = fault !== 'none' && step === limit;
  const startup = deriveStartup(stage.startup, true, fault === 'late');
  const real = CONFIG.num_hidden_layers;
  const builds = [real, 20, real, 20].slice(0, step < 4 ? 0 : step === 4 ? 2 : 4);
  return {
    ...stage,
    custom: ['register', 'init', 'spawn', 'weights', 'pools'].includes(stage.key),
    step,
    limit,
    blocked,
    fault,
    startup,
    readyCode: startup.up ? 200 : startup.listener ? 503 : null,
    builds,
    sources: blocked && fault === 'missing' ? ['register', 'auto', 'trust'] : stage.sources,
    known: step >= 1 && fault !== 'missing',
    reads: step < 2 ? 0 : step === 2 ? 2 : step < 5 ? 3 : 4,
    status:
      step === 0
        ? 'args'
        : step < 5
          ? 'config'
          : step === 5
            ? 'configured'
            : step < 10
              ? 'workers'
              : step === 10
                ? 'http'
                : 'up',
    layers: LAYERS.filter((l) => l.kind === 'mla').map((l) => l.id),
  };
}
