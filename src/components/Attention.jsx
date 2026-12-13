import PracticeBridge from './transformer-lab/PracticeBridge';
import React, { useMemo, useState } from 'react';
import {ChevronLeft,ChevronRight,RotateCcw} from 'lucide-react';
import {ArrowRight} from './diagram/DiagramArrow';
import ChapterIcon from './ChapterIcon';
import { useLanguage } from '../lib/LanguageContext';
import { useExperimentState } from '../lib/ExperimentContext';
import { MathFormula } from './linear-attention/MathFormula';
import { VectorPlane } from './RoPE.jsx';
import {Formula,Matrix,VectorCells} from './attention/AttentionPrimitives';
import SGLangKnowledgeGroup from './attention/SGLangKnowledgeGroup';
import AttentionHistory from './attention/AttentionHistory';
import { format, pairTex, vectorTex } from './rope/model';
import { ATTENTION_DEFAULTS, FORMULAS, deriveAttentionModel, deriveKeyInspection, deriveProjectionInspection, deriveScalingComparison, deriveVarianceExplanation } from './attention/model';
import './attention/attention.css';

export const i18n = {
  zh: {
    formulaTitle: '从完整 Attention 公式开始', formulaLead: '先看标准计算式，再按数据依赖展开：生成 Q/K/V，算出读取权重，再用权重汇总 V。后文各节就是这条公式的逐步计算。',
    formulaScope: '这里先展开一个头；多头各自计算后，再拼接并乘输出投影。softmax 对每一行分别归一化。启用 RoPE 时，公式中的 Q/K 使用旋转后的向量；下方开关用于比较不同设置。',
    formulaInputs: '先由同一份输入 H 得到', formulaMerge: '最后合并所有头', formulaH: 'token 的输入表示', formulaQK: '决定匹配分数的查询和键', formulaV: '实际读取与汇总的内容', formulaD: '每个头的 Q/K 分量数', formulaM: '规定哪些 token 可被读取', formulaO: '一个头汇总后的内容', formulaY: '多头合并后的最终表示',
    formulaProjectionStep: '生成 Q/K/V 与分头', formulaRoPEStep: 'RoPE（下一章）', formulaDotStep: '点积打分', formulaScaleStep: '控制分数尺度', formulaMaskStep: '限制可读位置', formulaSoftmaxStep: '归一化为权重', formulaValueStep: '用权重汇总 V', formulaMergeStep: '合并多个头',
    sourceQKV: 'SGLang 源码：合并 QKV 投影', sourceRoPE: 'SGLang 源码：位置怎样进入 Q/K', sourceAttention: 'SGLang 源码：KV 缓存与注意力调用', sourceOutput: 'SGLang 源码：多头结果怎样送入输出投影',
    sourceContext: 'SGLang v0.5.6 · LlamaAttention。这里按单卡、Q 头数等于 KV 头数、无偏置/未量化、普通全维 RoPE 来对应本页 MHA；代码展示推理过程，不执行训练或 GPU 内核。源码对应启用 RoPE、因果掩码和标准缩放的状态；关闭这些开关属于数值对照，不代表这段 Llama 源码也关闭了相应操作。',
    sourceProjection: 'hidden_states 对应 H。qkv_proj 把三次投影合成一次线性计算，再沿最后一维拆出 Q、K、V；QKVParallelLinear 还负责按头做张量并行分片。这里固定单卡。',
    sourceWeight: '未量化且不走 AMX 的分支最终调用 F.linear。PyTorch 的权重按“输出维 × 输入维”存放，因此与上方按“输入维 × 输出维”写的参数矩阵互为转置。',
    sourceRoPECache: 't 是位置序号，inv_freq 是每组分量的频率。外积先得到“位置 × 频率”的角度表，再预计算 cos/sin；forward 按 positions 取出对应行，对每个头使用。',
    sourceRoPEMath: '下面展开的是 PyTorch 可读实现：无需为每一对分量构造旋转矩阵，两个逐元素乘加就得到旋转结果。Llama 的调用只传 Q、K，V 保持原样。',
    sourceRoPELayout: 'Llama 默认 NeoX 风格：前半与后半的对应分量配对；另一分支按相邻分量配对，与本页多频率示意相同。二维时两者一致，高维时必须遵循模型权重的布局。',
    sourceRoPEDispatch: '注意力选 torch_native 后端，并不意味着 RoPE 也走 native。普通 CUDA 路径会调用融合旋转内核；这里用 native 函数对照公式。',
    sourceCache: '以 torch_native 后端的 extend 路径为例：先把旋转后的 K 和原始 V 写入 token_to_kv_pool，再按请求的位置索引读出历史 K/V。q_ 和 o_ 的 view 把扁平特征解释成各个头。',
    sourceScale: 'LlamaAttention 在初始化时设置缩放系数，并传入 RadixAttention；head_dim 就是本页的每头维度。',
    sourceSDPA: '后端将每个请求的 Q 和缓存中的 K/V 交给 PyTorch SDPA：scale 对应头维度的负二分之一次方，is_causal 对应上方的 M；算子完成点积、缩放、掩码、softmax 与加权 V，不保证显式生成每张中间矩阵。',
    sourceSDPABoundary: '本页数值例子对应单请求、无已缓存前缀的因果 extend。decode 的 Q 长度为 1，历史 K/V 已由请求索引限定，源码调用采用 causal=False。FlashInfer 等后端使用其他实现，计算接口相同。',
    sourceOutputMeaning: 'attn 已返回按头排列的扁平输出，相当于上方 C；这里不必再写一次 torch.cat。o_proj 对应 W_O，把各头内容混合成 output。',
    sourceMore: '查看调用实现', sourceCuda: 'CUDA 旋转入口', sourceLicense: '源码署名与许可', sourceRevision: '固定提交', mergeHeads: '各头分别读取', mergeProjection: '拼接后做输出投影',
    ropeCalculation: 'RoPE：把位置变成 Q/K 的旋转', ropeAcronym: 'RoPE 是 Rotary Position Embedding，中文叫旋转位置编码；名称中的 E 是 Embedding（编码）。',
    ropePurpose: '仅比较内容向量时，同样的 Q、K 放在不同位置也会得到同样的点积。RoPE 按 token 位置旋转 Q、K，让后续打分同时受内容和相对位置影响；V 不旋转。',
    ropeSymbols: 'R 是二维旋转矩阵，θ 是这组分量每前进一个位置增加的角度。位置乘 θ 得到实际角度 α。本例每头只有一对分量，θ 为每个位置 1 弧度；多频率在后面展开。',
    ropeUse: '在本次 Attention 中使用 RoPE', ropePreview: '当前开关关闭：下面仍算出“启用 RoPE 时”的结果供检查；下一步点积继续使用原始 Q/K。打开开关后，旋转结果才送入后续计算。', ropeApplied: '当前已启用：下面算出的旋转结果会送入下一步点积。',
    queryRow: 'Q 来自哪一行', keyRow: 'K 来自哪一行', ropeAngle: '位置 → 角度', ropeComponents: '把三角值和原分量代入', ropeBeforeScore: '旋转前的点积', ropeAfterScore: '旋转后的点积', ropeActualScore: '本次实际送往缩放的点积',
    ropeRounding: '向量在这里竖写，便于左乘旋转矩阵。角度用弧度，显示值经过舍入；计算始终使用完整精度。',
    stdTitle: '标准差衡量分数的波动', stdMeaning: '固定向量长度，观察多次输入得到的分数 z。先算均值 μ，再把每次偏差平方、取平均，最后开平方。平方让正负偏差不会抵消；开平方把单位变回原来的分数。',
    stdDenominator: '这里 T 是观察的分数个数，用来求平均；d 是每个 Q/K 向量的分量数。增加向量维度，并不等于在这个公式里增大 T。',
    stdDeriveTitle: '正负抵消后，波动怎样增长', stdDerive: '点积把每一维的乘积相加，有正有负，所以分数不会稳定地随维度成倍增长。在这些假设下，相加的是方差：每项贡献 1，d 项就是 d；标准差再开平方，得到根号 d。',
    stdSquare: '平方的是偏离均值的幅度。把一个和展开平方，会出现交叉项；独立且均值为零时，交叉项平均为零。因此平均平方偏差随维度线性增长，不是按维度的平方增长。',
    stdIntuition: '例如维度从 1 增到 4，典型波动从 1 增到 2。除以 2 就调回 1；直接除以 4 则压到了 0.5。我们想稳定波动尺度，而不是把点积求平均。',
    stdExampleTitle: '两维手算', stdExample: '每项独立地以相同概率取 −1 或 1。两项相加只有下面 4 个等概率结果，均值为 0；这是可能结果的枚举，不是上方 4 个 token 的分数。',
    stdGrowth: '维度增加时，变化的是未缩放的波动尺度', stdGrowthNote: '下表沿用同一分析假设，不改变上方固定的两维注意力例子。除以维度本身会把标准差继续压小；除以维度的平方根则保持为 1。',
    generateQ: '生成 Q：查询的匹配特征', generateK: '生成 K：供查询匹配的特征', generateV: '生成 V：被读取和汇总的内容',
    meaningQ: 'Q 的每一行描述这个 token 用什么特征去匹配其他 token；它由输入乘 WQ 得到，不是原始输入本身。',
    meaningK: 'K 的每一行提供这个 token 可被匹配的特征。Q 与 K 的点积决定读取它的倾向，尚不是最终权重。',
    meaningV: 'V 的每一行是这个 token 提供的内容向量。后面真正被加权相加的是 V；Q、K 负责决定权重。',
    splitTitle: '什么叫分头：同一批 token，多套独立的注意力',
    splitWhat: '一个头是一套独立的匹配、权重和内容汇总计算。每个头都处理全部 token，分开的是投影后的特征列。',
    splitWhyLabel: '为什么要多个头', splitWhy: '单头的所有 V 分量共用一套 token 权重。多头使用各自的 Q/K/V 和 softmax，让不同特征组能从不同 token 读取内容，最后汇总。多头首先是模型的表达方式；单张 GPU 也能计算多个头。',
    splitHowLabel: '本例怎么拆', splitNote: 'Q、K、V 都有 4 列：前两列交给头 0，后两列交给头 1，每个头保留全部 4 行。点击 Q / K / V 检查同一拆分，点击头卡片选择后续计算。',
    splitParameters: '每个头都用自己的参数投影完整的 H。实现时把各头参数按列拼成大 W，一次乘完再拆列，与分别投影等价。',
    splitSoftmax: '这个等价只适用于投影。后面每个头分别做 softmax、分别汇总自己的 V。先把各头点积分数相加再做一次 softmax，通常会得到不同结果；最后拼接的是各头输出 O。',
    headsTrainingTitle: '各头独立读取，共同训练', headsTraining: '训练前就确定头数和每头维度。所有头的输出一起经过输出投影和后续网络，最终损失的梯度同时更新各头的 Q/K/V 参数及输出投影。大矩阵只是合并存储和计算的方式：从训练开始就按头分别算注意力，不是训练完一个大头再切开。',
    selectedHead: '下面继续计算的头', headColumns: '按特征列分组', headZeroColumns: '头 0 · 第 0、1 列', headOneColumns: '头 1 · 第 2、3 列',
    scoreTitle: 'Q 乘 K 的转置，得到匹配分数', scoreLead: '一行 Q 与每一行 K 分别做点积，一次得到这个查询对所有 token 的匹配分数。',
    transposeMeaning: 'K 原来每行放一个 token。转置只把行列互换，让每个 K 向量成为一列；这样 Q 的每行才能与所有 K 逐一相乘。转置没有增加参数，也没有改变这些分量的数值。',
    dotMeaning: '对应分量相乘再相加，衡量查询特征与键特征的匹配程度。两向量在同一分量上的符号一致时给出正贡献，符号相反时给出负贡献；向量长度也影响分数。因此它不是 token 间隔，也还不是概率。',
    scalePhysical: '分母里的 d 是一个头内 Q/K 的分量数，本例为 2。累加更多分量会扩大点积的典型波动；除以维度的平方根，是把这个尺度调回稳定范围，避免 softmax 因分数差异过大而过早集中到少数位置。它不代表距离、头数或 token 数。',
    scaleDisabled: '当前关闭了标准缩放，所以实际分母为 1；勾选上方的缩放开关即可恢复本例的根号 2。下面仍解释标准缩放的原因。',
    maskTitle: '加上 M：规定哪些位置可以被读取', maskLead: 'M 是位置可见性掩码，与分数矩阵同形状：行对应查询位置，列对应被读取位置。它不是内容向量，也不是要训练的投影矩阵。',
    maskMeaning: '因果自注意力生成文本时，当前 token 只能读取自己和前面的 token。允许读取的位置加 0，分数不变；未来位置加负无穷，使下一步 softmax 的指数项变成 0。',
    maskOff: '当前关闭因果掩码，M 的所有格子都是 0，因此所有位置都可参与。',
    softmaxTitle: 'softmax：把每行分数变成读取权重', softmaxLead: '同一查询的所有可见分数一起归一化，得到权重矩阵 P。每个权重非负，每行的权重之和为 1；它表示从对应 token 读取多少。',
    softmaxMeaning: 'softmax 比较的是同一行的分数：较高的分数得到较大的权重。给所有分数减去本行最大值只为避免指数溢出，不改变最终比例。被掩码的位置权重严格为 0。',
    aggregateTitle: '权重乘 V，得到输出 O', aggregateLead: '每个权重乘对应 token 的 V 向量，再把结果按分量相加。一个查询得到一个新的内容向量，所有查询的结果按行组成 O。',
    outputMeaning: 'O 的一行是当前 token 从上下文读取并混合后的表示：它与 V 的分量数相同。它不是一个关联分数，也不是下一个 token 的概率。本例一个头输出两维；下一节把两个头的结果合并。',
    compareAfter: '比较三种分母对最终权重和输出的影响', inspectMore: '逐格核对：选择算子检查中间结果', rowTrace: '这一行怎样算出来', formulaGuide: '按上面的矩阵链顺序阅读，各步的结果就是下一步的输入。',
    seed: '同一份输入，三次矩阵乘法', seedNote: 'H 的每一行是一个 token 的输入表示，来自词嵌入或上一层。把同一份 H 分别乘上三套可训练的参数矩阵，依次得到完整的 Q、K、V；这些投影结果尚未经过 RoPE。',
    columnHint: '点击参数矩阵的一列，查看这一列与输入行相乘，怎样得到对应的输出分量。', currentInput: '当前查询的输入行', inputOfKey: '被检查 token 的输入行', projectedQuery: '投影后完整的 Q 行', projectedKey: '投影后完整的 K 行', projectedValue: '投影后完整的 V 行',
    previous: '上一步', next: '下一步', currentStep: '当前计算步骤', roundingNote: '格子显示两位小数，后续运算使用未舍入的数值。', geometryDetail: '点积的几何含义', projectionColumn: '检查输出的哪个分量', projectionTrace: '输入行乘参数矩阵的一列',
    scalingTitle: '为什么除以维度的平方根', scalingLead: '分母要控制点积的波动尺度，不是把各项求平均。本例每个头的 Q/K 有两个分量，所以标准分母是根号 2。',
    assumption: '解释这个选择时，先假设所有 Q/K 分量相互独立，均值为零、方差为一。下面的方差分析描述许多输入下的分数波动；固定数值样例用于观察 softmax 怎样变化。',
    varianceTerm: '每个乘积项', varianceSum: '相加后', varianceExplanation: '相加的是方差：两项各有方差 1，加起来方差为 2，标准差才是根号 2。除以根号 2 后标准差回到 1；直接除以 2 会降到根号 2 分之一。',
    scalingNone: '不缩放', scalingSqrt: '除以平方根', scalingDimension: '直接除以维度', standardDeviation: '分析假设下的标准差', comparisonScores: '这一行缩放后的分数', comparisonWeights: '同一行数值经过 softmax', comparisonOutput: '该头的加权输出', scalingCurrent: '当前计算采用',
    scalingConclusion: '除以维度也可以算出结果，但在上述假设下，随着维度增大，标准差会继续缩小，权重更趋于均匀。标准做法除以平方根，是为了让分数尺度不随维度增长。这里的维度指每个头 Q/K 的长度，与头数是两个概念。',
    oneKey: '当前只有一个可见 K，因此三种缩放的权重都为 1；换一个查询 token 就能比较多项权重。',
    title: 'Attention · 注意力', subtitle: '用 Q/K 决定从谁那里读取多少，再把对应的 V 汇总为新的表示；RoPE 把位置关系放进打分。', reset: '重置实验',
    workbench: '输入 H 分别乘参数矩阵，生成 Q、K、V', lead: '先展开总公式的输入：同一份 H 分别乘三套参数矩阵，得到 Q、K、V，再按特征列分成两个头。',
    inputChoice: '输入表示', base: '样例一', contrast: '样例二', valuesChoice: 'V 投影矩阵', alternate: '换一组 V 参数', causal: '因果掩码', rope: '使用 RoPE', scaled: '除以头维度的平方根',
    query: '查询 token', head: '注意力头', inspect: '算子检查', roleQ: 'Q：当前 token 用来匹配的特征', roleK: 'K：各 token 提供的匹配特征', roleV: 'V：真正被汇总的内容',
    input: '输入表示', project: '生成 Q/K/V 并分头', score: '点积打分', normalize: '掩码与 softmax', value: '加权汇总 V', output: '合并多头',
    token0: '我', token1: '喜欢', token2: '北京', token3: '秋天', position: '位置', key: '被检查的 K',
    weightMatrix: '每个查询如何分配权重', matrixHint: '行是查询 Q，列是被读取的 K。点击任意格子，会同时选择该行查询和该列 K；灰色格子是被掩码的位置。', rowScores: '当前查询的完整一行', token: 'Token', scaledScore: '分数', maskedScore: '掩码后', weight: '权重',
    excluded: '这个 K 位于查询之后：因果掩码把分数设为负无穷，因此指数项、注意力权重和 V 贡献都是零。', included: '这个 K 对当前查询可见；权重由它与所有可见 K 的分数一起决定。',
    inputNote: '每个 token 对应 H 的一行。这里直接给定小尺寸隐藏表示；在真实模型里，它来自嵌入层或上一层。',
    projectionNote: '同一份 H 经过三套可训练矩阵，产生不同职责的 Q、K、V，再按列切成两个头；投影并不要求保持长度。矩阵每行存一个 token，二维图将同样的分量竖写成列向量。',
    rowMeaning: '当前查询的这一行', weightsNote: '这是固定数值的两头样例，不是训练好的模型。选择另一组 V 参数时，Q/K 和权重不变，汇总内容会变。',
    ropeNote: 'RoPE 位于 Q/K 投影之后、点积之前，只旋转每个头中的 Q、K。关闭它仍是有效的注意力计算；标准 RoPE 不旋转 V。', ropeDetail: '查看 RoPE 的旋转推导', original: '位置旋转前', rotated: '位置旋转后',
    dotNote: '点积等于对应分量相乘再相加。几何上，也可理解为 K 在 Q 方向上的有符号投影长度，再乘 Q 的长度；它同时受长度和方向影响。',
    projectionLabel: '投影', scaleNote: '高维分量会累积较大的点积波动；按头维度缩放可控制 softmax 的输入尺度。这里的缩放不是把 Q/K 归一化成单位向量。',
    normalizeNote: '先屏蔽不可见位置，再在每一行内做 softmax。减去本行最大值可避免指数溢出，不改变归一化后的权重。',
    valueNote: '每个权重乘对应的 V 向量，再按分量相加。注意力权重是标量，V 与每个头的输出都是向量。',
    headNote: '两个头使用不同投影分量，独立计算各自的权重和输出；两个结果都参与最终合并，选择哪个头只改变检查视角。',
    valueTerms: '当前行对 V 的逐项贡献', headOutput: '当前头的输出', headOutputNote: '下列每一行显示一个权重乘对应的 V；被掩码的行仍可检查，贡献为零。',
    headsTitle: 'MHA 的多头合并', headsLead: '多头注意力让不同投影子空间分别计算匹配。先拼接各头输出，再乘输出投影矩阵，回到模型的隐藏维度。',
    concat: '拼接后的当前行', finalOutput: '最终注意力输出', outputNote: '这里得到的是新的隐藏表示，不是词表概率或下一个 token；残差、FFN 和采样由 LLM Inference 章节继续解释。',
    positionBridge: 'RoPE 的旋转、相对位置和多频率已移到下一章；这里保留它在 Q/K 投影之后、点积之前的位置。',
    fixture: '固定样例：4 个 token、隐藏维度 4、2 个头，每头 Q/K/V 维度 2。所有数值由矩阵计算产生；文本标签不代表真实分词或语义预测。',
    shift: '所有 token 的位置一起后移', shiftNote: '保持原始内容不变时，共同平移会改变旋转后的 Q/K 坐标，却不改变相对位置、权重和最终输出。',
    source: '来源与实验范围', transformerPaper: 'Attention Is All You Need · §3.2', ropePaper: 'RoFormer · §3.2–3.4', scope: '本章用确定性小矩阵展示标准多头自注意力、RoPE、MLA 的等价重排和 KDA 递推；不模拟训练、真实模型质量、内核性能或完整 Transformer 层。RoPE 的长上下文缩放与多模态变体留待相应章节。',
    backWhole: '回到 Attention 全貌', permitted: '可见', unavailable: '不可见',
  },
  en: {
    formulaTitle: 'Start with the complete attention formula', formulaLead: 'Read the standard equation first, then expand its dependencies: generate Q/K/V, compute reading weights, and use them to combine V. Each section below works through one part of this calculation.',
    formulaScope: 'First follow one head; multiple heads compute independently before concatenation and output projection. Softmax normalizes each row separately. With RoPE enabled, Q/K in the equation are the rotated vectors; the controls below compare different settings.',
    formulaInputs: 'Project the same input H first', formulaMerge: 'Combine all heads last', formulaH: 'Input token representations', formulaQK: 'Queries and keys for matching scores', formulaV: 'Content that is read and combined', formulaD: 'Q/K components within one head', formulaM: 'Which tokens may be read', formulaO: 'Content combined by one head', formulaY: 'Final representation after combining heads',
    formulaProjectionStep: 'Project Q/K/V and split heads', formulaRoPEStep: 'RoPE (next chapter)', formulaDotStep: 'Compute dot products', formulaScaleStep: 'Control the score scale', formulaMaskStep: 'Mask unavailable positions', formulaSoftmaxStep: 'Normalize into weights', formulaValueStep: 'Combine V using weights', formulaMergeStep: 'Combine all heads',
    sourceQKV: 'SGLang source: packed QKV projection', sourceRoPE: 'SGLang source: position enters Q/K', sourceAttention: 'SGLang source: KV cache and attention', sourceOutput: 'SGLang source: project the combined heads',
    sourceContext: 'SGLang v0.5.6 · LlamaAttention. Match this MHA example with one TP rank, equal Q/KV head counts, no bias or quantization, and ordinary full-dimensional RoPE. This is inference source, not a training or GPU-kernel execution. These excerpts correspond to RoPE, causal masking and standard scaling enabled; disabling the page’s switches is a numerical comparison, not a change to this Llama path.',
    sourceProjection: 'hidden_states is H. qkv_proj packs three projections into one linear operation, then splits Q, K and V along the last dimension. QKVParallelLinear also partitions heads for tensor parallelism; this explanation fixes TP to one.',
    sourceWeight: 'The unquantized, non-AMX branch ultimately calls F.linear. PyTorch stores weights as output-by-input, the transpose of the input-by-output parameter convention in the matrices above.',
    sourceRoPECache: 't contains positions and inv_freq contains pair frequencies. Their outer product builds the position-times-frequency angle table, then caches cos/sin. Forward selects rows by positions and applies them to every head.',
    sourceRoPEMath: 'This readable PyTorch implementation expands the formula: two elementwise multiply-add expressions rotate each pair without constructing a rotation matrix. Llama passes only Q and K to this operation; V stays unchanged.',
    sourceRoPELayout: 'Llama defaults to NeoX layout, pairing matching components across the two halves. The other branch pairs adjacent components, as in this page’s multi-frequency diagram. They coincide in two dimensions; higher dimensions must follow the checkpoint layout.',
    sourceRoPEDispatch: 'Selecting torch_native attention does not select native RoPE. Ordinary CUDA execution uses a fused rotation kernel; the native function here makes the formula readable.',
    sourceCache: 'In the torch_native extend path, rotated K and original V are first written to token_to_kv_pool. Request position indices then retrieve historical K/V. The q_ and o_ views interpret flat feature storage as individual heads.',
    sourceScale: 'LlamaAttention sets this scale during initialization and passes it to RadixAttention. head_dim is the per-head dimension used above.',
    sourceSDPA: 'The backend passes each request’s Q and cached K/V to PyTorch SDPA. scale is the inverse square root of head dimension, and is_causal implements the mask M. The operator performs dot products, scaling, masking, softmax and weighted V, without guaranteeing materialized intermediate matrices.',
    sourceSDPABoundary: 'The numerical example corresponds to one causal extend request with no cached prefix. Decode has one query; request indices already bound its historical K/V, and that source call uses causal=False. Backends such as FlashInfer provide different implementations of the attention interface.',
    sourceOutputMeaning: 'attn already returns flat, head-ordered output, corresponding to C above; another torch.cat is unnecessary. o_proj is W_O, mixing the head outputs into output.',
    sourceMore: 'Inspect the caller', sourceCuda: 'CUDA rotation entry', sourceLicense: 'Source attribution and license', sourceRevision: 'Pinned commit', mergeHeads: 'Read independently in each head', mergeProjection: 'Project the concatenated heads',
    ropeCalculation: 'RoPE: turn position into Q/K rotation', ropeAcronym: 'RoPE stands for Rotary Position Embedding; E means Embedding.',
    ropePurpose: 'A content-only dot product gives the same score for the same Q/K placed at different positions. RoPE rotates Q and K according to token position so their scores depend on both content and relative position. V is not rotated.',
    ropeSymbols: 'R is a 2D rotation matrix. Theta is the angle added per position for this component pair; position times theta gives the actual angle alpha. This head has one pair with one radian per position. Multiple frequencies are expanded later.',
    ropeUse: 'Use RoPE in this attention calculation', ropePreview: 'RoPE is off. The calculation below still shows what enabling it would produce; the next dot product uses the original Q/K until the switch is enabled.', ropeApplied: 'RoPE is on. The rotated results below feed the next dot product.',
    queryRow: 'Q input row', keyRow: 'K input row', ropeAngle: 'Position to angle', ropeComponents: 'Substitute trigonometric values and components', ropeBeforeScore: 'Dot product before rotation', ropeAfterScore: 'Dot product after rotation', ropeActualScore: 'Actual dot product sent to scaling',
    ropeRounding: 'The same components are written as columns here to left-multiply by R. Angles are radians; displayed values are rounded and computation uses full precision.',
    stdTitle: 'Standard deviation measures score fluctuation', stdMeaning: 'Keep vector length fixed and observe scores z across inputs. Find the mean, square each deviation, average, then take the square root. Squaring prevents positive and negative deviations from cancelling; the square root restores the original score units.',
    stdDenominator: 'T counts the observed scores used for the average; d counts the components of each Q/K vector. Increasing vector dimension does not increase T in this formula.',
    stdDeriveTitle: 'Cancellation and fluctuation growth', stdDerive: 'A dot product adds signed products, so its score does not grow proportionally with dimension. Under these assumptions, variances add: each term contributes one, so d terms give variance d and standard deviation square root of d.',
    stdSquare: 'Squaring measures deviation from the mean. Expanding the square of a sum produces cross terms; independence and zero means make their averages zero. The mean squared deviation therefore grows linearly with dimension, not with dimension squared.',
    stdIntuition: 'For example, increasing dimension from one to four increases typical fluctuation from one to two. Dividing by two restores one; dividing by four shrinks it to 0.5. The goal is a stable fluctuation scale rather than averaging the dot product.',
    stdExampleTitle: 'Calculate two dimensions by hand', stdExample: 'Each independent term is equally likely to be minus or plus one. Their sum has the four equally likely outcomes below, with mean zero. These enumerate possible outcomes, not the four token scores above.',
    stdGrowth: 'Increasing dimension increases the unscaled fluctuation scale', stdGrowthNote: 'This table keeps the same analysis assumptions and does not change the fixed 2D attention example. Dividing by dimension shrinks standard deviation further; dividing by its square root preserves one.',
    generateQ: 'Generate Q: query matching features', generateK: 'Generate K: features offered for matching', generateV: 'Generate V: content to read and combine',
    meaningQ: 'Each Q row describes the features this token uses to match other tokens. It is the input multiplied by WQ, rather than the original input itself.',
    meaningK: 'Each K row supplies matching features for one token. Its dot product with Q gives a preference for reading that token, before normalization into a weight.',
    meaningV: 'Each V row is the content vector offered by one token. V is what gets weighted and added; Q and K determine the weights.',
    splitTitle: 'What is a head? Independent attention over the same tokens',
    splitWhat: 'One head independently computes matches, weights and a weighted content output. Every head processes all tokens; the projected feature columns are divided between heads.',
    splitWhyLabel: 'Why use multiple heads?', splitWhy: 'In one head, all V components share one set of token weights. Multiple heads have their own Q/K/V and softmax, allowing different feature groups to read from different tokens before combining outputs. This is a modeling choice; multiple heads also run on a single GPU.',
    splitHowLabel: 'How this example splits', splitNote: 'Q, K and V each have four columns: head0 takes the first two, head1 takes the last two, and both keep all four rows. Inspect the same split in Q / K / V, then select a head card for the following calculation.',
    splitParameters: 'Each head projects all of H using its own parameters. Concatenating those parameters as columns of one W allows one large product followed by a column split, equivalent to separate projections.',
    splitSoftmax: 'That equivalence applies to projection. Each head then runs its own softmax and mixes its own V. Adding the head score matrices before a single softmax generally gives a different result. The final concatenation combines head outputs O.',
    headsTrainingTitle: 'Independent reading, joint training', headsTraining: 'Head count and head dimension are set before training. All head outputs pass through the output projection and the rest of the network; gradients from the final loss update every head’s Q/K/V parameters and the output projection together. A large parameter matrix combines storage and computation; attention is per-head from the start, rather than a trained large head split afterwards.',
    selectedHead: 'Head used in the following calculation', headColumns: 'Group by feature columns', headZeroColumns: 'Head0 · columns0,1', headOneColumns: 'Head1 · columns2,3',
    scoreTitle: 'Multiply Q by the transpose of K to obtain match scores', scoreLead: 'Take the dot product of one Q row with every K row to score all tokens for that query.',
    transposeMeaning: 'K originally stores a token per row. Transposing exchanges rows and columns, placing each key in a column so every Q row can multiply all keys. It adds no parameters and changes no component values.',
    dotMeaning: 'Multiply corresponding components and add them to measure matching between query and key features. Components with matching signs contribute positively; components with opposite signs contribute negatively. Vector lengths also affect the score. This is neither a token offset nor a probability.',
    scalePhysical: 'Here d counts Q/K components within one head: two in this example. Summing more components increases typical dot-product fluctuations. Dividing by square root of d stabilizes that scale so large score differences do not make softmax concentrate too early. It is not a distance, head count or token count.',
    scaleDisabled: 'Standard scaling is currently off, so the actual divisor is one. Enable the scaling checkbox above to restore square root of two. The analysis below still explains the standard rule.',
    maskTitle: 'Add M: specify which positions may be read', maskLead: 'M is a visibility mask with the same shape as the score matrix: rows are query positions and columns are positions to read. It is neither a content vector nor a learned projection matrix.',
    maskMeaning: 'When generating text with causal self-attention, a token may read itself and preceding tokens. Add zero at permitted positions to keep their scores; add negative infinity at future positions so their softmax exponential is zero.',
    maskOff: 'Causal masking is off. Every M cell is zero, so every position may participate.',
    softmaxTitle: 'Softmax: turn each score row into reading weights', softmaxLead: 'Normalize all visible scores for one query together to obtain the weight matrix P. Weights are nonnegative and each row sums to one; each weight says how much to read from its token.',
    softmaxMeaning: 'Softmax compares scores within the same row: higher scores receive larger weights. Subtracting the row maximum prevents exponential overflow without changing the final ratios. Masked positions have exactly zero weight.',
    aggregateTitle: 'Multiply the weights by V to obtain output O', aggregateLead: 'Multiply each scalar weight by its token’s V vector, then add component-wise. Each query receives a new content vector; stack all query outputs as the rows of O.',
    outputMeaning: 'Each O row is the current token’s representation after reading and mixing context, with the same number of components as V. It is neither a match score nor next-token probabilities. One head here outputs two components; the next section combines both heads.',
    compareAfter: 'Compare the three divisors in final weights and outputs', inspectMore: 'Check individual cells: inspect intermediate operators', rowTrace: 'How this row is computed', formulaGuide: 'Read the matrix chain above in order: each result feeds the next operation.',
    seed: 'One input, three matrix products', seedNote: 'Each H row is one token’s input representation, supplied by embeddings or a preceding layer. Multiply the same H by three learned parameter matrices to obtain the complete Q, K and V matrices, before RoPE rotation.',
    columnHint: 'Select a column in a parameter matrix to trace its product with the input row into the corresponding output component.', currentInput: 'Input row of the selected query', inputOfKey: 'Input row of the inspected token', projectedQuery: 'Full projected Q row', projectedKey: 'Full projected K row', projectedValue: 'Full projected V row',
    previous: 'Previous step', next: 'Next step', currentStep: 'Current calculation step', roundingNote: 'Cells show two decimal places; subsequent operations use unrounded values.', geometryDetail: 'Geometric meaning of the dot product', projectionColumn: 'Inspect an output component', projectionTrace: 'Multiply an input row by one parameter column',
    scalingTitle: 'Why divide by the square root of dimension', scalingLead: 'The divisor controls the dot product’s fluctuation scale, rather than averaging its terms. Each Q/K head here has two components, so the standard divisor is the square root of two.',
    assumption: 'For this analysis, assume all Q and K components are mutually independent, with zero mean and unit variance. The variance calculation describes score fluctuations across inputs; the fixed numerical row below shows the softmax effect.',
    varianceTerm: 'Each product term', varianceSum: 'After summing', varianceExplanation: 'Variances add: two terms with variance one give variance two and standard deviation square root of two. Dividing by square root of two restores standard deviation one; dividing by two reduces it to one over square root of two.',
    scalingNone: 'No scaling', scalingSqrt: 'Divide by square root', scalingDimension: 'Divide by dimension', standardDeviation: 'Standard deviation under the analysis assumptions', comparisonScores: 'Scaled scores of this row', comparisonWeights: 'Softmax of the same numerical row', comparisonOutput: 'Weighted output of this head', scalingCurrent: 'Used in the current calculation',
    scalingConclusion: 'Dividing by dimension is computable, but under these assumptions its standard deviation keeps shrinking as dimension grows, tending toward more uniform weights. The square-root divisor keeps score scale independent of dimension. Dimension here is Q/K length within a head, which is distinct from the number of heads.',
    oneKey: 'Only one key is visible, so every scaling gives weight one. Select a different query to compare multiple weights.',
    title: 'Attention', subtitle: 'Use Q/K to decide where and how much to read, then combine V into a new representation. RoPE adds position to the match.', reset: 'Reset experiments',
    workbench: 'Multiply H by each parameter matrix to obtain Q, K and V', lead: 'Start with the equation’s inputs: multiply the same H by three parameter matrices to obtain Q, K and V, then split their feature columns into two heads.',
    inputChoice: 'Input representation', base: 'Fixture one', contrast: 'Fixture two', valuesChoice: 'V projection matrix', alternate: 'Alternate V parameters', causal: 'Causal mask', rope: 'Use RoPE', scaled: 'Scale by square root of head dimension',
    query: 'Query token', head: 'Attention head', inspect: 'Operator inspection', roleQ: 'Q: matching features of the current query', roleK: 'K: matching features offered by each token', roleV: 'V: content that is actually combined',
    input: 'Input representation', project: 'Project and split Q/K/V', score: 'Dot-product scores', normalize: 'Mask and softmax', value: 'Weighted V', output: 'Combine heads',
    token0: 'I', token1: 'like', token2: 'Beijing', token3: 'autumn', position: 'Position', key: 'Inspected K',
    weightMatrix: 'How each query distributes its weights', matrixHint: 'Rows are queries and columns are keys. Selecting a cell selects that query row and key together. Gray cells are masked positions.', rowScores: 'The selected query’s complete row', token: 'Token', scaledScore: 'Score', maskedScore: 'After mask', weight: 'Weight',
    excluded: 'This key is after the query. The causal mask sets its score to negative infinity, so its exponential, attention weight and V contribution are zero.', included: 'This key is visible to the query. Its weight depends on its score together with every other visible key.',
    inputNote: 'Each token occupies one row of H. Small hidden representations are supplied directly here; a real model gets them from embeddings or a preceding layer.',
    projectionNote: 'Three learned matrices transform the same H into Q, K and V with different roles, then columns are split into two heads. These projections need not preserve length. Tensor rows store tokens; the 2D diagram writes the same components as column vectors.',
    rowMeaning: 'The current query row', weightsNote: 'These are fixed numerical two-head fixtures, not trained weights. Changing only V parameters leaves Q/K and attention weights unchanged while changing the content being combined.',
    ropeNote: 'RoPE sits after projection and before the dot product, rotating Q and K within each head. Attention still works when it is disabled. Standard RoPE does not rotate V.', ropeDetail: 'Inspect the RoPE derivation', original: 'Before positional rotation', rotated: 'After positional rotation',
    dotNote: 'A dot product adds corresponding component products. Geometrically it is the signed projection length of K along Q, multiplied by Q’s length. Both direction and magnitude matter.',
    projectionLabel: 'Projection', scaleNote: 'Higher-dimensional component sums can have larger fluctuations. Scaling by head dimension controls the softmax input scale; it does not normalize Q/K to unit vectors.',
    normalizeNote: 'Mask unavailable positions first, then apply softmax separately to each row. Subtracting the row maximum avoids exponential overflow without changing the normalized weights.',
    valueNote: 'Multiply each weight by its matching V vector, then add component-wise. Weights are scalars; V and each head’s output are vectors.',
    headNote: 'Both heads use different projected components and independently compute weights and outputs. Both outputs contribute to the result; head selection only changes the inspection view.',
    valueTerms: 'Each V contribution in the selected row', headOutput: 'Output of the selected head', headOutputNote: 'Each row shows a weight times its V. Masked rows remain inspectable and contribute zero.',
    headsTitle: 'Combine multiple heads in MHA', headsLead: 'Each projected subspace computes its own match. Concatenate the head outputs and apply the output projection to return to the model’s hidden dimension.',
    concat: 'Concatenated query row', finalOutput: 'Final attention output', outputNote: 'This is a new hidden representation, not vocabulary probabilities or the next token. LLM Inference continues with residuals, FFN and sampling.',
    positionBridge: 'RoPE rotation, relative position and frequencies are developed in the next chapter. Here it remains the optional step after Q/K projection and before the dot product.',
    fixture: 'Fixed fixture: four tokens, hidden dimension four, two heads with Q/K/V dimension two each. Numbers come from actual matrix operations; token labels are not real tokenization or semantic predictions.',
    shift: 'Shift all token positions together', shiftNote: 'With original content held fixed, a common shift changes rotated Q/K coordinates but preserves relative positions, attention weights and final output.',
    source: 'Sources and experiment scope', transformerPaper: 'Attention Is All You Need · §3.2', ropePaper: 'RoFormer · §3.2–3.4', scope: 'Standard dot-product multi-head self-attention with optional RoPE, using deterministic small matrices. No training, model-quality, kernel-performance or full Transformer-layer simulation. Long-context scaling and multimodal RoPE variants are outside this chapter.',
    backWhole: 'Return to the attention overview', permitted: 'Visible', unavailable: 'Masked',
  },
};

