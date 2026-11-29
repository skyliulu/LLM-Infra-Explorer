# Independent outcome review: Attention with embedded RoPE

Reviewer: independent subagent `rope_review`, 2026-11-29. Scope: the user's revised request for an Attention algorithm chapter with the accepted RoPE explanation inside it. The algorithm review initially ran with Foundations placement; the latest explicit user request changes final placement to **Attention → Fundamentals**, immediately before Flash Attention, and clarifies that the numerical specimen demonstrates MHA. The final placement check below supersedes the earlier placement, without changing the reviewed numerical mechanism. Read the brief, research, principles, current implementation and actual rendered page. This supplements, and does not replace, the owner's reader acceptance.

## Actual reading and exploration

Read the current Chinese light page at 1440px from the first screen through both-head output, the embedded rotation/relative-position/frequency experiments and the sources. Read representative English dark mobile views at 390px. Opened all seven operator inspectors, clicked a masked probability cell, inspected both heads, changed input and V-only fixtures, toggled scaling/causal mask/RoPE, shifted all positions, followed the in-context RoPE link and the return-to-overview control, and restored a legacy RoPE route with an explicit configuration payload.

## Reconstructed causal answer

Each token contributes one hidden-state row. Three learned matrices transform the same input into query matching features Q, key matching features K and values V. Each head uses its own projected subspace. An optional RoPE step rotates Q and K before their dot products. Scores compare corresponding components, are scaled by the square root of head dimension, and have unavailable keys set to negative infinity before a stabilized row-wise softmax. The resulting scalar weights multiply the matching V vectors, whose component sums produce a head output. Both heads are computed irrespective of the inspected head; their outputs concatenate and pass through W_O to produce a new hidden representation, not vocabulary probabilities. The retained RoPE microscope then explains basis rotation, why common position shifts cancel from Q/K scores, and why simultaneously used frequencies do not impose monotonic distance decay.

This retelling has visible numerical evidence: projected matrices/vectors in the operator inspector, the complete query/key probability matrix, the selected row's original and masked scores, explicit per-key V terms, both heads' probability/output rows, W_O and final output, and the inherited RoPE vector planes and frequency contributions.

## Observed behavioral and numerical checks

- Both representative browsers resolved the requested Light/Dark theme, had no page exceptions, no page-level horizontal overflow and no unsupported red KaTeX tokens after the repairs below.
- Selecting query1/key3 in the complete probability matrix preserves that excluded selection and explains its actual mask status. The numeric masked score is negative infinity, exponential0, attention weight0, and its V term0. Disabling the causal mask restores a nonzero contribution for that same key.
- Changing only the V-projection fixture preserved the displayed row scores/weights exactly and changed the final output in both inspected languages/widths.
- Both heads were inspected. Their distinct row distributions and outputs remain present in the concat/W_O view, and selecting one head only changes inspection.
- Disabling scaling changes the numerical logits and row distribution. Disabling RoPE changes the Q/K score geometry while leaving attention itself operational. The alternate input fixture changes the projected features and downstream values.
- With RoPE active and original content fixed, shifting all positions by20 preserved the displayed row weights and final output exactly while changing the position-rotated vectors.
- An independent polar-angle scalar oracle checked all64 combinations of two inputs × two V fixtures × RoPE on/off × scaling on/off × causal on/off × shifts0/19. It independently reconstructed all4 query rows for both heads, weights, PV outputs, concatenation and W_O. Every value matched the chapter model within1e-10. The first console line incorrectly labeled the combination count128; the actual six binary loops run64 configurations. This note records the correct count.
- The RoPE microscope still supports the 90-degree rotation and opposite-content near-cycle experiment. The embedding omits the redundant former six-key attention section and labels the transition from the upper2D heads to the lower8D head.
- The in-context RoPE link scrolls to the retained rotation section; the bottom return control leads back to the parent Attention workbench.
- `#rope?section=rope-attention` normalizes to `#attention?section=attention-workbench`. A legacy `#rope?section=rope-frequencies&setup=...` payload restored angle90, shift17 and distance6283 while preserving the frequency-section target.

## Findings, repairs and recheck

1. **P2, fixed:** future-key normalization initially rendered the literal italic letters `-infty` in the live masked-score equation, even though the mask definition/table and underlying arithmetic were correct. Reproduction: select query1/key3, inspect Mask and softmax. Reported to the owner; interpolation now preserves the LaTeX backslash. Reran the complete browser review and separately read the actual KaTeX annotation `\\widehat s_{1,3}=-\\infty,...`; opened the replacement desktop/mobile future-key screenshots and confirmed the visible infinity symbol.
2. **P3, fixed:** the multi-head dimension formula initially reused capital H, already defined as the hidden-state matrix, as its scalar head-count denominator. Reported to the owner; the current formula uses n_heads and explicitly gives its value2. Reopened the current mobile both-head view and confirmed the unambiguous formula.

No remaining P0/P1/P2 issue observed in the current render. The broader Attention parent now owns the necessary algorithmic spine, while the retained RoPE section remains a subordinate positional mechanism with the previously accepted mathematical depth. The first-screen role bridge now supplies the Q/K/V responsibilities before the inspector choices.

## Evidence and coverage limits

Executed `review-browser.mjs`; observations are in `evidence/review-observations.json`. Inspected the current `review-1440-zh-{first,project,future,heads}.png`, `review-390-en-{first,future,value,heads}.png`, alongside the read-back operator/branch records. Captures contain the actual changed fixtures, selected excluded key, changed head and common shift, rather than only defaults.

