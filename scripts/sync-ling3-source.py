"""Build the offline Ling3 reader from pinned sources (Python 3.12+ and Node).
Usage: python scripts/sync-ling3-source.py <sglang> <transformers package> [--check]
No source checkout or network is required to build or run the site.
"""
import argparse
import ast
from functools import cache
import hashlib
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("sglang", type=Path)
parser.add_argument("transformers", type=Path)
parser.add_argument("--check", action="store_true")
args = parser.parse_args()
version = "5.19.0"
if f'__version__ = "{version}"' not in (args.transformers / "__init__.py").read_text():
    raise ValueError(f"Expected Transformers {version}")
root = Path(__file__).resolve().parents[1]
manifest = """
import {classSites} from './src/components/ling3-adaptation/adaptation-map.js';
import {SGL_REV} from './src/components/ling3-adaptation/model.js';
console.log(JSON.stringify([SGL_REV, classSites]));
"""
rev, sites = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", manifest], cwd=root, text=True
))


@cache
def original(path):
    if path.startswith("tf/"):
        return (args.transformers / path[3:]).read_text()
    return subprocess.check_output(["git", "-C", args.sglang, "show", f"{rev}:{path}"], text=True)


def extract(path, spans):
    lines = original(path).splitlines()
    if not all(1 <= a <= b <= len(lines) for a, b in spans):
        raise ValueError(f"Invalid source range in {path}: {spans}")
    return [dict(start=a, lines=lines[a-1:b]) for a, b in spans]


# Each row starts with the class declaration. Select only the statements that
# explain this particular lesson, especially when the class has several roles.
ranges = {
    "BailingHybridConfig": [(46, 46), (106, 106), (141, 141), (152, 158), (168, 180)],
    "BailingMoeV3ForCausalLM": [(1359, 1365), (1376, 1397), (1731, 1758)],
    "BailingMoeV3ForCausalLM:ling-pack": [(1778, 1780), (1794, 1802), (1817, 1817), (1872, 1874), (1908, 1915)],
    "BailingMoeV3ForCausalLM:ling-debug": [(1800, 1802), (1872, 1874), (1891, 1906), (1912, 1915)],
    "BailingMoELinearModel": [(1197, 1203), (1230, 1253)],
    "BailingMoELinearDecoderLayer": [(1012, 1028), (1042, 1050), (1079, 1096)],
    "BailingKDA": [(864, 890)],
    "DsV3MLA": [(208, 216), (220, 229)],
    "BailingMLP": [(342, 347), (364, 374)],
    "BailingMoE": [(574, 593), (620, 636)],
    "BailingMoE:ling-moe": [(703, 705), (729, 736), (832, 850)],
    "BailingMoEGate": [(403, 415)],
    "DefaultModelLoader": [(1071, 1081), (1084, 1086), (1118, 1119)],
    "MergedColumnParallelLinear": [(806, 809), (835, 836), (862, 865), (882, 883)],
    "ModelConfig": [(756, 765), (1752, 1764)],
    "ForwardBatch": [(456, 456), (459, 470)],
    "HybridLinearAttnBackend": [(1503, 1512), (1568, 1574), (1733, 1748)],
    "HybridLinearAttnBackend:ling-debug": [(1568, 1574), (1662, 1669), (1793, 1801)],
    "KimiLinearCacheParams": [(372, 376)],
    "KVCacheConfigurator": [(620, 628), (1675, 1682)],
    "HybridReqToTokenPool": [(1697, 1697), (1754, 1756), (1851, 1852)],
    "MLATokenToKVPool": [(5193, 5201), (5401, 5409), (5418, 5426)],
    "MambaPool": [(775, 776), (844, 851), (871, 875)],
    "UnifiedRadixCache": [(728, 732), (734, 741), (743, 747)],
    "TopK": [(933, 958)],
    "KDAAttnBackend": [(988, 995), (1006, 1023), (1216, 1225), (1252, 1252)],
    "KDAKernelDispatcher": [(303, 317), (407, 420)],
    "TritonKDAKernel": [(114, 126), (263, 282)],
    "Fp8Config": [(269, 269), (462, 469)],
    "Fp8MoEMethod": [(1742, 1759), (1899, 1914)],
    "Mxfp4FlashinferCutlassMoEMethod": [(53, 56), (67, 84)],
    "reasoning_parser.Ling3Detector": [(1165, 1174)],
    "ling3_detector.Ling3Detector": [(17, 22), (24, 30)],
    "BailingMoeForCausalLMNextN": [(250, 255), (292, 293)],
    "Engine": [(1008, 1009), (1271, 1273), (1387, 1390)],
    "Scheduler": [(1235, 1244), (1252, 1253), (2175, 2187)],
    "TokenizerManager": [(933, 935), (937, 939)],
}

