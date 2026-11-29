# Current delivery — Algorithm Basics, standalone Attention/RoPE and IDE source readers (2026-11-29)

This entry supersedes earlier combined-chapter placement/source-disclosure designs below. Algorithm Basics is a major navigation group between Foundations and the existing Attention techniques group. Its English entries are Attention then RoPE. There are 25 chapters in 8 groups. No deployment is requested.

Attention begins with the complete per-head equation and variable roles, then unfolds H×W_Q/W_K/W_V, head feature-column grouping, QK transpose, square-root scaling, M, row softmax, PV/O, and both-head C×W_O=Y. Detailed RoPE belongs to the next standalone chapter. Its argument remains basis rotation → actual projected Q/K matrices and scalar substitutions → relative position and transpose proof → attention weights/V effect → simultaneous multiple frequencies. The moved two-dimensional fixture links back to its H projection; the separate eight-dimensional frequency experiment is explicitly labeled.

Every major computational block now has a permanently visible IDE reader: eight in Attention and five in RoPE. Complete function tabs, pinned file paths/links, original line gutters, highlighted source and local explanations sit to the right above1150px and below the explanation on narrow screens. Tabs/scroll/focus are local presentation, not experiment configuration. Native DOM tensors/SVG/KaTeX and React remain appropriate; no renderer migration is needed. The complete function reader is preferred to collapsed excerpts because source matching is explicitly requested, while the formula path stays continuous on the left.

Fourteen complete functions are verbatim/dedented from SGLang v0.5.6 commit7ae368efde14f0b2abe769a5fbb99b8154b2a9b7. The selected path is TP1, equal Q/KV heads, unquantized, no bias/non-AMX, full ordinary RoPE, single causal no-prefix torch_native extend. QKV split separates projection kinds; actual head views have separate tabs. F.linear uses stored[out,in] weights, the transpose of the page's[in,out] matrices. Dot/scale/mask/softmax/PV share one real SDPA call; separate formula stages do not imply five SGLang functions or materialized global P. Backend flat head-ordered output corresponds to mathematical Concat. Native RoPE is a readable arithmetic reference; CUDA dispatch and higher-dimensional pairing layouts are named separately. The fixed-source versus page-ablation boundary is always visible. No SGLang/PyTorch/GPU runtime was executed.

Independent source/outcome review: ../attention/ide-source/independent-review.md. Fresh implementation snapshot and executed command/browser/production evidence are indexed by run.json. Owner read-through is recorded in reader-review.md. These replace the old 24-chapter/embedded-RoPE acceptance.


# Principles and ownership

Result → cause: a context-dependent output → weights mixing available values → normalized compatible Q/K matches → learned projections and optional position relationships. Multi-head output → independent projected subspaces → per-head attention → concatenation and output projection. RoPE → paired rotation linearity → relative position operator → multiple fixed frequencies used by learned content.

| Topic | Editorial decision | Reason |
| --- | --- | --- |
| Q/K/V projections, dot-product geometry, scaling, causal masking, softmax and PV | Explain here | Attention's required causal spine |
| Multi-head split/independent computation/concat/W_O | Explain here | Prevent a single-row toy from masquerading as the entire algorithm |
| RoPE basis derivation, inverse/transpose, relative position and frequencies | Explain here as positional mechanism | Explicitly requested integration; preserve accepted depth |
| Whole transformer residual/FFN/sampling and KV lifecycle | Connect to LLM Inference | Existing chapter owns them; attention output is not next-token logits |
| Flash IO, sparse policies and recurrent linear attention | Connect to existing chapters | Optimizations/alternatives are not the foundational algorithm |
| Long-context scaling and multimodal RoPE | Leave out with source-scope note | Different task, do not turn the chapter into an exhaustive catalog |

Visible prediction tests: inspect a future key and explain zero contribution; alter only V projection and predict unchanged scores; shift all token positions and predict identical attention; disable scaling and observe concentration without calling it cosine similarity; inspect both heads and trace both into the same final output; use a large RoPE offset and permit a high score. A reader should retell these relationships from actual matrices, vector geometry and row terms, not from a diagram containing only operation names.

The latest requested narrative is formula-first rather than geometry-first. Start with visible H/h and WQ/WK/WV grids; expose row×column→component products; then QK transpose→scaled scores→mask→row-softmax→PV→MHA. Geometric projection is supporting detail. Graphical tensor identity must not silently switch from query-row to key-row scope. The square-root analysis and three-divisor worked comparison are a required default section, not optional prose behind a selector.

