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
