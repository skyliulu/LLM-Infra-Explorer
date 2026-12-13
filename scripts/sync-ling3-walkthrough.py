"""Regenerate small SGLang excerpts for the role-specific source dialogs."""
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1] / "src/components/ling3-adaptation"
REV = json.loads((ROOT / "source-excerpts.json").read_text())["revision"]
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


def generate(checkout):
    entries = {}
    for key, (file, first, last) in RANGES.items():
        path = "python/sglang/srt/" + file
        lines = subprocess.check_output(
            ["git", "-C", checkout, "show", f"{REV}:{path}"], text=True
        ).splitlines()
        assert 0 < first <= last <= len(lines)
        entries[key] = {"path": path, "segments": [{"start": first, "lines": lines[first - 1:last]}]}
    return json.dumps({"revision": REV, "entries": entries}, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    target = ROOT / "walkthrough-source.json"
    content = generate(sys.argv[1])
    if "--check" in sys.argv:
        if content != target.read_text():
            sys.exit("Run sync-ling3-walkthrough.py again")
    else:
        target.write_text(content)
