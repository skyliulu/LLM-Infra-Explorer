// The groups describe implementation responsibilities, not successive runtime calls.
export const groups = [
  ['entry', ['ling-architecture', 'ling-pack']],
  ['request', ['ling-execution', 'ling-kv']],
  ['compute', ['ling-moe', 'ling-kernels', 'ling-precision']],
  ['ship', ['ling-serving', 'ling-debug']],
];
export const tasks = {
  'ling-architecture': [
    'implement',
    ['define', 'init', 'export', 'register', 'entry', 'layers', 'kda', 'fg', 'mla', 'ffn', 'forward'],
  ],
  'ling-pack': ['implement', ['shards', 'fg', 'weights']],
  'ling-execution': ['connect', ['hybrid', 'mlaShape', 'history', 'route']],
  'ling-kv': ['connect', ['state', 'pool', 'mapping', 'size']],
  'ling-moe': ['implement', ['experts']],
  'ling-kernels': ['connect', ['kernel', 'kda']],
  'ling-precision': ['optional', ['quant', 'fg', 'shards']],
  'ling-serving': ['connect', ['parserChoice', 'listen', 'warm', 'up']],
  'ling-debug': ['test', ['wait', 'auto', 'shards', 'route']],
};
// Names are shared by both languages. Qualify the two Ling3Detector definitions
// because reasoning and tool calls live in different Python modules.
const native = 'models/bailing_moe_v3.py';
const pools = 'mem_cache/memory_pool.py';
const kda = 'layers/attention/linear/kda_backend.py';
export const classSites = {
  BailingHybridConfig: ['configs/bailing_hybrid.py', 45],
  BailingMoeV3ForCausalLM: [native, 1358],
  BailingMoELinearModel: [native, 1185],
  BailingMoELinearDecoderLayer: [native, 1000],
  BailingKDA: [native, 853],
  DsV3MLA: [native, 118],
  BailingMLP: [native, 286],
  BailingMoE: [native, 428],
  BailingMoEGate: [native, 377],
  DefaultModelLoader: ['model_loader/loader.py', 433],
  MergedColumnParallelLinear: ['layers/linear.py', 647],
  ModelConfig: ['configs/model_config.py', 699],
  ForwardBatch: ['model_executor/forward_batch_info.py', 455],
  HybridLinearAttnBackend: ['layers/attention/hybrid_linear_attn_backend.py', 1496],
  KimiLinearCacheParams: ['configs/mamba_utils.py', 371],
  KVCacheConfigurator: ['mem_cache/kv_cache_configurator.py', 411],
  HybridReqToTokenPool: [pools, 1573],
  MLATokenToKVPool: [pools, 5076],
  MambaPool: [pools, 613],
  UnifiedRadixCache: ['mem_cache/unified_radix_cache.py', 225],
  TopK: ['layers/moe/topk.py', 707],
  KDAAttnBackend: [kda, 474],
  KDAKernelDispatcher: [kda, 101],
  TritonKDAKernel: ['layers/attention/linear/kernels/kda_triton.py', 27],
  Fp8Config: ['layers/quantization/fp8.py', 251],
  Fp8MoEMethod: ['layers/quantization/fp8.py', 1632],
  Mxfp4FlashinferCutlassMoEMethod: ['layers/quantization/mxfp4_flashinfer_cutlass_moe.py', 33],
  'reasoning_parser.Ling3Detector': ['parser/reasoning_parser.py', 1133],
  'ling3_detector.Ling3Detector': ['function_call/ling3_detector.py', 6],
  BailingMoeForCausalLMNextN: ['models/bailing_moe_nextn.py', 195],
  Engine: ['entrypoints/engine.py', 259],
  Scheduler: ['managers/scheduler.py', 518],
  TokenizerManager: ['managers/tokenizer_manager.py', 649],
};

