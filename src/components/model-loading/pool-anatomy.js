// Axis order is storage order in pinned SGLang, not the notation of an attention paper.
export const POOL_NATIVE={
 request:{name:'HybridReqToTokenPool',field:'req_to_token',axes:['requestRows','requestWidth'],symbols:['R+1','C+P']},
 stateMap:{name:'HybridReqToTokenPool',field:'req_index_to_mamba_index_mapping',axes:['requestRows'],symbols:['R+1']},
 temporal:{name:'MambaPool',field:'mamba_cache.temporal',axes:['kdaLayers','stateSlots','localHeads','valueDim','keyDim'],symbols:['L_{KDA}','M+1','H_{TP}','d_v','d_k']},
 conv:{name:'MambaPool',field:'mamba_cache.conv[0]',axes:['kdaLayers','stateSlots','convHistory','convChannels'],symbols:['L_{KDA}','M+1','K_{conv}-1','D_{qkv,TP}']},
 mla:{name:'MLATokenToKVPool',field:'kv_buffer[i]',axes:['kvRows','latentAxis','latentWidth'],symbols:['N+P','1','d_c+d_R']},
 kvAllocator:{name:'PagedTokenToKVPoolAllocator',field:'free_pages',axes:['freeEntries'],symbols:['F_{KV}']},
 stateAllocator:{name:'MambaSlotAllocator',field:'free_slots',axes:['freeStateEntries'],symbols:['F_{state}']},
 sampling:{name:'SamplingParamsPool',field:'table.values',axes:['samplingFields','requestRows'],symbols:['9','R+1']},
};
export function nativePool(id,config){
 const p=POOL_NATIVE[id];return {...p,name:id==='kvAllocator'&&config.pageSize===1?'TokenToKVPoolAllocator':p.name};
}
export function anatomyState(m,id){
 const p=nativePool(id,m.config),d=m.ranks[0].pools.find(x=>x.id===id);
 const liveShape=id==='kvAllocator'?[m.freePages]:id==='stateAllocator'?[m.freeStates]:d.shape;
 let example='';
 if(!d.allocated)example=null;
 else if(id==='request')example='req_to_token['+(m.requestRow??0)+', :] = ['+m.mapping.map(x=>x.loc).join(', ')+']';
 else if(id==='stateMap')example='req_index_to_mamba_index_mapping = [0, 0, 0, 0, '+(m.stateSlot??0)+']';
 else if(id==='kvAllocator')example='free_pages = ['+Array.from({length:m.freePages},(_,i)=>m.allocatedPages+i+1).join(', ')+']';
 else if(id==='stateAllocator')example='free_slots = ['+Array.from({length:m.freeStates},(_,i)=>i+(m.admitted?2:1)).join(', ')+']';
 return {...p,descriptor:d,liveShape,example,axes:p.axes.map((key,i)=>({key,symbol:p.symbols[i],extent:liveShape[i]}))};
}
export const anatomyCopy={
 zh:{
 capacityCost:'该字段的预分配存储 / rank',notAllocated:'尚未分配此字段。',title:'按源码认识每一个池',lead:'上方保留 SGLang 的类名和字段。选择一项查看维度与当前内容；也可展开全部定义。',
 why:'为什么需要',contents:'里面存什么',reader:'谁写入、谁读取',without:'没有它会怎样',axes:'每个维度，从左到右',example:'当前快照中的内容',storage:'实际字段',initialShape:'初始 shape',liveShape:'当前 shape',allDefinitions:'全部池：用途、维度与内容',ownership:'这些对象如何组合',
 ownershipNote:'MambaPool 是 SGLang 复用的状态容器类名；mamba_cache 是它的 State 对象，里面的 temporal / conv 才是张量。使用 KDA 不表示模型变成了 Mamba 架构。HybridReqToTokenPool 继承 ReqToTokenPool，额外持有 KDA 状态与映射。HybridLinearKVPool 把 full_kv_pool 与同一个 mamba_pool 接到 Attention backend；它不复制一套 KDA 数据。',
 modelDifference:'模型决定历史的表示：普通 MHA/GQA 需要逐 token 的 K/V 存储，MLA 换成 latent KV，KDA 需要递推矩阵与短卷积历史。Ling3 的两条分支同时存在，分配器分别管理 token 页和整请求状态槽。MLA 使用 MLATokenToKVPool；KDA 使用 MambaPool。线性注意力的数学不要求这个容器名，其他引擎可以自行组织状态。',
 valuesNotComputed:'本演示不计算真实浮点状态。图中的 token 标签表示向量来源，版本数表示已处理长度。',
 dynamicList:'free_pages / free_slots 是会缩短和增长的空闲列表；初始容量和当前列表长度分别显示。列表中的整数是可分配编号，不是 KV 或矩阵数值。',
 extraScope:'这里逐项展开的是 GPU 上的主请求／注意力状态与主采样表，不是引擎全部内存对象。SamplingParamsPool 还含 LogitBiasStore、PenaltyStatePool 和 CPU 镜像；本例不启用 logit bias 或惩罚，不将它们伪画成另一份 KV。',
 axis:{
 requestRows:'请求行：4 个可运行请求，加第 0 padding 行。行号是 req_pool_idx，不是 token ID。',
 requestWidth:'每个请求可索引的位置数：context 8，加页大小 P 的余量；列号是请求内的逻辑位置。',
 kdaLayers:'35 个 KDA 层的存储序号；通过 mamba_map 对应真实 Layer ID，跳过 7 个 MLA 层。',
 stateSlots:'4 个整请求状态槽，加槽 0 padding；一个活跃请求在本例占用一个槽。',
 localHeads:'本 rank 的 KDA head 数：全局 32 个 head 按 Attention TP 切分。',
 valueDim:'递推矩阵的 Value 方向，128 个通道；存储顺序为 V 在前、K 在后。',
 keyDim:'递推矩阵的 Key 方向，128 个通道；不是上下文长度。',
 convHistory:'短卷积核宽 4，需保留最近 3 个投影输入位置。',
 convChannels:'本地 q/k/v 通道拼接：3 组 × 本地 head 数 × 128；TP4 时共 3072。',
 kvRows:'N 个可用 token 槽，加第 0 padding 页的 P 个槽；物理 loc 索引这一维。',
 latentAxis:'单份合并 latent KV 的存储轴，固定为 1；不能解释成原模型只有一个 Query head。',
 latentWidth:'512 维压缩 latent，加 64 维 RoPE key；前 512 列与后 64 列含义不同。',
 freeEntries:'当前空闲编号个数。P=4 时每项是一个页 ID，可展开为 4 个 loc；P=1 时是一个 token 槽。',
 freeStateEntries:'当前空闲 KDA 槽号个数；已分配给 A 的槽 1 不再在列表内。',
 samplingFields:'9 个打包字段：temperature、top_p、top_k、min_p、penalty index、seed低／高位、logit bias offset／count。',
 },
 pools:{
 request:{why:'并发请求的逻辑位置连续，物理 KV 槽却可能来自不同页。必须把两者连起来，Attention 才能找对历史。',contents:'INT32 的物理 loc。默认 P=4 时，A 的逻辑位置 0、1、2 映射到 loc 4、5、6；不是 token ID，也不是 K/V 数值。',reader:'调度分配路径写映射；Attention metadata / backend 读取它定位历史。',without:'只知道“历史长 3”却不知道去哪 3 个槽读取，可能读到其他请求的数据。'},
 stateMap:{why:'KDA 不为每个 token 长期保留一个矩阵。请求必须能找到属于自己的整套递推状态槽。',contents:'每个 req_pool_idx 对应的 mamba state-slot ID；A 的请求行 4 对应槽 1。两个编号空间不同。',reader:'请求入场分配槽时写入；KDA backend 生成 mamba_cache_indices 时读取。',without:'无法由请求定位自己的 KDA 历史，或错误更新别的请求的槽。'},
 temporal:{why:'KDA 需要把既往 token 的信息压缩进固定形状状态，下一 token 才能延续递推。',contents:'FP32 浮点递推矩阵。每层、每个请求槽、本地每个 head 一张 128×128 矩阵；数值是历史聚合结果，不是训练权重。',reader:'KDA Prefill 写最终状态；Decode kernel 读取旧矩阵并原槽更新。',without:'每轮丢失已有历史；若重新从 prompt 计算，则不能实现这里的递推 Decode。'},
 conv:{why:'KDA 的短卷积跨 token 窗口计算。Decode 只有一个新 token，需要保存此前的投影输入。',contents:'BF16 的最近 3 个位置的 q/k/v 投影向量。conv 列表在本模型只有一块，conv[0] 不是第 0 层；第一维才选择层。',reader:'Prefill / Decode 的短卷积路径读旧窗口，写回滚动后的窗口。',without:'新 token 的短卷积缺少前 3 个位置，结果与连续执行不一致。'},
 mla:{why:'MLA 层仍要访问历史位置。用压缩 latent 与 RoPE key 保留这些历史，而不长期存展开后的每头 K/V。',contents:'BF16 浮点向量，每位置共 576 个元素。kv_buffer 是长度为 7 的列表，i 是 MLA 层的紧凑存储序号。',reader:'各 MLA 层前向写本层当前位置；后续 Attention 读本层已生效的历史。',without:'后续 token 无法读取已有上下文；需要重算历史投影或会失去上下文。'},
 kvAllocator:{why:'有存储空间还不够，必须知道哪些 token 页没有被占用，并避免请求覆盖彼此。',contents:'INT64 空闲页／token 槽编号。它管理可用性，真正的 KV 数值在 MLATokenToKVPool。',reader:'调度的 Prefill / Decode 分配路径申请，结束／回收路径归还；Attention 不把此列表当 KV 读取。',without:'无法安全分配新位置或判断容量耗尽，可能重复分配同一页。'},
 stateAllocator:{why:'KDA 每个活跃请求需要独占状态槽；它的分配单位是整请求状态，不是逐 token 页。',contents:'INT64 的空闲槽号 1..4；分配 A 后剩下 2、3、4。',reader:'HybridReqToTokenPool 入场时申请，释放请求状态时归还。',without:'无法安全复用固定状态容量，可能让两个请求更新同一递推矩阵。'},
 sampling:{why:'批中的每个请求可有不同的采样设置；设备上的采样路径必须按请求行取自己的设置。',contents:'table.values 用 INT32 打包。浮点设置保留 FP32 位模式；seed 是两个 INT32 半部；它不保存模型 logits。',reader:'SamplingParamsPool.admit / write 写入，采样路径按 req_pool_idx 读取。',without:'无法正确按请求应用 temperature、top_p、seed 等参数；并非因此没有 KV。'},
 },
 },
 en:{
 capacityCost:'Preallocated field storage / rank',notAllocated:'This field has not been allocated.',title:'Identify every pool in source',lead:'Native SGLang class and field names remain visible. Select a field for its axes and current contents, or expand every definition.',
 why:'Why it exists',contents:'What it stores',reader:'Writers and readers',without:'Without it',axes:'Axes, left to right',example:'Contents in this snapshot',storage:'Actual field',initialShape:'Initial shape',liveShape:'Current shape',allDefinitions:'Every pool: purpose, axes and contents',ownership:'How the objects compose',
 ownershipNote:'MambaPool is SGLang’s shared state-container class; mamba_cache is its State object, whose temporal/conv fields hold tensors. Using KDA does not make the model a Mamba architecture. HybridReqToTokenPool extends ReqToTokenPool with KDA state and its mapping. HybridLinearKVPool exposes full_kv_pool and that same mamba_pool to attention backends; it does not duplicate KDA storage.',
 modelDifference:'Models choose a history representation: MHA/GQA retain token-addressable K/V, MLA retains latent KV, and KDA needs recurrent matrices plus short-convolution history. Ling3 uses both branches together: MLA uses MLATokenToKVPool and KDA uses MambaPool. Token pages and whole-request state slots have separate allocators. Linear-attention mathematics does not require this container name; another engine may organize state differently.',
 valuesNotComputed:'Real floating-point states are not computed here. Token labels identify vector provenance; version counts report processed length.',
 dynamicList:'free_pages and free_slots shrink and grow. Initial capacity and current list length are shown separately. Their integers are allocatable IDs, not KV or matrix values.',
 extraScope:'These are the primary GPU request/attention-state fields and main sampling table, not every engine allocation. SamplingParamsPool also owns LogitBiasStore, PenaltyStatePool and host mirrors. Logit bias and penalties are disabled here; these are not drawn as another KV copy.',
 axis:{
 requestRows:'Request rows: 4 runnable requests plus padding row 0. The row ID is req_pool_idx, not a token ID.',
 requestWidth:'Positions addressable by one request: context 8 plus P slots of headroom. Columns are request-local logical positions.',
 kdaLayers:'35 KDA storage indices. mamba_map relates them to real layer IDs, skipping 7 MLA layers.',
 stateSlots:'4 whole-request state slots plus padding slot 0. One live request uses one slot in this example.',
 localHeads:'KDA heads on this rank: 32 global heads divided by Attention TP.',
 valueDim:'128 Value channels of the recurrent matrix. Storage is V-major with K last.',
 keyDim:'128 Key channels of the recurrent matrix, not a context-length axis.',
 convHistory:'Convolution width 4 requires the previous 3 projected input positions.',
 convChannels:'Local q/k/v channels: 3 groups × local heads × 128. TP4 gives 3072.',
 kvRows:'N usable token slots plus P slots in padding page 0. Physical loc indexes this axis.',
 latentAxis:'The single merged latent-KV storage axis, fixed at 1. This is not the model’s Query-head count.',
 latentWidth:'512 latent channels plus a 64-dimensional RoPE key. These two column ranges store different representations.',
 freeEntries:'Current free-ID count. At P=4 each page ID expands into 4 locs; at P=1 it names one token slot.',
 freeStateEntries:'Current free KDA slot-ID count. A’s allocated slot 1 is no longer in the list.',
 samplingFields:'9 packed fields: temperature, top_p, top_k, min_p, penalty index, seed low/high, logit-bias offset/count.',
 },
 pools:{
 request:{why:'Concurrent requests have consecutive logical positions but may use scattered physical KV pages. Attention needs the mapping between them.',contents:'INT32 physical locs. At default P=4, A’s positions 0,1,2 map to locs 4,5,6. Neither token IDs nor K/V values.',reader:'Scheduling allocation writes the mapping; attention metadata/backends use it to locate history.',without:'A length of 3 does not identify which 3 slots to read; another request’s data could be accessed.'},
 stateMap:{why:'KDA does not retain a long-lived matrix per token. Each request must resolve its whole recurrent-state slot.',contents:'One mamba state-slot ID per req_pool_idx. A’s row 4 resolves to slot 1; the ID spaces differ.',reader:'Admission writes it; KDA backend metadata resolves mamba_cache_indices from it.',without:'Requests cannot locate their own KDA history and may update another request’s state.'},
 temporal:{why:'KDA summarizes earlier inputs in fixed-shape state so the next token can continue the recurrence.',contents:'FP32 recurrent matrices: one 128×128 matrix per KDA layer, state slot and local head. These are history aggregates, not trained weights.',reader:'Prefill commits final state; Decode kernels read and update the same slot.',without:'Each round loses history, or must recompute from the prompt instead of continuing recurrent Decode.'},
 conv:{why:'The KDA short convolution spans tokens. Single-token Decode still needs preceding projected inputs.',contents:'BF16 q/k/v projections from the previous 3 positions. The conv list has one buffer here: conv[0] is not layer 0; the buffer’s first axis selects the layer.',reader:'Prefill/Decode convolution reads the prior window and writes the shifted window.',without:'The new token lacks the prior 3 inputs and disagrees with continuous execution.'},
 mla:{why:'MLA still accesses historical positions. Latent vectors and RoPE keys retain them without keeping expanded per-head K/V.',contents:'576 BF16 elements per position. kv_buffer is a 7-element list; i is the compact MLA storage-layer index.',reader:'Each MLA layer writes current positions and later reads its own valid history.',without:'Later tokens cannot access context unless historical projections are recomputed.'},
 kvAllocator:{why:'Storage capacity alone does not identify unoccupied pages or prevent requests from overwriting one another.',contents:'INT64 free page/token-slot IDs. Actual KV values reside in MLATokenToKVPool.',reader:'Prefill/Decode scheduling allocates IDs; completion/reclamation returns them. Attention does not read this list as KV.',without:'Safe allocation and exhaustion detection fail; one page could be assigned twice.'},
 stateAllocator:{why:'Each live KDA request needs an exclusive whole-state slot. Its unit differs from token KV pages.',contents:'INT64 free state IDs 1..4. After A acquires 1, the list contains 2,3,4.',reader:'HybridReqToTokenPool allocates at admission and returns slots on release.',without:'Fixed state capacity cannot be safely reused; requests could update the same matrix.'},
 sampling:{why:'Each request in a batch can have different sampling parameters. Device sampling needs per-request settings.',contents:'INT32-packed table.values. Floating fields preserve FP32 bits; seeds use two INT32 halves. It does not store logits.',reader:'SamplingParamsPool.admit/write populates it; sampling indexes by req_pool_idx.',without:'Per-request temperature, top_p and seeds cannot be correctly applied. This is separate from KV availability.'},
 },
 },
};

