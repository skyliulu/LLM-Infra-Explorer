export const i18n = {
  zh: {
    exercise: {
      decoder: 'Layer {id} 的两处分支各由哪个配置决定？',
      attention: 'Layer {id} 能从另一类缓存中恢复历史吗？',
      ffn: 'Layer {id} 应该在哪里看到专家路由？',
      dense: '这一层在前两层之内，走 BailingMLP。断点放到 gate_up_proj，当前层不会进入专家路由。',
      moe: '这一层越过了前两层的 Dense 分界，走 BailingMoE。先在 BailingMoEGate 看分数，再追踪 TopK 的专家选择。',
      kda: '{attention} 需要短卷积历史和递推状态。{mapping} 选中该层，另按请求查 state slot。仅有 MLA 的逐 token 记录不能恢复这个矩阵。',
      mla: '{attention} 按 token 读压缩 KV 和位置 Key。{mapping} 选中该层，再按 slot 读历史。KDA 的状态矩阵无法代替这组记录。',
      branches:
        '每组 6 层，组尾走 MLA，其他走 KDA。本层实例化 {attention}。first_k_dense_replace 独立控制前馈网络，前两层用 Dense，因此本层构造 {ffn}。',
    },
    kdaExample:
      'BailingKDA 继承 KimiDeltaAttention，复用父类的 forward。本例 32 个头按 Attention TP4 切分，每卡 8 个。子类把 V 的宽度、直接投影开关和遗忘门下界传给父类，父类据此构造 F/G 投影。',
    run: '运行过程',
    implement: '适配实现',
    debug: 'Debug 练习',
    open: '进入模型构造',
    resume: '返回阶段 08',
    continue: '继续到 09 · 分配池',

    code: '源码与讲解',
    trace: '查看断点源码',
    target: '本阶段的结果',
    predict: '先预测，再验证',
    hint: '点击文件，查看原始代码和分段讲解。',
    entry: '08 · 构造模型并加载权重',

    group: '每行 6 层。选择层号，看构造分支如何变化。',
    next: '下一步',
    prev: '上一步',

    nextLesson: '第 02 节 · 跟踪 Q 权重与 TP 分片',

    family: '百灵的其他模型文件也要改吗？',
    projection: '对照 Kimi 和百灵的 F/G 投影',
    flags: '发布配置',
    layers: '选择 Decoder 层',

    local: '下一阶段建池时的层索引',

    why: '为什么默认写 20，实际却建出 42 层？',
    whyAnswer:
      '构造参数的默认值只在缺少该字段时生效。from_dict 把文件里的 num_hidden_layers 传给构造函数，本例传入 42。日志为了比较默认值还可能临时创建 20 层的对象。',
    same: '为什么不直接复用 layers_block_type？',
    sameAnswer:
      '当前主干用 is_linear_layer 选类，配置对象负责让缓存和后端提前查层号。普通主干可以共享同一个判定函数，但改动前要覆盖 NEXTN、其他分组配置和权重映射。先在 Layer 4、5、6 对照两份结果。',
    use: '本阶段沿用已有引擎。先读调用点，再检查传入的值。',
    change: '下面列出百灵要提供的实现，以及调用它的框架代码。',

    switch: '选择阅读视图',
    kbd: '点击讲解，高亮对应源码',
    buildHint: '从模型注册到参数装载。08.4 至 08.6 展开同一个 Decoder 层。',

    debugCall: '观察断点',
    stageTitles: [
      '查找模型入口',
      '构造模型根类',
      '创建主干',
      '逐层实例化',
      '构造注意力',
      '构造前馈网络',
      '加载权重',
    ],
    steps: {
      registry:
        '配置类已经解释完字段。现在用 architectures 里的类名查找模型。SGLang 扫描模型模块的 EntryClass，把导出的类按名字登记。',
      root: 'BailingMoeV3ForCausalLM 继承 nn.Module。构造函数装入主干和输出头。请求到来后，forward 才会调用它们计算词表分数。',
      backbone:
        'BailingMoELinearModel 先为 42 层生成类型清单。layer_fn 复制配置、写入本层的 attention_type，再交给 DecoderLayer。make_pp_layers 负责按流水线分段创建。',
      decoder: '每一行代表一组。先看 Layer 4、5、6，再比较 Layer 1、2。注意力和前馈网络有各自的选择条件。',
      load: '模型参数已经有了名字和目标形状。加载器逐一读取权重，交给模型的 load_weights 映射名称、选择融合分区，再调用参数的 weight_loader 写入本卡。',
    },
    results: {
      cli: 'ServerArgs 持有模型目录和 TP 大小',
      register: '两张表都能取回 BailingHybridConfig',
      read: 'config_dict 中保留发布字段',
      lookup: 'config_class 指向本地配置类',
      init: '配置实例提供 35 层 KDA 和 7 层 MLA 的编号',
      return: 'ModelConfig 获得可独立修改的配置副本',
      spawn: '同一 TP 组的四个 worker 识别到相同架构',
      weights: '每个 rank 都有本卡负责的参数',
      pools: 'MLA 可按 token 存历史，KDA 可按状态槽接续',
      reports: '父进程收齐 4 份初始化回报',
      listen: 'HTTP 已监听，等待预热',
      warm: '服务接收新请求，就绪探针返回 200',
      missing: '本地查找失败，未执行配置构造',
      late: '只收到 3 份回报，HTTP 尚未监听',
    },
  },
  en: {
    exercise: {
      decoder: 'Which settings choose both branches in layer {id}?',
      attention: 'Can layer {id} resume from the other cache type?',
      ffn: 'Where should you see expert routing in layer {id}?',
      dense:
        'This is one of the first two layers. Inspect gate_up_proj in BailingMLP. This layer does not route tokens to experts.',
      moe: 'This layer is beyond the two dense layers. Check scores in BailingMoEGate and follow TopK in BailingMoE.',
      kda: '{attention} needs convolution history and a recurrent state. {mapping} selects the layer and the request selects the state slot. MLA records cannot replace the matrix.',
      mla: '{attention} needs compressed KV and positional keys per token. {mapping} selects the layer and slots address the records. A KDA matrix cannot replace them.',
      branches:
        'The sixth layer in each group uses MLA and the rest use KDA. This layer builds {attention}. The independent first_k_dense_replace rule makes only the first two dense, giving this layer {ffn}.',
    },
    kdaExample:
      'BailingKDA inherits forward from KimiDeltaAttention. Attention TP4 divides 32 heads into eight per rank. The subclass passes value width, the direct projection flag and a gate lower bound to the parent that builds F/G.',
    run: 'Runtime',
    implement: 'Integration',
    debug: 'Debug lab',
    open: 'Explore model construction',
    resume: 'Back to stage 08',
    continue: 'Continue to 09 · Pools',

    code: 'Annotated source',
    trace: 'Inspect breakpoint source',
    target: 'Stage result',
    predict: 'Predict, then check',
    hint: 'Select a file to read the original code with notes.',
    entry: '08 · Construct the model and load weights',

    group: 'Six layers per row. Pick one to inspect the construction branches.',
    next: 'Next',
    prev: 'Previous',

    nextLesson: 'Lesson 02 · Follow Q weights through TP',

    family: 'Do all Bailing model files need changes?',
    projection: 'Compare Kimi and Bailing F/G projections',
    flags: 'Checkpoint flags',
    layers: 'Select decoder layer',

    local: 'Layer index for the next pool stage',

    why: 'Why does a default of 20 produce 42 layers?',
    whyAnswer:
      'Defaults apply only to missing fields. from_dict supplies 42 from the checkpoint. Logging can also construct a temporary default instance with 20 layers for comparison.',
    same: 'Why not use layers_block_type directly?',
    sameAnswer:
      'The backbone calls is_linear_layer while pools and backends query the config. They could share a predicate for ordinary layers. First check NEXTN, other grouping settings and weight mapping. Compare layers 4, 5 and 6.',
    use: 'The existing engine handles this stage. Inspect the call and its inputs.',
    change: 'Follow the Bailing implementation and the framework calls that consume it.',

    switch: 'Reading view',
    kbd: 'Select a note to highlight the code',
    buildHint: 'From model lookup to weight loading. Steps 08.4–08.6 inspect the same decoder layer.',

    debugCall: 'Breakpoint watch',
    stageTitles: [
      'Find the entry',
      'Create the root',
      'Build the backbone',
      'Create each layer',
      'Build attention',
      'Build the FFN',
      'Load weights',
    ],
    steps: {
      registry:
        'The config class has interpreted the fields. SGLang now resolves the name in architectures against classes indexed from each module’s EntryClass.',
      root: 'BailingMoeV3ForCausalLM inherits nn.Module and constructs the backbone and output head. Later, forward calls them to produce vocabulary scores for requests.',
      backbone:
        'BailingMoELinearModel plans all 42 layers. layer_fn copies the config, sets attention_type and constructs a decoder layer. make_pp_layers assigns them to pipeline stages.',
      decoder:
        'Each row is one group. Compare layers 4, 5 and 6, then layers 1 and 2. Attention and feed-forward types follow separate rules.',
      load: 'Parameters now have names and shapes. The loader streams tensors to load_weights. The model resolves names and fused partitions before the parameter’s weight_loader writes the local slice.',
    },
    results: {
      cli: 'ServerArgs holds the path and TP size',
      register: 'Both registries resolve BailingHybridConfig',
      read: 'config_dict contains checkpoint fields',
      lookup: 'config_class selects the local config class',
      init: 'The config lists 35 KDA and 7 MLA layers',
      return: 'ModelConfig gets an independent copy',
      spawn: 'All four workers recognize the architecture',
      weights: 'Each rank holds its local parameters',
      pools: 'MLA stores token history and KDA can resume from state slots',
      reports: 'The parent has four scheduler replies',
      listen: 'HTTP is listening, warmup pending',
      warm: 'The service accepts traffic and readiness returns 200',
      missing: 'Local lookup fails before construction',
      late: 'Only three replies so far, HTTP not listening',
    },
  },
};
