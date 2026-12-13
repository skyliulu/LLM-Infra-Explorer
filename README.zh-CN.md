[![LLM Infra Explorer — From a single token to the whole system](./media/readme-hero.svg)](https://skyliulu.github.io/LLM-Infra-Explorer/)

**[Open the Workbench ↗](https://skyliulu.github.io/LLM-Infra-Explorer/)** · [English](./README.md) · [简体中文](./README.zh-CN.md)

**Android（8.0+）：[下载最新版 APK](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest/download/LLM-Infra-Explorer.apk)** · [发布记录](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest) · [离线阅读与发布配置](./android/README.md)

内置完整离线课程，无网络时也能阅读；联网后可在 App 内下载课程更新。

React · Vite · Interactive matrices · Step-by-step execution · AGPL-3.0

**让大模型基础设施看得见。** 追踪执行，检查张量与显存，理解各个组件如何组成完整系统。

| 看整体系统 | 打开显微镜 | 跟随执行 |
| :--- | :--- | :--- |
| 对比架构、显存所有权与资源开销。 | 点击组件和矩阵记录，检查输入、输出与来源。 | 用播放、暂停与单步，按自己的节奏理解执行顺序。 |

## 带着问题选择章节

30 个工作台覆盖 8 大方向，按首页与侧边栏的阅读顺序排列。可以顺序探索，也可以选择分支；顶部“建议先了解”直达所需基础，章末区分“继续学习”和“相关分支”。

| 方向 | 工作台 | 可以探索什么 |
| :--- | :--- | :--- |
| Foundations | [**GPU & CUDA ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#gpucudagraph) | 整卡与 SM 整体架构蓝图、动态 Warp 调度与占用率、访存合并与 Tensor Core 分块数据流、CUDA Graph / Piecewise Graph 切分、算子融合、A100–B200 Dense Roofline 模型，以及 Volta–Rubin 代际演进。 |
| Foundations | [**LLM Inference ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#llm) | Prefill/Decode、Roofline 算术强度、逐层 KV、Dense/MoE 与温度/Top-K/Top-P 采样。 |
| Algorithm Basics | [**Model Architecture ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#modelarch) | DeepSeek-V3 整体结构、Block 输出到下一层输入的连接、Attention / FFN 分工，以及 Dense 与 MoE 的 token 路由差异。 |
| Algorithm Basics | [**Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#attention) | 从 Q/K/V 投影到缩放、掩码、softmax、V 汇总和多头合并；再验证 MLA latent 重排与 KDA 递推；RoPE 的详细推导在下一章展开。 |
| Algorithm Basics | [**RoPE ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#rope) | Q/K 旋转、相对位置、多频率与六类缩放方案；区分计算缓存和模型训练，并配固定版本 SGLang 代码。 |
| Algorithm Basics | [**FFN ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#ffn) | 沿 SwiGLU 公式计算 RMSNorm、两路投影、SiLU、逐元素门控、输出投影、专家汇总与残差；可点击矩阵单元展开乘加，并对照 SGLang 源码。 |
| Algorithm Basics | [**Transformer Lab ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#transformerlab) | 通过八节 Python 模块练习，对照注释、参考实现和测试，组装完整 Decoder 语言模型。 |
| Attention | [**Flash Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#flash) | Standard 与 V1–V4、分块与 HBM IO、FA3/FA4 FP8 非相干处理与 Causal 持久化调度。 |
| Attention | [**Flash Decode ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#flashdecode) | Split-K、分页 KV、GQA Tensor Core 打包、SM 占用拐点与 FlashMLA 潜向量解码。 |
| Attention | [**Sparse Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn) | DSA、CSA、HCA、局部窗口、记录来源、NSA/MoBA 块稀疏与 Attention Sink。 |
| Attention | [**Linear Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#linearattn) | Softmax、核函数、Chunkwise Prefill、GLA、Gated DeltaNet 与混合层栈。 |
| Memory & Precision | [**Quantization ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization) | BF16、INT4/INT8、分块 FP8、NVFP4/MXFP4 W4A4、Roofline 拐点、QuaRot 旋转与引擎执行。 |
| Memory & Precision | [**PagedAttention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#pagedkv) | KV 显存碎片、Block Table 虚拟到物理寻址、Copy-on-Write 共享、Swap 与 Recompute 抢占、vAttention 及容量速算。 |
| Memory & Precision | [**Radix HiCache ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#radixcache) | 同一棵前缀树上的 GPU／主机／外部存储、混合 Mamba/线性状态检查点与 CoW、LPM 调度与 KV layout。 |
| Memory & Precision | [**Mooncake ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#mooncake) | 控制/数据面解耦、Conductor 前缀索引、L3 共享池与热点多副本、零拷贝 RDMA 与 KV 体积经济边界。 |
| Parallelism | [**Parallel Strategy ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel) | DP/TP/PP/CP/EP/ETP、张量切片、GPU Rank、SP/Ulysses/ZigZag-Ring 与非对称 P/D 重排。 |
| Parallelism | [**DP Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#dpattention) | KV 所有权、MoE 桥接、负载倾斜与空卡 Dummy、P/D 屏障碰撞及 TBO 双微批交叠。 |
| Parallelism | [**Collective Comm ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#commcollective) | Ring/Tree/NVLS SHARP 拓扑、MoE All-to-All 倾斜、NVLink/IB 断层、GPUDirect RDMA 与 RoCEv2 PFC、IBGDA 交叠及拓扑放置排障。 |
| Serving Systems | [**Model Loading ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#modelloading) | 以 Ling3 Flash 串联发布文件、原生类、Safetensors、四卡权重、服务启动与请求状态池。 |
| Ling3 Adaptation | [**Ling3 Adaptation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#ling3adaptation) | 独立适配专题：八类工作的左侧目录及逐项阅读，覆盖模型、权重、状态、并行、kernel、量化、服务与验证。 |
| Serving Systems | [**Serving Scheduler ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#scheduler) | 迭代级 Continuous Batching、Chunked Prefill Token 预算、FCFS/SJF/LPM 队列调度、KV 水位抢占主循环与生产参数调优。 |
| Serving Systems | [**PD Disaggregation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#pdrouter) | 端到端 PD 架构与状态机、Chunked Prefill 预算、逐层 KV 流水与非对称重排、缓存感知路由、动态 P:D Goodput 与生产可观测性。 |
| Serving Systems | [**Structured Output ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#structuredoutput) | JSON Schema / CFG 语法编译、XGrammar 掩码拆分、FSM 逐词掩码、Jump-Forward 跳步、CPU/GPU 异步交叠与 BPE 排障。 |
| Multimodal Infra | [**VLM & Visual Tokens ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#vlmvision) | ViT 动态分块（AnyRes / NaViT）、Projector 视觉 Token 压缩、3D M-RoPE 坐标编码、长视频帧采样 KV 账本与 VLM 排障。 |
| Multimodal Infra | [**EPD Disaggregation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#epdserving) | Encode–Prefill–Decode 三阶段分离、80× 轻量视觉特征传输、异步 nvJPEG 预处理、内容寻址多模态缓存与动态 E:P:D 配比。 |
| Multimodal Infra | [**Diffusion & DiT Infra ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#diffusiondit) | DiT / 视频生成端到端流水线、3D Patchify 注意力墙、CFG + USP 序列并行、TeaCache 动态复用、3D 分块 VAE 与 FP8/SVDQuant。 |
| Advanced Inference | [**Speculative Decoding ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#speculative) | Draft–Target 验证、高并发负载拐点、拒绝修正、EAGLE-2、DSpark 与原生 MTP。 |
| Advanced Inference | [**Engram ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#engram) | N-gram 检索、上下文门控、Zipf 预取掩盖预算与 MoE/Engram U 型分配律。 |
| Advanced Inference | [**DeepSeek CED ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#cachearch) | 因果编码器—解码器、CSA2 共享、FP4 字节账本、分层索引、20×128 SWA 感受野锥体与分块 2:1 奇偶边界。 |
| Advanced Inference | [**DeepInfer ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#deepinfer) | 宽 EP 复用、动态 EPLB、Mega MoE 交叠、共享 3FS 历史、Prefill 时间配额分块与 ZOS 设备侧调度。 |

### 深入 DeepSeek CED

先了解 [稀疏选择与压缩历史](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn?section=sparse-overview)、[数值表示与量化误差](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization?section=quant-numeric) 和 [前缀复用与分层缓存](https://skyliulu.github.io/LLM-Infra-Explorer/#radixcache?section=radix-hicache)，再进入 CED。它们是相关基础，不要求先读完所有章节。

CED 按 **业务收益 → 整体架构 → CSA2 所有权 → 字节预算 → 分层索引器 → 会话生命周期** 展开。收益卡直达原理；在同一条动态会话里观察连续生成、短间隔恢复、TTL 到期后的状态重建与有界 Decoder replay，并明确展示近似与运行时边界。

### 统一的工作台

全站共享语言、浅色／深色／跟随系统外观、章内定位和分享入口。切换章节保留实验配置；播放进度独立。分享链接可还原章节、内容位置与主要参数。

## 工作台预览

以下是精选章节的**英文完整工作台动态导览**：从总览开始，展示组件之间的联动，再进入细节。点击动画可打开对应章节；每组还提供高清原始视频与工作台全景图。

### 01 / Inference — tokens, cache and the execution pipeline

先看 Token 序列、逐层 KV Cache、张量流水线与引擎代码的整体关系，再重放 Prefill，进入 Attention 和 MoE，最后返回更新后的总览。

[![LLM Inference full workbench: tokens, layer KV, tensor pipeline and engine code](./media/previews/llm-inference.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#llm)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#llm) · [HD video](./media/previews/llm-inference.mp4) · [Full workbench overview](./media/previews/llm-inference.png)

### 02 / Sparse Attention — tradeoffs, architecture and query execution

先看显存与读取量的对比，再沿整体架构执行一次 Query，最后保留系统视图下钻具体组件。

[![Sparse Attention full workbench: resource comparison, connected architecture and query execution](./media/previews/sparse-attention.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn) · [HD video](./media/previews/sparse-attention.mp4) · [Full workbench overview](./media/previews/sparse-attention.png)

### 03 / Quantization — precision, storage and runtime

从精度控制、存储与重建，继续查看离线准备和推理引擎的完整工作台。

[![Quantization full workbench: precision controls, storage, offline preparation and inference](./media/previews/quantization.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization) · [HD video](./media/previews/quantization.mp4) · [Full workbench overview](./media/previews/quantization.png)

### 04 / Parallel strategies — from tensor shards to GPU topology

组合不同并行维度，同时观察张量所有权、层划分与物理 GPU 映射的变化。

[![Parallel Strategy full workbench: controls, logical tensor layout and physical GPUs](./media/previews/parallel-strategies.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel) · [HD video](./media/previews/parallel-strategies.mp4) · [Full workbench overview](./media/previews/parallel-strategies.png)

### 05 / Engram — architecture, retrieval and system dataflow

同屏查看网络拓扑、N-gram 检索和引擎代码，再追踪投影、门控、残差融合与系统数据移动。

[![Engram full workbench: network topology, retrieval, gating, code and system timeline](./media/previews/engram.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#engram)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#engram) · [HD video](./media/previews/engram.mp4) · [Full workbench overview](./media/previews/engram.png)

### 建议的探索方式

**对比方案 → 改一个参数 → 检查一条记录 → 单步跟踪结果。**

同一系统里的协作部件放在整体架构中，真实的替代方案使用切换。对有执行顺序的内容提供动态演示；Sparse Attention 默认**每步 2 秒**，可调速、暂停或单步。所有模块支持中英文。

> **如何理解数字：** 资源估算采用模块内注明的假设和来源。存储字节、传输字节、可容纳历史和实测延迟不是同一指标；动画节奏不代表 GPU 实际耗时。

## 本地运行

需要 Node.js 和 npm。

```bash
git clone https://github.com/skyliulu/LLM-Infra-Explorer.git
cd LLM-Infra-Explorer
npm install
npm run dev
```

打开 Vite 输出的本地地址。构建并预览生产版本：

```bash
npm run build
npm run preview
```

**技术栈：** React 18、Vite、Tailwind CSS、Framer Motion、KaTeX。应用为静态 SPA，部署在 GitHub Pages。

## 后续方向

- **Serving：** 连续批处理、请求调度与缓存感知的准入策略。
- **分布式执行：** Expert 负载均衡、互联与集合通信。
- **实测性能：** 硬件配置、TTFT/TPOT 与端到端权衡。

以上是候选方向，不代表固定交付计划。欢迎[建议主题或反馈问题](https://github.com/skyliulu/LLM-Infra-Explorer/issues)，尤其欢迎附带来源、模块和复现参数的技术纠错。

### 如何维护预览素材

`scripts/capture-readme-motion.cjs` 通过真实页面控件录制动画，同时把总览画面保存为高清 PNG。环境中已有 Playwright、Chromium 和 FFmpeg 时，启动应用后执行：

```bash
node scripts/capture-readme-motion.cjs
```

通过 `PREVIEW_URL` 指定其他本地服务地址。采集状态与运行时错误记录在 `media/previews/motion-capture.json`。GIF 最大宽度为 1600 像素，视频和静态图保留原始采集分辨率。

本地需要查看图片与 GIF 的完整渲染时，在环境中已有 `marked` 的情况下运行 `node scripts/preview-readme.cjs`，打开终端输出的浏览器地址。该预览使用 GFM 解析，GitHub 自身的外围样式由 GitHub 控制。

## 许可证

[GNU Affero General Public License v3.0](./LICENSE)。商业使用和网络部署须遵守该许可证条款。

## 源码对照

[SGLang 源码对照](docs/sources/sglang.md)：Attention 和 RoPE 章节按固定版本的 QKV、RoPE、KV/注意力与输出投影代码分组，先展示关键片段与同阶段的实际图解。旁边的本地 SGLang 仓库可供逐行阅读，使用 `npm run check:attention-source` 核对摘录。