export const classGroups = {
  'ling-architecture': [
    ['entry', 'BailingHybridConfig', 'BailingMoeV3ForCausalLM'],
    ['backbone', 'BailingMoELinearModel', 'BailingMoELinearDecoderLayer'],
    ['attention', 'BailingKDA', 'DsV3MLA'],
    ['ffn', 'BailingMLP', 'BailingMoE'],
  ],
  'ling-pack': [
    ['loader', 'BailingMoeV3ForCausalLM'],
    ['reuse', 'DefaultModelLoader', 'MergedColumnParallelLinear'],
  ],
  'ling-execution': [['wire', 'ModelConfig', 'ForwardBatch', 'HybridLinearAttnBackend']],
  'ling-kv': [
    ['plan', 'KimiLinearCacheParams', 'KVCacheConfigurator'],
    ['pools', 'HybridReqToTokenPool', 'MLATokenToKVPool', 'MambaPool'],
    ['prefix', 'UnifiedRadixCache'],
  ],
  'ling-moe': [
    ['routing', 'BailingMoEGate', 'BailingMoE'],
    ['selection', 'TopK'],
  ],
  'ling-kernels': [
    ['dispatch', 'KDAAttnBackend', 'KDAKernelDispatcher'],
    ['kernel', 'TritonKDAKernel'],
  ],
  'ling-precision': [
    ['fp8', 'Fp8Config', 'Fp8MoEMethod'],
    ['mixed', 'Mxfp4FlashinferCutlassMoEMethod'],
  ],
  'ling-serving': [
    ['reason', 'reasoning_parser.Ling3Detector'],
    ['tool', 'ling3_detector.Ling3Detector'],
    ['draft', 'BailingMoeForCausalLMNextN'],
  ],
  'ling-debug': [
    ['weights', 'BailingMoeV3ForCausalLM', 'HybridLinearAttnBackend'],
    ['readiness', 'Engine', 'Scheduler', 'TokenizerManager'],
  ],
};

// The same symbol can teach a different method in another lesson.
export function readingKey(id, symbol, excerpts) {
  const specific = symbol + ':' + id;
  return Object.hasOwn(excerpts, specific) ? specific : symbol;
}

