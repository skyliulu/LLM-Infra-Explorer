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