## Formula-order revision — 2026-11-29 (supersedes the prior layout acceptance)

The user explicitly rejected the prior default order: operands and outputs were split across the first source grid and an inspector, while a probability matrix appeared before its derivation. Correct arithmetic and a working inspector did not establish the requested formula-first reading path. This is a teaching P2, repaired by changing the default representation rather than adding more explanatory text to the previous layout.

The current default is a continuous matrix calculation: three complete H×W_Q=Q, H×W_K=K, H×W_V=V rows → head split → Q_hK_h transpose=D_h and why dot products → D_h/sqrt(d_h)=S_h and why square root → S_h+M=masked scores and visibility → row softmax=P_h and normalized reading weights → P_hV_h=O_h and contextual content → both-head concat/W_O → retained RoPE microscope. Each operation shows its real input and output grids without requiring the advanced inspector. All source rows remain visible; changing a parameter-column selection opens a local scalar trace in that same product.

The semantic meaning is part of each default step: H from embeddings/preceding layer; three learned parameter matrices; Q/K matching features; V content supplied for aggregation; M visibility rather than learned content; per-head d_h as number of feature components; scaling as fluctuation control under explicit variance assumptions; softmax weights as per-query proportions; O as a newly mixed hidden representation. Move the detailed three-divisor softmax/PV comparison after those operations are introduced. The original seven-operator inspector remains an optional verification after O; it is no longer the carrier of the main explanation. Existing configs, source matrices, mathematics and RoPE branches remain canonical.

## Compact source and head splitting follow-up, 2026-11-29

The user now explicitly removes the primary-source row-vector/scalar expansions in favor of three compact complete H×W=result grids. The first section gains the missing head mechanism: independent matching/weight/content computation over the same tokens; distinct learned projections allow separate reading weights across feature views; all4 rows remain while the4 projected columns divide into two2-column heads. Q/K/V switches inspect that shared grouping, head cards drive the existing selected-head model. W_Q and Q concatenation identities clarify that each head still projects the complete H. This is a focused first-section repair/extension, not a replacement of the established formula order or numerical model. Source benchmark:1296.1→695.7px at1440px. Current evidence is in head-split/.


## RoPE arithmetic, variance and style revision — 2026-11-29

Latest user contract: explain the E in RoPE and its purpose above its formula; visibly calculate actual selected Q/K rotations rather than only a relative-position proof; define and compute standard deviation before explaining square-root scaling; align density and surfaces with Foundations → GPU & CUDA. The primary path is now compact projections/head split → standalone numerical RoPE section → dot → std/scaling → M → softmax → PV/O → MHA → retained detailed RoPE. The RoPE off-state preview is explicitly distinguished from the applied score. Current calculation controls share the original canonical model and configuration; no new lifecycle simulation or deployment. GPU comparison is actual rendered evidence, not a generic visual aspiration.


## Focused multi-head/std clarification — 2026-11-29

Latest user request adds the discussion of distinct per-head Q/K/V, per-head nonlinear softmax and joint training; these belong beside head splitting and output combination. Read Transformer §3.2.1–3.2.2 (https://arxiv.org/html/1706.03762v7): multiple learned projections and independent attention computations, concatenated output, variance-d scaling argument. Joint parameter updates follow by differentiating this composed network against the final loss; this is a mathematical consequence, not an implementation claim about a training framework. Simplify scaling around cancellation and population RMS deviation across observations: T observations differs from d_h components. Independent centered product variances add, giving variance d_h, then std sqrt(d_h); numerator does not grow quadratically in dimension. Preserve the worked complete four-outcome example, variable definitions, growth table and current interactions. Compact the derivation rather than adding another standalone appendix.


## Implementation handoff — 2026-11-29

Reader question: how do independent heads combine, and where are these exact operations in real SGLang? Thesis: preserve distinct per-head reading, join the results spatially, and map the same objects to a pinned caller chain. Explain packed linear/split, pair rotations and C×WO here; connect KV ownership/backend delegation here; leave actual cache engine design, tensor parallel collectives and optimized GPU algorithms to their owning chapters. Default closed disclosures preserve the whole formula argument. Native pair code is a mathematical reference, not CUDA dispatch. Scope: TP1, equal Q/KV heads, no bias/quantization/non-AMX, full plain RoPE; torch_native causal extend without prefix is the readable backend example. Fixed source corresponds to all three mathematical switches enabled. Source-state qualifiers were tested against main ablations by an independent reviewer.
