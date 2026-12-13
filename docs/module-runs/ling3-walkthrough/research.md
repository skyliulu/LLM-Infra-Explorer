# Source contracts

SGLang 49c9d75462, paths under python/sglang/srt. Compare models/kimi_linear.py 278–303 and 544–562 with models/bailing_moe_v3.py 1794–1802 and 1892–1915. An unquantized direct projection includes beta. F and G advance by one logical region. layers/linear.py 806–809, 835–836, 863–865 and 882–883 distinguish destination, source and write. The ordinary unsharded safetensors CPU iterator in model_loader/weight_utils.py 1360–1362 is one supported path. No assumption about one physical read per rank.
The layer handoff follows models/bailing_moe_v3.py 1142–1180. The FlashInfer KDA default is conditional in layers/attention/linear/kda_backend.py 76–99. The manual trace uses named release data in ling-release.json and independent shape checks in check-ling3-walkthrough.mjs.
