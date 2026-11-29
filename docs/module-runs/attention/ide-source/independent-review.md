# Independent review: permanent full-function source readers

Status: implementation-before-source review complete; final rendered review executed, with the findings/rechecks below. This note does not inherit the earlier source-excerpt/layout acceptance.

## New acceptance target

User requests an Algorithm Basics navigation group between Foundations and the Attention topic group, with Attention then a standalone RoPE. The complete Attention formula belongs at the beginning. Standard-deviation formulas must not require horizontal scrolling. Attention/RoPE calculation blocks should have permanently present IDE-style complete SGLang functions at their right, including file, original line numbers and relevant highlighting; short excerpts or collapsed source blocks do not satisfy this request.

## Source choices at the pinned revision

Independently read local SGLang commit `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7`. The conservative source path remains a synthetic two-head MHA mathematical mapping to LlamaAttention with TP1, Q/KV head counts equal, no bias/quantization/AMX, full ordinary RoPE, and a single torch-native causal extend request with no cached prefix. Native RoPE remains a readable mathematical reference, not a claim about ordinary CUDA dispatch.

| Block/meaning | Complete function range | Honest emphasis |
| --- | --- | --- |
| Overall Attention and packed QKV | `models/llama.py`, `LlamaAttention.forward`,188–199 |194–195 projection/split;196 RoPE;197 attention;198 output projection |
| Actual unquantized linear arithmetic | `layers/quantization/unquant.py`, `UnquantizedLinearMethod.apply`,123–143 |143 `F.linear`; explain stored[out,in] transpose and non-AMX boundary |
| Projection dispatch, if needed | `layers/linear.py`, `ColumnParallelLinear.forward`,424–436 |429 calls quant_method.apply; QKVParallelLinear inherits this method |
| Head view for Q/output | `layers/attention/torch_native_backend.py`, `TorchNativeAttnBackend.forward_extend`,182–227 |206 Q head view;207 output view;201–202 cache write;213–226 SDPA wrapper call |
| Head views for K/V | `layers/radix_attention.py`, `RadixAttention.forward`,95–131 |108–109 reshape K/V by head;123–131 backend dispatch |
| Position lookup and Q/K application | `layers/rotary_embedding.py`, `RotaryEmbedding.forward_native`,218–253 |235–236 position cache lookup;239–245 Q;248–252 K |
| Component rotation, relative-position math | same file, `_apply_rotary_emb`,62–88 |78–82 pair layout;83–84 rotation;85–88 reconstruct output |
| Multiple frequencies | same file, `RotaryEmbedding._compute_inv_freq`,140–160 |149–156 inverse-frequency formula |
| Position/frequency angle table | same file, `RotaryEmbedding._compute_cos_sin_cache`,162–171 |164–170 frequency, outer product and cosine/sine cache |
| Dot, scale, mask, softmax and weighted V | `layers/attention/torch_native_backend.py`, `TorchNativeAttnBackend._run_sdpa_forward_extend`,27–110 |97–104 is the shared SDPA call;102 scale;103 mask. Dot/softmax/PV are inside the PyTorch operator, not separate SGLang lines |
| Combined heads/output projection | complete `LlamaAttention.forward`,188–199 |197 returns flat head-ordered features,198 applies output projection |

The QKV `split` at Llama195 splits projection kinds, not heads. Do not label it as a head-splitting implementation. Likewise, backend output is already flat head-ordered `[T,H*d_v]`; a displayed mathematical Concat does not imply an explicit `torch.cat` in the code.

A complete function is the actual function declaration through its return/body end with internal statements/docstrings retained. Its line-number gutter must use the pinned file's original numbers, not restart at1. Highlighting should identify a real source operation; a conceptual mathematical decomposition can point to the same operator call from several sections. It must not invent five source functions or suggest SDPA necessarily materializes global score/probability matrices.

## Triton assessment

Inspected `layers/attention/triton_ops/extend_attention.py` and its caller in `triton_backend.py:790–859`. The complete decorated `_fwd_kernel` is211–539,329 lines, with prefix/cache handling, online softmax, sliding-window/custom masks, soft caps and other branches. It is a different backend from torch_native; putting its arithmetic inside the selected torch-native path would splice incompatible implementation contexts.

The shorter decorated `_fwd_kernel` in `triton_ops/prefill_attention.py:34–167` does expose dot115, scaling116, causal mask118–128, online normalization131–145 and PV153–154. However, it is called through `redundant_attention` (`extend_attention.py:646–680`) rather than implementing the displayed torch-native call. Its tile-local p and online accumulators are not the chapter's materialized global P matrix.

