# Independent source review: RoPE configuration types

Status: source/teaching audit and the independent numerical/rendered outcome review below are complete. This is a new extension; previous chapter reviews did not establish acceptance for it. No implementation files were edited.

## Scope and evidence

User asks what default/linear/dynamic/yarn/longrope/llama3 mean, whether these are trained, and whether they resemble vocabulary tables. Independently inspected local SGLang v0.5.6, verified HEAD `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7`, and read its dispatch and each corresponding rotary class. Also read [YaRN v2, §3.2–3.4 and §4.1](https://arxiv.org/html/2309.00071v2), [LongRoPE v1, §3.1–3.3](https://arxiv.org/html/2402.13753v1), and the [HF RoPE utilities documentation](https://huggingface.co/docs/transformers/main/en/internal/rope_utils). For a stable implementation-level HF comparison, inspected [Transformers v4.57.1 modeling_rope_utils.py](https://github.com/huggingface/transformers/blob/v4.57.1/src/transformers/modeling_rope_utils.py), including its dynamic update decorator and Dynamic NTK parameter function.

The proposed isolated comparison is coherent: rotary dimension16, base10000, original length8192, factors1/2/4/8. These are controlled mathematical fixtures, not actual checkpoint parameters or measured context quality. Keeping them independent of the preceding standard-RoPE labs avoids silently changing the original explanations.

## Verified runtime mathematics

Let θ_i = B^(-2i/d), i=0,…,d/2−1, and let a denote the multiplier applied to both cosine and sine. A transformed pair is a·R(pθ′_i)x. Scaling both Q and K by a multiplies the dot product by a²; this is not a pure norm-preserving rotation when a≠1.

| Type | Pinned SGLang source and verified interpretation |
| --- | --- |
| default | `RotaryEmbedding._compute_inv_freq:140–160`, cache162–171; θ′=θ, a=1. The base is supplied by model configuration, not universally10000. |
| linear | `LinearScalingRotaryEmbedding._compute_cos_sin_cache:431–463`; t is divided by s before the outer product, equivalent to θ′=θ/s. a=1. |
| dynamic | `DynamicNTKScalingRotaryEmbedding._compute_cos_sin_cache:491–509`; prebuilds cache length L=sL0 and changes base to B·(sL/L0−(s−1))^(d/(d−2)). For this chosen cache target that becomes B·(s²−s+1)^(d/(d−2)). a=1. Exclude the separate alpha branch in dispatch2635–2644. d must exceed2, supporting the choice of a separate16D specimen. |
| yarn | helpers512–555, `YaRNScalingRotaryEmbedding:557–623`; mixes θ/s and θ with a clipped index ramp derived from original-context rotation counts. Default β_fast32, β_slow1, extrapolation_factor1, attn_factor1. Its cache scales cosine and sine by a=1+0.1ln(s) for s>1; a=1 for s≤1. |
| longrope | `Phi3LongRoPEScaledRotaryEmbedding:626–762`; θ′_i=θ_i/c_i for a selected configured short/long factor vector. Default amplitude for both vectors is sqrt(1+ln(s)/ln(L0)) when max_position/L0=s>1, otherwise1. short_mscale/long_mscale can override it. Only NeoX layout is supported by this class. |
| llama3 | `Llama3RotaryEmbedding._compute_inv_freq:984–1002`; uses original wavelengths λ_i=2π/θ_i. With low_freq_factor1/high_freq_factor4: λ<L0/4 keeps θ, λ>L0 uses θ/s, and the middle band blends them with w=(L0/λ−1)/3. a=1. Boundary values meet continuously. The type refers to the Llama3.1-style scaling scheme, not every model released under the Llama3 name. |

The LongRoPE example must state that its factor vectors are illustrative, with exactly d/2 entries, rather than presenting invented values as searched checkpoint parameters. If varying s changes these vectors, that construction must remain visibly illustrative. A factor-one identity check applies only when the chosen factor vector is also all ones; arbitrary configured vectors do not automatically become identity merely because a separate global s control is1.

## Differences that must remain explicit

**SGLang Dynamic NTK is not an active-request-length simulation here.** The pinned class computes its cache from the configured target length. By contrast, HF v4.57.1's dynamic update decorator derives active length from max(position_ids)+1, recomputes frequencies on cache growth and can restore original frequencies for shorter input. Its parameter function clamps effective length to at least the configured original maximum. These are different execution policies despite a shared family name. The current HF main docs also use `rope_parameters`, whereas the pinned SGLang dispatcher reads rope_scaling with rope_type/type; the vocabulary does not imply field-by-field API compatibility.

**YaRN includes magnitude/attention scaling.** The paper combines frequency interpolation with pre-softmax temperature adjustment and explains applying the corresponding multiplier through Q/K's rotary values. Its long-context experiments include continued training; this does not mean the inference-time formula itself is learned on each call. Treating the method as only a slower rotation would omit a central part of it. [YaRN §3.4 and §4.1](https://arxiv.org/html/2309.00071v2#S3.SS4).

**Phi3's runtime class is not the LongRoPE search/training algorithm.** The paper searches dimension-dependent factors and a starting-token threshold, combines progressive model fine-tuning with further searches, and searches adjustments for shorter context. It also reports search-based extension without model fine-tuning. Consequently, both “LongRoPE always requires training” and “LongRoPE has nothing to do with training” are misleading. Runtime computation with fixed factors must be separated from how those factors and the model weights were obtained. [LongRoPE §3.1–3.3](https://arxiv.org/html/2402.13753v1#S3).

**Do not model the pinned Phi3 short/long selection as clean per-request routing.** Its forward730–745 uses one `any(positions > L0)` result over the whole position tensor and a strict greater-than test to offset into concatenated caches. At an exact L0 position without any larger position, that implementation addresses the first long-cache row through the concatenated layout, an awkward boundary rather than a general routing specification. The planned manual parameter-set comparison correctly avoids teaching this as a universal request policy. If that forward is shown, the selected scope must remain clear.

## Training and lookup-table explanation

For these implemented branches, frequencies and cosine/sine values follow deterministically from supplied configuration and position. The table can be computed and cached; it is not a collection of token meanings. Vocabulary embeddings index a learned token-ID×hidden-dimension parameter table. RoPE caches index derived position×rotary-component values. Both may use lookup operations, but their axes, contents and origins differ.

Training still learns the model parameters producing Q/K/V and downstream representations under the selected positional scheme. Some extension choices are hand-designed, fitted or selected; LongRoPE factors may be obtained by an offline data-dependent search, which is distinct from gradient updates to model weights. Avoid generalizing the deterministic behavior of these six branches to all possible learned positional methods.

## Independent numerical anchors for later verification

For d16/B10000/L08192:

- Default pair wavelengths are approximately6.283,19.869,62.832,198.692,628.319,1986.918,6283.185,19869.177.
- YaRN's default correction bounds after floor/ceil are3 and7. The high-frequency prefix remains unchanged and the low-frequency end is divided by s, with an index ramp between them.
- Llama3 band thresholds are2048 and8192: pairs0–5 unchanged, pair6 in transition, pair7 divided by s.
- At s8, SGLang Dynamic NTK's effective base factor uses α57; its first pair ratio is1 and last pair ratio1/57≈0.01754386.
- At s8, YaRN a≈1.2079441542; Phi3 LongRoPE's default a≈1.1094003925, giving a²=16/13. Norm/dot displays must include these amplitudes if comparing complete transforms.

Pending rendered review: inspect the new explanation and all six variants at factor1 and a nontrivial factor, including the band/index boundaries, amplitude consequences, short/long illustrative factors, source tabs/omissions, default path continuity, narrow math/diagrams and the trained-versus-derived-table answer. No implementation or visual verdict is asserted before that artifact exists.

## Actual numerical and rendered outcome review

Read the actual addition at `http://127.0.0.1:5174/#rope?section=rope-types` and the current `RoPETypes.jsx`, `types-model.js`, `types.css` and source-stage mappings. Inspected default insertion and all six branches at1440px Chinese Light,1280px English Dark,390px English Dark and320px Chinese Light. Final tablet follow-up used768px English Dark, then switched the actual page to Chinese to verify the repaired magnitude wording. Actual `html[data-theme]` was read back.

### Answer reconstructed from the visible article

The new stage follows the existing multi-frequency explanation and precedes the chapter's sources. It retains the original basis/rotation, numerical Q/K, common-shift/relative-position and score/frequency sections. The transition explains that standard RoPE chooses fixed frequencies, while extension schemes alter frequency or amplitude rules. It does not imply that the six types are six vocabularies or that the preceding standard-RoPE experiments changed.

The three introductory objects have distinct axes and origins: vocabulary maps pieces to token IDs; a token embedding table supplies learned content vectors; RoPE derives cosine/sine entries from position and frequency. The always-visible six-row catalog separates the rule, its configuration fields and its relationship to training. The closing explanation states that prediction loss still updates model projections through the positional operation, while parameter search, continued training and deterministic runtime table generation are separate activities.

The comparator makes the six distinctions visible: uniform slowing for linear; frequency-dependent base change for this SGLang Dynamic cache; high/blended/low groups plus amplitude for YaRN; manually selected per-pair short/long factors plus amplitude for Phi3 LongRoPE; wavelength bands for Llama3.1; unchanged standard frequencies for default. The isolated16D/base10000/original-length8192 fixture is explicitly not a checkpoint configuration. The LongRoPE factor array is visibly illustrative and rounded to the same values used in the calculation; short/long selection does not claim to simulate request routing or the paper's search. No probability, quality or measured context-window claim is attached to the unit-pair dot product.

### Independent mathematics and actual UI agreement

- Ran an independent family-specific oracle over192 configurations: six types × factors1/2/4/8 × short/long parameter sets × gaps0/1/8192/32768. It uses hard-coded YaRN retention weights `[1,1,1,1,.75,.5,.25,0]`, fixture-specific Llama3 band classification and Dynamic α=s²−s+1 rather than the implementation's branching helper.6336 frequency, ratio, dot, cache and norm comparisons passed within2e-12 relative/absolute tolerance. Evidence: `review-oracle.json`.
- Separately checked actual browser objects for24 states (all six types at four primary widths, factor8 where applicable, pair6/gap8192).528 comparisons of actual bar percentages, SVG endpoints, amplitude/dot annotations and per-cell cache values passed against independent expected formulas. Evidence: `review-ui-oracle.json`. This confirms model-to-visible agreement rather than only testing exported model values.
- At s8, Dynamic visibly has pair0 ratio1 and pair7 ratio≈0.0175. YaRN shows unchanged pairs0–3 and the expected intermediate ratios0.78125/0.5625/0.34375 before0.125; its Q/K amplitude≈1.2079 and pair6 dot≈−1.3825 include a². Llama3 leaves0–5 unchanged, blends6 and stretches7. Phi3 LongRoPE's position0 cache is≈1.10940, demonstrating its additional amplitude even though sin0=0.
- Selecting Phi3's short set produces unit frequency ratios but retains the same configured amplitude≈1.1094; the selected dot therefore changes from the baseline solely by a². The text correctly identifies both default amplitudes as functions of the extension ratio. This avoids falsely treating “short factors all1” as a full-transform identity at s8.
- Tested factor1 and zero gap for every type, selected pair7, and verified the identity case. The default factor control is disabled and explicitly ignored. Tested LongRoPE short/long switching and maximum gap32768. The gap is labeled a mathematical comparison, so it does not claim a real cache lookup is supported at every mathematical position.

### Source, control and layout verification

- Changed the type through all six options and exercised every available source tab:40 source-tab states across the four primary cases. Displayed numbered lines match the pinned local source; explicit omission rows remain marked. The source class changes with the selected numerical type. Every source-scope detail opened and closed with real pointer clicks.
- The stage opens with source, then its actual glossary/catalog and experiment in the same large module. The six types are all visible in the catalog before selection; selection only changes the detailed comparison. No existing chapter diagram was removed by the extension.
- Inspected the new SVG in Light/Dark and narrow views. Gray dashed standard K, blue Q and purple selected K match their legend and independent endpoints. The unit circle and beyond-circle amplitude remain distinguishable; no vector is clipped at the largest amplitude.
- Checked every type's displayed formulas separately at320/390px: no horizontal formula scrolling. Actual captures show frequency rows, metrics, cache cells and wrapped configuration arrays without clipped numbers. No page exceptions, KaTeX errors or page-level horizontal overflow occurred.
- Created actual UI share links for a non-default LongRoPE state (factor8, short set, pair7, gap32768), reloaded them and read back all five settings in all four primary cases. The chapter reset returns the types comparator to linear/factor4/pair6/gap8192 and restores its other experiments. The new configuration remains separate from the preceding RoPE lab settings.
- After the owner's tablet refinement, inspected the final768px English catalog. It uses stacked type rows inside the actual486px content area; all six descriptions, parameter names and training distinctions remain readable, with clientWidth=scrollWidth486. The owner also replaced ambiguous English “adding a squared” wording. The final visible English and Chinese copies explicitly say unit Q/K norms become a and the dot product is **multiplied** by a². Evidence: `review-final-tablet.json`, `review-768-en-catalog-final.png`.

Evidence additionally includes `review-browser.json`, `review-formulas.json`, the four `review-*-default-addition.png` captures, six-type `review-*-*-experiment.png` captures and YaRN/LongRoPE cache captures. These images were actually opened. Long element captures can include the site's sticky-header artifact; it was not treated as content clipping.

### Findings and final scope

No remaining observed P0/P1/P2 mathematical, source-fidelity, teaching or usability issue in the new six-type extension. The implementation incorporates the pre-review cautions about both amplitude terms, fixed-target SGLang Dynamic versus HF behavior, Phi3 runtime versus LongRoPE search/training, illustrative arrays, checkpoint boundaries and vocabulary/table distinctions. The tablet catalog and revised magnitude wording were judged on their final actual render.

This independent verification did not execute SGLang, PyTorch SDPA, a real model or GPU kernels. It establishes the bounded source-formula comparison and its rendered explanation; the owner's full production/workbench/theme-System checks and complete continuous reader acceptance remain separate gates.