notices = [
    "SGLang class excerpts in Ling3 Adaptation",
    f"https://github.com/sgl-project/sglang/tree/{rev}/python/sglang/srt",
    "Apache License 2.0. See sglang-APACHE-2.0.txt.",
    "Selected line ranges are unchanged. Other file contents are omitted.",
]
files, excerpts = {}, {}
for key, selections in ranges.items():
    symbol = key.split(":")[0]
    path, line = sites[symbol]
    if path not in files:
        text = original("python/sglang/srt/" + path)
        lines = text.splitlines()
        files[path] = lines, ast.parse(text, filename=path).body
        notices.extend(["", path])
        notices.extend(s for s in lines if s.startswith("#") and
                       ("copyright" in s.lower() or "SPDX-" in s))
    lines, nodes = files[path]
    cls = next(n for n in nodes if isinstance(n, ast.ClassDef) and n.lineno == line)
    if cls.name != symbol.split(".")[-1]:
        raise ValueError(f"{path}:{line} no longer defines {symbol}")
    start = min([line] + [n.lineno for n in cls.decorator_list])
    header_end = next(i for i in range(line, cls.end_lineno) if lines[i-1].rstrip().endswith(":"))
    segments = []
    for a, b in [(start,header_end), *selections]:
        assert start <= a <= b <= cls.end_lineno, key
        if segments:
            assert segments[-1]["start"] + len(segments[-1]["lines"]) <= a, key
        method = next((f.name for f in cls.body if isinstance(f, (ast.FunctionDef, ast.AsyncFunctionDef))
                       and f.lineno <= b and a <= f.end_lineno), "")
        if segments and segments[-1]["start"] + len(segments[-1]["lines"]) == a:
            segments[-1]["lines"].extend(lines[a-1:b])
        else:
            segments.append(dict(start=a, method=method, lines=lines[a-1:b]))
    excerpts[key] = segments

# Execution order can differ from line order. Keep the requested order.
entries = {}


def card(key, file, *ranges):
    if file.startswith("tf/"):
        url = f"https://github.com/huggingface/transformers/blob/v{version}/src/transformers/{file[3:]}"
    else:
        file = "python/" + file
        url = f"https://github.com/sgl-project/sglang/blob/{rev}/{file}"
    entries[key] = dict(file=file.removeprefix("tf/"), url=url, segments=extract(file, ranges))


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

SRT = 'python/sglang/srt/'
KERNEL = 'python/sglang/kernels/ops/'
CATALOG = {
    'tp_kda': (SRT+'models/kimi_linear.py', [(249,255),(272,274),(443,451)]),
    'tp_mla': (SRT+'models/deepseek_v2.py', [(2169,2170),(2180,2185),(2198,2213),(2268,2276)]),
    'tp_layer': (SRT+'models/bailing_moe_v3.py', [(864,869),(884,890),(1016,1030),(1041,1044),(1142,1160),(1168,1169),(1176,1182)]),
    'tp_sum': (SRT+'layers/layer_boundary/output.py', [(85,96)]),
    'dispatch': (SRT+'layers/attention/flashinfer_mla_backend.py', [(256,261),(476,486)]),
    'capacity': (SRT+'mem_cache/kv_cache_configurator.py', [(411,430),(615,627)]),
    'decoder': (SRT+'models/bailing_moe_v3.py', [(1313,1337)]),
    'embedding': (SRT+'models/bailing_moe_v3.py', [(1276,1289)]),
    'head': (SRT+'models/bailing_moe_v3.py', [(1342,1353),(1739,1757)]),
    'request_init': (SRT+'mem_cache/memory_pool.py', [(500,510)]),
    'state_init': (SRT+'mem_cache/memory_pool.py', [(844,852),(870,875)]),
    'mla_init': (SRT+'mem_cache/memory_pool.py', [(5194,5201)]),
    'pages_init': (SRT+'mem_cache/allocator/paged.py', [(436,442)]),
    'radix': (SRT+'mem_cache/unified_cache/unified_tree_core.py', [(1046,1073)]),
    'request': (SRT+'managers/schedule_batch.py', [(823,835)]),
    'pages_alloc': (KERNEL+'memory/allocator.py', [(140,150),(201,216)]),
    'pages_decode': (SRT+'mem_cache/allocator/paged.py', [(293,331)]),
    'map': (KERNEL+'memory/common.py', [(24,38),(46,58)]),
    'state_alloc': (SRT+'mem_cache/allocator/mamba.py', [(76,85),(93,97)]),
    'state_map': (SRT+'mem_cache/kv/state_storage.py', [(182,190)]),
    'cow': (SRT+'model_executor/model_runner.py', [(2153,2173)]),
    'csr': (SRT+'layers/attention/flashinfer_mla_backend.py', [(1111,1127)]),
    'csr_decode': (SRT+'layers/attention/flashinfer_mla_backend.py', [(939,959)]),
    'mla_write': (SRT+'mem_cache/memory_pool.py', [(5400,5429)]),
    'mla_read': (SRT+'layers/attention/flashinfer_mla_backend.py', [(785,807)]),
    'mla_decode': (SRT+'layers/attention/flashinfer_mla_backend.py', [(852,864)]),
    'conv_extend': (SRT+'layers/attention/linear/kda_backend.py', [(1073,1085)]),
    'conv_decode': (SRT+'layers/attention/linear/kda_backend.py', [(988,997)]),
    'state_extend': (KERNEL+'attention/fla/chunk_delta_h.py', [(128,137),(311,318)]),
    'state_decode': (KERNEL+'attention/fla/fused_recurrent.py', [(509,520)]),
    'sample': (SRT+'layers/sampler.py', [(143,158)]),
}

