// Independent addressing example, not another allocation in the main no-prefix scenario.
export const ADDRESS_LAST=3;
export const ADDRESS_PAGES=Object.freeze([3,1]);
export const ADDRESS_LOCS=Object.freeze([12,13,14,15,4,5]);
export function deriveAddressState(rawStep=0,rawPosition=4){
 const step=Math.max(0,Math.min(3,Math.trunc(Number(rawStep)||0))),position=Math.max(0,Math.min(5,Math.trunc(Number(rawPosition)||0)));
 const pageIndex=Math.floor(position/4),offset=position%4,page=ADDRESS_PAGES[pageIndex],loc=page*4+offset;
 return {step,position,pageIndex,offset,page,loc,requestRow:4,pageSize:4,done:step===3,addressKnown:position<4||step>=1,
  mapping:step>=2?[...ADDRESS_LOCS]:Array(6).fill(null),prefix:step>=0?[12,13,14,15]:[],suffix:step>=1?[4,5]:[],
  slots:Array.from({length:16},(_,id)=>({id,kind:id<4?'padding':id<8?(step>=1?'suffix':'free'):id<12?'other':'prefix',active:step===3&&id===loc,hasKV:id>=12,allocated:id>=12||(step>=1&&id>=4&&id<8)}))};
}
export const slotCopy={
 zh:{
 existingTarget:'本例查询已有前缀的 KV loc',newTarget:'这是新输入的待写 loc，尚无有效 KV',awaitLookup:'第 4 步沿映射定位目标',title:'slot 到底指什么',lead:'slot 是存储槽的泛称，要看源码所在的对象。下面三个编号空间不能互换；KV loc 是 buffer 的行号，不是 CUDA 字节指针。',
 terms:[['req_pool_idx','ReqToTokenPool 的请求行号。A 使用行 4；它不是第 4 个 token。'],['loc / out_cache_loc','MLA KV 的物理 token 槽号；out_cache_loc 给出本轮新输入的写入位置。'],['mamba_pool_idx / mamba_cache_indices','单请求的 KDA state slot 编号／本批各请求的状态槽号向量；向量元素仍是 slot ID，不是 batch 下标。本例 A 使用 slot 1。']],
 labTitle:'可以由 page table 算 loc，为什么还保存 req_to_token？',labScope:'独立定位小实验：这里开启前缀复用，使用非连续的 page 3 和 page 1；不改变上方关闭前缀缓存的池演示。只演示 KV 定位，Ling3 复用还必须恢复对应的 KDA state。',
 reset:'重置地址实验',play:'播放地址实验',pause:'暂停地址实验',next:'地址实验下一步',choose:'选择请求内 position',
 phases:['准备阶段匹配前缀','为后缀领取新 page','写入请求映射','按 position 查出 KV loc'],
 details:['Radix 匹配 token 前缀，找到已有 page 3 的 loc 12..15。它判断哪些历史可复用；没有重算这些 KV。','allocator 给后缀领取 page 1，本轮 out_cache_loc=[4,5]。新位置还没有有效 KV；分配不等于前向写入。','把命中前缀的 loc 与新 loc 拼入 req_to_token[4,:]。写的是整数索引，复用前缀不在这里复制一份 KV 数值。','从请求映射生成 backend 所需索引。两级 page table 也能给出相同 loc；关键是先保存 page 归属，不能仅凭 position 猜地址。'],
 row:'req_to_token[4, :]',pageTable:'另一种组织：每请求 page table',flatTable:'当前路径：展开的 token-loc 表',physical:'MLATokenToKVPool 的物理 loc 示意',free:'空闲 page',prefix:'已有前缀 KV',suffix:'新分配槽，尚未写入',other:'其他请求／缓存占用',padding:'padding',
 conclusion:'req_to_token 的价值是统一、可批量索引的地址关系，不是省掉一个乘法。代价是展开表占用更多元数据；backend 仍可能由它构造自己的 block_table / kv_indices。',
 radixBoundary:'本例在准备阶段查前缀；普通 Attention 读取每个历史位置时无需逐项走 Radix Tree。后续新 token 由 allocator 分配并追加映射；chunk、重调度或回退等准备边界可能再查前缀。',
 source:'映射写入与 Decode 追加的源码',formulaLead:'p 是请求内 position，P=4；b 是逻辑页序号，o 是页内偏移。page_table[b] 才是物理 page ID。'
 },
 en:{
 existingTarget:'Locate existing prefix KV',newTarget:'New-input destination: no valid KV yet',awaitLookup:'Locate the target at step 4',title:'What does slot mean?',lead:'Slot is a generic storage term whose meaning depends on its owning object. These ID spaces differ. A KV loc indexes a buffer row; it is not a CUDA byte pointer.',
 terms:[['req_pool_idx','A request row in ReqToTokenPool. A uses row 4, not token 4.'],['loc / out_cache_loc','Physical MLA token-slot IDs. out_cache_loc provides destinations for the current forward inputs.'],['mamba_pool_idx / mamba_cache_indices','Per-request KDA state-slot ID / batched state-slot IDs. Vector elements are slot IDs, not batch positions. A uses slot 1 here.']],
 labTitle:'A page table can compute loc. Why retain req_to_token?',labScope:'Independent addressing example: prefix reuse is enabled and pages 3 and 1 are nonconsecutive. This does not change the main no-prefix timeline. Only KV addressing is shown; Ling3 reuse must also restore corresponding KDA state.',
 reset:'Reset addressing example',play:'Play addressing example',pause:'Pause addressing example',next:'Next address operation',choose:'Select request position',
 phases:['Match a prefix during preparation','Allocate a suffix page','Populate the request mapping','Resolve KV loc from position'],
 details:['Radix matching finds existing prefix locs 12..15 in page 3. It determines reuse without recomputing those KV values.','The allocator gives the suffix page 1: out_cache_loc=[4,5]. These new slots have no valid KV yet; allocation is not forward write-back.','Combine prefix and new locs in req_to_token[4,:]. These are integer indices; populating the row does not copy prefix KV values.','Prepare backend indices from the mapping. A two-level page table can resolve the same loc. Physical-page ownership must be recorded before position can resolve an address.'],
 row:'req_to_token[4, :]',pageTable:'Alternative: per-request page table',flatTable:'Current path: expanded token-loc table',physical:'Physical locs in MLATokenToKVPool',free:'Free page',prefix:'Existing prefix KV',suffix:'New slots; unwritten',other:'Held by other requests/cache',padding:'Padding',
 conclusion:'req_to_token provides a uniform, batch-indexable address relation, not merely one saved multiply. Expanded metadata costs more storage; backends can still derive their own block_table / kv_indices.',
 radixBoundary:'This example matches during preparation. Ordinary attention does not traverse Radix for every historical position. Allocators supply new token locs and append mappings; chunk, rescheduling or rollback preparation may match again.',
 source:'Source: mapping writes and Decode append',formulaLead:'p is request-local position and P=4. b is the logical page index; o is the in-page offset. page_table[b] supplies the physical page ID.'
 }
};
