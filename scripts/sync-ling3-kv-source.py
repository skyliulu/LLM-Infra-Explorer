"""Extract the pinned source excerpts used by the KV lifecycle reader."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

REV = '49c9d75462ff8b7192c20f117bbd861d4dffd3ad'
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

root = Path(sys.argv[1])
entries = {}
for key, (path, spans) in CATALOG.items():
    raw = subprocess.check_output(['git','show',REV+':'+path],cwd=root,text=True)
    lines = raw.splitlines()
    segments = [{'start':start,'lines':lines[start-1:end]} for start,end in spans]
    assert all(len(s['lines']) == end-start+1 for s,(start,end) in zip(segments,spans))
    entries[key] = {'path':path,'segments':segments,'fileSha256':hashlib.sha256(raw.encode()).hexdigest()}
target = Path(__file__).resolve().parents[1]/'src/components/ling3-adaptation/kv-journey-source.json'
target.write_text(json.dumps({'repository':'sgl-project/sglang','revision':REV,'entries':entries},ensure_ascii=False,indent=2)+'\n')
print(f'Extracted {len(entries)} pinned source entries to {target}')
