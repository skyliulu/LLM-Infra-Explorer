# Current delivery — Algorithm Basics, standalone Attention/RoPE and IDE source readers (2026-11-29)

This entry supersedes earlier combined-chapter placement/source-disclosure designs below. Algorithm Basics is a major navigation group between Foundations and the existing Attention techniques group. Its English entries are Attention then RoPE. There are 25 chapters in 8 groups. No deployment is requested.

Attention begins with the complete per-head equation and variable roles, then unfolds H×W_Q/W_K/W_V, head feature-column grouping, QK transpose, square-root scaling, M, row softmax, PV/O, and both-head C×W_O=Y. Detailed RoPE belongs to the next standalone chapter. Its argument remains basis rotation → actual projected Q/K matrices and scalar substitutions → relative position and transpose proof → attention weights/V effect → simultaneous multiple frequencies. The moved two-dimensional fixture links back to its H projection; the separate eight-dimensional frequency experiment is explicitly labeled.

Every major computational block now has a permanently visible IDE reader: eight in Attention and five in RoPE. Complete function tabs, pinned file paths/links, original line gutters, highlighted source and local explanations sit to the right above1150px and below the explanation on narrow screens. Tabs/scroll/focus are local presentation, not experiment configuration. Native DOM tensors/SVG/KaTeX and React remain appropriate; no renderer migration is needed. The complete function reader is preferred to collapsed excerpts because source matching is explicitly requested, while the formula path stays continuous on the left.

Fourteen complete functions are verbatim/dedented from SGLang v0.5.6 commit7ae368efde14f0b2abe769a5fbb99b8154b2a9b7. The selected path is TP1, equal Q/KV heads, unquantized, no bias/non-AMX, full ordinary RoPE, single causal no-prefix torch_native extend. QKV split separates projection kinds; actual head views have separate tabs. F.linear uses stored[out,in] weights, the transpose of the page's[in,out] matrices. Dot/scale/mask/softmax/PV share one real SDPA call; separate formula stages do not imply five SGLang functions or materialized global P. Backend flat head-ordered output corresponds to mathematical Concat. Native RoPE is a readable arithmetic reference; CUDA dispatch and higher-dimensional pairing layouts are named separately. The fixed-source versus page-ablation boundary is always visible. No SGLang/PyTorch/GPU runtime was executed.

Independent source/outcome review: ../attention/ide-source/independent-review.md. Fresh implementation snapshot and executed command/browser/production evidence are indexed by run.json. Owner read-through is recorded in reader-review.md. These replace the old 24-chapter/embedded-RoPE acceptance.


# Teaching handoff

Reader concern: reconstruct the derivation, rather than memorize RoPE's name or infer that dot products measure token distance.

Outcome → causes: position-aware attention → matching Q/K with a relative rotation → composition and inverse of rotation → two-dimensional basis linearity. Multiple scales → independently rotated coordinate pairs → geometric frequency spacing → sum of content-dependent pair contributions.

| Concept | Ownership | Depth |
| --- | --- | --- |
| Column vectors, basis decomposition, rotation matrix | RoPE | supply necessary novice bridge and explicit numerical example |
| Absolute position versus relative position, transpose/inverse | RoPE | derive and demonstrate with common translation |
| Scaled QK, causal softmax, weighted V | RoPE | complete small computed row so position has a real destination |
| Full transformer token/layer lifecycle | LLM Inference | link existing full execution; do not duplicate scheduler/cache machinery |
| Attention IO tiling | Flash Attention | link, not move rotation's mechanism there |
| Multimodal coordinate assignment | VLM & Visual Tokens | related branch, no M-RoPE implementation here |

Representation: rotate actual basis and resultant, not a moving phase badge; show Q/K both before and after translation with unchanged numerical score; expose all four frequency pairs simultaneously, not mutually exclusive algorithm modes. Selected group/token retains surrounding objects and numerical contributions. Training is expressed as different synthetic original Q/K, not changing the fixed frequency schedule.

Boundary prediction: a far key may score highly; a fast pair near-completing a cycle need not restore the total; zero original vector remains zero; negative components still obey rotation; common shifting cancels only with original content held fixed.
