# 独立结果审查：KV 请求、逐层缓存与 TP4 合并

最终结论：**本轮独立结果复核通过，未发现尚未关闭的 P2 问题。** 这是对实际读者理解和本次交互合同的判断；不替代作者自己的完整渲染矩阵、构建检查和 owner reader pass。

审查者独立阅读实现、固定版本原码和真实 Chrome 页面，仅修改本审查记录。当前请求追加的目标是：无缓存/有缓存时，在请求自身的泳道中展开相应 MLA、KDA 层的缓存读写；同时看清 TP4 每卡、当前层、所有输入 token 和结果如何融合。先前的就地源码/shape 弹窗与初始化独立泳道要求继续适用。

## 实际覆盖

- 页面：`#ling3adaptation?section=ling-kv`。
- 实际路径：页面标题/执行条件 → 初始化线 → 请求输入、前缀、地址、Embedding → 42层位置与当前层 → TP4分工 → 选中GPU的本地缓存/核函数 → 四份投影与合并输出 → 下一层入口 → 42层完成条件 → LM head、输出和页尾边界。
- 分支：warm KDA短卷积/递推/投影，cold KDA与MLA三阶段、MLA的五个query因果历史，GPU3观察视角，Layer0→1返回，warm MLA读取，缺KDA checkpoint的kv_only分支。实际打开合并解释弹窗并阅读三组固定版本原码与shape。
- 修复后重新从首屏连续读到footer，实际打开了冷请求五行合并、暖请求单行合并及上下文全页截图。截图在本次CUA工具结果中可复查；不是仅保存但未查看。最终页无页面横向溢出、无KaTeX错误，临时标签的console warn/error为空。
- 本次独立浏览器覆盖为中文/System-Light桌面。未独立重复英文、Dark和窄屏矩阵，不据此宣称这些维度已通过；由作者的相应证据承担。

## 固定版本核对

只读源 `sglang` HEAD 是 `49c9d75462ff8b7192c20f117bbd861d4dffd3ad`。最新 `kv-journey-source.json` 共31条entry；独立比较所有segment的起始行和原始文本，以及对应整文件SHA256，全部一致。

额外直接读了Bailing decoder的 `attn_boundary.prepare → attention → attn_boundary.finish → ffn_boundary.prepare → mlp → ffn_boundary.finish`，KDA按attention-TP切head和两种attention的RowParallel输出投影，以及 `UnreducedOutput.complete()`。据此确认：

- 本图DP1/PP1、Attention TP4条件下，32个head分为四组8个；不是把不同decoder层分给不同卡。
- KDA按head保存本层conv/temporal；MLA分query heads，每卡保留完整512维latent和64维位置Key。
- 每卡的输出投影对相同token行产生2560列的部分贡献，跨卡相加不会把token行相加或拼成10240列，缓存也不参与该求和。
- 图把合并定义为逻辑求和边界，并保留可延后/融合的条件；没有声称实际实现每层在固定时刻必定单独发一次NCCL AllReduce。
- 未发现35 KDA/7 MLA、TP4本地8head、V/K128、短卷积历史3、3072本地Q/K/V通道、MLA576或dtype的中央技术矛盾。容量缩小及未执行真实H20推理的边界仍可见。

## 新发现、实际复现与关闭

### R1 · P2 · 投影与求和处丢掉输入token行（已修并实看通过）

复现旧状态：选择冷请求 → Layer0或Layer5 → “3 · 投影与求和”。此前四张投影卡仅写“部分结果·2560”，主合并区仅有公式和文字。五个输入token的行身份消失，主图不能判断五个token是否被错误聚成一个向量；必须进弹窗才能发现shape为 `[5,2560]`。这与本次明确要求“所有输入token、如何融合”不符。

修复后实际观察：冷请求四份partial各画A、B、C、D、E五个激活行块，并标 `[5,2560]`；合并输出仍为五行，明确“各自合并四卡的同一行，保留5行”。暖命中时四份partial和输出都只保留E一行，shape同步为 `[1,2560]`。这修复了输入→本地head→投影→合并的行对应关系；小格明确为通道结构，未冒充实际浮点结果。

### R2 · P2风险 · 当前层详情出口易读成直接进入LM head（已修并实看通过）

此前Layer0合并下方的连接直接通向LM head，虽然“进入Layer1”按钮本身正确，仍容易把当前层详情当成完整decoder。现已在出口明确写“完成全部42层后，才取最后位置计算logits”，当前层下一步仍实际进入下一层。独立点击Layer0的“进入Layer1·KDA”，读回为Layer1、进度2/42；最终暖Layer5→Layer6的入口也保留。

## 当前读者能重构的答案

初始化创建两种历史所需的数值存储和独立编号管理；它与请求运行是同级泳道。一个请求能否跳过前缀，不只看MLA页是否存在，还必须恢复同长度的KDA快照。warm复用ABCD后，只把E的激活送入每一个decoder层；cold或缺KDA checkpoint时，A到E的全部五行都要运行。

