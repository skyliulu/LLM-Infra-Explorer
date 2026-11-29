# Independent review: explicit RoPE arithmetic and standard deviation

Reviewer: independent subagent `rope_review`. Acceptance target is the user's latest request: explain the RoPE name/purpose before its formula; visibly compute original Q/K → positions and angles → numerical rotation matrices → component substitutions → rotated results; define standard deviation and derive sqrt(head dimension); keep the established formula-order Attention path and align its visual grammar with the GPU & CUDA chapter.

## Reading and reconstructed explanation

Read the current source and actual rendered page, with Chinese Light at1440px, English Dark at390px and English Light at320px. Opened the supplied `reference-gpu.png` and compared it with the current first screen and calculation sections. Read both new sections in their default states, then enabled RoPE and changed query/key/head/input/position shift.

The default page now explains Rotary Position Embedding and the E in its name before introducing R. It motivates position-dependent matching, identifies theta as radians per position and distinguishes it from the actual angle. The selected head's original Q and K are shown as column cells beside numerical2×2 rotation matrices; the component expansions use the same original values and trigonometric coefficients. The off state explicitly labels these as what enabling RoPE would produce, while the actual Attention dot product still uses the original Q/K. Enabling the local switch feeds the displayed rotated vectors into the subsequent QK product.

The standard-deviation section defines expectation, mean, variance and its square root before deriving the scaling. Under mutual independence and zero-mean/unit-variance assumptions, each product has variance1; independent product variances sum to d_h. The standard deviation is therefore sqrt(d_h), and dividing by sqrt(d_h) gives unit standard deviation under those assumptions. A hand-computable four-outcome table demonstrates the d_h=2 result and explicitly distinguishes its outcomes from the four token logits. The dimension-growth table keeps the analysis assumptions separate from the fixed Attention specimen and contrasts the two divisors.

## Observed correctness and interaction

- Default query1/key0 gives original Q=(0,1.5), original K=(1.5,0), angles1/0 radians. The visible rotation produces Q approximately(-1.2622,0.8105) and leaves K unchanged. The before/after dot products are0 and approximately-1.8933. With RoPE off, the actual score remains0; on, the actual score uses the rotated result.
- Changed query2/key3, alternate input and head1, then shift7. Actual angle cards use positions9/10 rather than token-row indices2/3. The matrix, terms and rotated outputs change together. Refreshed local query/key/head/shift controls; entering shift7.4 normalizes it to7. With contrast input and head0, the original query includes a negative component(1,-0.25); positions9/10 produce approximately(-0.8081,0.6399) and(-0.7768,-1.0996), with the applied dot approximately-0.0759. Numerical substitutions, negative signs and active-score readout agree.
- An independent polar-angle oracle checked384 combinations of two inputs, RoPE off/on, both heads, four query rows, four keys and shifts0/7/32. It checked vector norms, row-wise rotation terms, rotated coordinates and active/bypassed dot products within1e-10.
- Independently recomputed the four sums(-2,0,0,2), mean0, variance2 and standard deviation sqrt2; dividing every outcome by sqrt2 gives variance1. Every growth row at dimensions2/4/16/64 satisfies Var=d, Std=sqrt(d), normalized Std1, and dimension-divided Std1/sqrt(d).
- All three browser cases had no page exceptions or unsupported KaTeX tokens. Absence of page-level overflow did not establish narrow-layout correctness; see the confirmed P2 below.

## Style comparison

The actual reference uses white outer workbenches, subdued gray calculation fields, compact18px section headings, fine gray borders and restrained indigo emphasis. Current desktop Attention now uses16px section padding,18px headings,12px prose, gray numerical canvases and indigo explanatory surfaces, with dense, readable matrices instead of large blank fields. The relationship is a shared visual grammar, not a copied hardware diagram or invented hardware metrics. Chinese Light and English Dark calculation surfaces were both inspected.

## Findings, repair and actual recheck

- **P2, fixed and visually rechecked:** the initial320px std section clipped heading/body prose despite pageOverflow=false. The section border was296px wide while its implicit grid track was331.25px. The owner independently found the same issue and constrained the section/nested tracks. Reran the browser cases and opened the refreshed320px std screenshot: title, lead, definition, derivation, toy example and growth/conclusion text now wrap completely. Current metrics are section296px, track270px; every paragraph's scrollWidth equals its clientWidth. Metrics are recorded in `review-320-fixed-metrics.json`. The latest same-path320px screenshot shows the repair, superseding its failing initial capture.
- The narrow RoPE scalar expansions initially required horizontal scrolling to see the result. Current equations use aligned symbolic, numerical-substitution and result lines. Opened `review-320-en-rope-negative.png`: the full numerical substitutions and final negative-component results are visible alongside the rotation matrices and vector cells. Rounded numerical substitutions are correctly marked approximate.
- The refined std worked table now exposes squared deviations4/0/0/4 and the compact variance sum8/4=2. The compact growth table has four columns: dimension, unscaled standard deviation, square-root-divided standard deviation and dimension-divided standard deviation. Its third column is1.000 for every dimension. The underlying variance=d derivation remains visible immediately above.

Final independent verdict: no remaining P0/P1/P2 observed in the current reviewed artifact. The actual position rotation arithmetic and the standard-deviation explanation are now visible on the default reading path, with causal links into the same Attention calculation. Full final delivery still requires the owner's separate gates.

## Evidence and limits

`review-browser.mjs` and `review-observations.json` record the three actual viewport/language/theme cases, off/on scores, query/key/head/shift variation, std tables and computed styles. Opened the supplied GPU reference, current first screen, desktop RoPE/std captures, refreshed320px RoPE/std captures,320px negative-component capture and390px std capture. `review-observations.json` reflects the new local head/shift controls and normalized shift7. Growth and worked-example read-backs correspond to the compact final tables. Long element screenshots can contain the established sticky-header compositing artifact; the prose clipping described above is a separate, measured layout defect.

This review supplements rather than replaces the owner's full final responsive/theme/System matrix, build, integration checks and mandatory continuous rendered reader acceptance.
