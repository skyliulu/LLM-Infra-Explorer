import trace from './config-trace-source.json' with { type: 'json' };
import lessons from './source-excerpts.json' with { type: 'json' };
import classBook from './class-excerpts.json' with { type: 'json' };
import { classSites, mapCopy } from './adaptation-map.js';
import { calls, notes, pairSource } from './source-notes.js';
import { i18n as lessonCopy } from './source-content.js';
import { i18n as traceCopy } from './config-trace-content.js';
import { source } from './model.js';

// A file can appear at several stages. Each stop describes the work at this
// point, not every function in that file. Runtime calls retain their own order.
export const stageWork = {
  cli: ['serve', 'args', 'resolve'],
  register: ['define', 'export', 'lesson/config-registry', 'extra'],
  read: ['probe', 'parser', 'read'],
  lookup: ['auto', 'extra'],
  init: ['make', 'init', 'types', 'lesson/config'],
  return: ['reload', 'defaults', 'copy'],
  spawn: ['worker', 'mlaShape', 'hybrid'],
  weights: ['entry', 'lesson/registration', 'build', 'weights'],
  pools: ['state', 'size', 'pool', 'route'],
  reports: ['send', 'wait'],
  listen: ['reserve', 'listen', 'ready'],
  warm: ['warm', 'up', 'ready'],
  missing: ['register', 'auto', 'trust'],
  late: ['send', 'wait'],
};
export const buildSteps = ['registry', 'root', 'backbone', 'decoder', 'attention', 'ffn', 'load'];
export function deriveConstruction(index, layer) {
  const kind = layer.kind === 'kda',
    dense = layer.ffn === 'dense';
  const attention = kind ? 'BailingKDA' : 'DsV3MLA',
    ffn = dense ? 'BailingMLP' : 'BailingMoE';
  const stages = [
    ['EntryClass', ['entry', 'lesson/registration', 'arch']],
    ['BailingMoeV3ForCausalLM', ['build', 'lesson/entry']],
    ['BailingMoELinearModel', ['class/BailingMoELinearModel', 'layers']],
    ['BailingMoELinearDecoderLayer', ['lesson/decoder']],
    [attention, kind ? ['lesson/kda', 'lesson/kda-projection'] : ['mla', 'class/DsV3MLA']],
    [ffn, ['ffn', 'class/' + ffn]],
    ['load_weights', ['weights', 'class/BailingMoeV3ForCausalLM:ling-pack']],
  ];
  const [symbol, refs] = stages[index];
  return {
    key: buildSteps[index],
    symbol,
    refs,
    attention,
    ffn,
    layer,
    kind,
    layerAware: index >= 3 && index <= 5,
    parent: kind ? 'KimiDeltaAttention' : 'DeepseekV2AttentionMLA',
    mapping:
      (kind ? 'mamba_map' : 'full_attention_layer_id_mapping') + '[' + layer.id + '] = ' + layer.stateIndex,
  };
}

