// Verbatim, dedented excerpts from SGLang v0.5.6; copyright SGLang contributors.
// Apache-2.0; attribution and license: public/licenses/sglang-NOTICE.txt.
export const SGLANG_COMMIT = "7ae368efde14f0b2abe769a5fbb99b8154b2a9b7";
export const SGLANG_SOURCE = {
  "qkvCall": {
    "file": "python/sglang/srt/models/llama.py",
    "start": 194,
    "end": 195,
    "code": "qkv, _ = self.qkv_proj(hidden_states)\nq, k, v = qkv.split([self.q_size, self.kv_size, self.kv_size], dim=-1)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/models/llama.py#L194-L195"
  },
  "linear": {
    "file": "python/sglang/srt/layers/quantization/unquant.py",
    "start": 143,
    "end": 143,
    "code": "return F.linear(x, layer.weight, bias)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/quantization/unquant.py#L143-L143"
  },
  "ropeCache": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "start": 164,
    "end": 171,
    "code": "inv_freq = self._compute_inv_freq(self.base)\nt = torch.arange(self.max_position_embeddings, dtype=torch.float)\n\nfreqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\ncos = freqs.cos()\nsin = freqs.sin()\ncache = torch.cat((cos, sin), dim=-1)\nreturn cache",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L164-L171"
  },
  "ropeMath": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "start": 76,
    "end": 88,
    "code": "cos = cos.unsqueeze(-2).to(x.dtype)\nsin = sin.unsqueeze(-2).to(x.dtype)\nif is_neox_style:\n    x1, x2 = torch.chunk(x, 2, dim=-1)\nelse:\n    x1 = x[..., ::2]\n    x2 = x[..., 1::2]\no1 = x1 * cos - x2 * sin\no2 = x2 * cos + x1 * sin\nif is_neox_style:\n    return torch.cat((o1, o2), dim=-1)\nelse:\n    return torch.stack((o1, o2), dim=-1).flatten(-2)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L76-L88"
  },
  "cache": {
    "file": "python/sglang/srt/layers/attention/torch_native_backend.py",
    "start": 201,
    "end": 207,
    "code": "if save_kv_cache:\n    forward_batch.token_to_kv_pool.set_kv_buffer(layer, cache_loc, k, v)\n\nuse_gqa = layer.tp_q_head_num != layer.tp_k_head_num\n\nq_ = q.view(-1, layer.tp_q_head_num, layer.qk_head_dim)\no_ = o.view(-1, layer.tp_q_head_num, layer.v_head_dim)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/attention/torch_native_backend.py#L201-L207"
  },
  "sdpa": {
    "file": "python/sglang/srt/layers/attention/torch_native_backend.py",
    "start": 97,
    "end": 104,
    "code": "scaled_dot_product_attention(\n    per_req_query_redudant.unsqueeze(0),\n    per_req_key.unsqueeze(0),\n    per_req_value.unsqueeze(0),\n    enable_gqa=enable_gqa,\n    scale=scaling,\n    is_causal=causal,\n)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/attention/torch_native_backend.py#L97-L104"
  },
  "output": {
    "file": "python/sglang/srt/models/llama.py",
    "start": 196,
    "end": 199,
    "code": "q, k = self.rotary_emb(positions, q, k)\nattn_output = self.attn(q, k, v, forward_batch)\noutput, _ = self.o_proj(attn_output)\nreturn output",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/models/llama.py#L196-L199"
  },
  "scale": {
    "file": "python/sglang/srt/models/llama.py",
    "start": 149,
    "end": 149,
    "code": "self.scaling = self.head_dim**-0.5",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/models/llama.py#L149-L149"
  }
};
export const SGLANG_LINKS = {
  "cuda": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L318-L355",
  "radix": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/radix_attention.py#L100-L140",
  "linear": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/linear.py#L764-L850"
};
