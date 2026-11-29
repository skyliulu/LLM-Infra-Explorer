# Review guide: Algorithm Basics — Attention and RoPE

This change adds two complete chapters under Algorithm Basics, between Foundations and the existing Attention techniques. Routes: `#attention`, `#rope`, and `#rope?section=rope-types`. Run `npm install` then `npm run dev`.

Attention follows the complete formula: H projections → Q/K/V → independent heads → QK transpose → square-root scaling → mask → row softmax → weighted V/O → concatenation/output projection. RoPE owns basis rotation, actual Q/K substitutions, relative-position cancellation, score/V effects, simultaneous frequencies and six scaling types. Both chapters keep compact original SGLang excerpts at each stage opening, followed by full-width diagrams. No SGLang runtime or model download is required by the frontend.

Start review with `src/components/Attention.jsx`, `attention/model.js`, `src/components/RoPE.jsx` and `rope/{model,calculation-model,types-model}.js`. Shared source companions are under `attention/SGLang*` and `attention/sglang-*`. Registry/group/title/icon/learning/sharing/routing changes integrate the two chapters and preserve legacy links.

Validation commands:

```sh
npm run check:attention
npm run check:rope
npm run check:rope-types
npm run check:workbench
node scripts/check-navigation.mjs
npm run build
```

`npm run check:attention-source` additionally checks exact source against the pinned sibling SGLang checkout described in `docs/sources/sglang.md`. Numerical/source adapters and browser capture scripts retain the author's local runtime paths; they are evidence/reproduction aids, not portable application dependencies.

Current reading/QA records: `attention/stage-opening/` for the accepted layout, and `rope/types/` for the final scaling extension. Their text records, executed results and logs are included. Representative final native screenshots are committed: Attention owner read-through and production states in `stage-opening/`; RoPE owner read-through, final production states and System states in `rope/types/`.

Older run records document intermediate designs and fixes. Their large repetitive PNG/JPG captures remain local and are omitted from this PR; references to those images describe historical local evidence, not additional committed files. The current records supersede previous snapshots for affected files. Read `design-qa.md` newest-first.

Scope limits: synthetic tensors and illustrative scaling parameters; no real checkpoint training, LongRoPE parameter search, quality benchmark or GPU/PyTorch execution. Source is pinned SGLang v0.5.6/7ae368ef. YaRN/Phi3 magnitudes, Dynamic target-cache policy and LongRoPE parameter-set comparison are explicitly scoped in the page. This branch is intended for review; merging/deployment is a separate step.