Recommendation: keep complete torch-native functions for the default elementary computation. If a Triton reader is supplied, name it as a separate implementation/backend and explain the blockwise online algorithm; do not silently substitute it to obtain more convenient highlight lines. That deeper teaching belongs naturally with the existing Flash chapter.

## Pending rendered checks

Verify actual navigation order/route transitions and standalone RoPE; formula presence on first screen; complete source blocks permanently adjacent to each calculation on desktop; responsive source access on mobile; file names, symbols, original line gutters and highlights against the ranges above; matching controls and right-hand mappings; absence of horizontal scrolling specifically in every std formula at320/390px; no regression in the continuous H→QKV→heads→RoPE→QK→scale→mask→softmax→PV→merge argument. Final browser evidence and findings will be appended after the owner supplies the completed render.

## Actual rendered follow-up

Read the actual Attention and standalone RoPE pages at1440px Chinese Light,1280px English Dark,390px English Dark and320px English Light. Inspected screenshots of the first screens and all13 calculation sections, read their explanatory content continuously in order, explored important control branches, and inspected the full-function tabs. Additional follow-up exercised the code-reader breakpoint at768/1140px and the actual mobile drawer. Actual `html[data-theme]` was read for each case.

### Explanation reconstructed from the current pages

Attention now starts visibly with the full per-head softmax((QKᵀ)/sqrt(d_h)+M)V formula, followed by Q/K/V projections and the multi-head output formula. The roles of H, Q/K, V, head dimension, M, O and Y are explained before the numerical sequence. The initial formula is completely visible in the first viewport at both desktop and320px.

The subsequent numerical argument remains H×W_Q, H×W_K, H×W_V → feature-column grouping into two heads → per-head QKᵀ → scaling → additive mask → row softmax → weighted V → both-head concatenation and W_O. Head splitting retains every token row and divides feature columns; it is explicitly distinct from the QKV projection-kind split. RoPE remains an optional position operation after projection and before the dot product, with a clear link to its own chapter. Both head outputs and C×W_O=Y remain together in one canvas.

The std explanation distinguishes observation count T from vector dimension d, defines mean and standard deviation from squared deviations, states the independence/zero-mean/unit-variance assumptions, explains variance addition and square-root fluctuation growth, and uses the four equally likely product-sum outcomes rather than pretending the four token logits are random trials. At all four primary widths, every displayed std formula fit without horizontal scrolling; screenshots confirm actual numbers/prose are visible rather than merely a zero page-overflow count.

Standalone RoPE retains the user's full conceptual path: original horizontal/vertical components and rotated basis → numerical projected Q/K, positions/angles, actual rotation matrices, component substitutions and rotated vectors → simultaneous translation with unchanged angle/dot product → transpose/inverse derivation → scores/softmax and one V output channel → simultaneous frequencies and the non-monotonic-distance boundary. The first two geometry plots now share a row at desktop, with the explanation beneath; the four frequency plots use two columns. Their arrows, angle arcs and numerical results remain readable beside the source reader.

### Source and interaction verification

