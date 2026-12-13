// Each stop starts at an original source line. Zero includes the class declaration
// and its decorators. Gaps in the pinned excerpt stay visible, even inside a stop.
export const notes = {
  BailingHybridConfig: [
    [
      0,
      '给配置一个可查找的名字',
      '继承 PretrainedConfig，沿用它从字典构造对象的能力。注册时用 bailing_hybrid 作键。这样读到 config.json 的 model_type 后，AutoConfig 就知道该找哪一个类。',
      'Name the config',
      'Inherit dictionary construction from PretrainedConfig. Registration uses bailing_hybrid as the key so AutoConfig can resolve the model_type in config.json.',
    ],
    [
      106,
      '记住模型有多少层、如何分组',
      '本例传入 42 层，每组 6 层。保留这两个字段，后面只凭配置就能列出各类层号，内存池不必遍历已经实例化的模型。',
      'Keep the layer count and group size',
      'This checkpoint has 42 layers in groups of six. Pool setup can derive layer IDs from these fields without walking an instantiated model.',
    ],
    [
      152,
      '区分百灵的不同版本',
      '有短卷积配置就打开 use_kda，选用 KDA 这条实现。它表示模型用到了 KDA，具体哪几层走 KDA 还要继续看下面的分组。safe gate 关闭时不传衰减下界。',
      'Recognize the KDA variant',
      'A short convolution enables use_kda for this model family. The layer schedule still decides which layers use it. The gate lower bound is disabled without safe gate.',
    ],
    [
      168,
      '为什么 Layer 5 是 MLA？',
      '先跳过 NEXTN 的特例。主干层号从 0 开始，先加 1 再检查组尾。第 6 层的编号是 5，它走 full attention，在这个模型里就是 MLA。前面 0 到 4 层走 KDA。',
      'Why is layer 5 MLA?',
      'Set aside the NEXTN exception. Adding one to the zero-based index marks every sixth layer as full attention, implemented here by MLA. Layers 0 through 4 use KDA.',
    ],
  ],
  BailingMoeV3ForCausalLM: [
    [
      0,
      '模型入口接收什么？',
      '引擎传入已经解析好的 config、可选的量化设置和参数名前缀。这个类负责把主干和输出头组装成可执行的语言模型。',
      'What enters the model?',
      'The engine supplies the parsed config, optional quantization settings and weight prefix. This module assembles the backbone and output head.',
    ],
    [
      1376,
      '先装主干',
      'BailingMoELinearModel 负责词嵌入和解码层。加上的 model 前缀让加载器能按层级找到主干参数。此时只在构造模块，还没有请求进入。',
      'Build the backbone',
      'BailingMoELinearModel owns embeddings and decoder layers. The model prefix identifies its parameters for loading. No request runs during construction.',
    ],
    [
      1382,
      '只给最后一段装输出头',
      '流水线并行（PP）把模型按层分段。最后一段才需要把隐藏向量转成词表分数。若输入输出共享权重就复用 embedding，否则构造 ParallelLMHead。',
      'Attach the head to the last stage',
      'Pipeline parallelism splits layers into stages. Only the last needs vocabulary scores. It reuses embeddings for tied weights or constructs ParallelLMHead.',
    ],
    [
      1731,
      '请求来了，执行主干',
      'input_ids 指定词，positions 指定位置，ForwardBatch 带着这批请求的运行信息。主干据此算出 hidden_states，暂时还没有选出下一个 token。',
      'Run the backbone',
      'Token IDs, positions and batch metadata feed the backbone. Its hidden states still need to be scored before sampling.',
    ],
    [
      1746,
      '交给输出处理器',
      '最后一个 PP rank 把隐藏向量、词表权重和批次信息交给 logits_processor。它产生词表分数，之后才能采样。TP4 且 PP1 时，四个 TP rank 都属于这个末段。',
      'Produce vocabulary scores',
      'The final PP stage passes hidden states, the head and batch metadata to logits_processor. Sampling comes later. With TP4 and PP1 all four ranks belong to this stage.',
    ],
  ],
  'BailingMoeV3ForCausalLM:ling-pack': [
    [
      0,
      '接住文件里逐个读出的张量',
      '加载器把权重名和张量成对交给 load_weights。磁盘上分开的投影，在模型里可能合成一个大参数，所以不能直接按原名复制。',
      'Receive named tensors',
      'load_weights consumes name and tensor pairs. Projections stored separately on disk may share a fused parameter in memory.',
    ],
    [
      1794,
      '把 Q 映射到第一个分区',
      '每行依次给出目标参数、原权重名和分区编号。q_proj 放进 fused_qkvbfg_proj 的第 0 段。这里的 0 表示 Q 在融合参数里的位置，与 GPU 编号无关。',
      'Map Q to the first partition',
      'Each tuple names a destination, a source and a partition. q_proj goes in partition 0 of fused_qkvbfg_proj. This index identifies Q, not a GPU.',
    ],
    [
      1872,
      '找到参数，再让它决定本卡读哪一段',
      '替换名字后在 params_dict 查找目标。匹配成功，调用该参数绑定的 weight_loader。继续看 MergedColumnParallelLinear，就能看到 TP rank 怎样决定切片起点。',
      'Let the parameter load its slice',
      'After renaming, look up the destination and call its weight_loader. MergedColumnParallelLinear shows how a TP rank determines its source offset.',
    ],
  ],
  'BailingMoeV3ForCausalLM:ling-debug': [
    [
      0,
      '两个 3 会不会互相覆盖？',
      '先看映射表。B 和 F 的初始位置都是 3，因为有的布局把 beta 放在融合矩阵外面。这张表还要经过下面的条件修正。',
      'Why two entries for 3?',
      'B and F share a provisional index because some layouts store beta separately. The branches below resolve the final positions.',
    ],
    [
      1872,
      '先确认当前层的真实布局',
      '只匹配正在加载的投影。直接投影要求 no_kda_lora 打开，若 beta 没有参与融合，就跳过融合参数里的 B。',
      'Check the active layout',
      'Match the incoming projection. Direct projection requires no_kda_lora. Skip the fused B entry if beta is separate.',
    ],
    [
      1901,
      '给 beta 腾出一段',
      'beta 融合时占用第 3 段，F 和 G 各向后移一位，变为 4 和 5。断点放在 weight_loader 前检查实际编号。漏掉调整可能把 F 写进 B 的位置。',
      'Make room for beta',
      'With beta at 3, F and G shift to 4 and 5. Inspect shard_id before weight_loader. Missing this shift can send F into the B partition.',
    ],
  ],
  BailingMoELinearModel: [
    [
      0,
      '先列出整份分层计划',
      '按全局层号调用 is_linear_layer，得到每层的 attention_type。0 代表线性层，1 代表 softmax 层。后面的工厂函数按层号读取这份清单。',
      'Plan attention types',
      'is_linear_layer assigns 0 for linear attention and 1 for softmax attention. The factory looks up this list by global layer ID.',
    ],
    [
      1230,
      '每一层拿自己的配置副本',
      '先 deepcopy 再写 attention_type，避免构造第 5 层时把第 0 层保存的配置也改掉。选择具体注意力类的工作交给 DecoderLayer。',
      'Isolate per-layer settings',
      'A deep copy keeps building layer 5 from changing the config retained by layer 0. DecoderLayer selects the concrete attention class.',
    ],
    [
      1246,
      '按 PP 分配构造任务',
      '把建一层的方法传给 make_pp_layers。返回值带着本段起止层号，便于后续按本 rank 负责的范围加载和分配缓存。',
      'Construct a pipeline stage',
      'make_pp_layers receives the layer factory. Its returned boundaries identify the layers owned by this stage for loading and cache allocation.',
    ],
  ],
  BailingMoELinearDecoderLayer: [
    [
      0,
      '先选这一层用什么注意力',
      '读取这一层专属的 attention_type。若是 0，就创建 BailingKDA，并传入全局层号，运行时才能找到这层对应的递推状态。',
      'Choose attention for this layer',
      'Type 0 constructs BailingKDA. Its global layer ID identifies the recurrent state to use at runtime.',
    ],
    [
      1025,
      '遇到组尾，换成 MLA',
      '类型 1 选择 softmax 分支。本例 use_mla 为真，创建 DsV3MLA。第 5 层因此读取 MLA 的历史缓存，不会去查 KDA 的状态槽。',
      'Use MLA at the group boundary',
      'Type 1 selects softmax. With use_mla enabled, layer 5 constructs DsV3MLA and reads MLA history instead of a KDA state slot.',
    ],
    [
      1079,
      '再单独选择前馈网络',
      'first_k_dense_replace 决定主干前几层用 Dense。本例第 0、1 层用 BailingMLP，第 2 层起用 MoE。因此第 2 层可以同时是 KDA 层和 MoE 层。',
      'Choose the feed-forward block separately',
      'The first two backbone layers use dense MLPs. From layer 2 onward the model uses MoE. Layer 2 therefore combines KDA with MoE.',
    ],
  ],
  BailingKDA: [
    [
      0,
      '百灵复用了谁？',
      '括号里的 KimiDeltaAttention 是父类。百灵已经选好了当前层，现在把头数、每头宽度和短卷积窗口翻译成父类认识的 KimiLinearConfig。两个空列表不会取消已经选好的 KDA 层。',
      'Which implementation is reused?',
      'BailingKDA inherits KimiDeltaAttention. It translates head sizes and convolution width into KimiLinearConfig. The empty lists do not undo the layer choice already made.',
    ],
    [
      874,
      '把百灵的 F/G 投影方式交给父类',
      'super() 调用父类构造函数。本例 no_kda_lora 为真，F 和 G 从隐藏向量直接投影，跳过低秩中间层。F 控制旧状态衰减，G 调节输出。这里传开关，真正的投影由父类创建。',
      'Pass the F/G choice to the parent',
      'super() invokes the parent constructor. With no_kda_lora enabled, F and G project directly from hidden states. F controls decay and G gates output. The parent builds those projections.',
    ],
    [
      882,
      '限制衰减，保留并行设置',
      'safe_gate 和 lower_bound 一起约束遗忘门的衰减范围，避免旧信息一次衰减过多。reduce_results 则告诉父类是否在这里合并并行分片的输出。',
      'Bound decay and pass reduction policy',
      'safe_gate and lower_bound limit how sharply memory can decay. reduce_results controls whether partial outputs are reduced here.',
    ],
    [
      885,
      '每张卡负责哪些头？',
      'shard_on_attn_tp 让父类按注意力并行组切头。另传 v_head_dim，让状态里 V 这一维使用百灵的实际宽度。分给本卡的头数和宽度还要与 MambaPool 对得上。',
      'Which heads belong to this rank?',
      'Shard heads over the attention TP group. Pass the explicit value width so local head count and value dimension agree with MambaPool.',
    ],
  ],
  DsV3MLA: [
    [
      0,
      '在已有 MLA 上接一个门',
      '父类提供 MLA 主体。百灵从同一个 hidden_states 另外算出 gate，随这次调用的中间结果传给 forward_core。',
      'Add a gate to MLA',
      'The parent supplies MLA. Bailing computes a gate from the same hidden states and passes it into forward_core with the intermediate results.',
    ],
    [
      212,
      '把投影变成开合程度',
      '启用 g_proj 时，先做线性投影，再用更高精度算 sigmoid，把值限制在 0 到 1 之间，最后转回输入精度。',
      'Turn projections into gate values',
      'When enabled, g_proj feeds a float sigmoid. The result lies between zero and one and is cast back to the input dtype.',
    ],
    [
      220,
      '控制哪些输出能通过',
      '按头门控时，先把本卡各个 head 拆开。同一个 head 的所有 V 通道共用一个门值。乘完再合并维度，保持后续模块所需的形状。',
      'Gate the output',
      'In head-wise mode each local head shares a gate across its V channels. Flatten the heads again so downstream code receives the expected shape.',
    ],
  ],
  BailingMLP: [
    [
      0,
      '一次投影得到两路特征',
      'gate_up_proj 把门控和内容放在同一个输出里。它们一起算，后面再沿最后一维拆开。',
      'Project two branches together',
      'gate_up_proj computes gate and content together. The last dimension carries both branches.',
    ],
    [
      364,
      '先筛选特征，再回到隐藏宽度',
      '这里展示一种执行分支。配置了上限时，先对 gate 做 SiLU，再分别限制 gate 和 up 的数值并逐元素相乘。down_proj 把结果送回主干宽度。',
      'Filter and project back',
      'In this branch a configured limit clamps the activated gate and up values before multiplication. down_proj restores the hidden width.',
    ],
  ],
  BailingMoE: [
    [
      0,
      '先规定每个 token 怎么选专家',
      'TopK 保存选几个专家、是否分组、怎样打分和归一化。这里在构造路由规则，具体哪个 token 去哪里，要到前向计算拿到分数后才知道。',
      'Configure expert selection',
      'TopK stores grouping, scores, normalization and expert count. Actual choices depend on logits from the forward pass.',
    ],
    [
      620,
      '共享专家不参加竞选',
      '共享分支使用 BailingMLP。普通路径可按 TP 切分，启用 All-to-All 时这里让每个 rank 持有完整共享分支，所以计算中间维度时切分数取 1。',
      'Build a separate shared path',
      'Shared experts use BailingMLP. The ordinary path can shard them with TP. All-to-all uses a full replica per rank, so its partition count is one.',
    ],
  ],
  'BailingMoE:ling-moe': [
    [
      0,
      '先看 token 有没有跨卡派发',
      '启用 All-to-All 后走 DeepEP，否则走普通路径。这个分支会影响能否直接拿到完整的专家输出。',
      'Check dispatch mode',
      'All-to-all selects DeepEP. Otherwise the ordinary path runs. This choice determines where expert results become complete.',
    ],
    [
      729,
      '普通路径合入共享输出',
      '同一批隐藏向量分别送入共享专家和路由专家。共享分支存在时，两路逐元素相加。继续追踪子函数才能确定分片在哪里合并。',
      'Add the shared branch',
      'Both branches receive the same hidden states. Add shared output if present. Inspect the helpers to locate any reduction.',
    ],
    [
      832,
      'DeepEP 合并后为什么不再求和？',
      'EP combine 已经把路由结果送回并合并，共享分支又是完整副本。按需要缩放路由结果后相加即可。再做一次 all-reduce 会把完整结果重复累加。',
      'Why skip another reduction?',
      'EP combine already assembled routed results and the shared branch is replicated. Scale routed output if required and add it once. Another all-reduce would double count.',
    ],
  ],
  BailingMoEGate: [
    [
      0,
      '给每个候选专家打分',
      '把 token 的隐藏向量与路由权重相乘。遇到 CUDA 上符合批量和精度条件的小批次，走专门的向量乘法，减少小规模 Decode 的开销。',
      'Score candidate experts',
      'Multiply token features by router weights. Small CUDA batches satisfying the dtype check can use a dedicated matrix-vector kernel.',
    ],
    [
      414,
      '普通路径也交出相同类型的结果',
      '其余情况先对齐权重精度，再做线性变换。两条路径都给出 logits。TopK 还要根据这些分数选择专家。',
      'Return scores on either path',
      'The fallback matches the weight dtype for a linear projection. Both paths yield logits for TopK to select experts.',
    ],
  ],
  DefaultModelLoader: [
    [
      0,
      '先准备接收权重的模型',
      '_initialize_model 建出模块和参数。_get_all_weights 提供待加载的权重，两个对象一起交给加载流程。处理完才切换到 eval 模式。',
      'Create destinations before loading',
      'Initialize the model and obtain a weight iterator. Load and postprocess those weights before switching to evaluation mode.',
    ],
    [
      1084,
      '谁知道百灵专用的权重名？',
      '通用加载器负责先加载再后处理。顺着 load_weights_only 往下看，最终调用 model.load_weights，名字映射和融合布局由百灵模型自己处理。',
      'Who knows Bailing names?',
      'The generic loader orders loading and postprocessing. It calls model.load_weights so Bailing can resolve its own parameter names and fusion layout.',
    ],
  ],
  MergedColumnParallelLinear: [
    [
      0,
      '确定本卡参数里的目标位置',
      'loaded_shard_id 选 Q、K 等逻辑分区。把前面各区的宽度加起来，再按 TP 分摊，得到这个分区在本卡参数中的起点。',
      'Locate the destination',
      'The shard ID names a logical projection. Sum preceding widths and divide across TP to locate its offset in the local parameter.',
    ],
    [
      835,
      '再算从权重文件取哪段',
      '第一处 narrow 选目标。对于还没切分的源权重，用本卡 tp_rank 乘以每卡宽度，第二处 narrow 取出归本卡的那一段。',
      'Slice the source',
      'The first narrow selects destination storage. For an unsharded source, the rank times local width gives the offset for the second narrow.',
    ],
    [
      882,
      '把值写进参数',
      '先检查源切片与目标视图的 shape 完全一致，再用 copy_ 写入。即使形状相同，前面分区编号错了仍会写错投影。',
      'Copy into the parameter',
      'The shapes must match before copy_. Equal shapes alone cannot detect an incorrect projection ID.',
    ],
  ],
  ModelConfig: [
    [
      0,
      '让引擎拿到独立配置',
      'get_config 从模型路径解析配置。深复制后，当前引擎可以修改自己的设置，不会污染其他地方复用的配置对象。',
      'Isolate engine settings',
      'Resolve the model configuration and copy it so changes inside this engine cannot mutate a shared config.',
    ],
    [
      1752,
      '告诉缓存管理器该预留多宽',
      '识别百灵架构后，记录 MLA 的压缩维度、位置 Key 宽度和 V 宽度。禁用 RoPE 时位置宽度取 0。这个标记描述 MLA 路径，KDA 层仍由混合后端分流。',
      'Describe MLA storage',
      'Record latent, positional key and value widths. NoPE removes the positional width. The hybrid backend still dispatches KDA layers separately.',
    ],
  ],
  ForwardBatch: [
    [
      0,
      '把一批请求交给模型',
      '一次前向可能包含多个请求。forward_mode 说明要做哪类计算，batch_size 和 input_ids 告诉模型这批有哪些输入。',
      'Package one forward pass',
      'A batch can span several requests. forward_mode describes the computation and input_ids carries the tokens to process.',
    ],
    [
      465,
      '读旧历史和写新 token 要两个地址',
      'req_pool_indices 找请求占用的行，seq_lens 给出各序列长度。out_cache_loc 告诉写入路径，新 token 的 KV 应落在哪些 slot。请求行号不能直接当成 KV 地址。',
      'Separate request rows from write slots',
      'Request indices select rows and seq_lens records lengths. out_cache_loc identifies KV slots for new tokens. A request row is not a KV address.',
    ],
  ],
  HybridLinearAttnBackend: [
    [
      0,
      '一个入口，保留两套实现',
      '构造时同时接收 full 和 linear 两个后端，再记下所有 full 层的全局编号。这样上层可以对每一层调用相同接口。',
      'Keep both backends',
      'The wrapper holds full and linear backends plus the global IDs of full layers. Callers use one interface across the stack.',
    ],
    [
      1568,
      '看层号决定交给谁',
      '优先从 layer 对象取编号，再去 full_attn_layers 查。Ling3 的 Layer 5 在表里，走 MLA。Layer 0 不在表里，走 KDA。',
      'Dispatch by layer ID',
      'Look up the layer in full_attn_layers. Layer 5 uses MLA. Layer 0 uses KDA.',
    ],
    [
      1733,
      '为什么两次调用传参不一样？',
      '一次只执行一个分支。MLA 后端处理逐 token 的缓存。KDA 分支额外接收混合投影和 a、b 等门控输入，用来更新递推状态。',
      'Why do the arguments differ?',
      'Only one branch runs per layer. MLA uses token history. KDA also receives packed projections and gate inputs to update recurrent state.',
    ],
  ],
  'HybridLinearAttnBackend:ling-debug': [
    [
      0,
      '先核对丢历史的是哪一层',
      '把出问题的 layer_id 和 full 层清单对照。如果层类型选错了，即使缓存已经写入，也会走到另一套读取逻辑。',
      'Identify the affected layer',
      'Check membership of the failing layer in the full list. A wrong route can ignore history that was written correctly.',
    ],
    [
      1662,
      '检查这批请求建了哪些索引',
      '常规路径为两套后端准备元数据。DRAFT_EXTEND_V2 是特例，只为草稿模型的 full 层准备，不能假设总有线性层的序列边界。',
      'Check prepared metadata',
      'Ordinary batches prepare both backends. DRAFT_EXTEND_V2 prepares only full attention in the draft model, so linear sequence boundaries may be absent.',
    ],
    [
      1793,
      '检查执行方式是否匹配',
      '线性层按 logical_forward_mode 派发，full 层看 forward_mode。排错时把两者和准备元数据时的模式一起打印，避免读错索引。',
      'Compare dispatch modes',
      'Linear layers use logical_forward_mode while full layers use forward_mode. Compare both against the metadata construction path.',
    ],
  ],
  KimiLinearCacheParams: [
    [
      0,
      '用一份规格描述状态',
      '这里保存 KimiLinearStateShape，里面描述短卷积窗口和递推矩阵。冻结的配置对象可以传给建池代码，此时还没有分配状态张量。',
      'Describe the state',
      'The frozen descriptor holds convolution and recurrent shapes for pool construction. It has not allocated state tensors yet.',
    ],
    [
      374,
      '为什么名字里有 Kimi？',
      '百灵复用了 KDA 的状态规格。is_kda 明确告诉下游这是哪种线性注意力，不能只看通用的 Mamba 命名来判断算法。',
      'Why the Kimi name?',
      'Bailing reuses a KDA state descriptor. is_kda identifies the algorithm even though the shared storage is called MambaPool.',
    ],
  ],
  KVCacheConfigurator: [
    [
      0,
      '把可用显存换成池容量',
      '先根据加载前的显存信息和运行设置确定预算，再推导各个池能放多少条记录。_init_pools 按结果建池，也可以接收已有的池和分配器。',
      'Turn memory into capacity',
      'Resolve a budget from memory and runtime settings, derive capacities and initialize pools with existing resources where available.',
    ],
    [
      1675,
      '本卡负责哪些 KDA 层？',
      '从全局递推层清单里筛选当前 PP 段。起始层包含在内，结束层不包含。比如 PP1 的本例有 35 个 KDA 层，7 个 MLA 层不会占递推状态的层维。',
      'Filter layers for this stage',
      'Keep recurrent layer IDs inside the local half-open PP range. With PP1 the 35 KDA layers need state storage, while the seven MLA layers do not.',
    ],
  ],
  HybridReqToTokenPool: [
    [
      0,
      '按层找矩阵的第一维',
      'mamba_map 把全局 KDA 层号压成连续的池内编号。Layer 5 是 MLA，跳过它以后，全局 Layer 6 对应第 5 号 KDA 层。',
      'Translate the layer ID',
      'mamba_map compacts KDA layer IDs. Skipping MLA layer 5 puts global layer 6 at local KDA index 5 in this example.',
    ],
    [
      1754,
      '按请求找矩阵的第二维',
      '每个请求行对应一个整型状态槽号。假设请求行 8 分到状态槽 3，get_mamba_indices 查出 3。再结合上面的层索引，就能去 MambaPool 取实际状态。',
      'Translate the request ID',
      'Each request row stores a state slot ID. If row 8 maps to slot 3, combine 3 with the layer index to locate real state in MambaPool.',
    ],
  ],
  MLATokenToKVPool: [
    [
      0,
      '这里分配的是真实缓存',
      '每个 MLA 层一个缓冲区。依次是可寻址的行、共享的单份记录和记录宽度。slot 0 留给填充项。每个有效 token 都能保存自己的压缩 KV 和位置 Key。',
      'Allocate real cache storage',
      'Each MLA layer gets rows of shared records with a configured width. Slot 0 handles padding. Valid tokens store compressed KV and a positional key.',
    ],
    [
      5401,
      '把数据和地址分开看',
      'cache_k_nope 和 cache_k_rope 携带内容。unwrap_write_loc 取出目标 slot。即使两个 token 在句子里相邻，物理槽位也不要求连续。',
      'Separate values from addresses',
      'The two cache tensors carry values. unwrap_write_loc supplies destination slots, which need not be consecutive for neighboring tokens.',
    ],
    [
      5418,
      '选中层，再写入 slot',
      '优先采用显式传入的层号。减去 start_layer 后选出本地缓冲区，再把 loc 和两部分数据一起交给底层写入函数。',
      'Select the buffer and write',
      'Resolve any layer override, subtract start_layer for the local buffer and pass both values plus loc to the writer.',
    ],
  ],
  MambaPool: [
    [
      0,
      'KDA 为什么要存两种历史？',
      '一次递推既需要最近几个 token 的投影，又需要此前积累的关联。conv 描述短窗口，temporal 描述递推矩阵。两者都按层和状态槽查找。',
      'Why two histories?',
      'KDA needs recent token projections and a summary of earlier associations. conv describes the short window and temporal describes the recurrent matrix. Both use a layer and state slot.',
    ],
    [
      844,
      '给短卷积留下最近几步',
      '前两维是本卡递推层数和状态槽数，额外留一个槽。后面的 conv_shape 容纳通道和历史窗口。卷积宽度为 4 时，保留前 3 步就能和当前步一起计算。',
      'Keep the recent window',
      'Leading axes are local recurrent layers and slots, including one extra slot. conv_shape holds channels and history. A width-four convolution needs three previous steps plus the current one.',
    ],
    [
      871,
      '给每个 head 保存一张状态矩阵',
      '同一层、同一槽下，后面是本卡的 head 和每头的 K、V 两个方向。矩阵记录如何从 Key 关联到 Value。下一步读取并更新这张矩阵，不会为每个 token 追加一张。精度由 ssm_dtype 决定。',
      'Keep a matrix per head',
      'After layer and slot come local heads and the K and V dimensions. Each matrix summarizes key–value associations. The next step updates it in place instead of appending one per token. ssm_dtype sets its precision.',
    ],
  ],
  UnifiedRadixCache: [
    [
      0,
      '先尝试复用会话',
      '请求先交给 session。它能直接给出匹配结果就立即返回，否则再走前缀树。',
      'Try the session first',
      'Return a session match immediately when available. Otherwise fall through to the prefix tree.',
    ],
    [
      734,
      '找到候选前缀',
      '树沿相同 token 往下走。匹配时如果发生节点拆分等操作，先应用对应的缓存变更，再交给各组件判断。',
      'Find a candidate prefix',
      'Walk matching tokens and apply pending cache changes such as a split relocation before final checks.',
    ],
    [
      743,
      '为什么命中 ABCD 还不够？',
      '还要逐个组件确认能恢复哪些历史。例如 MLA 有四个位置的记录，KDA 还需要在 D 结束时可恢复的状态。已经推进到 E 的状态不能直接当作 D 的状态。',
      'Why is an ABCD match insufficient?',
      'Each component finalizes the result. MLA may have all four records but KDA needs a recoverable state at D. A state advanced to E cannot stand in for D.',
    ],
  ],
  TopK: [
    [
      0,
      '专家选择可以推迟到后面',
      'BYPASSED 路径把原始分数、输入和选择规则一起打包。下游融合实现仍能选专家，只是这里还没有算出最终编号。',
      'Defer expert selection',
      'BYPASSED packages logits, features and selection settings for a later fused implementation. It has not chosen final expert IDs here.',
    ],
    [
      943,
      '常规路径现在就选',
      'select_experts 根据分数和配置选出目标，必要时使用专家位置映射。结果还会经过 _apply_waterfill，再交给后续的专家计算。',
      'Select experts now',
      'select_experts uses scores and configuration, with location remapping when needed. The output passes through _apply_waterfill before expert execution.',
    ],
  ],
  KDAAttnBackend: [
    [
      0,
      'Decode 先更新短窗口',
      'cache_indices 指定每个请求自己的状态槽。causal_conv1d_update 把当前投影与该槽的最近历史卷积，得到带局部上下文的 Q、K、V。',
      'Update the short window',
      'cache_indices chooses each request’s slot. The causal convolution uses recent projections with the current one to produce contextual Q, K and V.',
    ],
    [
      1006,
      '再把同一批槽号传给递推核',
      'packed_decode 直接接收卷积后的混合投影。ssm_states 提供长期状态，cache_indices 让每个请求只续算自己的矩阵。',
      'Pass the same slots to recurrence',
      'Packed decode consumes convolved projections. ssm_states stores recurrent matrices and cache_indices identifies the one to continue for each request.',
    ],
    [
      1216,
      'Prefill 还要告诉核每条序列从哪开始',
      'extend 可以一次处理多步。query_start_loc 标出每个请求在拼接输入中的起点，防止把另一条请求的 token 接在当前状态后面。',
      'Mark request boundaries in prefill',
      'extend can process many steps. query_start_loc separates sequences in the packed input so one request never continues another’s history.',
    ],
  ],
  KDAKernelDispatcher: [
    [
      0,
      '先问当前核能否直接吃混合投影',
      '不支持 packed decode 就返回 None，让调用方改走其他路径。支持才把输入、状态池和槽号原样传入。',
      'Check packed decode support',
      'Return None so the caller can fall back if packed input is unsupported. Otherwise pass projections, state and slots to the decode kernel.',
    ],
    [
      407,
      '为什么选了 FlashInfer 还会回到 Triton？',
      '每条序列只续算一步时，特殊路径对状态精度有不同要求。这里的 KDA 状态为 FP32，因此绕开要求 BF16 状态的实现。若设置了衰减下界而候选核不支持 safe gate，也会切回 Triton。',
      'Why fall back to Triton?',
      'One-token extensions can trigger a FlashInfer path requiring BF16 state while this pool is FP32. Triton also handles a requested lower bound when the candidate lacks safe gate support.',
    ],
  ],
  TritonKDAKernel: [
    [
      0,
      '单步交给递推核',
      'Decode 把混合投影、门控和状态池交给 fused_recurrent_kda_packed_decode。ssm_state_indices 选历史，out 接收本步输出，两者用途不同。',
      'Use recurrence for a single step',
      'Packed decode receives projections, gates and the state pool. ssm_state_indices chooses history while out receives this step’s output.',
    ],
    [
      263,
      '多步按块处理',
      'chunk_kda 用 initial_state_indices 选择起始状态，用 cu_seqlens 标出序列边界。需要保存中间状态时还可以传入跟踪位置，供后续前缀复用。',
      'Process chunks of tokens',
      'chunk_kda selects initial states by index and uses cu_seqlens for sequence boundaries. Tracking arguments can request intermediate states for reuse.',
    ],
  ],
  Fp8Config: [
    [
      0,
      'FP8 配置里为什么还有 FP4？',
      '专家权重可以采用不同于其他层的精度。is_fp4_experts 单独记录这个选择。看到类名里有 FP8，仍要检查专家开关。',
      'Why FP4 inside an FP8 config?',
      'Experts can use a different precision. Inspect is_fp4_experts separately from the outer FP8 configuration.',
    ],
    [
      462,
      '核对设备和后端',
      'FP4 专家和指定的 FlashInfer 后端都启用后，还要看 GPU 架构。这里 SM90 和 SM120 返回 CUTLASS 实现，但使用的激活精度不同。原始 BF16 示例不走这条分支。',
      'Check hardware and backend',
      'FP4 experts and the FlashInfer MXFP4 backend are prerequisites. SM90 and SM120 use this CUTLASS method with different activation formats. The BF16 example bypasses it.',
    ],
  ],
  Fp8MoEMethod: [
    [
      0,
      '给每张卡上的专家准备参数',
      '创建参数需要专家数、隐藏宽度和切分后的中间宽度。额外的精度标志决定权重怎样存，以及要给缩放因子分多少空间。',
      'Size local expert parameters',
      'Weight creation needs expert count, hidden width and partitioned intermediate width. Precision options determine how weights and scales are stored.',
    ],
    [
      1899,
      '每 32 个值共用一个 scale',
      '这个 FP4 分支沿输入宽度分组。w13_weight_scale 的三维分别对应专家、融合投影的输出行和输入分组。先填 1 占位，随后由加载器写入真实 scale。',
      'Share a scale across 32 values',
      'The FP4 scale axes are expert, fused projection row and input block. Ones reserve space until checkpoint scales arrive.',
    ],
  ],
  Mxfp4FlashinferCutlassMoEMethod: [
    [
      0,
      '先确认融合权重的顺序',
      '此实现要求 W13 先放 up，再放 gate。加载器按这个顺序排布，否则两块即使大小正确，算子也会取错内容。',
      'Check fused order',
      'CUTLASS expects up before gate in W13. Equal-sized blocks in the opposite order would silently change the computation.',
    ],
    [
      67,
      '检查切分后还能不能跑',
      '隐藏宽度和本卡的中间宽度都要对齐到 128。换 TP 后即使全局宽度合规，本卡宽度也可能不合规。通过检查后，直接为原生 E8M0 scale 建参数。',
      'Validate local alignment',
      'Hidden and partitioned intermediate widths must both align to 128. Changing TP can break local alignment. Native E8M0 scales are then allocated directly.',
    ],
  ],
  'reasoning_parser.Ling3Detector': [
    [
      0,
      '先用已有解析器拆文本',
      '这个 Ling3Detector 继承 Glm45Detector，先让父类把模型的输出拆成推理内容和普通回答。',
      'Separate reasoning and answer',
      'This detector inherits Glm45Detector. The parent splits generated text into reasoning and normal content.',
    ],
    [
      1167,
      '处理只有推理、没有正文的输出',
      '只有要求正文非空、确实有推理、正文为空且没有工具起始标记时，才把推理内容移入正文。含工具调用的输出要留给另一套解析逻辑。',
      'Handle a missing answer',
      'Move reasoning into normal content only when nonempty content is required, reasoning exists, content is empty and no tool marker is present.',
    ],
  ],
  'ling3_detector.Ling3Detector': [
    [
      0,
      '流式输出可能只到了半截',
      '这里继承 Glm4MoeDetector，识别工具调用。正则允许匹配到当前文本末尾，所以还没收到结束标签时也能识别已经出现的函数名和参数片段。',
      'Handle incomplete streams',
      'This Glm4MoeDetector subclass handles tools. Matching through the current end of input lets it recognize partial names and arguments before a closing tag arrives.',
    ],
    [
      24,
      '完整调用怎么拆？',
      '完整匹配需要结束标签。用换行或 arg_key 等边界区分函数名与参数。这和另一个同名类拆推理文本的职责不同。',
      'Parse complete calls',
      'The full pattern requires the closing tag. A newline or arg_key can separate name and arguments. The other detector handles reasoning text.',
    ],
  ],
  BailingMoeForCausalLMNextN: [
    [
      0,
      '草稿模型复用哪个加载器？',
      '先判断是否为 V3。旧版和新版可能共用 bailing_hybrid，仅看 model_type 会选错权重映射和后处理方法。',
      'Pick a draft loader',
      'Check V3 first. Older and newer models can share bailing_hybrid, so model_type alone cannot choose the correct loader and postprocessing.',
    ],
    [
      292,
      '告诉主模型加载器这次加载草稿层',
      '复用选中的函数，但传入当前草稿模块和 is_nextn=True。这样可以共享映射规则，同时区分目标层。这是可选的投机解码路径。',
      'Mark draft weights',
      'Pass the draft module and is_nextn=True into the selected function. This reuses mapping rules while identifying the optional speculative path.',
    ],
  ],
  Engine: [
    [
      0,
      '先定义如何等待',
      'wait_for_ready 是一个稍后才会被调用的函数。它读取 scheduler 的回报，并检查进程。源码里定义在前面，实际等待发生在启动进程之后。',
      'Define the wait operation',
      'This function reads scheduler replies and checks processes. Its definition appears first but the wait runs after launch.',
    ],
    [
      1271,
      '启动进程后还要等回报',
      '启动函数返回进程和初始化结果对象。后者封装等待方法。某个 rank 仍在加载时，进程虽然存在，主进程却还不能继续正常启动。',
      'Launch and wait for replies',
      'Launch returns processes and a result object carrying the wait operation. A live rank still loading weights can hold up startup.',
    ],
  ],
  Scheduler: [
    [
      0,
      '调度器组织本卡的初始化',
      '先启动 TP worker，按设置处理重叠加载与可选草稿模型。随后初始化内存池，让模型执行时能找到历史状态。',
      'Initialize local workers',
      'Start the TP worker, handle optional overlapped loading and drafts, then prepare memory pools for history.',
    ],
    [
      1252,
      '准备执行环境',
      '确定缓冲区后再初始化注意力后端和图执行环境。是否实际捕获 CUDA Graph 还取决于运行配置。',
      'Prepare execution',
      'Initialize attention backends and graph support with buffers available. Actual CUDA graph capture depends on runtime settings.',
    ],
    [
      2175,
      '把就绪状态和容量一起回报',
      '握手数据包含状态、总 token 容量和请求长度上限。上层拿这些信息设置可接收的请求范围。此处 ready 只代表调度器完成初始化。',
      'Report readiness and limits',
      'The handshake includes token capacity and request limits. This ready flag describes scheduler initialization, not HTTP readiness.',
    ],
  ],
  TokenizerManager: [
    [
      0,
      '服务健康吗？',
      '只有状态到了 Up 且没有进入优雅退出时，is_healthy 才为真。进程仍然存在并不足以说明它健康。',
      'Is the server healthy?',
      'The server must be Up and not shutting down. Process liveness alone does not establish health.',
    ],
    [
      937,
      '现在能接新请求吗？',
      'is_ready 还要排除暂停接单。可以想象模型已预热，但运维暂时停止接流量，此时健康检查通过，就绪检查仍然失败。',
      'Can it accept new work?',
      'is_ready also checks for a pause. A warmed-up server can remain healthy while refusing new traffic.',
    ],
  ],
};