export const mapCopy = {
  zh: {
    title: '如果 SGLang 还不支持百灵，工程师要做什么？',
    intro:
      '以 Ling3 Flash 文本模型为例。按任务查看要实现或复用的关键类。点类名对照阅读源码和分段讲解，点任务标题进入详细小节。',
    entry: '让模型跑起来',
    request: '让请求能续算',
    compute: '让多卡算对',
    ship: '交付与验证',
    implement: '模型实现',
    connect: '接入与复用',
    optional: '按需支持',
    test: '验收',
    source: '源码',
    check: '怎么验收',
    enter: '进入小节',
    definitions: '切换源码',
    related: '相关调用与验收',
    focusLabel: '带着问题读',
    noteHint: '点讲解，高亮对应源码',
    focus: {
      BailingHybridConfig: '先看 short_conv_kernel_size 如何决定 use_kda，再找每六层中哪一层使用 MLA。',
      BailingMoeV3ForCausalLM:
        '构造函数创建主干。沿 forward 看最后一个 PP rank 如何把 hidden_states 和 lm_head 交给 logits_processor。',
      'BailingMoeV3ForCausalLM:ling-pack':
        '跟着 q_proj 找到融合参数名和 shard_id。最终调用哪个对象的 weight_loader？',
      'BailingMoeV3ForCausalLM:ling-debug':
        'F 和 B 的初始编号都是 3。检查 beta 参与融合时，哪一行把 F/G 的编号后移了一位。',
      BailingMoELinearModel: '先生成每层的 attention_type。为什么写入这个字段之前要先 deepcopy？',
      BailingMoELinearDecoderLayer:
        '分别找出选择 Attention 和 FFN 的条件。Layer 5 为什么会同时有 DsV3MLA 和 BailingMoE？',
      BailingKDA: '百灵把配置转给 KimiDeltaAttention。关注直接投影开关、safe gate 和 Attention TP 分片组。',
      DsV3MLA: '找到 sigmoid 门控。观察它为什么要为每个 head 保留一个系数，再沿 V 维度广播。',
      BailingMLP: '沿未填充的分支读一次。gate 在 SiLU 之后截断，与 up 相乘后送入 down_proj。',
      BailingMoE: '路由专家如何选择？为什么共享专家分支里又创建了一个 BailingMLP？',
      'BailingMoE:ling-moe':
        '比较两条路径的输出。DeepEP combine 之后为什么可以直接合并 shared 分支，不再做 AllReduce？',
      BailingMoEGate: '这里产出的是路由分数。比较小批量 CUDA 分支和普通线性层的返回值。',
      DefaultModelLoader: '找到交接点。默认加载器产生权重迭代器，模型自己的 load_weights 解释每条权重。',
      MergedColumnParallelLinear:
        '检查普通 TP 权重的两个偏移。shard_offset 指向本卡融合参数，start_idx 指向输入权重。',
      ModelConfig: '找出百灵的 MLA 分支。use_mla_nope 会怎样改变位置 Key 的宽度？',
      ForwardBatch: '区分请求的行号 req_pool_indices 和新 token 的写入位置 out_cache_loc。',
      HybridLinearAttnBackend:
        '沿同一个 Decode 请求，分别用 Layer 5 和 6 检查 full_attn_layers，比较最终调用的后端。',
      'HybridLinearAttnBackend:ling-debug':
        '层号正确但续算出错时，再检查 metadata 初始化和逻辑模式。草稿模型的特殊分支会跳过什么？',
      KimiLinearCacheParams: '这里声明状态规格与 KDA 标志。真正的张量由 MambaPool 分配。',
      KVCacheConfigurator: '先看容量怎样传给 _init_pools，再看 PP 如何过滤本 rank 持有的层。',
      HybridReqToTokenPool: 'mamba_map 按层编号，get_mamba_indices 按请求行查 state slot。不要混用两种索引。',
      MLATokenToKVPool: '先找 kv_buffer 的三个维度，再看指定层的 loc 如何接收内容向量与位置 Key。',
      MambaPool:
        '比较 conv_state 和 temporal_state 的分配。前两维是层和槽位，后面的维度由各自的状态规格决定。',
      UnifiedRadixCache: '树匹配之后，各缓存组件还要检查结果。为什么仅凭 token 相同不能保证 KDA 可以续算？',
      TopK: '检查 CUDA 路径何时把分数交给后续算子，何时直接调用 select_experts。',
      KDAAttnBackend: 'Decode 先更新卷积窗口。比较 packed_decode 和 extend 接收的状态索引与序列边界。',
      KDAKernelDispatcher:
        '先检查 packed decode 的支持条件，再看短序列和 safe gate 何时让 Prefill 回到 Triton。',
      TritonKDAKernel: '比较递推 Decode 和分块 Prefill。两者怎样找到同一个请求的初始状态？',
      Fp8Config: '顶层配置为 FP8 时，还要检查专家格式、MoE 后端和设备，才能判断是否选择 MXFP4。',
      Fp8MoEMethod: '在混合发布包的 FP4 专家分支里，找出每个 scale 对应的通道数。',
      Mxfp4FlashinferCutlassMoEMethod: '看 W13 的 up / gate 顺序、128 对齐检查和 E8M0 scale 的类型。',
      'reasoning_parser.Ling3Detector':
        '推理解析器如何处理只有思考文本、没有正常正文的情况？注意工具调用的例外。',
      'ling3_detector.Ling3Detector':
        '这是工具调用解析器。检查函数名后紧接参数或结束标签时，正则如何识别边界。',
      BailingMoeForCausalLMNextN: 'NEXTN 怎样借用主模型的权重加载逻辑？追踪 is_nextn=True。',
      Engine: '检查父进程何时开始等 scheduler 的初始化结果。哪个调用在所有 rank 回报之前无法返回？',
      Scheduler: '权重就绪后还有哪些步骤？对照池、后端和图的初始化，再看 get_init_info 返回什么。',
      TokenizerManager: '先看 is_healthy，再看 is_ready。预热已成功，但服务正在暂停时探针会怎样回答？',
    },
    roles: {
      entry: '配置与入口',
      backbone: '主干与层',
      attention: '注意力',
      ffn: '前馈网络',
      loader: '实现加载方法',
      reuse: '复用加载组件',
      wire: '接入引擎',
      plan: '接入状态规格',
      pools: '复用池',
      prefix: '复用前缀树',
      routing: '实现路由',
      selection: '复用专家选择',
      dispatch: '接入派发',
      kernel: '复用算子',
      fp8: 'FP8 路径',
      mixed: 'MXFP4 专家',
      reason: '推理解析',
      tool: '工具调用',
      draft: '可选 NEXTN',
      weights: '权重与状态',
      readiness: '启动与就绪',
    },
    rows: {
      'ling-architecture': [
        '读取配置，构造原生模型',
        '注册 bailing_hybrid 配置，导出 EntryClass。把 KDA、MLA 和两种 FFN 组装成 42 层。',
      ],
      'ling-pack': [
        '把权重装到正确的 rank',
        '实现 load_weights。按名字找到投影、门控和卷积的融合位置，把 TP 分片写入本卡。',
      ],
      'ling-execution': [
        '识别混合注意力，按层分流',
        '把 Ling3 接入 hybrid_arch。让 ForwardBatch 为 MLA 提供 loc，为 KDA 找到 state slot。',
      ],
      'ling-kv': [
        '管理两种历史与前缀复用',
        '提供分层清单与状态规格，复用现有池。检验 ABCD 命中后，E 如何接续。',
      ],
      'ling-moe': [
        '接好专家路由与跨卡求和',
        '实现 BailingMoE 的 routed / shared 分支。区分局部输出与 EP 已合并的结果。',
      ],
      'ling-kernels': [
        '为 H20 选择可用的 kernel',
        '核对 safe gate、状态布局和 GPU 能力，分别验证 Prefill 与 Decode 的派发。',
      ],
      'ling-precision': [
        '支持其他量化发布包',
        '先跑通原始 BF16。切换量化权重时，检查 scale、融合布局和专家算子。',
      ],
      'ling-serving': [
        '让对话接口正确收发',
        '两个 Ling3Detector 分别解析推理内容和工具调用。检查流式输出与预热，按需支持 NEXTN。',
      ],
      'ling-debug': [
        '沿故障回查适配接口',
        '从分片错位、历史丢失、重复求和和启动阻塞等九种现象，定位最早出错的环节。',
      ],
    },
  },
  en: {
    title: 'What would it take to add Ling3 Flash to SGLang?',
    intro:
      'See which classes to implement or reuse for Ling3 Flash. Select a class for annotated source excerpts or a task title for the lesson.',
    entry: 'Bring up the model',
    request: 'Continue a request',
    compute: 'Compute across GPUs',
    ship: 'Serve and verify',
    implement: 'Implement',
    connect: 'Integrate',
    optional: 'Optional',
    test: 'Validate',
    source: 'Source',
    check: 'Acceptance check',
    enter: 'Open lesson',
    definitions: 'Choose source',
    related: 'Related calls and checks',
    focusLabel: 'Reading guide',
    noteHint: 'Select a note to highlight its code',
    focus: {
      BailingHybridConfig:
        'Trace use_kda back to short_conv_kernel_size. Which layer in each group of six uses MLA?',
      BailingMoeV3ForCausalLM:
        'The constructor builds the backbone. Follow hidden_states and lm_head into the last PP rank’s logits processor.',
      'BailingMoeV3ForCausalLM:ling-pack':
        'Follow q_proj to its fused parameter and shard ID. Which object owns the weight loader?',
      'BailingMoeV3ForCausalLM:ling-debug':
        'F and B initially share index 3. Find the adjustment that moves F/G when beta is fused.',
      BailingMoELinearModel:
        'Follow the attention schedule. Why copy the configuration before assigning each layer’s attention type?',
      BailingMoELinearDecoderLayer:
        'Find the independent choices for attention and FFN. Why does layer 5 use both DsV3MLA and BailingMoE?',
      BailingKDA:
        'Follow the direct projection flag, safe gate and attention TP group into KimiDeltaAttention.',
      DsV3MLA: 'Trace the sigmoid gate and its per-head coefficient broadcast across the value dimension.',
      BailingMLP:
        'Follow the unpadded path. With a limit, the gate is clipped after SiLU and multiplied by up before down_proj.',
      BailingMoE: 'How are routed experts selected? Why does the shared branch build a BailingMLP?',
      'BailingMoE:ling-moe':
        'Compare the outputs. Why can DeepEP combine and a complete shared branch finish without another AllReduce?',
      BailingMoEGate:
        'The gate computes router scores. Compare the small CUDA batch path with the linear fallback.',
      DefaultModelLoader: 'Locate the handoff from the loader’s iterator to the model’s own load_weights.',
      MergedColumnParallelLinear:
        'For an ordinary TP shard, distinguish the destination shard_offset from the source start_idx.',
      ModelConfig: 'Find the Bailing MLA branch. How does use_mla_nope affect the positional key width?',
      ForwardBatch:
        'Distinguish request row IDs in req_pool_indices from token write positions in out_cache_loc.',
      HybridLinearAttnBackend:
        'Use layers 5 and 6 on the same decode request. Which backend receives each layer?',
      'HybridLinearAttnBackend:ling-debug':
        'If layer IDs match but continuation fails, check metadata and logical mode. What does the draft branch skip?',
      KimiLinearCacheParams:
        'This class carries the state layout and KDA flag. MambaPool allocates the tensors.',
      KVCacheConfigurator: 'Trace sizes into _init_pools and identify the layer range owned by this PP rank.',
      HybridReqToTokenPool: 'mamba_map indexes layers. get_mamba_indices locates state slots by request row.',
      MLATokenToKVPool:
        'Identify the three axes of kv_buffer and follow both cached vectors to a layer’s write locations.',
      MambaPool:
        'Compare convolution and temporal allocations. Both begin with layers and slots, followed by distinct state shapes.',
      UnifiedRadixCache:
        'After tree matching, cache components finalize the result. Why can matching tokens alone be insufficient for KDA?',
      TopK: 'See when the CUDA path passes raw scores onward and when it calls select_experts.',
      KDAAttnBackend:
        'Decode first updates the convolution window. Compare state indices and sequence boundaries for packed_decode and extend.',
      KDAKernelDispatcher:
        'Check packed decode support and the short-sequence and safe-gate conditions for Triton prefill fallback.',
      TritonKDAKernel:
        'Compare recurrent decode with chunked prefill. How do both find the initial state for one request?',
      Fp8Config:
        'Check expert format, MoE backend and GPU before inferring the expert method from FP8 configuration.',
      Fp8MoEMethod: 'In the mixed checkpoint’s FP4 expert branch, identify the number of channels per scale.',
      Mxfp4FlashinferCutlassMoEMethod: 'Check W13 ordering, 128 alignment and E8M0 scale storage.',
      'reasoning_parser.Ling3Detector':
        'How does the reasoning parser handle a response with reasoning but no final text? Check the tool-call exception.',
      'ling3_detector.Ling3Detector':
        'This is the tool-call detector. Inspect the boundary after a function name followed by an argument or closing tag.',
      BailingMoeForCausalLMNextN:
        'Follow is_nextn=True to see how the draft model reuses the main weight loader.',
      Engine: 'Locate the parent’s wait for scheduler initialization. Which call needs every rank to report?',
      Scheduler:
        'What remains after loading weights? Compare pool, backend and graph setup with the readiness message.',
      TokenizerManager:
        'Compare is_healthy and is_ready. What happens when warmup has succeeded but serving is paused?',
    },
    roles: {
      entry: 'Config and root',
      backbone: 'Backbone and layer',
      attention: 'Attention',
      ffn: 'Feed-forward',
      loader: 'Implement loading',
      reuse: 'Reuse loader and layer',
      wire: 'Integrate',
      plan: 'State layout',
      pools: 'Reuse pools',
      prefix: 'Reuse prefix tree',
      routing: 'Implement routing',
      selection: 'Reuse selection',
      dispatch: 'Dispatch',
      kernel: 'Reuse kernel',
      fp8: 'FP8 path',
      mixed: 'MXFP4 experts',
      reason: 'Reasoning',
      tool: 'Tool calls',
      draft: 'Optional NEXTN',
      weights: 'Weights and state',
      readiness: 'Readiness',
    },
    rows: {
      'ling-architecture': [
        'Resolve config and build the native model',
        'Register bailing_hybrid and export EntryClass. Assemble 42 layers with KDA, MLA, dense FFNs and MoE.',
      ],
      'ling-pack': [
        'Place weights on the correct rank',
        'Implement load_weights. Map Q/K/V, gates and convolution weights to fused parameters and TP shards.',
      ],
      'ling-execution': [
        'Route hybrid attention by layer',
        'Connect hybrid_arch and ForwardBatch to MLA locations and KDA state slots.',
      ],
      'ling-kv': [
        'Manage both histories and prefix reuse',
        'Describe layer and state shapes. Reuse pools and trace E after a hit on ABCD.',
      ],
      'ling-moe': [
        'Route experts and reduce outputs',
        'Implement routed and shared branches. Distinguish partial sums from complete EP outputs.',
      ],
      'ling-kernels': [
        'Choose kernels for H20',
        'Check safe gates, state layout and GPU capabilities for Prefill and Decode dispatch.',
      ],
      'ling-precision': [
        'Handle quantized releases',
        'Start with BF16. Check scales, fusion and expert kernels for other checkpoints.',
      ],
      'ling-serving': [
        'Connect chat interfaces',
        'The two Ling3Detector classes parse reasoning and tool calls separately. Check streaming and warmup.',
      ],
      'ling-debug': [
        'Trace failures to integration points',
        'Diagnose nine failures including misplaced shards, lost state, duplicate reductions and startup stalls.',
      ],
    },
  },
};
