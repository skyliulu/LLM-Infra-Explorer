# Independent formula-order follow-up

Reviewer: independent `rope_review` subagent. This follow-up addresses the user's latest rejection of the earlier inspector-led arrangement. Acceptance target: the default page itself must follow H×W_Q=Q, H×W_K=K, H×W_V=V, QK^T, scaling, M, softmax and PV→O, with the meaning of the operands explained at the point of use. A correct optional inspector is not sufficient for this request.

## Actual reading path

Opened the current `http://127.0.0.1:5174/#attention` in Chinese Light at1440px and English Dark at390px. Read the default page in its displayed order without opening the advanced inspector. Opened and inspected screenshots for each of the three projection products, the dot-product section, scaling, mask, softmax and aggregate, as well as the first screen and representative mobile sections. Subsequently exercised local parameter-column traces and the retained optional/alternative controls.

The observed default order is now:

1. Three distinct full product rows, each showing H, its W parameter matrix and the resulting Q/K/V matrix, followed by the selected input and output vector cells. Source copy identifies H as input from embeddings/a preceding layer and the three W matrices as learned parameters. Q supplies query matching features, K supplies features that can be matched, and V supplies content that will actually be combined.
2. The explicit column split into two heads and the selected head's Q_h/K_h/V_h matrices. RoPE is identified as an optional slot after projection and before matching; the default is off to keep the initial hand calculation simple.
3. Q_h(4×2)×K_h^T(2×4)→D_h(4×4), with row/column/destination highlighting. Copy explains that transpose changes storage orientation rather than values or parameters, and that corresponding component products measure a content-dependent match affected by direction and length, not token distance or a probability.
4. D_h divided by sqrt(d_h) to obtain S_h, with d_h explicitly identified as the two components in this head. The variance/standard-deviation derivation uses the stated mutual-independence, zero-mean/unit-variance assumptions. Theoretical fluctuation bars are distinguished from the actual fixed numerical score row. Divisors1, sqrt2 and2 are directly compared at this stage; later final-weight/output comparison remains secondary.
5. S_h+M→masked scores. M is identified as a visibility matrix, not content or a learned projection. Zero preserves an allowed score; negative infinity removes a future position from the next exponential. The lower-triangular mask and its resulting score matrix are both visible.
6. Row-wise softmax maps the masked scores into P, whose weights are nonnegative and sum to one per query. The complete probability matrix, the selected row and its actual scalar normalization are visible. The text connects a weight to how much is read from its corresponding token.
7. P(4×4)×V_h(4×2)→O_h(4×2), explicit weighted vector terms, their sum and the resulting row vector. O is described as a context-mixed representation with V's component count, not a score or next-token probability. The complete attention formula appears after its operations have been explained.
8. Both-head concatenation/W_O and then the retained RoPE rotation/relative-position/frequency sections. These preserve the parent computation and its positional slot rather than replacing it.

Every essential operation above is visible in the default page. The advanced inspector is now secondary, below the complete aggregate. The reader no longer needs to change an operator selector to discover a missing piece of the algorithm.

## Interactions and observed consistency

- Clicking W_Q column3 opens a local row×column trace in that specific product, giving Q_{1,3}=1.50. Selecting query3/key0 and W_K column2 traces the inspected key's row0, rather than silently substituting the query's input.
- Matrix cell counts and dimensions match the displayed operands. Across the six visible stages, the selected query row and selected key column/row remain consistent.
- Inspecting future key3 for query1 gives a masked score of negative infinity, weight0 and V contribution0; disabling the causal mask restores visibility for that same key.
- Changing only W_V preserves scores and attention weights while changing the final output, in both reviewed viewport/language/theme cases.
- Head1, alternate input, unscaled scores and RoPE-enabled states update the visible chain rather than only a hidden inspector. With RoPE enabled the scoring matrix is visibly labeled with the rotated Q/K representation. The unchanged underlying numerical model retains the previously reviewed scalar/matrix oracle coverage.
- The optional advanced inspector opens after PV; it is not needed for the retelling above. The retained RoPE rotation experiment still computes the90-degree result correctly.
- Both reviewed browser cases had no page exceptions, page-level horizontal overflow or unsupported KaTeX tokens. Desktop three-matrix equations and mobile vertically stacked equations preserve order and readable cells.

## Findings and repairs checked

No remaining P0/P1/P2 causal, numerical or reading-order gap observed in this current revision.

Minor friction observed during the pass was repaired by the owner and refreshed:

- The scalar dot expansion now uses an approximate equality for displayed rounded factors, rather than asserting exact equality to an unrounded result.
- W matrix origin/trainability is now explained in the default source copy instead of only in an optional inspector.
- The selected O row's label and vector cells now form one centered compact unit; a broad contribution-grid selector had previously separated them across the page.
- The multiplication/equality signs in the mobile stacked projection products are now centered. Reopened the updated mobile Q-product capture and confirmed the corrected geometry.
- The owner repaired a local projection-trace template escape. Independently read the actual KaTeX annotation containing all four `\\times` products and opened `review-current-local-trace.png`; the local scalar equation visibly renders multiplication signs and the result1.50.

The key outcome is stronger than an accurate inspector: a reader can reconstruct the entire single-head computation from the unclicked page, explain why each operation exists, then place MHA and RoPE in that already-established computation.

## Evidence and limits

Executed `review-browser.mjs`; `review-observations.json` records visible headings, section text, operand cell counts, lack of closed-details ancestry for the primary sections and the non-default journeys. Inspected `review-1440-zh-first.png`, the Q/K projection captures, all Chinese dot/scaling/mask/softmax/aggregate captures, representative English mobile Q/mask/aggregate captures and `review-current-local-trace.png`. The mobile Q-product screenshot was explicitly refreshed after operator-centering CSS changed. Some long element captures contain the previously documented sticky-header compositing artifact; viewport captures and read-back geometry distinguish this from a page-layout defect.

Coverage is representative1440px Chinese Light and390px English Dark plus the interactions above. It does not claim the owner's complete responsive/theme/System matrix, build, all legacy-share cases or mandatory owner continuous read-through. Those remain separate final delivery gates.
