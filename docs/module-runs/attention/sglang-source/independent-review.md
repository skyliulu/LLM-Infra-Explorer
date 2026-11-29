# Independent review: SGLang mapping and combined MHA layout

Reviewer: independent subagent `rope_review`. Reviewed the new outcome against the user's request to keep the existing Attention fundamentals article, put both heads in one large card followed continuously by concatenation/output, and connect QKV, RoPE and attention to actual SGLang source. This review did not assume earlier reviews passed the new scope. No implementation files were edited.

## Source boundary and reconstructed explanation

Independently inspected the local `/Users/carintimber/sglang` checkout and verified HEAD `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7` (v0.5.6). Read `LlamaAttention`, `QKVParallelLinear` and its inherited forward, the unquantized linear method, rotary helpers/native/CUDA dispatch, `RadixAttention`, the attention backend dispatch and torch-native extend/decode paths, and the MHA KV pool's buffer access/write.

The smallest coherent mapping is LlamaAttention, TP=1, equal Q/KV head counts, no bias/quantization, non-AMX linear arithmetic, full-dimensional ordinary RoPE without rope scaling, and one causal torch-native extend request with prefix length zero. This is a structural/mathematical mapping using the chapter's synthetic matrices; it is not a real checkpoint or a reproduced device execution. The H entering `LlamaAttention` is attention's input hidden state; the actual decoder caller applies input normalization first.

The explanation a reader can reconstruct from the visible article and its opened local source blocks is:

1. H is projected into Q/K/V. Three displayed products are equivalent to one packed projection followed by a last-dimension split. PyTorch's stored weight is output-by-input, hence the transpose of the displayed input-by-output convention.
2. The projected feature columns are partitioned into two heads before each head computes attention. Head count/dimension are architectural choices; training updates all heads and the output projection together. They are not a large trained attention head cut apart afterwards.
3. The numerical RoPE section shows the original vectors, positions, angles, rotation matrices, component calculations and results. The source constructs a position/frequency cosine/sine cache and applies elementwise rotations to Q/K. V is not rotated. The native helper makes the formula readable; choosing the torch-native attention backend does not select native RoPE on CUDA.
4. Each head calculates scaled, causally masked QK scores, softmax probabilities and weighted V. SGLang's example backend writes the rotated K and original V to cache, reads each request's K/V through its logical-to-physical token indices, and calls PyTorch SDPA with the head-dimension scale. The displayed intermediate score/probability matrices explain the operator's meaning without asserting that the backend materializes them.
5. Both heads remain visible in the same large card. Their O matrices are concatenated by feature columns into C, then multiplied by W_O to obtain Y. The backend already returns head-ordered flat features; its logical concatenation need not be an explicit `torch.cat`. `o_proj` implements the output projection.

Source-checked correspondences:

| Relationship | Pinned source read | Small example shape |
| --- | --- | --- |
| Packed QKV and split | `models/llama.py:149–199`; `layers/linear.py:135–173,424–436,764–850`; `quantization/unquant.py:94–143` | H `[4,4]`, stored packed weight `[12,4]`, result `[4,12]`, Q/K/V each `[4,4]` |
| RoPE cache and pairing | `rotary_embedding.py:49–88,91–171,218–254,318–355`; `custom_op.py:90–102` | Each head `[4,2]`; NeoX and adjacent pairing coincide at head dimension2 |
| Dispatch, cache and SDPA | `radix_attention.py:94–131`; `base_attn_backend.py` forward; `torch_native_backend.py:27–110,182–227,229–273`; `memory_pool.py:742–806` | Logical Q/K/V per request `[1,2,4,2]`; SDPA result `[1,2,4,2]`; backend output `[4,4]` |
| Head merge/output | `torch_native_backend.py:191–207,227`; `llama.py:196–199`; `linear.py` RowParallelLinear forward | C `[4,4]`, W_O `[4,4]`, Y `[4,4]` |

