"""Generate offline lesson excerpts from pinned SGLang classes without importing them."""
import argparse
import ast
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("sglang", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = root / "src/components/ling3-adaptation/class-excerpts.json"
manifest = """
import {classSites} from './src/components/ling3-adaptation/adaptation-map.js';
import {SGL_REV} from './src/components/ling3-adaptation/model.js';
console.log(JSON.stringify([SGL_REV, classSites]));
"""
rev, sites = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", manifest], cwd=root, text=True
))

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
        text = subprocess.check_output(
            ["git", "-C", str(args.sglang), "show", f"{rev}:python/sglang/srt/{path}"], text=True
        )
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
output.write_text(json.dumps(dict(rev=rev, excerpts=excerpts), ensure_ascii=False, indent=2) + "\n")
(root / "public/licenses/ling3-sglang-NOTICE.txt").write_text("\n".join(notices) + "\n")
print(f"Extracted {len(excerpts)} readings from {len(files)} source files at {rev}")
