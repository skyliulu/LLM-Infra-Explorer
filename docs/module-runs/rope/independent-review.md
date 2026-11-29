# Independent outcome review

Reviewer: independent subagent `rope_review`, 2026-11-28. Scope: new RoPE chapter requested in this conversation, explicitly under Foundations. Read the brief, principles, research, implementation and actual current rendered chapter. This is a separate review, not the owner's mandatory reader acceptance.

## Observed reading path and reconstructed answer

Read the default Chinese light chapter at 1440px from vector decomposition through source scope, then the English dark chapter at 390px. Opened the transpose expansion, selected different dimension pairs and keys, changed rotation to 90 degrees, set the original vector to zero, shifted mixed-content Q/K by 20 positions, switched RoPE off/on with aligned attention content, and used frequency offsets 0/6/63/6283 with aligned and opposite original content.

The reader can reconstruct this explanation from the page: a vector is a sum of horizontal and vertical basis directions. Rotating both and retaining their coefficients produces the same rotated result; their new coordinates are the rotation matrix columns. Q/K dimensions are paired, and each pair rotates at position times its preset frequency. The common-shift diagrams retain both the pair angle and independently computed pair/head dot products even when the individual directions change. The angle subtraction and matrix transpose derivations show why the position operator depends on n-m. Attention then adds all pair contributions, scales by sqrt(head dimension), compares keys via softmax, and weights V. Four simultaneous frequency diagrams show that a near return in one pair is not a full-vector return. Original content changes the contributions without changing frequencies, and far scores can still be high.

## Concrete checks

- Foundations navigation reads GPU & CUDA → LLM Inference → RoPE → Attention. The requested placement is present in the actual sidebar.
- At 90 degrees the (3,2) vector becomes (-2,3); the components and resultant agree. The zero-vector state shows zero output and explicitly says direction is undefined.
- Both common-shift diagrams show the same angle and pair contribution; the visible head dot is separately computed before and after translation. The added head/pair labels prevent the earlier ambiguity between a 2D diagram and an 8D total.
- The open transpose disclosure shows the row/column exchange, R(-alpha) equality and full 2×2 product with cancellation. It supports the exact prerequisite question raised in chat.
- With no RoPE and aligned identical keys, all six attention weights are 16.7% after rounding. Enabling RoPE changes their dot products and weights. Inspecting the first key updates its four contributions and the selected pair calculation. The V values remain unchanged while the weighted output changes.
- The frequency total at aligned offset6 is about 3.784. At aligned offset6283 it rises to about 3.983; the page exposes rather than hides this approximate joint recurrence. Opposite original content at the same offset gives approximately -3.983. Thus the controls concretely falsify a universal distance-only or monotonic-decay interpretation.
- Both reviewed viewport/language/theme cases had no page exceptions, no page-level horizontal overflow and no colored unsupported-KaTeX tokens. The diagrams, formulas, selected controls, signs and weights remain legible in the inspected captures.

## Findings and disposition

The initial read caught broken numeric vector row separators and literal `String.raw` text in the aggregate formula, plus the misleading use of one displayed dot value to stand for two independently computed values. These were sent to the owner, repaired, and the entire browser script was rerun on the current source. Current captured formulas and calculations show the corrected output. The owner also repaired overlapping Q/K labels, added explicit radians/8D-fixture context and pair angle arcs/readouts. I rechecked those repairs in the actual rendered page.

No remaining P0/P1/P2 finding observed in this review. The central mechanism is demonstrated, rather than only narrated, and the chapter directly follows the user's learning trajectory. No change to the mathematical model or chapter scope requested.

## Evidence and limits

- Executed `review-browser.mjs`; results in `evidence/review-observations.json`.
- Inspected all four Chinese desktop section captures and the English mobile attention/position captures: `evidence/review-1440-zh-{rotation,position,attention,frequencies}.png`, `evidence/review-390-en-{position,attention}.png`.
- Inspected viewport captures `evidence/review-transpose-open.png`, `evidence/review-zero.png`, `evidence/review-opposite-recurrence.png`.
- Long element screenshots can include the shared sticky header at an intermediate location; the separate viewport captures confirm the normal fixed header behavior. This is a capture artifact, not a chapter defect.
- Review coverage is two representative theme/language/width combinations and the listed branches. Full responsive/theme/System, share/reload, build and owner continuous reading remain the owner's separate gates; this note does not claim to execute those.