Important boundaries are actually present in the rendered text: NeoX pairs matching components across halves in higher dimensions, whereas the lower multi-frequency illustration uses adjacent pairs; torch-native attention and native RoPE are independent dispatch choices; decode uses one query with `causal=False` over request-bounded history; other attention backends need not implement the same internal path. The source blocks explicitly state that the fixed Llama path corresponds to RoPE, causal masking and standard scaling enabled. Disabling chapter switches is a teaching comparison, not a claim that Llama source disables those operations.

## Executed checks and inspected evidence

- Read the affected rendered sequence and all four source blocks on `http://127.0.0.1:5174/#attention` at1440px Chinese Light,390px English Dark and320px English Light. Read back actual `html[data-theme]`, rather than assuming the saved preference applied. Viewed the captured images, including normal viewport images that avoid sticky-header artifacts in long element captures.
- Both heads are simultaneously present, with their selected-row P vectors and full O matrices. C, W_O and Y follow within that same large gray canvas. Desktop uses a horizontal equation; mobile stacks the equation while retaining two visible head columns. At320px, the compact head cells use small type but the numeric signs/decimal values are visible and not clipped. No page/canvas horizontal overflow was observed; long source lines scroll inside the code block.
- Clicked head1 in the combined card: the global/local head selections follow it while both heads remain present. Changed query2/key3, enabled RoPE and shifted positions by7; the selected O/C/Y row changed together. Changed V to alternate: both P vectors remained unchanged and O changed. Disabled scale and mask and confirmed the fixed-source boundary remains visible.
- All three browser journeys had zero page exceptions and zero `.katex-error` elements. Captures/observations: `review-browser.mjs`, `review-observations.json`, `review-1440-attention-heads.png`, `review-390-attention-heads.png`, `review-320-attention-heads.png`, `review-*-attention-source-*.png`, `review-*-merge-viewport.png`.
- Independently compared all eight displayed source excerpts to the exact pinned files, line ranges and common-indent removal; every excerpt matches. Links are pinned to that commit. Inspected the attribution/Apache license notice.
- Ran `review-source-oracle.mjs`:12 standard-path configurations (two H fixtures × two V fixtures × shifts0/7/32),384 C/Y scalar comparisons within1e-10. This independent calculation uses stored `[out,in]` packed weights, F.linear-equivalent contraction, two-dimensional complex rotation, request-indexed retrieval from deliberately non-contiguous KV slots, causal scaled softmax, per-head weighted V and output projection. Results: `review-source-oracle.json`. This establishes the small mathematical/layout mapping; it does not execute SGLang or PyTorch.

## Findings and repair recheck

**P2, repaired: fixed-source example could be mistaken for the current switch state.** Reproduction on the initial reviewed page: leave the default RoPE-off state, open any SGLang block, and read the fixed context claiming correspondence to ordinary RoPE; the attention block also described the numerical example as causal even though the page permits disabling causal masking/scaling. This blurred a fixed implementation path and an experimental counterfactual. Reported to the owner. The final rendered Chinese/English context now explicitly bounds the source to RoPE/causal/standard-scaling enabled and identifies disabled states as numerical comparisons. Rechecked in all three browser cases.

The initial cache excerpt also began with an indented assignment after omitting its `else`. The owner changed it to the complete201–207 statement group. Final excerpts match the pinned source; the scale block now includes the actual `self.scaling = self.head_dim**-0.5` assignment.

No remaining observed P0/P1/P2 correctness, teaching-continuity or layout issue in this focused source/MHA scope. The source details are optional and locally placed, so the established formula-order explanation remains readable with them closed.

## Limits

No actual SGLang server, checkpoint, PyTorch SDPA kernel, cache allocator, CUDA/AMX execution, timing or numerical device parity was run. The independent browser review covers the three representative combinations above, not the owner's full language/theme/width/System matrix. The owner still owns the full rendered read-through, production/integration checks and final delivery evidence.