This review covers representative desktop/mobile combinations and the branches above. It does not claim the owner's full twelve-case responsive/theme matrix, System preference emulation, production build, complete sharing matrix or mandatory owner read-through. Those remain separate delivery gates.

## Final placement and naming check

The latest user clarification explicitly restores the English sidebar convention and supersedes the earlier Chinese-label request. Reopened the actual `#attention` page at1440px in Chinese and English, inspected both current screenshots and read the sidebar/title back from the browser. The sidebar shows Foundations with only GPU & CUDA and LLM Inference, followed by the Attention group whose first entry is exactly **Fundamentals**, immediately before Flash Attention. The active entry remains **Fundamentals** in both languages; no English naming exception remains. The Chinese page heading is **Attention · 基础知识** and the English heading is **Attention · Fundamentals**. The route remains `#attention`.

The Chinese first section is now **单个头的注意力计算** and its lead explicitly says that the specimen demonstrates MHA, first inspecting one head's projected Q/K/V and weighted output. The next section is **MHA 的多头合并**, making the single-head-to-multiple-head progression explicit. Current English rendering likewise identifies the single-head calculation followed by MHA. These labels describe the already-reviewed two-head model and do not alter its mathematics.

Observed evidence: `evidence/review-final-placement-zh.png` and `evidence/review-final-placement-en.png`, refreshed, opened and inspected after the latest clarification. This check covers placement, naming and the scope bridge; the earlier full algorithm checks remain applicable because no numerical mechanism changed. No new P0–P2 finding.

## Extended graphical computation and scaling review

Latest scope: the user requested the formula's actual computation through graphical vector/matrix cells, starting with input h and W_Q/W_K/W_V, a step-by-step path, and a dedicated explanation of why sqrt(d_h) rather than d_h. This extends the earlier review; the new default is query1 with RoPE off for hand calculation.

Executed `review-graphical.mjs` in Chinese light at1440px and English dark at390px, then opened the initial source-grid, projection, score, value, scaling and multi-head captures. The first useful desktop screen now presents all four source matrices H/W_Q/W_K/W_V and projected vector cells before the configuration controls. Selecting W_Q column3 changes the projection inspector to input row×4×1 parameter column, four scalar products and the1×1 result1.50. Seven Next steps reach the final operator with Next disabled; six Previous actions return to step1 with Previous disabled. Current-step markers and inspector names agree.

The score operation visibly computes Q_h(4×2)×K_h^T(2×4)→D_h(4×4), then divides into S_h. Row/column highlighting identifies the selected product and its destination cell. Masking shows S/M/masked-score matrices and row-normalized P; the value operation shows P(4×4)×V(4×2)→O(4×2) plus actual vector-valued terms. Both-head O, concatenated C, W_O and final Y are graphical grids, not flattened coordinate strings. Read-back matrix cell counts and highlights agree with their labels. Smallest inspected source numbers measured12px desktop and11.04px mobile; no page exceptions, horizontal overflow or unsupported KaTeX tokens occurred in these two cases.

The scaling explanation distinguishes theoretical fluctuations across inputs from the fixed numerical row. It explicitly assumes all Q and K components mutually independent, zero mean and unit variance; variances of product terms sum to d_h and standard deviation is sqrt(d_h). The three divisor comparisons use the same actual raw row and V, with theoretical standard deviations sqrt2/1,1,sqrt2/2. For the default visible two-key row, self weights are90.5%,83.1%,75.5% for divisors1,sqrt2,2. The one-visible-key branch warns correctly that all divisors give weight1. Non-default query/head/input/V fixtures update comparison weights and vector outputs.

An independent scalar check reconstructed192 row-column projection cells across both input and V fixtures, then128 selected rows×3 divisors across both heads and RoPE/mask states, checking every softmax weight and PV output within1e-12. This is model coverage, not a claim that all combinations were inspected in a browser.

New findings:

- **P2, fixed and rerendered:** the first English variance assumption only said independence across dimensions, which does not alone imply independence of q_i from k_i within the same dimension. The owner aligned it to the stronger mutual-independence assumption already stated in Chinese. Refreshed `review-graphical-390-en-scaling.png` and read the corrected visible sentence.
- **P2, fixed and rechecked:** query3/key0, Project operator initially highlighted K/V row0 and traced the selected key while the lower role vectors silently showed k3/v3. Captured the original in `review-projection-token-scope.png`. The owner changed lower K/V vector indices and data to the inspected key. Reopened this exact query3/key0 case at1440px and320px: roles now read q_{3,0}, k_{0,0}, v_{0,0}, and actual K cells are1.50,0.00, matching the highlighted source and selected key. Inspected `review-projection-token-scope-fixed-1440.png`; the same assertion passed at320px.

Evidence: `review-graphical-observations.json` and `review-graphical-{1440-zh,390-en}-{first,seed,projection,score,normalize,value,output,scaling,heads}.png`. Long element screenshots include the previously documented sticky-header capture artifact. The additional320px source-grid check resolves to one240px column with no page overflow; opened `review-graphical-320-zh-seed.png` and confirmed readable numerical source cells. All new central findings are repaired and actually rechecked. Final extended verdict: no remaining P0/P1/P2 observed in the current reviewed artifact. The owner still owns the complete final matrix and continuous reader acceptance.
