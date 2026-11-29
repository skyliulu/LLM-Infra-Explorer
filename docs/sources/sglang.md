# SGLang source companion

The local checkout is `/Users/carintimber/sglang`, alongside LLM-Infra-Explorer. It is a shallow checkout of tag `v0.5.6`, pinned to `7ae368efde14f0b2abe769a5fbb99b8154b2a9b7`. It is used for source reading; SGLang is not a frontend dependency and is not included wholesale in the site.

Algorithm Basics contains separate Attention and RoPE chapters. Both keep curated, verbatim SGLang source lines and the actual matrices/diagrams inside the same implementation stage. Every snippet sits at the stage beginning, followed immediately by the full-width matrices and diagrams in that same stage. Lines retain original numbers, omissions are explicit, and long lines wrap. Editors stay in document flow, size to their content and have no internal scrolling. Full functions remain available through pinned source links; the local source data also retains full functions for fidelity checks. All source links pin the same revision. Start with:

- `python/sglang/srt/models/llama.py`: `LlamaAttention` construction and `forward`.
- `python/sglang/srt/layers/linear.py`: `QKVParallelLinear`, inherited projection, and `RowParallelLinear` output projection.
- `python/sglang/srt/layers/quantization/unquant.py`: unquantized non-AMX `F.linear`.
- `python/sglang/srt/layers/rotary_embedding.py`: frequency cache, native pair arithmetic and separate CUDA dispatch.
- `python/sglang/srt/layers/radix_attention.py`: backend delegation.
- `python/sglang/srt/layers/attention/torch_native_backend.py`: KV write/read, per-request SDPA and flat output storage.

The Attention path fixes TP=1, equal Q/KV head counts, no bias or quantization, standard full RoPE, and the readable torch_native attention backend. The native RoPE arithmetic is a reference expansion, not a claim that selecting torch_native attention selects native RoPE on CUDA. Default Llama NeoX layout pairs matching halves; the chapter’s adjacent-pair layout agrees in2D and requires consistent permutation in larger dimensions. The main numerical fixture is synthetic; it does not load a Llama checkpoint.

RoPE also has an independent scaling-type stage (`#rope?section=rope-types`). It compares default, linear, dynamic, yarn, longrope and llama3 on a shared illustrative 16D head, base10000 and original length8192. Twenty-two complete source functions are retained in the source data, including eight new initialization/scaling/cache functions. The visible IDE uses selected original lines and explicit gaps:

| Type | Symbols in `layers/rotary_embedding.py` | Scope |
| --- | --- | --- |
| default | `RotaryEmbedding.__init__`, `_compute_inv_freq`, `_compute_cos_sin_cache` | Derived cache registered with `persistent=False`; not learned token embeddings. |
| linear | `LinearScalingRotaryEmbedding._compute_cos_sin_cache` | Position divided by the configured factor. |
| dynamic | `DynamicNTKScalingRotaryEmbedding._compute_cos_sin_cache` | This pinned SGLang path precomputes from a fixed target cache length; it does not reproduce Transformers' active-length update policy or SGLang's separate alpha branch. |
| yarn | `YaRNScalingRotaryEmbedding._compute_inv_freq`, `_compute_cos_sin_cache` | Frequency blending plus default magnitude; both Q/K gain the magnitude, so their dot product gains its square. |
| longrope | `Phi3LongRoPEScaledRotaryEmbedding._compute_inv_freq`, `_compute_cos_sin_cache` | Manually compare illustrative short/long factor arrays and their default magnitudes. No paper search/training algorithm, initial-token handling or runtime request routing is simulated. |
| llama3 | `Llama3RotaryEmbedding._compute_inv_freq` | Llama3.1-style wavelength bands; the common fixture is not an actual Llama3.1 checkpoint configuration. |

The type identifies a runtime rule; supplied parameters may be designed or searched, and model weights may undergo continued training. This is distinct from learning a cos/sin entry for each word. See [the focused research ledger](../module-runs/rope/types/research.md) for paper/implementation differences. `npm run check:rope-types` checks 1920 mathematical configurations. `docs/module-runs/rope/types/check-source-reference.py` executes extracted original methods through a NumPy adapter for 48 frequency/cache fixtures; it is not a PyTorch, GPU or bit-exact dtype test.

Source functions, excerpt references and attribution are maintained in `src/components/attention/sglang-functions.js` and `src/components/attention/sglang-source.js` and `public/licenses/`. Apache-2.0 text and source notice are delivered with the static site. Source conformance checks can use this local checkout; no SGLang server or GPU kernel is executed by the website.
