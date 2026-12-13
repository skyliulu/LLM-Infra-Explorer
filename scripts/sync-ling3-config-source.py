"""Reproduce the offline source cards from a pinned checkout and Transformers."""
import argparse
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("sglang", type=Path)
parser.add_argument("transformers", type=Path, help="installed transformers package directory")
args = parser.parse_args()
rev = "49c9d75462ff8b7192c20f117bbd861d4dffd3ad"
version = "5.19.0"
if f'__version__ = "{version}"' not in (args.transformers / "__init__.py").read_text():
    raise ValueError(f"Expected Transformers {version}")

entries = {}


def card(key, file, *ranges):
    if file.startswith("tf/"):
        file = file[3:]
        lines = (args.transformers / file).read_text().splitlines()
        url = f"https://github.com/huggingface/transformers/blob/v{version}/src/transformers/{file}"
    else:
        file = "python/" + file
        lines = subprocess.check_output(
            ["git", "-C", str(args.sglang), "show", f"{rev}:{file}"], text=True
        ).splitlines()
        url = f"https://github.com/sgl-project/sglang/blob/{rev}/{file}"
    assert all(1 <= a <= b <= len(lines) for a, b in ranges), key
    entries[key] = dict(file=file, url=url, segments=[
        dict(start=a, lines=lines[a-1:b]) for a, b in ranges
    ])


srt = "sglang/srt/"
config = srt + "hf_transformers/config.py"
common = srt + "hf_transformers/common.py"
bailing = srt + "configs/bailing_hybrid.py"
auto = "tf/models/auto/configuration_auto.py"
utils = "tf/configuration_utils.py"
card("cli", "pyproject.toml", (233, 233))
card("main", "sglang/cli/main.py", (45, 50))
card("serve", "sglang/cli/serve.py", (255, 255), (103, 103), (108, 112))
card("args", srt + "server_args.py", (788, 788), (802, 802))
card("start", "sglang/launch_server.py", (17, 23))
card("resolve", srt + "server_args.py", (281, 281), (299, 299))
card("define", bailing, (45, 46))
card("export", srt + "configs/all_configs.py", (2, 2))
card("register", common, (128, 132), (304, 306))
card("extra", auto, (135, 141), (462, 462))
card("hook", srt + "arg_groups/pipeline.py", (166, 168))
card("probe", srt + "arg_groups/muse_spark_hook.py", (49, 58))
card("parser", config, (406, 414), (238, 240), (248, 256), (200, 205))
card("read", utils, (840, 846), (884, 884), (987, 993))
card("auto", auto, (397, 405), (409, 413), (419, 419), (428, 428), (440, 440))
card("trust", "tf/dynamic_module_utils.py", (787, 791))
card("make", utils, (946, 946), (963, 967))
card("init", bailing, (49, 55), (106, 106), (141, 141), (150, 158))
card("reload", config, (314, 315), (325, 328), (368, 375))
card("defaults", utils, (1045, 1046), (1180, 1181), (1067, 1068))
card("copy", srt + "configs/model_config.py", (753, 765))
card("types", bailing, (168, 180), (194, 208))
card("layers", srt + "models/bailing_moe_v3.py", (1199, 1203), (1230, 1233), (235, 241), (1012, 1017), (1025, 1027))
card("pool", srt + "mem_cache/memory_pool.py", (1697, 1697), (4586, 4588))
card("route", srt + "layers/attention/hybrid_linear_attn_backend.py", (176, 184), (1574, 1574))
http = srt + "entrypoints/http_server.py"
engine = srt + "entrypoints/engine.py"
scheduler = srt + "managers/scheduler.py"
loader = srt + "model_loader/loader.py"
card("http", "sglang/launch_server.py", (48, 52))
card("reserve", http, (3336, 3349))
card("spawn", engine, (1271, 1273), (1379, 1382), (1388, 1390))
card("worker", srt + "managers/tp_worker.py", (486, 493))
card("entry", srt + "models/bailing_moe_v3.py", (2029, 2031))
card("registry", srt + "models/registry.py", (134, 143))
card("runner", srt + "model_executor/model_runner.py", (829, 829), (1452, 1452), (1496, 1502), (1511, 1512))
card("arch", srt + "model_loader/utils.py", (201, 201), (224, 232))
card("build", loader, (317, 324), (334, 336))
card("weights", loader, (1071, 1081), (1119, 1119))
card("allocate", scheduler, (1237, 1244), (1252, 1253))
card("size", srt + "mem_cache/kv_cache_configurator.py", (620, 628), (1675, 1682), (2894, 2902))
card("send", scheduler, (2182, 2182), (7641, 7641))
card("wait", engine, (1008, 1009), (2041, 2058))
card("listen", http, (3388, 3397), (3208, 3212), (3227, 3227))
card("warm", http, (2700, 2704), (2611, 2612))
card("up", srt + "managers/tokenizer_manager.py", (933, 939))
card("ready", http, (755, 759))
native = srt + "models/bailing_moe_v3.py"
card("hybrid", srt + "configs/hybrid_arch.py", (96, 101), (121, 122))
card("mlaShape", srt + "configs/model_config.py", (1752, 1764))
card("state", bailing, (210, 221))
card("kda", native, (853, 853), (874, 890))
card("fg", srt + "models/kimi_linear.py", (278, 296))
card("mla", native, (118, 118), (158, 170))
card("ffn", native, (1079, 1088))
card("forward", native, (1358, 1358), (1731, 1746), (1750, 1758))
card("shards", native, (1778, 1781), (1797, 1802), (1894, 1914))
card("kernel", srt + "layers/attention/linear/kda_backend.py", (76, 98))
card("quant", srt + "arg_groups/model_overrides/bailing_moe_v3.py", (16, 36), (44, 44))
card("parserChoice", srt + "parser/template_detection.py", (879, 883))
card("history", srt + "layers/attention/hybrid_linear_attn_backend.py", (255, 258), (1509, 1509), (1572, 1574))
card("mapping", srt + "mem_cache/memory_pool.py", (506, 509), (1754, 1756), (1851, 1852))
card("experts", native, (703, 705), (729, 736), (823, 836))
root = Path(__file__).resolve().parents[1]
output = root / "src/components/ling3-adaptation/config-trace-source.json"
output.write_text(json.dumps(dict(rev=rev, version=version, entries=entries), ensure_ascii=False, indent=2) + "\n")
