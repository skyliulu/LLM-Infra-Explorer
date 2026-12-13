[![LLM Infra Explorer — From a single token to the whole system](./media/readme-hero.svg)](https://skyliulu.github.io/LLM-Infra-Explorer/)

**[Open the Workbench ↗](https://skyliulu.github.io/LLM-Infra-Explorer/)** · [English](./README.md) · [简体中文](./README.zh-CN.md)

**Android (8.0+): [Download latest APK](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest/download/LLM-Infra-Explorer.apk)** · [Releases](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest) · [Offline reading and release setup](./android/README.md)

Courses are bundled for offline reading. When online, download course updates from within the app.

React · Vite · Interactive matrices · Step-by-step execution · AGPL-3.0

**Make LLM infrastructure visible.** Trace execution, inspect tensors and memory, and see how the whole system fits together.

| See the system | Open the microscope | Follow execution |
| :--- | :--- | :--- |
| Compare architectures, memory ownership and resource costs. | Click components and matrix records to inspect inputs, outputs and provenance. | Play, pause and step through ordered operations at your own pace. |

## Choose a question, then explore

30 workbenches across 8 areas, in the same reading order as Home and the sidebar. Follow the sequence or choose a branch: Helpful foundations in the header links to prerequisite topics, while each chapter ends with Continue learning and Related branches.

| Area | Workbench | What you can investigate |
| :--- | :--- | :--- |
| Foundations | [**GPU & CUDA ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#gpucudagraph) | Whole-chip & SM architecture overview, dynamic warp scheduling & occupancy, memory coalescing & Tensor Core tiling, CUDA Graph / Piecewise Graph, operator fusion, A100–B200 Dense Roofline model, and Volta–Rubin evolution. |
| Foundations | [**LLM Inference ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#llm) | Prefill/decode, Roofline arithmetic intensity, per-layer KV, Dense/MoE, and temperature/Top-K/Top-P sampling. |
| Algorithm Basics | [**Model Architecture ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#modelarch) | DeepSeek-V3 as a connected model: block-to-block hidden-state handoff, Attention / FFN anatomy, and Dense vs MoE token routing. |
| Algorithm Basics | [**Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#attention) | Trace Q/K/V projection, scaling, masking, softmax, weighted values and multi-head output, with optional RoPE integration, MLA latent reassociation and KDA recurrence; RoPE rotation and frequency scales continue in the next chapter. |
| Algorithm Basics | [**RoPE ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#rope) | Q/K rotation, relative position, multiple frequencies and six scaling types, with computed caches, training distinctions and pinned SGLang code. |
| Algorithm Basics | [**FFN ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#ffn) | Follow SwiGLU through RMSNorm, two projections, SiLU, channelwise gating, output projection, expert aggregation and residuals; inspect matrix cells and pinned SGLang source. |
| Algorithm Basics | [**Transformer Lab ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#transformerlab) | Implement eight Python modules, compare annotated references and tests, then assemble a decoder language model. |
| Attention | [**Flash Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#flash) | Standard vs V1–V4; tiles, SRAM/HBM IO, FA3/FA4 FP8 Incoherent Processing, and Causal persistent tile scheduling. |
| Attention | [**Flash Decode ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#flashdecode) | Split-K, paged KV, GQA Tensor Core packing, SM occupancy crossover, and FlashMLA shared latent decoding. |
| Attention | [**Sparse Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn) | DSA, CSA, HCA, local windows, record provenance, NSA/MoBA block sparsity, and Attention Sinks. |
| Attention | [**Linear Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#linearattn) | Softmax, kernelization, Chunkwise Prefill, GLA, Gated DeltaNet, and Hybrid Linear/Full layer stacks. |
| Memory & Precision | [**Quantization ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization) | BF16, INT4/INT8, Block-wise FP8, NVFP4/MXFP4 W4A4, Roofline crossover, QuaRot Hadamard rotation, and runtime scaling. |
| Memory & Precision | [**PagedAttention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#pagedkv) | KV fragmentation, Block Table virtual-to-physical translation, Copy-on-Write sharing, Swap vs Recompute preemption, vAttention, and KV sizing. |
| Memory & Precision | [**Radix HiCache ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#radixcache) | One prefix tree across GPU, host and external storage, Hybrid Mamba/Linear state checkpoints, LPM scheduling, and KV layouts. |
| Memory & Precision | [**Mooncake ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#mooncake) | Control/data-plane split, Conductor prefix index, shared L3 KV pool with hot replication, zero-copy RDMA fetch, and KV-footprint economics. |
| Parallelism | [**Parallel Strategy ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel) | DP/TP/PP/CP/EP/ETP, tensor shards, GPU ranks, SP/Ulysses/ZigZag-Ring prefill, and asymmetric P/D KV resharding. |
| Parallelism | [**DP Attention ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#dpattention) | KV ownership, MoE bridges, workload skew + Dummy Forward, P/D barrier collision, and TBO micro-batch overlap. |
| Parallelism | [**Collective Comm ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#commcollective) | Ring/Tree/NVLS SHARP topologies, MoE All-to-All skew, NVLink vs IB alpha-beta cliffs, GPUDirect RDMA / RoCEv2 PFC, IBGDA overlap, and placement. |
| Serving Systems | [**Model Loading ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#modelloading) | Ling3 Flash release files, native classes, Safetensors, four-rank weights, startup and request-state pools. |
| Ling3 Adaptation | [**Ling3 Adaptation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#ling3adaptation) | A dedicated topic with eight direct sidebar entries and focused adaptation pages for model, weights, state, parallelism, kernels, precision, serving and validation. |
| Serving Systems | [**Serving Scheduler ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#scheduler) | Iteration-level Continuous Batching, Chunked Prefill token budgets, FCFS/SJF/LPM queue policies, KV watermark preemption, and tuning knobs. |
| Serving Systems | [**PD Disaggregation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#pdrouter) | End-to-end P/D architecture, Chunked Prefill budgets, layer-wise KV pipelining & resharding, cache-aware routing, dynamic P:D Goodput, and SLO ops. |
| Serving Systems | [**Structured Output ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#structuredoutput) | JSON Schema / CFG compilation, XGrammar split bitmasking, FSM logits masking, Jump-Forward decoding, async CPU/GPU overlap, and BPE pitfalls. |
| Multimodal Infra | [**VLM & Visual Tokens ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#vlmvision) | ViT dynamic tiling (AnyRes / NaViT), Projector token compression, 3D M-RoPE coordinates, video frame KV budgets, and VLM serving diagnosis. |
| Multimodal Infra | [**EPD Disaggregation ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#epdserving) | Encode–Prefill–Decode disaggregation, 80× smaller E→P embedding transfer, async nvJPEG preprocessing, content-addressed caching, and E:P:D ratios. |
| Multimodal Infra | [**Diffusion & DiT Infra ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#diffusiondit) | End-to-end DiT & video pipeline, 3D patchify quadratic attention wall, CFG + USP parallelism, TeaCache reuse, 3D Tiled VAE OOM, and FP8/SVDQuant. |
| Advanced Inference | [**Speculative Decoding ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#speculative) | Draft–Target verification, load crossover, rejection correction, EAGLE-2, DSpark, and native MTP. |
| Advanced Inference | [**Engram ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#engram) | N-gram retrieval, context-aware gates, Zipf prefetch hiding budget, and U-shaped MoE/Engram allocation law. |
| Advanced Inference | [**DeepSeek CED ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#cachearch) | Causal Encoder-Decoder, CSA2 sharing, FP4 byte budgets, hierarchical indexing, 20×128 SWA receptive cone, and chunked 2:1 parity. |
| Advanced Inference | [**DeepInfer ↗**](https://skyliulu.github.io/LLM-Infra-Explorer/#deepinfer) | Wide-EP reuse, dynamic EPLB, Mega MoE overlap, shared 3FS history, prefill time-quota chunking, and ZOS device patching. |

### A path into DeepSeek CED

Start with [sparse selection and compressed history](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn?section=sparse-overview), [number formats and quantization error](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization?section=quant-numeric), and [prefix reuse and tiered caches](https://skyliulu.github.io/LLM-Infra-Explorer/#radixcache?section=radix-hicache). These are helpful foundations, not a requirement to finish every earlier chapter.

CED unfolds as **serving benefits → architecture → CSA2 ownership → byte budgets → hierarchical indexing → session lifecycle**. Benefit cards lead directly to their mechanisms. Follow continuous generation, short-gap recovery, expired checkpoints and bounded decoder replay in one animated session, with approximation and runtime boundaries made explicit.

### One shared workbench

Language, light/dark/system appearance, section navigation and sharing live in the site header. Experiment settings survive chapter navigation; playback stays local. Share links restore the chapter, section and primary parameters.

## Inside the workbench

Explore selected **English workbenches in motion**: start with the overview, see connected views respond, then move into the details. Click a demo to open its chapter, or use the native-resolution video and full-workbench overview below it.

### 01 / Inference — tokens, cache and the execution pipeline

Start with the token sequence, layer KV cache, tensor pipeline and engine code together. Replay prefill, inspect attention and MoE, then return to the overview with the updated state.

[![LLM Inference full workbench: tokens, layer KV, tensor pipeline and engine code](./media/previews/llm-inference.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#llm)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#llm) · [HD video](./media/previews/llm-inference.mp4) · [Full workbench overview](./media/previews/llm-inference.png)

### 02 / Sparse Attention — tradeoffs, architecture and query execution

Compare memory and traffic first, follow one Query through the connected architecture, then drill into a component without losing the system view.

[![Sparse Attention full workbench: resource comparison, connected architecture and query execution](./media/previews/sparse-attention.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#sparseattn) · [HD video](./media/previews/sparse-attention.mp4) · [Full workbench overview](./media/previews/sparse-attention.png)

### 03 / Quantization — precision, storage and runtime

Tour precision controls, storage and reconstruction, offline preparation and the inference engine—not just one bit field.

[![Quantization full workbench: precision controls, storage, offline preparation and inference](./media/previews/quantization.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#quantization) · [HD video](./media/previews/quantization.mp4) · [Full workbench overview](./media/previews/quantization.png)

### 04 / Parallel strategies — from tensor shards to GPU topology

Compose parallel dimensions and watch tensor ownership, layer partitioning and the physical GPU map change together.

[![Parallel Strategy full workbench: controls, logical tensor layout and physical GPUs](./media/previews/parallel-strategies.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#parallel) · [HD video](./media/previews/parallel-strategies.mp4) · [Full workbench overview](./media/previews/parallel-strategies.png)

### 05 / Engram — architecture, retrieval and system dataflow

See network topology, N-gram retrieval and engine code together, then follow projection, gating, residual fusion and system data movement.

[![Engram full workbench: network topology, retrieval, gating, code and system timeline](./media/previews/engram.gif)](https://skyliulu.github.io/LLM-Infra-Explorer/#engram)

[Open chapter ↗](https://skyliulu.github.io/LLM-Infra-Explorer/#engram) · [HD video](./media/previews/engram.mp4) · [Full workbench overview](./media/previews/engram.png)

### A useful way to explore

**Compare → change a parameter → inspect a record → step through the result.**

Cooperating subsystems stay together in one architecture; switches represent genuine alternatives. Ordered processes support playback where it helps explain execution. Sparse Attention defaults to **2 seconds per step**, with speed, pause and single-step controls. Every module supports English and Chinese.

> **Reading the numbers:** resource estimates follow each module's stated assumptions and sources. Stored bytes, transferred bytes, supported history and measured latency are different quantities. Animation time is a teaching pace, not a GPU benchmark.

## Run locally

Requires Node.js and npm.

```bash
git clone https://github.com/skyliulu/LLM-Infra-Explorer.git
cd LLM-Infra-Explorer
npm install
npm run dev
```

Open the local URL printed by Vite. To build and inspect the production site:

```bash
npm run build
npm run preview
```

**Built with** React 18, Vite, Tailwind CSS, Framer Motion and KaTeX. The application is a static SPA deployed with GitHub Pages.

## What comes next

- **Serving:** continuous batching, request scheduling and cache-aware admission.
- **Distributed execution:** expert load balancing, interconnects and collective communication.
- **Measured performance:** hardware-backed profiles, TTFT/TPOT and end-to-end tradeoffs.

These are candidate directions, not a delivery schedule. [Suggest a topic or report an issue](https://github.com/skyliulu/LLM-Infra-Explorer/issues). Technical corrections are especially welcome—include a source, the module and the parameters needed to reproduce the issue.

### Maintaining these previews

Animations are recorded from real module controls with `scripts/capture-readme-motion.cjs`; the first overview frame is also saved as the companion PNG. With Playwright, Chromium and FFmpeg available, start the app and run:

```bash
node scripts/capture-readme-motion.cjs
```

`PREVIEW_URL` selects another local server. Capture states and runtime errors are recorded in `media/previews/motion-capture.json`. GIFs are encoded up to 1600 pixels wide; videos and stills retain the original capture resolution.

For a local browser preview with relative images and GIF playback, run `node scripts/preview-readme.cjs` with `marked` available, then open the address printed in the terminal. This preview uses GFM parsing; GitHub controls its own surrounding styling.

## License

[GNU Affero General Public License v3.0](./LICENSE). Commercial use and network deployment are subject to its terms.

## Source companion

[SGLang source companion](docs/sources/sglang.md): pinned local checkout and grouped QKV, RoPE, KV/attention and output-projection excerpts alongside their actual diagrams in the Attention and RoPE chapters. Run `npm run check:attention-source` with the sibling SGLang checkout.