// Additional explanations for calls outside the overview. The localized
// title comes from the same cue shown when opening the stage's breakpoint.
const extra = {
  cli: [
    '安装包把命令名绑定到 Python 的 main。换成百灵时，入口仍处理同一种命令。',
    'The console script binds the command to Python main. Bailing uses that same command.',
  ],
  main: [
    '这里只消费子命令。模型目录和 TP 大小仍由后面的服务入口解释。',
    'Only the subcommand is consumed here. The serving entry still interprets model path and TP size.',
  ],
  serve: [
    '沿语言模型分支找到 run_server。此处拿到的是启动参数，还没有任何一层的权重。',
    'Follow the language model branch to run_server. At this point the server has arguments but no layer weights.',
  ],
  args: [
    '把命令行文本变成带字段的 ServerArgs。先检查 model_path 是否指向你下载配置的目录。',
    'Build ServerArgs from command-line text. Verify that model_path points at the checkpoint directory.',
  ],
  start: [
    '启动前先解析依赖模型的设置。读取配置可能比启动 worker 早得多。',
    'Resolve model-dependent settings before starting the server. Configuration can be read long before worker launch.',
  ],
  resolve: [
    '导入解析流程时模块顶层的注册代码就会执行。注册类和创建配置实例发生在两个时刻。',
    'Importing the resolver runs module-level registration before any config instance is constructed.',
  ],
  extra: [
    'AutoConfig 把扩展类写入额外映射。后面读取到 bailing_hybrid 就能取回这个类对象。',
    'AutoConfig records an extension mapping so bailing_hybrid can resolve to the class object later.',
  ],
  hook: [
    '检查按流程依次运行。某一项先请求模型配置，不代表最终会应用它的特殊规则。',
    'Checks run in sequence. The first one requesting configuration need not be the one whose special rules apply.',
  ],
  probe: [
    '要排除 Muse Spark 也得先知道架构。拿到百灵的架构名后，这个检查才可以退出。',
    'Ruling out Muse Spark requires reading the architecture. This check can exit once it sees the Bailing name.',
  ],
  parser: [
    'HF 解析器先取字典，又检查是否为原始 Mamba 格式。两次预读都发生在创建模型之前。',
    'The HF parser reads a dictionary and checks raw Mamba format before creating the model.',
  ],
  read: [
    '先定位配置文件，再把文本解析为字典。这里还没有推导 KDA 层号，也没有读取权重分片。',
    'Resolve the config file and parse its text as a dictionary. Layer IDs and weight shards are still untouched.',
  ],
  trust: [
    '当只有远程实现且不允许运行它时，信任检查会中止启动。回到登记配置类的阶段核对本地映射。',
    'With only remote code available and permission disabled, startup stops. Check local registration first.',
  ],
  make: [
    'cls 是刚刚查出的配置类。这里把字段拆成构造参数，文件中的 42 会覆盖缺省层数 20。',
    'cls is the resolved class. Unpacking the fields passes 42 layers in place of the default 20.',
  ],
  reload: [
    'SGLang 按自己的表选择类并再次加载。比较返回对象和第一次构造对象的身份，就能看出这是另一轮构造。',
    'SGLang uses its own registry and loads again. Comparing identities distinguishes this second construction.',
  ],
  defaults: [
    '为了打印与默认设置的差异，日志格式化会创建无参数对象。看到默认的 20 层时，先看调用栈。',
    'Formatting a difference from defaults can construct a temporary instance. Check the stack when 20 layers appears.',
  ],
  copy: [
    'ModelConfig 可能按当前运行环境修改字段。先复制一份，避免修改同进程缓存里的原对象。',
    'ModelConfig may change fields for local execution. A copy protects the cached instance.',
  ],
  types: [
    '主干从 0 开始编号。每组的第 6 层走 MLA，其余走 KDA。分配器使用这些全局编号划分两类存储。',
    'IDs start at zero. The sixth layer of each group uses MLA and the rest use KDA. Pool setup uses these global IDs.',
  ],
  http: [
    '这次使用 Python HTTP 服务。后面预留端口、启动进程和预热都沿这条路径追踪。',
    'This example follows the Python HTTP path through socket reservation, worker startup and warmup.',
  ],
  reserve: [
    '在 worker 初始化时保留端口，避免被其他进程占用。持有 socket 还不能说明服务已就绪。',
    'Reserve the port while workers initialize. Owning a socket does not establish readiness.',
  ],
  spawn: [
    '启动 scheduler 后拿到等待对象。父进程在回报齐全前无法继续完成正常启动。',
    'Launching schedulers returns a wait handle. Startup needs every expected reply.',
  ],
  worker: [
    '每个 TP worker 用相同的模型路径和本进程的并行环境建立 ModelConfig。检查四张卡是否识别到同一份架构。',
    'Each TP worker constructs ModelConfig in its own parallel context. Check that all four recognize the same architecture.',
  ],
  runner: [
    '从 ModelRunner 进入加载器。到这里才需要为模型创建参数并读入权重。',
    'Follow ModelRunner into the loader, where parameters are created and populated.',
  ],
  registry: [
    '引擎扫描模型模块的 EntryClass 并按类名登记。只创建文件但没有导出，后面的架构名就找不到它。',
    'The model registry indexes exported EntryClass values by class name. A file without an export is insufficient.',
  ],
  arch: [
    '这里取 architectures 中的模型名。model_type 已经用于解析配置，不能在这里替代类名。',
    'Use the model name in architectures. The configuration key model_type cannot replace the class name here.',
  ],
  build: [
    '把已经解析的配置和量化参数交给模型类。先为每一层建好目标参数，才能逐一装入 checkpoint 张量。',
    'Pass configuration and quantization options to the model class. Create destination parameters before consuming checkpoint tensors.',
  ],
  allocate: [
    'worker 准备权重后建立池，再初始化注意力后端和图执行环境。检查本机有没有启用重叠加载。',
    'Workers prepare weights and pools before attention backends and graphs. Check for overlapped loading.',
  ],
  send: [
    '子进程把状态和容量写进管道。即使模型已经装入显存，父进程也要等这条消息。',
    'The child sends status and capacity over a pipe. The parent still needs this message after weights are resident.',
  ],
  ready: [
    '就绪探针检查能否接收流量。预热期间可以连通 HTTP，但探针仍可能返回 503。',
    'The probe checks admission. HTTP can be reachable during warmup while readiness still reports 503.',
  ],
};
// These are source landmarks, not nodes in the data-flow diagram.
const landmarks = {
  mapping: ['A_log', 'stacked_params_mapping', 'param.weight_loader'],
  hybrid: ['hybrid_kda_config'],
  state: ['mamba2_cache_params', 'HybridReqToTokenPool'],
  backend: ['full_attention_layer_ids', 'linear_attn_backend'],
  moe: ['BailingMoE.forward', 'output'],
  kernel: ['kda_lower_bound', 'flashinfer_kda_prefill_default'],
  precision: ['is_fp4_experts', 'SM90 · CUTLASS / TRT-LLM'],
  parser: ['Ling3Detector', '__init__'],
  nextn: ['NEXTN', 'load_weights'],
  validation: ['EntryClass'],
  config: ['BailingHybridConfig.model_type', '__init__ · use_kda', 'mamba2_cache_params'],
  'config-registry': ['_CONFIG_REGISTRY', 'AutoConfig.register'],
  registration: ['EntryClass', 'tmp.__name__'],
  entry: ['__init__', 'forward', 'EntryClass'],
  decoder: ['attention_type = 0 · BailingKDA', 'attention_type = 1 · DsV3MLA', 'first_k_dense_replace'],
  kda: ['KimiLinearConfig', 'no_kda_lora · safe_gate', 'shard_on_attn_tp · v_head_dim'],
  'kda-projection': [
    'KimiDeltaAttention.__init__',
    'no_kda_lora=True · fused_qkvbfg_proj',
    'no_kda_lora=False · fused_fg_b_proj',
  ],
};
const legacy = Object.fromEntries(lessons.entries.map((x) => [x.id, x]));
export function guideSource(ref, lang) {
  const [type, key] = ref.split('/');
  const cues = traceCopy[lang].cues;
  if (type === 'class') {
    const [file] = classSites[key.split(':')[0]];
    const segments = classBook.excerpts[key];
    return {
      file: 'python/sglang/srt/' + file,
      url: source(file),
      segments,
      cue: mapCopy[lang].focus[key],
      rows: pairSource(segments, notes[key], lang),
    };
  }
  if (type === 'lesson') {
    const { path, segments } = legacy[key];
    const content = lessonCopy[lang].lessons[key];
    const stops = content.points.map(([body, line], i) => {
      const title = landmarks[key]?.[i] ?? content.nodes[i] ?? content.title;
      return [i ? line : 0, title, body, title, body];
    });
    return {
      file: path,
      url: source(path.replace('python/sglang/srt/', '')),
      segments,
      cue: content.title,
      rows: pairSource(segments, stops, lang),
    };
  }
  const article = trace.entries[ref];
  const [zh, en] = calls[ref] || extra[ref];
  return {
    ...article,
    cue: cues[ref],
    rows: pairSource(article.segments, [[0, cues[ref], zh, cues[ref], en]], lang),
  };
}

