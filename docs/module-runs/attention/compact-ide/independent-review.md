# Independent outcome review: source → concepts → expanded knowledge

Reviewed the user's newest teaching-layout requirement as a superseding instruction: source should introduce related knowledge points once, followed by their expanded graphical explanation. The earlier requirement for a complete function beside every calculation block is no longer the acceptance target. No implementation files were edited in this review.

## Current outcome and reconstructed explanation

Read current Attention and RoPE source and their actual renders at1440px Chinese Light,1280px English Dark,390px English Dark and320px Chinese Light. Actual theme state was observed. Each page has three source/knowledge groups, with no repeated IDE beside every expanded calculation.

Attention retains its complete formula first. Its first source group connects the packed QKV entry to the three projection matrices, feature-column head organization and optional RoPE. Its second group presents one SDPA call with five knowledge links: dot product, scaling, mask, softmax and weighted V. Those five expanded sections remain in their mathematical order below it. Its last source group connects backend output/output projection to both heads, concatenation and the final Y matrix. A reader can still explain H→QKV→per-head scores→scaled/masked probabilities→weighted V→combined heads, while distinguishing projection-kind `split` from the actual head views.

RoPE groups introduce component rotation, position lookup/application, and position/frequency behavior. Expanded sections retain the basis-vector geometry, original/rotated numerical Q/K, position-angle arithmetic, component substitutions, simultaneous translation/relative-position derivation, scores/weighted V and multiple simultaneous frequencies. The grouping does not substitute a repository tour for the numerical explanation.

## Source fidelity and displayed-code checks

- The code readers correctly label their content as key excerpts, link to the fixed SGLang revision, preserve original line numbers and use explicit ellipsis rows for non-contiguous selected ranges. They no longer claim to display whole function bodies.
- Compared320 actually displayed numbered source lines across the final56 tab states to local SGLang commit `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7`; every line matches after presentation indentation removal. Native/CUDA and NeoX/adjacent-pair distinctions remain stated. The fixed-source/page-switch boundary appears once in the knowledge index footer; detailed execution assumptions remain available under Implementation scope.
- The single SDPA group truthfully treats the five sections as mathematical expansion of one PyTorch operator call, rather than inventing five independent SGLang functions or claiming global score/probability matrices must be materialized. The cache and Radix tabs provide the real supporting context. Projection text distinguishes QKV split/head view and the F.linear stored-weight transpose. Output text distinguishes head-ordered flat output from a required explicit `torch.cat`.

## Executed rendered checks

- Initial grouped render: exercised72 source-tab states and76 concept-link journeys across the four language/theme/width cases. All target headings appeared at the expected viewport position; no page exceptions or KaTeX errors were observed. These initial captures used600px cards and are retained as pre-refinement evidence.
- Final480px render with reduced, class-qualified source tabs: exercised56 tab states, including every available tab in all six groups and all four primary cases. All displayed code lines remain above the explanation, and all explanation children remain above the footer. There is no internal code scroll or horizontal overflow. Long source lines wrap within their own original numbered row. Source cards use relative positioning, not sticky positioning. Desktop card content heights are uniformly478px (480px including borders), and code content heights216px.
- Opened and closed Implementation scope using real pointer clicks in every final tab state (56 cases). Every case opened, closed and returned to its original default height. Scope text expands inline when requested, so the fixed default geometry does not conceal it.
- Final same-chapter navigation: at1440/390px, traversed all18 same-chapter knowledge links per width while preserving a deliberately non-default selection. Attention retained head1/key3. RoPE retained pair3, numerical head1/key3 and the selected vertical component. Target headings were actually focused and approximately72px below the viewport top. The projection group's cross-chapter link still opened `#rope?section=rope-calculation` correctly.
- Inspected actual desktop and narrow images, including final source groups in both themes and wrapped320px source. No final code line, note or knowledge link was observed clipped. The expanded matrices/geometry have their full explanation width again; the established numerical reading path remains present.

Evidence: `review-observations.json` contains the initial grouped journeys; `review-final-tabs.json` the final56 tab states; `review-links-final.json` the selection-preserving links; `review-scope-final.json` the final scope toggles. Opened representative `review-final-1440-*.png`, `review-final-1280-*.png`, `review-final-390-*.png`, `review-final-320-*.png` and `review-scope-*.png` captures. Long element screenshots can include the site's sticky-header capture artifact; this was not counted as source clipping.

## Confirmed findings, repairs and rechecks

**P2, repaired: same-chapter concept links reset the inspected calculation.** Initially, selecting Attention head1/key3 and clicking the SDPA group's Dot Product link silently restored head0/key0. The href changed navigationHash and remounted the chapter. RoPE local pair/head/key/component selections had the same risk. The owner changed ordinary same-chapter clicks to scrolling/focusing without remounting, retaining actual hrefs for copying/new-tab use and normal cross-chapter navigation. The final36 same-chapter link journeys preserve all tested selections and focus the correct heading.

**P2, repaired: implementation-scope popup covered its own close target.** Initially, opening Implementation scope placed an absolute paragraph over its summary. A second normal pointer click could not close it; the paragraph intercepted the event. The owner changed this detail to inline expansion, allowing an intentionally opened card to grow while keeping default cards equal. All final56 real open/close journeys succeed and return to the initial height.

No remaining observed P0/P1/P2 source-fidelity, teaching-continuity or visual-usability issue in this focused regrouping scope. This conclusion is based on the final480px/tab/link/scope artifact, not the previous full-function layout.

## Limits

No SGLang server, real checkpoint, PyTorch SDPA or GPU kernel was executed. The source readers and mathematical fixtures are illustrative/reference mappings. This review is focused on the regrouping and its effects; the owner's complete production/workbench checks and full reader acceptance remain separate required gates.