const STAGES = ['input', 'project', 'rope', 'score', 'normalize', 'value', 'output'];
const SHAPES = [String.raw`H:4\times4`, String.raw`Q,K,V:4\times4`, String.raw`Q'_h,K'_h:4\times2`, String.raw`S_h:4\times4`, String.raw`P_h:4\times4`, String.raw`O_h:4\times2`, String.raw`Y:4\times4`];
const rowTex = values => String.raw`\begin{bmatrix}${values.map(value => format(value, 2)).join('&')}\end{bmatrix}`;
const matrixTex = rows => String.raw`\begin{bmatrix}${rows.map(row => row.map(x => format(x, 2)).join('&')).join(String.fromCharCode(92, 92))}\end{bmatrix}`;
function jumpTo(section) { document.querySelector(`[data-section-anchor="${section}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' }); }

export default function Attention() {
  const [lang] = useLanguage(), t = key => i18n[lang][key];
  const [config, setConfig] = useExperimentState('Attention.config', { ...ATTENTION_DEFAULTS });
  const [headId, setHeadId] = useState(0), [keyId, setKeyId] = useState(0), [stage, setStage] = useState('input');
  const [projectionKind, setProjectionKind] = useState('q'), [projectionColumn, setProjectionColumn] = useState(1);
  const [splitKind, setSplitKind] = useState('q');
  const [inspectionOpen,setInspectionOpen]=useState(false);
  const model = useMemo(() => deriveAttentionModel(config), [config]);
  const head = model.heads[headId], row = head.selected, inspected = deriveKeyInspection(model, headId, keyId);
  const projection = deriveProjectionInspection(model, projectionKind, projectionKind === 'q' ? config.query : keyId, projectionColumn);
  const comparisons = deriveScalingComparison(model, headId), step = STAGES.indexOf(stage);
  const variance = deriveVarianceExplanation();
  const change = (key, value) => setConfig(current => ({ ...current, [key]: value }));
  const reset = () => { setConfig({ ...ATTENTION_DEFAULTS }); setHeadId(0); setKeyId(0); setStage('input'); setProjectionKind('q'); setProjectionColumn(1); setSplitKind('q');setInspectionOpen(false); };
  const handleNextStep = () => setStage(STAGES[Math.min(STAGES.length - 1, step + 1)]);
  const scale = config.scaled ? String.raw`\sqrt{2}` : '1';
  const selectedLabel = `${t('query')} ${config.query} · ${t('key')} ${keyId}`;
  const geometry = [{ v: inspected.q, tone: 'q', label: 'Q' }, { v: inspected.k, tone: 'k', label: 'K', dashed: true }, { v: inspected.projection, tone: 'x', label: t('projectionLabel') }];
  const scoreGeometry = <><VectorPlane title={t('dotNote')} vectors={geometry} limit={Math.max(1.5, ...geometry.map(vector => Math.hypot(...vector.v) * 1.4))}/><Formula>{String.raw`${format(inspected.q[0])}\times(${format(inspected.k[0])})+${format(inspected.q[1])}\times(${format(inspected.k[1])})\approx${format(inspected.raw)}`}</Formula><Formula>{String.raw`s_{${config.query},${keyId}}=\frac{${format(inspected.raw)}}{${scale}}\approx${format(inspected.score)}`}</Formula><p>{t('dotNote')}</p><Formula>{FORMULAS.geometry}</Formula><p>{t('scaleNote')}</p></>;
  const inspector = {
    input: <><p>{t('inputNote')}</p><VectorCells name={`h_{${config.query},:}`} values={model.hidden[config.query]}/><p>{t('seedNote')}</p></>,
    project: <><p>{t('projectionNote')}</p><Formula>{FORMULAS.projection}</Formula><div className="attn-matrix-row">{['q', 'k', 'v'].map(name => <Matrix key={name} name={name.toUpperCase()} values={model.projected[name]} selectedRow={name === 'q' ? config.query : keyId}/>)}</div>
      <div className="attn-projection-select"><span>{t('projectionColumn')}</span>{['q', 'k', 'v'].map(kind => <button type="button" key={kind} aria-pressed={projectionKind === kind} onClick={() => setProjectionKind(kind)}><MathFormula>{`W_${kind.toUpperCase()}`}</MathFormula></button>)}{[0, 1, 2, 3].map(column => <button type="button" key={column} aria-pressed={projectionColumn === column} onClick={() => setProjectionColumn(column)}>{column}</button>)}</div>
      <h3>{t('projectionTrace')}</h3><div className="attn-multiplication"><VectorCells name={`h_{${projection.row},:}`} values={projection.input}/><MathFormula>{String.raw`\times`}</MathFormula><VectorCells name={`W_${projectionKind.toUpperCase()}[:,${projection.column}]`} values={projection.coefficients} column/><MathFormula>{String.raw`=`}</MathFormula><VectorCells name={`${projectionKind.toUpperCase()}_{${projection.row},${projection.column}}`} values={[projection.result]}/></div><div className="attn-product-grid">{projection.terms.map((term, i) => <div key={i}><MathFormula>{String.raw`h_${i}W_{${i},${projection.column}}`}</MathFormula><MathFormula>{String.raw`${format(projection.input[i], 2)}\times(${format(projection.coefficients[i], 2)})`}</MathFormula><MathFormula>{format(term, 2)}</MathFormula></div>)}</div><Formula>{String.raw`${projection.terms.map(value => `(${format(value, 2)})`).join('+')}=${format(projection.result, 2)}`}</Formula>
      <div className="attn-qkv-roles">{['q', 'k', 'v'].map(name => <div key={name}><span>{t(`role${name.toUpperCase()}`)}</span><VectorCells name={`${name}_{${name === 'q' ? config.query : keyId},${headId}}`} values={model.projected[name][name === 'q' ? config.query : keyId].slice(headId * 2, headId * 2 + 2)}/></div>)}</div></>,
    rope: <><p>{t('ropeNote')}</p><Formula>{String.raw`m=${config.query},\ n=${keyId},\ s=${config.shift},\ \theta=1`}</Formula><Formula>{config.rope ? FORMULAS.rope : String.raw`\widetilde q=q,\quad\widetilde k=k`}</Formula><div className="attn-rotation-pairs"><div><span>{t('original')}</span><div className="attn-vector-inline"><VectorCells name="q" values={head.originalQ[config.query]}/><VectorCells name="k" values={head.originalK[keyId]}/></div></div><ArrowRight size={18}/><div><span>{t('rotated')}</span><div className="attn-vector-inline"><VectorCells name="q'" values={inspected.q}/><VectorCells name="k'" values={inspected.k}/></div></div></div><p>{t('shiftNote')}</p><button className="attn-link" type="button" onClick={() => { location.hash='rope'; }}>{t('ropeDetail')}<ArrowRight size={14}/></button></>,
    score: <><div className="attn-multiplication"><Matrix name={config.rope ? String.raw`\widetilde Q_h` : 'Q_h'} values={head.q} selectedRow={config.query}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name={config.rope ? String.raw`\widetilde K_h^\top` : String.raw`K_h^\top`} values={head.kTranspose} selectedColumn={keyId}/><MathFormula>{String.raw`\approx`}</MathFormula><Matrix name="D_h" values={head.rawScores} selectedRow={config.query} selectedColumn={keyId}/></div><Formula>{String.raw`S_h=\frac{D_h}{${scale}}`}</Formula><Matrix name="S_h" values={head.scores} selectedRow={config.query}/><div className="attn-stage-key-row"><VectorCells name={`q_{${config.query},${headId}}`} values={inspected.q}/><VectorCells name={`k_{${keyId},${headId}}`} values={inspected.k}/></div><Formula>{String.raw`${format(inspected.q[0],2)}\times(${format(inspected.k[0],2)})+${format(inspected.q[1],2)}\times(${format(inspected.k[1],2)})\approx${format(inspected.raw)}`}</Formula><Formula>{String.raw`s_{${config.query},${keyId}}=\frac{${format(inspected.raw)}}{${scale}}\approx${format(inspected.score)}`}</Formula><details className="attn-geometry-detail"><summary>{t('geometryDetail')}</summary>{scoreGeometry}</details></>,
    normalize: <><p>{t('normalizeNote')}</p><div className="attn-multiplication"><Matrix name="S_h" values={head.scores} selectedRow={config.query}/><MathFormula>{String.raw`+`}</MathFormula><Matrix name="M" values={head.mask} selectedRow={config.query}/><MathFormula>{String.raw`=`}</MathFormula><Matrix name={String.raw`\widehat S_h`} values={head.maskedScores} selectedRow={config.query}/></div><Formula>{String.raw`P_h=\operatorname{softmax}_{\mathrm{row}}(\widehat S_h)`}</Formula><Matrix name="P_h" values={head.probabilities} selectedRow={config.query}/><Formula>{config.causal ? FORMULAS.mask : String.raw`M=0`}</Formula><Formula>{FORMULAS.softmax}</Formula>{!inspected.masked && <p className="attn-note">{t('included')}</p>}<Formula>{String.raw`\widehat s_{${config.query},${keyId}}=${inspected.masked ? String.raw`-\infty` : format(inspected.score)},\quad c_{${config.query}}\approx${format(inspected.max)}`}</Formula><Formula>{String.raw`a_{${config.query},${keyId}}=\frac{${format(inspected.exponential, 4)}}{${format(inspected.denominator, 4)}}\approx${format(inspected.weight, 4)}`}</Formula></>,
    value: <><p>{t('valueNote')}</p><div className="attn-multiplication"><Matrix name="P_h" values={head.probabilities} selectedRow={config.query}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name="V_h" values={head.v} selectedRow={keyId}/><MathFormula>{String.raw`\approx`}</MathFormula><Matrix name="O_h" values={head.output} selectedRow={config.query}/></div><Formula>{FORMULAS.value}</Formula><div className="attn-vector-inline"><MathFormula>{String.raw`${format(inspected.weight,4)}\times`}</MathFormula><VectorCells name={`v_${keyId}`} values={inspected.value}/><MathFormula>{String.raw`\approx`}</MathFormula><VectorCells name={`a_{${config.query},${keyId}}v_${keyId}`} values={inspected.term}/></div><p className="attn-note">{t('weightsNote')}</p></>,
    output: <><p>{t('headNote')}</p><Formula>{FORMULAS.output}</Formula><div className="attn-head-summary">{model.heads.map(item => <div key={item.id}><span>{t('head')} {item.id}</span><VectorCells name={`o_{${config.query},${item.id}}`} values={item.selected.output}/></div>)}</div><VectorCells name={`y_${config.query}`} values={model.selectedOutput}/><button type="button" className="attn-link" onClick={() => jumpTo('attention-heads')}>{t('headsTitle')}<ArrowRight size={14}/></button></>,
  }[stage];
  return <div className="chapter-page attn-page" data-chapter="attention"><div className="chapter-layout">
    <header className="chapter-header attn-header"><div><h1><ChapterIcon chapter="attention"/>{t('title')}</h1><p>{t('subtitle')}</p></div><button className="attn-reset" type="button" onClick={reset}><RotateCcw size={16}/>{t('reset')}</button></header>
    <div className="chapter-body attn-body">
      <section className="attn-section attn-overview" data-testid="attention-formula-overview"><div className="algorithm-explanation">
        <div className="attn-heading"><div><h2 data-section-anchor="attention-formula">{t('formulaTitle')}</h2><p>{t('formulaLead')}</p></div></div>
        <div className="attn-overview-main"><Formula>{FORMULAS.overviewAttention}</Formula></div>
        <div className="attn-overview-relations"><div><span>{t('formulaInputs')}</span><div>{['Q','K','V'].map(symbol=><MathFormula key={symbol}>{String.raw`${symbol}=HW_${symbol}`}</MathFormula>)}</div></div><div><span>{t('formulaMerge')}</span><Formula>{FORMULAS.output}</Formula></div></div>
        <dl className="attn-overview-symbols">{[['H','formulaH'],['Q_h,K_h','formulaQK'],['V_h','formulaV'],['d_h','formulaD'],['M','formulaM'],['O_h','formulaO'],['Y','formulaY']].map(([symbol,key])=><div key={key}><dt><MathFormula>{symbol}</MathFormula></dt><dd>{t(key)}</dd></div>)}</dl>
        <p className="attn-caption">{t('formulaScope')}</p>
        <nav className="attn-formula-path" aria-label={t('formulaTitle')}>{[['attention-workbench','formulaProjectionStep'],['attention-rope-calculation','formulaRoPEStep'],['attention-dot-product','formulaDotStep'],['attention-scaling','formulaScaleStep'],['attention-mask','formulaMaskStep'],['attention-softmax','formulaSoftmaxStep'],['attention-aggregate','formulaValueStep'],['attention-heads','formulaMergeStep']].map(([anchor,key],index)=><button type="button" key={anchor} onClick={()=>anchor==='attention-rope-calculation'?(location.hash='rope?section=rope-calculation'):jumpTo(anchor)}><span>{index+1}</span>{t(key)}</button>)}</nav>
      </div></section>
      <SGLangKnowledgeGroup kind="projection">
      <section className="attn-section" data-testid="attention-workbench"><div className="algorithm-explanation">
        <div className="attn-heading"><span>01</span><div><h2 data-section-anchor="attention-workbench">{t('workbench')}</h2><p>{t('lead')}</p></div></div>
        <div className="attn-config">
          <label>{t('inputChoice')}<select data-testid="attention-input" value={config.input} onChange={event => change('input', event.target.value)}>{['base', 'contrast'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
          <label>{t('valuesChoice')}<select data-testid="attention-values" value={config.values} onChange={event => change('values', event.target.value)}>{['base', 'alternate'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
          <div className="attn-toggles">{['causal', 'rope', 'scaled'].map(key => <label key={key}><input type="checkbox" data-testid={`attention-${key}`} checked={config[key]} onChange={event => change(key, event.target.checked)}/>{t(key)}</label>)}</div>
        </div>
        <div className="attn-selection"><div><span>{t('query')}</span>{model.hidden.map((_, token) => <button type="button" key={token} aria-pressed={config.query === token} onClick={() => change('query', token)} data-testid={`attention-query-${token}`}><span>{t(`token${token}`)}</span><small>{config.shift + token}</small></button>)}</div><div><span>{t('head')}</span>{model.heads.map(item => <button type="button" key={item.id} aria-pressed={headId === item.id} onClick={() => setHeadId(item.id)} data-testid={`attention-head-${item.id}`}>{item.id}</button>)}</div></div>
        <div className="attn-seed" data-testid="attention-seed"><p className="attn-caption">{t('seedNote')}</p>
          {['q', 'k', 'v'].map(kind => <div className="attn-projection-product" data-testid={`attention-product-${kind}`} key={kind}>
            <h3>{t(`generate${kind.toUpperCase()}`)}</h3>
            <div className="attn-projection-equation"><Matrix name="H" values={model.hidden} selectedRow={config.query}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name={`W_${kind.toUpperCase()}`} values={model.weights[kind]} columnGroups={[0,0,1,1]} selectedGroup={headId}/><MathFormula>{String.raw`=`}</MathFormula><Matrix name={kind.toUpperCase()} values={model.projected[kind]} selectedRow={config.query} columnGroups={[0,0,1,1]} selectedGroup={headId}/></div>
          </div>)}
          <div className="attn-head-legend"><span data-head="0">{t('headZeroColumns')}</span><span data-head="1">{t('headOneColumns')}</span><span>{t('roundingNote')}</span></div>
        </div>

        <div className="attn-head-split" data-testid="attention-head-split">
          <h3>{t('splitTitle')}</h3><p>{t('splitWhat')}</p>
          <p><strong>{t('splitWhyLabel')}</strong>{t('splitWhy')}</p>
          <div className="attn-split-toolbar"><strong>{t('splitHowLabel')}</strong><div role="group" aria-label={t('headColumns')}>{['q','k','v'].map(kind=><button key={kind} type="button" aria-pressed={splitKind===kind} onClick={()=>setSplitKind(kind)} data-testid={`attention-split-kind-${kind}`}><MathFormula>{kind.toUpperCase()}</MathFormula></button>)}</div></div>
          <p>{t('splitNote')}</p>
          <div className="attn-split-equation"><div className="attn-split-source"><Matrix name={splitKind.toUpperCase()} values={model.projected[splitKind]} columnGroups={[0,0,1,1]} selectedGroup={headId}/><div className="attn-head-legend"><span data-head="0">{t('headZeroColumns')}</span><span data-head="1">{t('headOneColumns')}</span></div></div><ArrowRight size={22} aria-hidden="true"/><div className="attn-split-heads">{model.heads.map(item=><button type="button" key={item.id} data-head={item.id} aria-pressed={headId===item.id} onClick={()=>setHeadId(item.id)} data-testid={`attention-split-head-${item.id}`}><strong>{t('head')} {item.id}</strong><MathFormula>{String.raw`c_{${item.id*2}},c_{${item.id*2+1}}`}</MathFormula><Matrix name={`${splitKind.toUpperCase()}_${item.id}`} values={splitKind==='q'?item.originalQ:splitKind==='k'?item.originalK:item.v}/></button>)}</div></div>
          <p className="attn-caption">{t('splitParameters')}</p><Formula>{String.raw`W_Q=[W_{Q,0}\;W_{Q,1}],\qquad Q=[HW_{Q,0}\;HW_{Q,1}]`}</Formula><p className="attn-note" data-testid="attention-head-softmax-note">{t('splitSoftmax')}</p>
          <div className="attn-selected-head"><strong>{t('selectedHead')} {headId}</strong><MathFormula>{String.raw`d_h=\frac{d_{\mathrm{model}}}{n_{\mathrm{heads}}}=\frac42=2`}</MathFormula></div>
          <div className="attn-matrix-row"><Matrix name={`Q_${headId}`} values={head.originalQ} selectedRow={config.query}/><Matrix name={`K_${headId}`} values={head.originalK} selectedRow={keyId}/><Matrix name={`V_${headId}`} values={head.v} selectedRow={keyId}/></div>
        </div>
        <p className="attn-caption">{t('fixture')}</p><p className="attn-caption">{t('ropeNote')} <a className="attn-link" href="#rope">{t('ropeDetail')}</a></p>
      </div></section>



      </SGLangKnowledgeGroup>
      <SGLangKnowledgeGroup kind="attention">
      <section className="attn-section" data-testid="attention-dot-product"><div className="algorithm-explanation"><div className="attn-heading"><span>02</span><div><h2 data-section-anchor="attention-dot-product">{t('scoreTitle')}</h2><p>{t('scoreLead')}</p></div></div>
        <p>{t('transposeMeaning')}</p><div className="attn-multiplication"><Matrix name={config.rope ? String.raw`\widetilde Q_h` : 'Q_h'} values={head.q} selectedRow={config.query}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name={config.rope ? String.raw`\widetilde K_h^\top` : String.raw`K_h^\top`} values={head.kTranspose} selectedColumn={keyId}/><MathFormula>{String.raw`=`}</MathFormula><Matrix name="D_h" values={head.rawScores} selectedRow={config.query} selectedColumn={keyId}/></div>
        <p>{t('dotMeaning')}</p><div className="attn-stage-key-row"><VectorCells name={`q_{${config.query},${headId}}`} values={inspected.q}/><VectorCells name={`k_{${keyId},${headId}}`} values={inspected.k}/></div><Formula>{String.raw`${format(inspected.q[0],2)}\times(${format(inspected.k[0],2)})+${format(inspected.q[1],2)}\times(${format(inspected.k[1],2)})\approx${format(inspected.raw)}`}</Formula><details className="attn-geometry-detail"><summary>{t('geometryDetail')}</summary><VectorPlane title={t('dotNote')} vectors={geometry} limit={Math.max(1.5, ...geometry.map(vector => Math.hypot(...vector.v) * 1.4))}/><p>{t('dotNote')}</p><Formula>{FORMULAS.geometry}</Formula></details>
      </div></section>
      <section className="attn-section" data-testid="attention-scaling"><div className="algorithm-explanation">
        <div className="attn-heading"><span>03</span><div><h2 data-section-anchor="attention-scaling">{t('scalingTitle')}</h2><p>{t('scalingLead')}</p></div></div>
        <p>{t('scalePhysical')}</p>{!config.scaled && <p className="attn-note">{t('scaleDisabled')}</p>}<div className="attn-multiplication"><Matrix name="D_h" values={head.rawScores} selectedRow={config.query}/><MathFormula>{String.raw`\div ${scale}`}</MathFormula><MathFormula>{String.raw`=`}</MathFormula><Matrix name="S_h" values={head.scores} selectedRow={config.query}/></div>
        <div className="attn-std-definition"><h3>{t('stdTitle')}</h3><div className="attn-definition-formulas"><Formula>{FORMULAS.observedMean}</Formula><Formula>{FORMULAS.observedStd}</Formula></div><p>{t('stdMeaning')}</p><p className="attn-caption">{t('stdDenominator')}</p></div>
        <div className="attn-std-workbench">
          <div data-testid="attention-std-intuition"><h3>{t('stdDeriveTitle')}</h3><p className="attn-caption">{t('assumption')}</p><p>{t('stdDerive')}</p><Formula>{FORMULAS.fluctuationScale}</Formula><p>{t('stdSquare')}</p><p>{t('stdIntuition')}</p><Formula>{FORMULAS.stableScale}</Formula></div>
          <div data-testid="attention-std-example"><h3>{t('stdExampleTitle')}</h3><p>{t('stdExample')}</p><table className="attn-std-table"><thead><tr>{['x_0','x_1','z',String.raw`(z-\mu)^2`].map(x=><th key={x}><MathFormula>{x}</MathFormula></th>)}</tr></thead><tbody>{variance.trials.map((trial,i)=><tr key={i}>{[trial.x0,trial.x1,trial.sum,(trial.sum-variance.mean)**2].map((value,j)=><td key={j}><MathFormula>{String(value)}</MathFormula></td>)}</tr>)}</tbody></table><Formula>{String.raw`\begin{aligned}\mu&=\frac{-2+0+0+2}{4}=0\\\operatorname{Var}(z)&=\frac{4+0+0+4}{4}=${variance.variance}\end{aligned}`}</Formula><Formula>{String.raw`\sigma_z=\sqrt{${variance.variance}}\approx${format(variance.std,4)},\qquad\sigma_{z/\sqrt2}=1`}</Formula></div>
        </div>
        <div className="attn-std-growth"><h3>{t('stdGrowth')}</h3><div className="attn-table-scroll"><table className="attn-std-table" data-testid="attention-std-growth"><thead><tr>{['d_h',String.raw`\sigma_z=\sqrt{d_h}`,String.raw`\sigma_{z/\sqrt{d_h}}`,String.raw`\sigma_{z/d_h}`].map(x=><th key={x}><MathFormula>{x}</MathFormula></th>)}</tr></thead><tbody>{variance.growth.map(item=><tr key={item.dimension}>{[item.dimension,item.std,item.scaledStd,item.dimensionDividedStd].map((value,i)=><td key={i}><MathFormula>{i===0?String(value):format(value,3)}</MathFormula></td>)}</tr>)}</tbody></table></div><p className="attn-caption">{t('stdGrowthNote')}</p></div>
        <p className="attn-note">{t('scalingConclusion')}</p>
      </div></section>
      <section className="attn-section" data-testid="attention-mask"><div className="algorithm-explanation"><div className="attn-heading"><span>04</span><div><h2 data-section-anchor="attention-mask">{t('maskTitle')}</h2><p>{t('maskLead')}</p></div></div><p>{config.causal ? t('maskMeaning') : t('maskOff')}</p>
        <div className="attn-multiplication"><Matrix name="S_h" values={head.scores} selectedRow={config.query}/><MathFormula>{String.raw`+`}</MathFormula><Matrix name="M" values={head.mask} selectedRow={config.query}/><MathFormula>{String.raw`=`}</MathFormula><Matrix name={String.raw`\widehat S_h`} values={head.maskedScores} selectedRow={config.query}/></div><Formula>{config.causal ? FORMULAS.mask : String.raw`M=0`}</Formula><Formula>{String.raw`e^{-\infty}=0`}</Formula>
      </div></section>

      <section className="attn-section" data-testid="attention-softmax"><div className="algorithm-explanation"><div className="attn-heading"><span>05</span><div><h2 data-section-anchor="attention-softmax">{t('softmaxTitle')}</h2><p>{t('softmaxLead')}</p></div></div>
        <div className="attn-multiplication"><Matrix name={String.raw`\widehat S_h`} values={head.maskedScores} selectedRow={config.query}/><MathFormula>{String.raw`\xrightarrow{\operatorname{softmax}_{\mathrm{row}}}`}</MathFormula><Matrix name="P_h" values={head.probabilities} selectedRow={config.query}/></div><p>{t('softmaxMeaning')}</p><Formula>{FORMULAS.softmax}</Formula>
          <div className="attn-attention-row"><h3>{t('weightMatrix')}</h3><div className="attn-probability-matrix" role="group" aria-label={t('weightMatrix')}><div/>{model.hidden.map((_, n) => <span key={n} className="attn-axis-label">{t(`token${n}`)}</span>)}{head.rows.map((queryRow, m) => <React.Fragment key={m}><span className="attn-axis-label">{t(`token${m}`)}</span>{queryRow.weights.map((weight, n) => <button type="button" key={n} className={config.causal && n > m ? 'attn-masked-cell' : ''} aria-pressed={config.query === m && keyId === n} aria-label={`${t('query')} ${m}, ${t('key')} ${n}, ${t('weight')} ${(weight * 100).toFixed(1)}%`} onClick={() => { change('query', m); setKeyId(n); }} style={{ '--weight': weight }} data-testid={`attention-cell-${m}-${n}`}><MathFormula>{config.causal && n > m ? String.raw`\times` : format(weight, 2)}</MathFormula></button>)}</React.Fragment>)}</div><p className="attn-caption">{t('matrixHint')}</p>
            <h3>{t('rowScores')}</h3><div className="attn-table-scroll"><table className="attn-scores"><thead><tr><th>{t('token')}</th><th>{t('scaledScore')}</th><th>{t('maskedScore')}</th><th>{t('weight')}</th></tr></thead><tbody>{row.weights.map((weight, n) => <tr key={n} data-selected={keyId === n}><td><button type="button" aria-pressed={keyId === n} onClick={() => setKeyId(n)} data-testid={`attention-key-${n}`}>{t(`token${n}`)}</button></td><td>{format(row.scores[n])}</td><td><MathFormula>{Number.isFinite(row.masked[n]) ? format(row.masked[n]) : String.raw`-\infty`}</MathFormula></td><td><span className="attn-weight-bar"><i style={{ width: `${weight * 100}%` }}/></span>{(weight * 100).toFixed(1)}%</td></tr>)}</tbody></table></div>
            <label className="attn-shift"><span>{t('shift')}<output>{config.shift}</output></span><input type="range" min="0" max="32" value={config.shift} onChange={event => change('shift', Number(event.target.value))} data-testid="attention-shift"/></label>
          </div>
        <div className="attn-selected-weight"><p className={inspected.masked ? 'attn-excluded' : 'attn-note'}>{inspected.masked ? t('excluded') : t('included')}</p><Formula>{String.raw`\widehat s_{${config.query},${keyId}}=${inspected.masked ? String.raw`-\infty` : format(inspected.score)},\quad a_{${config.query},${keyId}}=\frac{${format(inspected.exponential,4)}}{${format(inspected.denominator,4)}}\approx${format(inspected.weight,4)}`}</Formula></div>
      </div></section>

      <section className="attn-section" data-testid="attention-aggregate"><div className="algorithm-explanation"><div className="attn-heading"><span>06</span><div><h2 data-section-anchor="attention-aggregate">{t('aggregateTitle')}</h2><p>{t('aggregateLead')}</p></div></div>
        <div className="attn-multiplication"><Matrix name="P_h" values={head.probabilities} selectedRow={config.query}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name="V_h" values={head.v} selectedRow={keyId}/><MathFormula>{String.raw`=`}</MathFormula><Matrix name="O_h" values={head.output} selectedRow={config.query}/></div><Formula>{FORMULAS.value}</Formula>
            <div className="attn-value-terms"><h3>{t('valueTerms')}</h3><p className="attn-caption">{t('headOutputNote')}</p><div>{row.terms.map((term, n) => <button type="button" key={n} aria-pressed={keyId === n} onClick={() => { setKeyId(n); setStage('value'); }}><span>{t(`token${n}`)}</span><MathFormula>{String.raw`${format(row.weights[n], 2)}\times`}</MathFormula><VectorCells name={`v_${n}`} values={head.v[n]}/><MathFormula>{String.raw`\approx`}</MathFormula><VectorCells name={`a_${n}v_${n}`} values={term}/></button>)}</div><Formula>{String.raw`o_{${config.query},${headId}}=\sum_n a_{${config.query},n,${headId}}v_{n,${headId}}`}</Formula><VectorCells name={`o_{${config.query},${headId}}`} values={row.output}/></div>        <p className="attn-note">{t('outputMeaning')}</p><Formula>{String.raw`O_h=\operatorname{softmax}\!\left(\frac{${config.rope ? String.raw`\widetilde Q_h\widetilde K_h^\top` : String.raw`Q_hK_h^\top`}}{${scale}}+${config.causal ? 'M' : '0'}\right)V_h`}</Formula><p className="attn-caption">{t('formulaGuide')}</p>
        <details className="attn-geometry-detail"><summary>{t('compareAfter')}</summary>
        <div className="attn-scaling-grid">{comparisons.map(comparison => <div key={comparison.mode} data-testid={`attention-scale-${comparison.mode}`}><h3>{t(comparison.mode === 'none' ? 'scalingNone' : comparison.mode === 'sqrt' ? 'scalingSqrt' : 'scalingDimension')}</h3><Formula>{String.raw`c=${comparison.mode === 'sqrt' ? String.raw`\sqrt2` : comparison.divisor},\quad\sigma=\frac{\sqrt2}{c}\approx${format(comparison.theoreticalStd)}`}</Formula><span className="attn-caption">{t('standardDeviation')}</span><div className="attn-sigma-track"><i style={{width:`${comparison.theoreticalStd / Math.sqrt(2) * 100}%`}}/></div><h4>{t('comparisonScores')}</h4><VectorCells name={`s_{${config.query},:}`} values={comparison.scores}/><h4>{t('comparisonWeights')}</h4>{comparison.weights.map((weight, i) => <div className="attn-scaling-weight" key={i}><span>{t(`token${i}`)}</span><div><i style={{width:`${weight * 100}%`}}/></div><strong>{(weight * 100).toFixed(1)}%</strong></div>)}<p className="attn-caption">{t('comparisonOutput')}</p><VectorCells name="o_h" values={comparison.output}/>{(config.scaled ? comparison.mode === 'sqrt' : comparison.mode === 'none') && <span className="attn-current-scale">{t('scalingCurrent')}</span>}</div>)}</div>        {config.causal && config.query === 0 && <p className="attn-note">{t('oneKey')}</p>}</details>
        <details className="attn-geometry-detail attn-advanced" open={inspectionOpen} onToggle={event=>setInspectionOpen(event.currentTarget.open)}><summary>{t('inspectMore')}</summary>
        <div className="attn-stepper"><button type="button" disabled={step === 0} onClick={() => setStage(STAGES[Math.max(0, step - 1)])} data-testid="attention-prev"><ChevronLeft size={16}/>{t('previous')}</button><span role="status">{t('currentStep')} {step + 1} / {STAGES.length} · {t(stage)}</span><button type="button" disabled={step === STAGES.length - 1} onClick={handleNextStep} data-testid="attention-next">{t('next')}<ChevronRight size={16}/></button></div>
        <div className="attn-flow" aria-label={t('inspect')}>{STAGES.map((id, i) => <button key={id} type="button" aria-current={stage === id ? "step" : undefined} onClick={() => setStage(id)} data-testid={`attention-stage-${id}`}><span><small aria-hidden="true">{i + 1} · </small>{t(id)}</span><MathFormula>{SHAPES[i]}</MathFormula>{i < STAGES.length - 1 && <ArrowRight size={14} aria-hidden="true"/>}</button>)}</div>
          <div className="attn-inspector" data-testid="attention-inspector"><div className="attn-inspector-heading"><h3>{t('inspect')} · {t(stage)}</h3><span>{selectedLabel}</span></div>{inspected.masked && <p className="attn-excluded">{t('excluded')}</p>}{inspector}</div>
        </details>
      </div></section>
      </SGLangKnowledgeGroup>
      <SGLangKnowledgeGroup kind="output">
      <section className="attn-section" data-testid="attention-heads"><div className="algorithm-explanation">
        <div className="attn-heading"><span>07</span><div><h2 data-section-anchor="attention-heads">{t('headsTitle')}</h2><p>{t('headsLead')}</p></div></div>
        <div className="attn-head-training" data-testid="attention-head-training"><h3>{t('headsTrainingTitle')}</h3><p>{t('headsTraining')}</p></div>
        <Formula>{FORMULAS.heads}</Formula><p>{t('headNote')}</p><div className="attn-heads-path" data-testid="attention-merge">
          <div className="attn-merge-label">{t('mergeHeads')}</div><div className="attn-merge-heads">{model.heads.map(item => <button type="button" key={item.id} data-head={item.id} aria-pressed={headId === item.id} onClick={() => setHeadId(item.id)} data-testid={`attention-merge-head-${item.id}`}><strong>{t('head')} {item.id}</strong><Matrix name={`P_${item.id}[${config.query},:]`} values={[item.selected.weights]}/><Matrix name={`O_${item.id}`} values={item.output} selectedRow={config.query}/></button>)}</div>
          <div className="attn-merge-label">{t('mergeProjection')}<MathFormula>{String.raw`C=\operatorname{Concat}(O_0,O_1),\quad Y=CW_O`}</MathFormula></div>
          <div className="attn-merge-equation"><Matrix name="C" values={model.concatenated} selectedRow={config.query} columnGroups={[0,0,1,1]} selectedGroup={headId}/><MathFormula>{String.raw`\times`}</MathFormula><Matrix name="W_O" values={model.weights.o}/><MathFormula>{String.raw`=`}</MathFormula><div className="attn-final"><Matrix name="Y" values={model.output} selectedRow={config.query}/></div></div>
        </div>
        <p className="attn-caption">{t('outputNote')}</p><p className="attn-note">{t('positionBridge')}</p>
      </div></section>
      </SGLangKnowledgeGroup>
<AttentionHistory/>
<PracticeBridge chapter="attention"/>
      <section className="attn-section attn-sources"><h2 data-section-anchor="attention-sources">{t('source')}</h2><div><a href="https://arxiv.org/html/1706.03762v7#S3.SS2" target="_blank" rel="noreferrer">{t('transformerPaper')}</a><a href="https://arxiv.org/html/2104.09864v5#S3" target="_blank" rel="noreferrer">{t('ropePaper')}</a></div><p>{t('scope')}</p><button className="attn-link" type="button" onClick={() => jumpTo('attention-workbench')}>{t('backWhole')}<ArrowRight size={14}/></button></section>
    </div>
  </div></div>;
}
