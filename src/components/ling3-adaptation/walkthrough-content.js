export const i18n = {
  zh: {
    noExpert: '本次没有命中本地专家',
    int4Scope:
      '下列方法只适用于命中量化方案的线性层。被忽略的 Attention 投影仍用 UnquantizedLinearMethod。',
    notes: {
      metadata: [
        '准备本批次的元数据',
        '普通请求要为两套 backend 准备元数据。等到某一层执行时，才按层号选其中一条路径。',
      ],
      extend: [
        'forward_extend',
        'Prefill 时，MLA 收到 q/k/v 和保存标记，KDA 路径还接收 mixed_qkv、a 和 b。沿 _is_full_attn 核对走哪条分支。',
      ],
      fp8: ['逐层选择精度', '线性层和 MoE 分开处理。检查 ignored_layers，跳过的专家不走 FP8 量化。'],
      allocateWeight: [
        '为本卡留出空参数',
        'torch.empty 只分配存储。output_dim=0 说明随后切的是权重的输出行，输入列完整保留。',
      ],
      iterator: [
        '逐个取出张量',
        '普通 mmap 路径通过 safe_open 在 CPU 侧按名字获取张量。yield 交出名字和张量，GPU 目标由后面的 loader 决定。',
      ],
      split: [
        '按本地宽度拆回各投影',
        '沿输出的最后一维拆开。BF16 直接路径包含 beta，量化分支还要检查独立的 b_proj。',
      ],
      outGate: [
        '先更新状态，再控制输出',
        '传入 attn 的 a、b 分别来自 forget_gate 和 beta。G 留在外面，控制归一化后的输出，再交给 o_proj。',
      ],
      scheme: [
        '逐层检查量化方案',
        '先看模块类型和具体 scheme。没有匹配的线性层仍可使用普通权重，不能从文件名推断所有层都是 INT4。',
      ],
      prepare: [
        '读入残差并选择路径',
        'prepare 先准备本层输入。相同的 hidden_states 会按本层类型进入相应的 attention 实例。',
      ],
      finish: [
        'Attention 交给 FFN',
        '对照 finish 和下一次 prepare。这里要交代谁负责完成求和，不能由函数名推断独立通信次数。',
      ],
      ffnEnd: [
        '把结果交给下游',
        'mlp 完成后进入 ffn_boundary.finish。下一位消费者可能是下层，也可能是最后的归一化。',
      ],
      mlaProj: [
        '区分本地头和共享表示',
        '对照 num_local_heads 和压缩投影，TP 切分查询头，各卡需要同一段压缩历史。',
      ],
      mlaOut: ['输出投影', '本地 heads 提供输入列。观察 RowParallelLinear 如何声明归约责任。'],
      tp_kda: ['找出投影所属的并行组', '先区分 attn_tp 和全局 TP，再检查 o_proj 的 reduce_results。'],
      tp_sum: ['哪一步还欠一次求和？', '检查完成方式是否互斥。输出的 shape 相同，完整性可能不同。'],
      conv_extend: [
        'Prefill 的历史窗口',
        '检查 has_initial_state 与 cache_indices。新请求与已有前缀的请求可能使用同一个 kernel，初始窗口不同。',
      ],
      conv_decode: [
        'Decode 的单步卷积',
        '根据当前请求的缓存索引更新该槽的 Q/K/V 窗口，递推矩阵随后才更新。',
      ],
      state_extend: ['块内递推', '读取当前状态，沿块推进，再按条件写回。窗口和矩阵保存的信息不同。'],
      state_decode: [
        '单步更新',
        '先衰减历史，再按预测误差更新矩阵并读出结果。检查回写位置是否仍属于本请求。',
      ],
      mla_write: ['按 loc 写入', '本层把压缩内容和旋转后的位置 key 放到相同的 token 记录里。'],
      csr: ['Prefill 的索引', '按请求长度建立区间，再根据请求行收集位置。索引本身不包含 latent。'],
      csr_decode: ['Decode 的索引', '沿请求行找到有效历史位置。新 token 也要有自己的写入位置。'],
      mla_read: ['Prefill 读历史', '这里跟踪 paged FlashInfer MLA 的例子。区分 query 与缓存里的压缩表示。'],
      mla_decode: [
        'Decode 读历史',
        '单步 query 访问本层已有的 latent 和位置 key，不能改用 KDA 的状态地址。',
      ],
      cow: ['保留前缀快照', '在新分支修改状态前，检查源快照和工作槽。不能让新 token 覆盖可复用的旧边界。'],
      state_map: ['从请求行找槽', '请求行和状态槽属于两个编号空间。核对的是映射值，而非两个数字是否相等。'],
    },
    source: '对照源码',
    hint: '点讲解可定位对应的原始代码',
    watch: '断点观察',
    check: '先想一想',
    answer: '查看推导',
    close: '收起推导',
    next: '下一步',
    back: '上一步',
    start: '重新走一遍',
    rank: '观察哪张卡',
    projection: '选择投影',
    pick: '当前只改变观察视角。所有 rank 并行执行同一组步骤。',
    slot: '本卡融合参数',
    rows: '源矩阵的输出行',
    dst: '目标行',
    notYet: '尚未切分',
    empty: '已分配，未写入',
    view: '两个视图就绪，尚未复制',
    written: '当前投影已写入',
    full: '未切分的投影',
    width: '输入列全部保留。区间左闭右开，B 的色块为便于辨认而放宽。',
    offset: '相对 Safetensors 数据区的字节范围',
    example: '仅 Q 展示已核对的文件偏移。其他投影按模型配置推导布局。',
    layers: '全局层号',
    pool: '池内层号',
    gate: '对照两条门控路径',
    math: '查看各阶段的张量形状',
    lo: 'no_kda_lora=True 和微调有什么关系？',
    loBody:
      '这里控制的是 F 和 G 各自如何从 hidden_states 算出来。直接投影每支用一块训练好的权重。低秩路径先降到 128 维，再升到 4096 维。两块矩阵相乘的秩最多为 128。这和给原有权重加 LoRA 微调增量是两件事。投影改变后，卷积和递推状态仍然存在。',
    scope:
      '以第 0 层未量化的 BF16 权重为例，跟着 Q 从文件走到本卡。切到 B、F 或 G，比较相同的加载器如何处理不同宽度。',
    stops: ['构造本卡参数', '读出权重', '匹配融合区', '切出两个视图', '写入显存'],
    why: [
      '先按本卡各段的行数之和分配空参数。看到 shape 只能证明空间已经留好。',
      '普通 Safetensors 迭代器交出名字和 CPU 张量。文件分片编号决定去哪个文件找，和 GPU 编号无关。',
      'load_weights 替换参数名。shard_id 选择本卡内部的区域。BF16 包含 B，所以原表里的 F 和 G 编号各加一。',
      '对每块独立权重，源起点由 rank 乘本卡行数得到。目标起点是本卡前面各段宽度之和。narrow 只建立视图。',
      '两个视图的 shape 一致后，copy_ 才把数据写入参数。forward 按相同的宽度拆回各投影。',
    ],
    quiz: [
      [
        '能把全局融合矩阵直接连续切成 TP 份吗？',
        '每张卡都要拿到每种投影的一部分。把所有 Q 行放在最前面再整体等分，第一张卡可能拿不到任何 F/G。应当先按投影分，再在每段内部切 TP。',
      ],
      [
        '为什么同一个 rank 的 B 和 Q 行数不同？',
        '每个 head 只有一个 beta，但 Q 有 128 个通道。两者分给同一组 heads，行数相差 128 倍。',
      ],
      [
        '第 5 层为什么找不到对应的 Mamba 状态？',
        '从 0 开始编号，第 5 层是第一个 MLA 层。它访问第 0 份 MLA 存储。切到第 6 层，KDA 对应池内第 5 层。',
      ],
      [
        '所有 rank 都加一次完整 shared 输出会怎样？',
        '在 standard 下打开重复计入。每多一个 rank 就多加一份 shared。再切到 DeepEP，combine 后 routed 输出已经完整，不能重复求和。',
      ],
      [
        'H20 上为什么显式指定和 auto 结果不同？',
        '自动分支先检查设备能力。H20 不满足 FlashInfer KDA Prefill 条件，显式强制时初始化失败。先恢复 auto，再看正常 Decode 路径。',
      ],
      [
        '切换发布包后，B 还在融合权重里吗？',
        '检查 fuse_no_lora_beta。未量化时 B 跟 QKV 一起存。量化配置存在时 B 单独存，F 的偏移随之变化。物理布局与运行时能否融合执行是两个判断。',
      ],
      [
        '能生成 token，为什么拿不到 tool_calls？',
        '先保留原始输出，检查模型是否按模板生成调用格式，再核对 tool-call parser。reasoning parser 分离推理段，职责不同。',
      ],
      [
        '主干已经加载，第 42 层为什么没有执行？',
        '主干是第 0 到 41 层。额外的预测层属于 NEXTN 路径，还要核对是否启用预测和验证。',
      ],
      [
        '权重已经加载，探针为什么还可能返回 503？',
        '逐个检查 worker 回报，再检查监听与预热。所有权重存在只完成了启动流程的一部分。',
      ],
      [
        '只有 MLA 的 loc，能直接跳过前缀吗？',
        '新分支还需要同一个边界的卷积窗口和递推状态。缺失时只能退到可恢复的边界再算。',
      ],
    ],
    debug: '选择一个症状，先判断该在哪一行停下来。',
    fault: '故障',
    debugExtra: [
      [
        '文件都在，为什么找不到原生模型类？',
        '先检查 EntryClass 是否导出，再对照 architectures 的类名。model_type 负责找到配置类。',
      ],
      [
        '只把 no_kda_lora 改为 False，原来的 F/G 能直接用吗？',
        '不能直接替换。低秩分支需要两级参数和匹配的加载映射，任意直接权重也未必能精确分解到指定的秩。',
      ],
      [
        'Layer 5 进入线性 backend 后查不到状态，该补一个槽吗？',
        '先核对 full_attention_layer_ids 和模型构造。第 5 层走 MLA，临时加槽会掩盖分派错误。',
      ],
    ],
    blocked: '构造失败，当前请求无法进入 Decode。',
    restore: '恢复 auto',
    handoff: '接下来查哪一层？',
    debugHint: '先看变量',
    pause: '这一步暂停在',
    sourceScope: '本节原始代码',
    contract: '同一请求的本地记录',
    extra: '再看 A_log 如何补轴',
  },
  en: {
    noExpert: 'No local expert selected',
    int4Scope:
      'The method below applies to matching linear layers only. Ignored attention projections keep UnquantizedLinearMethod.',
    notes: {
      metadata: [
        'Prepare batch metadata',
        'Ordinary requests prepare metadata for both backends. Only one participates when the current layer runs.',
      ],
      extend: [
        'forward_extend',
        'In prefill, MLA receives q/k/v and a save flag. KDA also receives mixed_qkv, a and b. Check _is_full_attn for the routing decision.',
      ],
      fp8: [
        'Resolve precision by layer',
        'Linear layers and MoE are handled separately. Check ignored_layers for experts that skip FP8.',
      ],
      allocateWeight: [
        'Allocate local storage',
        'torch.empty reserves storage. output_dim=0 partitions output rows and keeps every input column.',
      ],
      iterator: [
        'Read named tensors',
        'In the ordinary mmap path safe_open yields a name and a CPU tensor. The loader chooses the GPU destination later.',
      ],
      split: [
        'Split local features',
        'Split the last dimension. The direct BF16 path includes beta. Check the separate b_proj for quantized weights.',
      ],
      outGate: [
        'Gate after attention',
        'a and b carry the forget input and beta. G stays outside attention and controls the normalized output before o_proj.',
      ],
      scheme: [
        'Resolve the layer scheme',
        'Check module type and scheme. Unmatched linear layers can stay unquantized even in an INT4 release.',
      ],
      prepare: [
        'Prepare the layer',
        'prepare resolves the input before the selected attention module consumes hidden_states.',
      ],
      finish: [
        'Hand off to FFN',
        'Compare finish with the next prepare. Track who owes the sum before counting collectives.',
      ],
      ffnEnd: [
        'Leave the FFN',
        'ffn_boundary.finish hands the result to the next layer or final normalization.',
      ],
      mlaProj: [
        'Local heads and shared history',
        'Compare num_local_heads with the compressed projection. Each rank needs the same latent history.',
      ],
      mlaOut: [
        'Project local heads',
        'Local heads supply input columns. Inspect reduction ownership in RowParallelLinear.',
      ],
      tp_kda: [
        'Locate the group',
        'Distinguish attention TP from global TP before inspecting reduce_results on o_proj.',
      ],
      tp_sum: [
        'Who owes the sum?',
        'Check the mutually exclusive completion paths. Shape alone cannot establish completeness.',
      ],
      conv_extend: [
        'Prefill window',
        'Check has_initial_state and cache_indices. A cold request and a prefix hit can start the same kernel with different windows.',
      ],
      conv_decode: [
        'Decode window',
        'The request index selects a Q/K/V window. The recurrent matrix changes later.',
      ],
      state_extend: [
        'Chunk recurrence',
        'Follow state through the chunk and inspect the conditional write. The convolution window stores different data.',
      ],
      state_decode: [
        'Recurrent step',
        'Decay history, apply the prediction error, read the result and check the destination slot.',
      ],
      mla_write: ['Write at loc', 'The latent and rotated key occupy one token record for this layer.'],
      csr: [
        'Prefill indices',
        'Lengths delimit each request. Positions are gathered from request rows and contain no latent values.',
      ],
      csr_decode: [
        'Decode indices',
        'Find valid locations from the request row, including a write location for the new token.',
      ],
      mla_read: [
        'Read in prefill',
        'This is the paged FlashInfer MLA example. Separate the query from the compressed history.',
      ],
      mla_decode: [
        'Read in decode',
        'The query reads this layer’s latent and positional key. A KDA slot cannot replace them.',
      ],
      cow: [
        'Preserve the prefix',
        'Inspect source and working slots before a branch updates state. Keep the reusable boundary intact.',
      ],
      state_map: [
        'Resolve a slot',
        'Request rows and state slots use different index spaces. Verify the mapping, not equality.',
      ],
    },
    source: 'Read source',
    hint: 'Select a note to focus the original lines',
    watch: 'Watch',
    check: 'Predict',
    answer: 'Explain',
    close: 'Collapse',
    next: 'Next',
    back: 'Back',
    start: 'Restart',
    rank: 'Inspect worker',
    projection: 'Projection',
    pick: 'Changing the view only selects a worker. All ranks run these steps concurrently.',
    slot: 'Rank-local fused parameter',
    rows: 'Source output rows',
    dst: 'Destination rows',
    notYet: 'Awaiting slice',
    empty: 'Allocated, unwritten',
    view: 'Views ready, no copy yet',
    written: 'Projection copied',
    full: 'Global projection',
    width: 'All input columns remain. Ranges exclude the end. B is enlarged for readability.',
    offset: 'Byte range relative to the Safetensors data region',
    example: 'File offsets are verified for Q only. Other layouts follow the model configuration.',
    layers: 'Layer ID',
    pool: 'Pool index',
    gate: 'Compare the gates',
    math: 'Inspect all tensor shapes',
    lo: 'Does no_kda_lora control fine-tuning?',
    loBody:
      'This setting controls the architecture of F and G. A direct projection uses one learned matrix per branch. The alternative passes through 128 features before producing 4096, so the product has rank at most 128. This differs from adding a LoRA update to a base weight. Both designs retain convolution and recurrent state.',
    scope:
      'Trace Layer 0’s BF16 Q from its file to a GPU. Switch to B, F or G to compare how the same loader handles unequal widths.',
    stops: ['Allocate', 'Read tensor', 'Route by name', 'Slice both views', 'Copy to device'],
    why: [
      'Allocate the sum of local region widths. The shape only proves that storage exists.',
      'The ordinary Safetensors iterator yields a name and CPU tensor. A file shard selects storage, independently of GPU rank.',
      'load_weights rewrites the name. shard_id selects a local region. Including B increments the initial F and G IDs by one.',
      'Multiply rank by local width for the source start. Sum preceding local widths for the destination start. narrow only creates views.',
      'After the two views match in shape, copy_ populates the parameter. Forward splits the output with the same widths.',
    ],
    quiz: [
      [
        'Can you simply split the global fused matrix into equal contiguous chunks?',
        'Each rank needs part of every projection. A single cut across all regions could leave the first rank without F or G. Split each region independently.',
      ],
      [
        'Why do B and Q have different widths on the same rank?',
        'Each head has one beta and 128 query channels. The same set of heads therefore needs 128 times as many Q rows.',
      ],
      [
        'Why is there no Mamba state at layer 5?',
        'Layer 5 is the first MLA layer and uses MLA storage index 0. Switch to layer 6 and the KDA index is 5.',
      ],
      [
        'What if every rank adds a full shared output?',
        'Enable duplicate counting in standard mode. Each additional rank adds another shared copy. With DeepEP the combined routed output is already complete.',
      ],
      [
        'Why does an explicit choice differ from auto on H20?',
        'Auto checks capabilities first. H20 cannot use this FlashInfer KDA prefill path. Forcing it stops initialization. Restore auto before following decode.',
      ],
      [
        'Does B stay in the packed weight after switching releases?',
        'fuse_no_lora_beta includes B for unquantized weights. A quantization config moves B out and changes the F offset. Execution fusion is a separate choice.',
      ],
      [
        'Why are tokens present but tool_calls missing?',
        'Keep the raw output, check the template and tool-call syntax, then check the tool parser. The reasoning parser has a separate role.',
      ],
      [
        'Why is layer 42 absent from the main pass?',
        'The backbone covers layers 0 through 41. The extra prediction layer belongs to NEXTN and requires draft and verification support.',
      ],
      [
        'Why can a probe return 503 with weights loaded?',
        'Check every worker report, then the listener and warmup. Loaded weights cover only part of startup.',
      ],
      [
        'Can MLA locations alone skip a prefix?',
        'The new branch also needs convolution and recurrent states at the same boundary. Fall back to a recoverable boundary and replay the rest.',
      ],
    ],
    debug: 'Pick a symptom and predict the first breakpoint.',
    fault: 'Fault',
    debugExtra: [
      [
        'Why is the model class missing despite the files being present?',
        'Check EntryClass and the name in architectures. model_type resolves the configuration class.',
      ],
      [
        'Can I keep direct F/G weights after toggling no_kda_lora to False?',
        'The low-rank branch needs two factors and matching load rules. A general direct projection need not admit an exact factorization at the requested rank.',
      ],
      [
        'Layer 5 has no state in the linear backend. Add a slot?',
        'Check full_attention_layer_ids against construction. Layer 5 uses MLA. Adding a slot would mask the routing error.',
      ],
    ],
    blocked: 'Construction failed. This request cannot reach decode.',
    restore: 'Restore auto',
    handoff: 'Where to look next?',
    debugHint: 'Inspect first',
    pause: 'Paused at',
    sourceScope: 'Section source',
    contract: 'Local record for this request',
    extra: 'Follow the A_log reshape',
  },
};