同一层内四卡读取同一组token的完整输入宽度，各算自己的8个head。KDA从请求到slot的映射找到本层工作状态，短卷积和递推分别更新最近投影窗口与历史矩阵；共享checkpoint保持不变。MLA使用本层位置表和物理loc读取latent/位置Key，每个query仅能访问自己及更早的位置。cold MLA页面实际可见A→A、B→AB、C→ABC、D→ABCD、E→ABCDE；warm只剩query E，但仍读ABCD加E的五条记录。

各卡o_proj把本地head贡献投影成同一token行、同一2560列坐标，再逐元素相加。冷请求因此保留五行，warm保留一行；求和对象是激活，MLA页和KDA状态仍留在各卡。残差、归一化和FFN完成后才进入下一层，全部42层完成后才计算logits和采样。这个解释不能直接推广到不同PP/DP布局、缺状态的前缀或默认ragged冷Prefill分支；页面已经给出这些条件。

### 中央机制审计

| 读者需理解 | 实际可见证据 | 判断 |
|---|---|---|
| 初始化与请求不是包含关系 | 两条同级独立区域；请求内按当前阶段展开实际资源 | 通过 |
| 缓存命中改变新输入，而不是跳过后续层 | warm仅E；cold/kv_only均ABCDE；当前42层位置保留 | 通过 |
| TP4是同层head分工 | 四卡0–7/8–15/16–23/24–31和相同当前层；GPU3本地视角可切换 | 通过 |
| 两种缓存的访问单位不同 | KDA的slot/conv/temporal；MLA的逐loc记录和query因果历史 | 通过 |
| 融合保留每个token的身份 | 四份逐tokenpartial与对应逐token结果，五行/一行shape随场景变化 | 通过 |
| 本层之后仍有剩余层 | 实际下一层跳转与“全部42层后才进head”的明确出口条件 | 通过 |

## 先前同一审查的历史

本记录先前审查过就地弹窗版本：24个旧卡片入口均实际打开/关闭，四项解释与原码齐全；分配与绑定卡包含两个shape与四份原码；滚动弹窗后Escape关闭保留页面位置、步骤和焦点；池卡主体可直接打开。该阶段曾发现并复核关闭：无checkpoint却画共享COW、分配卡下钻范围过窄、池卡仅标题可点、MLA读地址误用本轮out_cache_loc，以及Sampler错误显示读入E而不是logits。这些是修复历史，不是当前未解决问题；旧24入口总数和旧布局矩阵不冒充本次扩展后的完整覆盖。

最终限制：本图展示来源、形状、执行依赖与逻辑求和，不执行真实权重/浮点Attention或测量通信性能。本次新要求涉及的核心读者结果在实际桌面路径上已成立。独立复核没有改实现，也不取代作者完整双语/主题/宽度验收。

复核记录完成于 2026-12-13T09:41:56.843852+00:00。当前输入摘要：

- `KVJourney.jsx`：`718b2857e90b7d5458ce294d4217cdd3d8dff409b01ee438d9775fe757cbe850`
- `KVRuntimeFlow.jsx`：`17eb6571559efedce64ac2d85dc9479e4344d3b4a0e749067209dfa0b7406f41`
- `KVInspector.jsx`：`ff9fdcecdb4a4ebd728d4b34fd1a79b6fe62adabc20093cafd24bbe3d65fecf7`
- `kv-inspector-model.js`：`bbb69fa260018f766ba3566baa3f0f08099dd9ec7a12734ef80015abe3cf563a`
- `kv-inspector-content.js`：`f43f9d49f22066ec260199626d85fece1b84957089561b32e0beca5ac2da7050`
- `kv-flow-content.js`：`bd6e4866d2b4d3657653f8f98f6798158079d82e8149867da4286e95bdde30dc`
- `kv-journey-model.js`：`ea4dcbcd6613f0a6e7285bf2ad3b80ddc946f7833739af4d92d54265262f87f4`
- `kv-journey-source.json`：`0dfdc52e19e223e8b3e8b4ef1499f95fdc03284aab66778f529af01d619f75b4`

## 增量复核：统一竖向顺序

2026-12-13T09:45:43.878094+00:00，独立Chrome临时tab1593375734，中文/System-Light、1920×992。实际观察输入到Embedding的各卡同一左边界且top递增；末尾明确竖排为LM head → 采样 → 输出，两段连续向下连接。点击采样定位后，只有采样卡承载F，LM head保留logits、输出仍等待；下一步才进入输出F并出现回输入的反馈路径。Decode结束仍输出待采样logits，未凭空生成新token。实际打开了采样/输出两张当前截图；无页面横溢出或KaTeX错误。此次增量通过，未发现新的实质问题。该段为后续布局/阶段调整的最新证据，前面的输入hash保留为上一轮审查快照；完整响应式终验由作者另行执行。