export const reasoningCopy={
 zh:{
 alternative:'可以怎样替代',tradeoff:'当前做法的代价与收益',condition:'什么条件下需要',
 request:{
 why:'同一请求的逻辑位置连续，KV 的物理位置却由分配历史和前缀复用决定。知道 position 和 page_size，仍不知道“这个逻辑页属于哪个物理 page”。需要保存这份地址关系。',
 alternative:'可以改用“每请求 page table + 页内 offset”，不必使用本类。SGLang 这里选择把结果展开为 req_to_token；两种组织都必须有等价的映射元数据。',
 tradeoff:'展开表占更多 INT32 元数据，换来统一的 request-row → token-loc 索引接口。不同 backend 还会由此生成 kv_indices / block_table；不能据此断言所有场景都更快，或把收益归因于省一次乘加。',
 condition:'并发、非连续页、前缀共享和请求重排时，不能假设 loc = 起点 + position。上方只有一个新请求，映射恰好连续，并不取消一般情况下的地址管理问题。',
 },
 stateMap:{
 why:'req_pool_idx 标识请求表的行，mamba_pool_idx 标识整套递推状态。两种资源分别分配：本例请求行 4 对应 state slot 1，单靠行号不能推出状态地址。',
 alternative:'可以强行让请求行和 state slot 同号，但会绑定两者容量与生命周期。启用缓存、tracking 或状态交接时，状态可能仍被持有，而请求行已经可以复用。',
 tradeoff:'这一层 INT32 间接映射很小，却让请求行与大块 KDA 状态独立管理。它不是另一份矩阵，也不参与逐 token 的 page-offset 运算。',
 condition:'含递推状态的 hybrid 模型需要请求到状态的定位；纯 MLA / MHA 模型没有这套 KDA state slot。上方关闭 tracking 和前缀缓存，保留最简单的独立分配。',
 },
 temporal:{
 why:'下一次 KDA 前向需要“旧状态 + 新输入”。上一轮 kernel 的临时输出若被释放，下轮就缺少递推部分的历史摘要；把当前输入重新投影并不能补回全部历史。',
 alternative:'可以每轮从 prompt 重新执行该层，而不保留最终状态。本例三次前向处理长度 3、4、5，重放共处理 12 个位置；保存状态后处理 3、1、1，共 5 个。这是输入位置数，不是耗时比。',
 tradeoff:'以固定形状、每层每请求每 head 的矩阵换取跨轮递推。内存不随该请求的 context 增长，但随并发 state slot、层数、head 数及 checkpoint 数增长；短上下文时未必比 KV 更小。',
 condition:'这是 KDA 模型计算规则所需的历史。不能给普通 Softmax Attention 加一块矩阵就改成同一个算法；本例的 FP32 state 是运行配置，和 BF16 权重分开。',
 },
 conv:{
 why:'KDA 的短卷积在本层的投影输入上跨 4 个位置运算。Decode 只收到 1 个新输入，还需要此前 3 个投影向量。temporal 是历史聚合矩阵，不能反推出这 3 个有序向量。',
 alternative:'可以保存并重算每层前几个位置的投影输入；仅保留 token ID 还不够，还要得到该层的 hidden state。保留短窗口直接避免这条重算路径。',
 tradeoff:'只保留固定的 3 个位置，并在 Decode 后滚动更新。conv 和 temporal 保存不同的信息；它们不是重复缓存，也不能互相顶替。',
 condition:'Ling3 配置使用宽度 4 的 short convolution。没有该卷积或核宽为 1 的架构不需要同样的 3-position 历史。',
 },
 mla:{
 why:'新 query 会改变对每个历史位置的权重，上一轮 Attention 输出不足以回答下一轮 query。MLA 因此仍保留逐位置历史，只把表示改成 latent + RoPE key。',
 alternative:'可以重算历史投影，或保存展开后的每头 K/V；前者增加计算，后者增加存储。不能随意丢掉逐位置历史并改用 KDA state，那会改变模型的计算规则。',
 tradeoff:'每个有效位置、每个 MLA 层保留 576 个 BF16 元素。pool 预留容量，position 生效才增加有效历史；context 变长仍要使用更多 loc，不是固定大小的递推矩阵。',
 condition:'Ling3 的 7 个 MLA 层走这条分支；35 个 KDA 层走 MambaPool。MHA/GQA 模型改用相应 K/V 存储，不能照搬这个 latent shape。',
 },
 kvAllocator:{
 why:'“某请求不再用某 page”不意味着它已空闲：其他请求或 Radix cache 仍可能持有它。必须维护可分配性，并与缓存的引用／回收流程协作，避免重复分配和提前覆盖。',
 alternative:'可以使用位图、空闲队列或其他 allocator。仅扫描活跃请求的 req_to_token 不足以判断缓存仍持有的 page；删掉本类时必须补上等价所有权管理。',
 tradeoff:'以空闲 ID 列表与回收元数据管理真实存储。page_size 大可减少分配单位数，也会保留未写入页尾；图中 loc 7 的斜纹就是这种容量代价。',
 condition:'P=1 使用 TokenToKVPoolAllocator，P>1 使用 PagedTokenToKVPoolAllocator。空闲编号不是 KV 内容；token 页耗尽与 KDA state slot 耗尽是两种独立失败。',
 },
 stateAllocator:{
 why:'每个活跃 KDA 请求需要可写的整套 state slot。两个请求即使复用相同前缀，继续 Decode 时也不能无条件写同一个矩阵，否则彼此会污染历史。',
 alternative:'可以逐请求动态分配状态张量，或换一种 slot 管理器。仍需独占可写状态、跟踪缓存持有者并正确释放；删除这个类不能删除这些约束。',
 tradeoff:'预分配状态容量后，接入请求只领取编号，释放后复用。代价是提前保留大块矩阵存储并限制并发。即使 MLA 还有 free_pages，state slot 不够也不能安全接入下一条 KDA 请求。',
 condition:'它按整请求状态分配，不能按 token page 计算需求。tracking、投机和缓存 checkpoint 可额外消耗 slot；上方关闭这些条件，所以 A 只领取 1 个。',
 },
 sampling:{
 why:'采样参数属于请求，而当前 batch 的顺序会变化。若 A/B 的 temperature 不同，下一轮 batch 变为 B/A，就不能把“batch 第 0 项的旧设置”直接沿用。',
 alternative:'每轮在 CPU 重排参数并重新传入 GPU 也能正确采样。常驻表不是采样数学的必要条件，而是减少反复组织／搬运并适配设备执行的一种实现。',
 tradeoff:'admit/write 按 req_pool_idx 写入，gather 按本轮请求行选列，参数就能跟着请求而非 batch 下标。INT32 打包让不同逻辑类型共用一张可 gather 的表；它不保存 logits 或 KV。',
 condition:'批中请求有独立参数且会动态调度时尤其有用。单请求或每次都显式传参的实现可以使用别的组织方式；不能把它的必要性与跨轮历史矩阵等同。',
 },
 },
 en:{
 alternative:'Possible alternative',tradeoff:'Cost and benefit of this choice',condition:'When it is needed',
 request:{
 why:'Logical positions are consecutive, but physical KV pages depend on allocation history and prefix reuse. Position plus page size cannot identify which physical page belongs to a logical page. That relation must be recorded.',
 alternative:'A per-request page table plus in-page offset is valid. SGLang here expands the result into req_to_token. Both organizations need equivalent address metadata; this specific class is not the only solution.',
 tradeoff:'The expanded INT32 table uses more metadata for a uniform request-row → token-loc interface. Backends may derive kv_indices or block_table from it. This does not prove a universal speed advantage or reduce the argument to one saved multiply-add.',
 condition:'Concurrency, scattered pages, prefix sharing and batch reordering invalidate loc = base + position. This example’s single fresh request happens to have consecutive locs.',
 },
 stateMap:{
 why:'req_pool_idx identifies a request-table row; mamba_pool_idx identifies a whole recurrent-state slot. They allocate independently: row 4 resolves to state slot 1 here.',
 alternative:'Coupling the IDs would also couple capacities and lifetimes. With caching, tracking or state handoff, state may remain held after its request row can be reused.',
 tradeoff:'A small INT32 indirection decouples request rows from large KDA state allocations. It is not a second matrix or token page-offset calculation.',
 condition:'Hybrid recurrent models need request-to-state resolution. Pure MLA/MHA models have no KDA state slots. Tracking and prefix caching are off in the main example.',
 },
 temporal:{
 why:'The next KDA forward requires old state plus new input. Freeing the previous kernel’s temporary result removes its history summary; projecting only the current token cannot reconstruct that history.',
 alternative:'Replay the layer from the prompt on every round. Lengths 3,4,5 process 12 positions; retaining state processes 3,1,1, or 5 positions. These are input counts, not a timing ratio.',
 tradeoff:'Fixed-shape matrices per layer, request slot and head enable recurrent continuation. Memory grows with slots, layers, heads and checkpoints, not that request’s context length. It need not beat KV storage at short contexts.',
 condition:'This history belongs to KDA’s computation. Adding a matrix to Softmax Attention does not make it the same algorithm. Runtime FP32 state is configured separately from BF16 weights.',
 },
 conv:{
 why:'The width-4 KDA convolution operates on this layer’s projected inputs. Single-token Decode still needs the previous 3 projected vectors. The aggregated temporal matrix cannot reconstruct that ordered window.',
 alternative:'Retain and recompute preceding layer projections. Token IDs alone are insufficient: this layer’s hidden inputs are also required. A short persistent window avoids that replay path.',
 tradeoff:'Retain only 3 positions and shift after Decode. conv and temporal preserve different information, so neither substitutes for the other.',
 condition:'Ling3 uses a width-4 short convolution. Architectures without it, or with width 1, do not need this same 3-position history.',
 },
 mla:{
 why:'A new query changes the weighting of historical positions. The previous attention output cannot answer every future query. MLA retains position-addressable latent history plus RoPE keys.',
 alternative:'Recompute historical projections, or retain expanded per-head K/V. One adds compute, the other storage. Replacing it with KDA state would change the model computation.',
 tradeoff:'Each valid position in each MLA layer retains 576 BF16 elements. Capacity is preallocated; valid history grows only after a forward. Longer contexts still occupy more locs.',
 condition:'Ling3’s 7 MLA layers use this branch; 35 KDA layers use MambaPool. MHA/GQA models need their corresponding K/V representation rather than this latent shape.',
 },
 kvAllocator:{
 why:'A page no longer used by one request may still be held by another request or the Radix cache. Allocatable ownership must coordinate with cache references/reclamation to avoid aliasing live storage.',
 alternative:'A bitmap, free queue or another allocator can work. Scanning only active request mappings cannot identify every cache-held page. Equivalent ownership management is still required.',
 tradeoff:'Free-ID and reclamation metadata manage real storage. Larger pages reduce allocation units but reserve unwritten tails: the hatched loc 7 makes that capacity cost visible.',
 condition:'P=1 uses TokenToKVPoolAllocator; P>1 uses PagedTokenToKVPoolAllocator. Free IDs are not KV values. KV-page and KDA-slot exhaustion are independent.',
 },
 stateAllocator:{
 why:'Each live KDA request needs writable whole-state storage. Even requests sharing a prefix cannot blindly update the same recurrent matrix during their separate Decode continuations.',
 alternative:'Allocate tensors per request or use another slot manager. Exclusive writable ownership, cache holders and correct release remain necessary constraints.',
 tradeoff:'After state preallocation, admission acquires IDs and release enables reuse. The cost is reserved matrix storage and bounded concurrency. Free MLA pages do not compensate for exhausted KDA slots.',
 condition:'Its allocation unit is whole-request state, not token pages. Tracking, speculation and checkpoints can consume extra slots. They are off above, so A takes one.',
 },
 sampling:{
 why:'Sampling settings belong to requests, while batch order changes. If A/B have different temperatures and the next batch is B/A, reusing old settings by batch index would mix them.',
 alternative:'Reorder settings on the CPU and upload them every batch. A resident table is not mathematically necessary for sampling; it is one device-execution and data-organization choice.',
 tradeoff:'admit/write stores by req_pool_idx; gather selects the current batch’s request columns. INT32 packing gives mixed logical types one gatherable representation. The table stores neither logits nor KV.',
 condition:'Especially useful for dynamically scheduled requests with independent settings. A single-request or explicitly parameterized implementation may organize them differently. Its role differs from indispensable recurrent history.',
 },
 },
};
export function reasoningMetrics(m,id){
 const p=m.ranks[0].pools.find(p=>p.id===id);
 return {capacityBytes:p.capacityBytes,perLayerStateBytes:m.heads*128*128*4,perLayerConvBytes:3*3*m.heads*128*2,perMlaTokenBytes:576*2};
}
