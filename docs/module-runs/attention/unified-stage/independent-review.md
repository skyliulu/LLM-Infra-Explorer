# Independent outcome review: unified source and graphical stages

Acceptance target: the user's latest request puts source and actual graphical explanation inside the same large module. Jump indexes are not a substitute. Short source at a stage's beginning is permitted. Attention and RoPE must use distinct icons. This review evaluates that final arrangement independently; it does not reuse the earlier index-layout verdict. No implementation files were edited.

## Observed teaching structure

Read current source and actual Attention/RoPE pages at1440px Chinese Light,1280px English Dark,768px English Dark,390px English Dark and320px Chinese Light. The actual theme was read back, and screenshots were opened.

Each chapter has three large source-and-diagram stages. Their actual child sections are:

| Chapter/stage | Graphical explanation inside the same parent |
| --- | --- |
| Attention projection | H×W_Q/W_K/W_V, the resulting Q/K/V matrices, feature-column head organization and selected head matrices |
| Attention SDPA | QKᵀ, scaling/std derivation, additive mask, softmax matrices/weights and weighted V output |
| Attention output | Both head P/O results, C concatenation, W_O and final Y |
| RoPE rotation | Basis/vector planes, component decomposition, numerical rotation and the matrix columns |
| RoPE application | Original Q/K, positions/angles, numerical rotation matrices, component substitutions, rotated vectors and dot products |
| RoPE position/frequency | Common-shift planes and relative-position derivation, attention scores/weighted V, and simultaneous-frequency experiments |

These children are present as rendered calculation sections, not lists of destinations. The old knowledge-jump nav is absent from the six stage bodies. Attention's complete formula still precedes the stages, and its numerical sequence remains continuous. RoPE retains the beginner trajectory from vector components through the relative-position identity and simultaneous frequencies.

Projection and output stages show short code above the actual calculation in the same card. Desktop side stages put source beside the first real graphical section. On the final render at widths above1200px, later sections continue across the whole card instead of leaving a long empty source column: at1440px the SDPA first diagram is767px wide beside373px of source, then scaling/mask/softmax/PV each span1158px. The RoPE frequency stage similarly places its first position experiment beside source and gives the following score/frequency sections the full1158px. At1280px the corresponding full width is998px. Tablet/mobile stack source and diagrams in reading order. This last refinement was separately remeasured and viewed after its HMR update.

## Executed checks

- Tested all available source tabs in all six stages across the five primary cases:70 tab states. Compared every displayed numbered line to local pinned SGLang commit `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7`; no mismatch. Ellipsis rows retain the explicit-omission convention and links retain the fixed source revision.
- Used real pointer clicks to open and close Implementation scope in all70 tab states. Every case opened, closed and restored its prior height. Also personally inspected open top-layout source cards at1440/320px: scope text stays visible above the footer and its close target is reachable.
- Checked actual source-line and explanation bounds. No displayed line extends beneath its code pane, no explanation extends beneath its footer, no internal source scrolling/horizontal overflow was observed, and source is not sticky.
- All ten default chapter/width cases had zero page exceptions, zero KaTeX errors, zero page-level horizontal overflow and no horizontally overflowing displayed formula. Actual narrow captures show the std definition/derivation/table values, not merely passing overflow counters.
- Exercised non-default branches at1440/1280/768/320px: contrast input, head1, query2/key3, RoPE enabled; V-only alternate parameters preserve both head P vectors; the selected future key displays actual `-\\infty`; scale/mask disabled states remain explained and compute through to both-head Y. The complete P×V and C×W_O diagrams remain present.
- RoPE branch: contrast input, query2/key3/head1, common position shift7. Original vectors, positions9/10, rotation matrices, negative component substitutions and resulting dot product remain visible. Selected pair3, distance63, disabled the score example's RoPE and inspected key4. No new exceptions, formula errors or overflow occurred. Source switches do not rewrite the numerical experiment.
- Read actual title and sidebar SVG classes in every primary case: Attention uses `lucide-combine`, RoPE uses `lucide-rotate-cw`. The normal first-screen/sidebar images visibly distinguish them, rather than relying only on the registry entries.

The source mapping still makes the necessary distinctions: packed QKV split versus head views; one SDPA call containing all five mathematical operations; preset RoPE frequencies; native arithmetic reference versus CUDA entry; NeoX versus adjacent pair layout; fixed implementation context versus numerical page switches. It does not claim to execute SGLang or GPU kernels.

## Evidence and outcome

`review-observations.json` records70 source/scope states and the actual nested child identities. `review-final-layout.json` records the final desktop full-width continuations, stacked layouts and non-default journeys. `review-scope-visible.json` records actual expanded-scope visibility. Opened representative final captures include `review-final-1440-sdpa-viewport.png`, `review-final-1280-rope-negative.png`, `review-final-320-scaling-branch.png`, `review-final-320-heads-branch.png`, `review-final-320-rope-first.png`, `review-scope-1440.png` and `review-scope-320.png`.

Earlier large element captures precede the final full-width-continuation refinement and can contain the site's sticky-header capture artifact; the final normal viewport and focused section captures were used to judge the delivered arrangement.

No observed P0/P1/P2 correctness, missing-diagram, source-fidelity, grouping or visual-usability issue remains in this focused scope. The final artifact contains the code and its actual graphical explanation in the same stage and preserves the previously taught mathematics.

Limits: this review did not run a real checkpoint, SGLang server, PyTorch SDPA or GPU kernel. It does not replace the owner's full production/workbench checks, complete theme/System matrix or required continuous reader acceptance.