RANGES = {
    "allocateWeight": ("layers/quantization/unquant.py", 1050, 1060),
    "iterator": ("model_loader/weight_utils.py", 1360, 1362),
    "split": ("models/kimi_linear.py", 544, 562),
    "outGate": ("models/kimi_linear.py", 616, 637),
    "metadata": ("layers/attention/hybrid_linear_attn_backend.py", 1662, 1669),
    "extend": ("layers/attention/hybrid_linear_attn_backend.py", 1750, 1778),
    "fp8": ("layers/quantization/fp8.py", 400, 405),
    "scheme": ("layers/quantization/compressed_tensors/compressed_tensors.py", 223, 239),
}

# Reading paths not owned by a single class.
LESSONS = [
    ("config", "ling-architecture", "configs/bailing_hybrid.py", [(45, 48), (150, 158), (211, 222)]),
    ("config-registry", "ling-architecture", "hf_transformers/common.py", [(128, 137), (304, 307)]),
    ("registration", "ling-architecture", "models/registry.py", [(132, 150)]),
    ("entry", "ling-architecture", "models/bailing_moe_v3.py", [(1358, 1381), (1731, 1757), (2029, 2031)]),
    ("decoder", "ling-architecture", "models/bailing_moe_v3.py", [(1016, 1044), (1064, 1099)]),
    ("kda", "ling-architecture", "models/bailing_moe_v3.py", [(853, 890)]),
    ("kda-projection", "ling-architecture", "models/kimi_linear.py", [(213, 227), (278, 303), (321, 350)]),
    ("mapping", "ling-pack", "models/bailing_moe_v3.py", [(1781, 1792), (1794, 1802), (1892, 1915)]),
    ("hybrid", "ling-execution", "configs/hybrid_arch.py", [(96, 109)]),
    ("state", "ling-execution", "mem_cache/kv_cache_configurator.py", [(1779, 1795)]),
    ("backend", "ling-execution", "layers/attention/hybrid_linear_attn_backend.py", [(1720, 1748)]),
    ("moe", "ling-moe", "models/bailing_moe_v3.py", [(827, 850)]),
    ("kernel", "ling-kernels", "layers/attention/linear/kda_backend.py", [(76, 99)]),
    ("precision", "ling-precision", "layers/quantization/fp8.py", [(462, 478)]),
    ("parser", "ling-serving", "function_call/ling3_detector.py", [(1, 29)]),
    ("nextn", "ling-serving", "models/bailing_moe_nextn.py", [(233, 259)]),
    ("validation", "ling-debug", "models/registry.py", [(135, 143)]),
]
lessons = []
for key, work, name, spans in LESSONS:
    path = SRT + name
    parts = extract(path, spans)
    for segment, (_, end) in zip(parts, spans):
        segment["end"] = end
    lessons.append(dict(id=key, work=work, path=path, segments=parts))

bundle = {
    "classes": dict(rev=rev, excerpts=excerpts),
    "trace": dict(rev=rev, version=version, entries=entries),
    "lessons": dict(revision=rev, entries=lessons),
    "kv": dict(repository="sgl-project/sglang", revision=rev, entries={
        key: dict(path=path, segments=extract(path, spans),
                  fileSha256=hashlib.sha256(original(path).encode()).hexdigest())
        for key, (path, spans) in CATALOG.items()
    }),
    "walkthrough": dict(revision=rev, entries={
        key: dict(path=SRT+name, segments=extract(SRT+name, [(a, b)]))
        for key, (name, a, b) in RANGES.items()
    }),
}


def render(value, depth=0):
    """Keep each original source range together for localized diffs."""
    if isinstance(value, dict) and 'lines' not in value:
        items = [json.dumps(k) + ": " + render(v, depth+1) for k, v in value.items()]
        left, right = "{", "}"
    elif isinstance(value, list):
        items = [render(v, depth+1) for v in value]
        left, right = "[", "]"
    else:
        return json.dumps(value, ensure_ascii=False)
    pad = "  " * depth
    return left + "\n" + ",\n".join(pad + "  " + item for item in items) + "\n" + pad + right


for name, data in [
    ("src/components/ling3-adaptation/offline-source.json", render(bundle)),
    ("public/licenses/ling3-sglang-NOTICE.txt", "\n".join(notices)),
]:
    target = root / name
    if args.check:
        if target.read_text() != data + "\n":
            raise SystemExit(f"Out of date: {name}")
    else:
        target.write_text(data + "\n")