// Keep breakpoint previews tied to the same pinned snippets as the dialog.
const breaks = {
  cli: ['serve', 111],
  register: ['register', 306],
  read: ['read', 884],
  lookup: ['auto', 428],
  init: ['make', 946],
  return: ['defaults', 1068],
  spawn: ['worker', 489],
  weights: ['build', 335],
  pools: ['size', 624],
  reports: ['wait', 2046],
  listen: ['listen', 3227],
  warm: ['warm', 2612],
  missing: ['trust', 788],
  late: ['wait', 2044],
};
export function breakpointFor(stage) {
  const [id, line] = breaks[stage.blocked ? stage.fault : stage.key];
  const { file, segments } = trace.entries[id];
  const { start, lines } = segments.find((s) => line >= s.start && line < s.start + s.lines.length);
  const first = Math.max(0, line - start - 2);
  return { id, line, file, start: start + first, lines: lines.slice(first, line - start + 3) };
}

export const fileLabels = {
  'lesson/config': 'BailingHybridConfig · mamba2_cache_params',
  'lesson/config-registry': '_CONFIG_REGISTRY',
  'lesson/entry': '__init__ · forward · EntryClass',
  'lesson/registration': 'import_model_classes',
  'lesson/decoder': 'BailingMoELinearDecoderLayer.__init__',
  'lesson/kda': 'BailingKDA.__init__',
  'lesson/kda-projection': 'KimiDeltaAttention.__init__',
  'class/BailingMoELinearModel': 'layer_fn · make_pp_layers',
  'class/DsV3MLA': '_forward_gated · _apply_gated',
  'class/BailingMoE': 'TopK · shared_experts',
  'class/BailingMLP': 'BailingMLP.forward',
  'class/BailingMoeV3ForCausalLM:ling-pack': 'load_weights',
  init: 'BailingHybridConfig.__init__',
  types: 'layers_block_type',
  make: 'from_dict',
  mla: 'g_proj',
  ffn: 'first_k_dense_replace',
  entry: 'EntryClass',
  layers: 'is_linear_layer',
  hybrid: 'hybrid_kda_config',
};