// The related-call view already supplies a localized heading for each file.
export const calls = {
  define: [
    '先让配置类声明 bailing_hybrid。注册表能直接从类上读取这个名字，不用先猜一组参数创建对象。',
    'Declare the key on the class so the registry can read it before constructing any instance.',
  ],
  init: [
    '构造函数里的 20 是缺省值。读取这份文件时传入的是 42。判断是否使用 KDA 还要看短卷积字段是否存在。',
    'The default of 20 is overridden by 42 from this checkpoint. The short convolution field identifies KDA.',
  ],
  export: [
    '通过配置包暴露这个符号，创建注册表的模块才能导入它。只写完一个类文件，查表时还找不到这个类。',
    'Export the symbol for the registry to import. Defining the class alone does not register it.',
  ],
  register: [
    '先建名字到类的映射，再逐项交给 AutoConfig。缺少这一步，本地实现即使存在也可能不会被选中。',
    'Build a map from names to classes and register each with AutoConfig. A missing entry can bypass the local implementation.',
  ],
  entry: [
    '入口列表暴露真正执行 forward 的模型类。配置类负责理解参数，模型类负责拿这些参数组装网络。',
    'The entry list exposes the executable model. The config interprets fields and the model assembles the network.',
  ],
  layers: [
    '复制配置后写入本层的类型。第 0 层和第 5 层拿到独立对象，后构造的层不会覆盖前一层的类型。',
    'Write the type into a separate config copy so building layer 5 cannot overwrite layer 0.',
  ],
  kda: [
    '注意 super 调用。百灵沿用父类的计算流程，但显式指定门控、头宽和切分方式，确保参数形状与发布权重一致。',
    'The parent implements computation. Bailing supplies its gate, head width and sharding choices to match checkpoint weights.',
  ],
  fg: [
    'F 和 G 直接投影时可与 Q、K、V 共用一次矩阵乘法。是否还把 beta 放进去取决于量化设置，加载时要用相同的布局。',
    'Direct F and G can share a projection with Q, K and V. Quantization affects whether beta joins. Loading must match this layout.',
  ],
  mla: [
    '父类已经实现注意力。附加的投影让每个 head 能根据当前输入调整有多少结果传到下一步。',
    'The parent implements attention. An extra projection lets each head regulate how much output passes on.',
  ],
  ffn: [
    '即使注意力类型相同，前馈模块也可能不同。比较第 1 层和第 2 层，两层都是 KDA，只有后者开始用专家。',
    'Layers 1 and 2 both use KDA. Only the latter uses experts because feed-forward selection has its own cutoff.',
  ],
  forward: [
    '主干给出隐藏向量，最后的流水线阶段用词表头将它转换为分数。还需要采样才能决定输出哪个 token。',
    'The last pipeline stage converts backbone features into vocabulary scores. Sampling chooses the next token later.',
  ],
  shards: [
    '融合参数中的分区编号和显卡编号分别管理布局与并行。beta 占用第 3 段时，F 和 G 要改用 4 和 5。',
    'Partition IDs describe layout, independent of GPU rank. When beta takes partition 3, F and G move to 4 and 5.',
  ],
  weights: [
    '模型先建立参数，加载器再把权重迭代器交给具体模型。这样引擎不必为每个模型硬编码参数名。',
    'Create parameters before passing the weight iterator to the model. This keeps naming rules out of the generic loader.',
  ],
  hybrid: [
    '多个百灵版本共用配置类。这里还要检查 use_kda，才能让正确的版本接入混合注意力执行路径。',
    'Several variants share the class. Check use_kda before routing the model into hybrid execution.',
  ],
  mlaShape: [
    '缓存需要容纳压缩表示和位置分量。读取各自宽度，才能按实际布局分配每个 token 的记录。',
    'Latent and positional widths determine how much storage each token needs.',
  ],
  history: [
    '请求索引回答用哪个槽，层号回答走哪个后端。两个问题都答对，才能接着上一步的历史计算。',
    'The request selects a slot and the layer selects a backend. Both must match to continue the correct history.',
  ],
  route: [
    '对递推层，先按全局层号找到状态视图，再用视图内的局部编号取出对应层，避免把 MLA 的编号当作递推层索引。',
    'Resolve the state view and then its local layer index. Global IDs include MLA layers that have no recurrent state.',
  ],
  state: [
    '注意力组大小决定每卡分到多少头。卷积宽度决定保留几步投影，K 和 V 的宽度决定每头递推矩阵有多大。',
    'Attention TP determines local heads. Convolution width sets recent history and K and V widths size each state matrix.',
  ],
  pool: [
    '全局 Layer 5 是第一个 MLA 层，在 MLA 清单中编号为 0。KDA 有另一张清单，不会给它留一个空洞。',
    'Global layer 5 maps to MLA index 0. The independent KDA map leaves no hole for that layer.',
  ],
  mapping: [
    '按请求行和 token 位置查出 KV slot。找 KDA 状态时用同一请求行查另一张表，得到状态槽号。两表保存的都是索引。',
    'A request row and position identify a KV slot. A separate table maps the request to its state slot. Both store indices.',
  ],
  size: [
    '总显存还要容纳权重和执行开销。先算可用预算，才能决定能并发存多少请求和多少 token。',
    'Weights and runtime costs consume memory too. Budget the remainder before choosing request and token capacity.',
  ],
  experts: [
    '普通路径与 DeepEP 的合并位置不同。看到 all-reduce 时先确认拿到的是部分和还是完整结果。',
    'Reduction placement depends on the path. Check whether each rank has partial or complete results before reducing.',
  ],
  kernel: [
    '自动选择同时受硬件和运行开关约束。仅看到配置里启用了 safe gate，不能推断本机一定会执行 FlashInfer。',
    'Automatic selection checks hardware and runtime flags. Safe gate alone cannot guarantee FlashInfer execution.',
  ],
  quant: [
    '加载量化发布包前要同时确认主精度和专家精度。只有条件匹配才覆盖后端设置，普通 BF16 路径可以跳过。',
    'Check model and expert precision together. Only matching packages receive this backend override.',
  ],
  parserChoice: [
    '同一个模型生成的文本可能包含推理和工具调用，两种内容各有独立的解析器。名字相同也要看所在模块。',
    'Reasoning and tool calls require separate parsers. Check the owning modules even when names match.',
  ],
  listen: [
    '监听端口让 HTTP 请求能到达服务，但还要等预热和状态检查通过，才能认定模型可以接单。',
    'Opening the HTTP listener makes the server reachable. Warmup and readiness checks still determine admission.',
  ],
  warm: [
    '常规启动执行预热，失败就提前退出。显式跳过预热时走另一条设置 Up 的路径，排查时先看启动选项。',
    'Normal startup exits this path on warmup failure. Skipping warmup uses a separate transition to Up.',
  ],
  up: [
    '状态为 Up 还要排除退出和暂停。调度器回报 ready 只说明内部初始化成功，入口还要独立检查。',
    'Check for shutdown and pause as well as Up. Scheduler readiness alone cannot authorize traffic.',
  ],
  wait: [
    '父进程要收齐各个 scheduler 的回报。少一个时会继续等待并检查进程是否提前退出。先找缺少回报的 rank。',
    'The parent collects every scheduler reply and checks for early exits. Find the missing rank when startup stalls.',
  ],
  auto: [
    '检查本地注册项和远程代码条件。走本地路径时，model_type 找到类，再由 from_dict 把配置字段交给构造函数。',
    'Check local registration and remote code conditions. On the local path model_type selects the class and from_dict calls its constructor.',
  ],
};

// Split only at authored boundaries. A split within a contiguous excerpt is
// not an omission. Preserve real gaps and the original source-line URLs.
export function pairSource(segments, stops, lang) {
  const rows = [];
  let next = 0;
  for (const [index, segment] of segments.entries()) {
    let chunk;
    for (const [i, text] of segment.lines.entries()) {
      const n = segment.start + i;
      if (next < stops.length && (next === 0 || stops[next][0] === n)) {
        const [, zhTitle, zh, enTitle, en] = stops[next++];
        rows.push({ title: lang === 'zh' ? zhTitle : enTitle, body: lang === 'zh' ? zh : en, segments: [] });
        chunk = null;
      }
      if (!chunk) {
        chunk = { start: n, lines: [], method: segment.method, gap: i === 0 && index > 0 };
        rows.at(-1).segments.push(chunk);
      }
      chunk.lines.push(text);
    }
  }
  return rows;
}