- Eight Attention blocks and five RoPE blocks have permanently rendered IDE readers. At1440/1280px they sit to the right of the corresponding explanation; at390/320px they follow it. Source lines scroll inside the reader; the formula canvases do not acquire page-level horizontal overflow.
- Compared all14 function strings and their original line ranges to the pinned local checkout. Every line matches after common-indent removal. Independently parsed the pinned Python files with AST: each range starts at a real function declaration and ends at that function's complete body end. Record: `review-source-functions.json`.
- Clicked every available function button in all13 blocks in each primary browser case. Checked that visible code-line content equals the corresponding complete function, original gutter numbering starts/ends at its source range, and the highlighted range exists. Full-function bodies remain in the DOM even when the code pane shows only a scrollable portion.
- Projection text correctly identifies Llama195 as splitting Q/K/V and offers the real head-view and linear functions. Dot/scale/mask/softmax/PV correctly share the SDPA call; scale is mapped to the actual head_dim coefficient/scale argument and mask to is_causal. No five fictitious SGLang functions were introduced. RoPE readers distinguish the native arithmetic reference, CUDA dispatch and NeoX-vs-adjacent pairing. The fixed-source/page-switch boundary is now also permanently visible beside the code, with detailed execution assumptions still expandable.
- Changed Attention input to contrast, enabled RoPE, selected query2/head1, and inspected excluded key3. The future-key table renders actual `-\\infty`. Changed only V: both head P vectors stayed unchanged. Disabled scale/mask and checked the resulting state and the fixed-source note. The combined-head canvas kept both heads present throughout.
- RoPE numerical branch: contrast input, query2/key3/head1/shift7. Original vectors, positions9/10, matrices, expansions and rotated results change together. Also selected frequency pair3/distance6283, disabled RoPE in the score example and selected key4. All primary journeys had zero page exceptions and zero `.katex-error` nodes.
- Read the actual sidebar: Foundations → Algorithm Basics → Attention topic group, with Attention then RoPE under Algorithm Basics. Clicked all25 chapter links, checking active navigation/title and an actual rendered section anchor; no exceptions. Also opened the390px mobile drawer and inspected the visible group and entry order. This is a navigation smoke pass, not full validation of every other chapter's interactions.
- Created actual UI share links for Attention and RoPE, reloaded each, and read back their independent settings. Attention retained contrast/alternate V/query2/RoPE on/mask off/scale off. RoPE retained its own projection query/input/shift and frequency/score-switch settings.
- Opened historical `#attention?section=rope-rotation`, `rope-frequencies` and `attention-rope-calculation` links: each reaches the standalone RoPE page and the latter maps to `rope-calculation`. A combined old share containing both chapters' configurations restores RoPE projection input/query/shift and RoPE frequency settings. Returning to Attention retains the old parent configuration (query2, contrast input, alternate V, RoPE on, mask/scale off, shift7). Editing standalone RoPE query to3 leaves Attention query2 intact. The migrated target heading was actually near viewport top (about72px).

Evidence: `review-browser.mjs`, `review-observations.json`, `review-followup.mjs`, `review-followup.json`; `review-1440-*.png`, `review-390-*.png`, `review-320-*.png`, `review-1280-attention-first.png`, `review-mobile-drawer.png`, and `review-*-active-code-viewport.png`. Long element screenshots can include a sticky-header capture artifact; normal viewport captures were also opened when judging code focus and mobile navigation.

### Observed findings and repairs

**P2, repaired and independently rechecked: code reader did not bring highlighted lines into view below the stacked-layout breakpoint.** Reproduction:390px, Attention → scaling, where the gutter begins at110 despite footer “149–149”; switch to the SDPA function and the pane begins at27 despite highlight102. The initial effect subtracted offsets from different coordinate systems. Observed scrollTop0 at390/768/1140px; the highlighted lines were below the code viewport. The owner changed positioning to a bounding-rectangle difference plus current scrollTop. Independent recheck at390/768/1140/1280px finds both149 and102 inside the code viewport; normal viewport screenshots confirm actual visible highlights. At390px scrollTop is627/1188 for the two functions.

**P2, repaired and independently rechecked: near-parallel Q/K labels could visually identify the opposite arrow.** Reproduction on the initially reviewed artifact: standalone RoPE → multi-frequency experiment, default distance6, component pair0. The blue horizontal Q arrow had a black K label near its tip, while the purple slightly downward K arrow had a black Q label nearest it. The underlying vectors and label group identities were correct, but opposite vertical offsets/collision shifting created false visible associations. Evidence before repair: `review-1440-rope-frequencies.png`.

The owner now places near-coincident labels on the corresponding exterior side according to the actual arrow endpoints, colors each label to match its vector, and connects it to its endpoint with a fine dashed leader. Independently opened and inspected focused captures at distances0/6/63 in both desktop Light and Dark and at mobile390 Dark. Q/K identities are now clear for exact coincidence, slightly downward K and slightly upward K. Confirmed all18 captured Q/K leaders start at the actual arrow endpoint and use1px dashed styling rather than the main arrow's thick stroke. Evidence after repair: `review-labels.mjs`, `review-labels.json`, `review-labels-1440-light-{0,6,63}.png`, `review-labels-1440-dark-{0,6,63}.png`, `review-labels-390-dark-{0,6,63}.png`.

Final focused outcome: no remaining observed P0/P1/P2 source-fidelity, main-reading-chain or visual-usability issue in the requested Attention/RoPE/navigation/IDE scope. Both confirmed P2 findings were repaired and the affected final behavior was personally re-inspected.

### Limits

No real checkpoint, SGLang server, PyTorch operator or GPU kernel was executed. Source verification establishes the pinned implementation mapping and displayed code fidelity; the small numeric model remains synthetic. This independent review covers the cases stated above and does not replace the owner's complete theme/System/language matrix, production build or required full reader acceptance.
