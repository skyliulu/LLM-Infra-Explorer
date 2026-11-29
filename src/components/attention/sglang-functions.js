// Complete, dedented SGLang v0.5.6 functions. Apache-2.0; see public/licenses/sglang-NOTICE.txt.
export const SGLANG_FUNCTIONS = {
  "llama-forward": {
    "file": "python/sglang/srt/models/llama.py",
    "symbol": "LlamaAttention.forward",
    "start": 188,
    "end": 199,
    "code": "def forward(\n    self,\n    positions: torch.Tensor,\n    hidden_states: torch.Tensor,\n    forward_batch: ForwardBatch,\n) -> torch.Tensor:\n    qkv, _ = self.qkv_proj(hidden_states)\n    q, k, v = qkv.split([self.q_size, self.kv_size, self.kv_size], dim=-1)\n    q, k = self.rotary_emb(positions, q, k)\n    attn_output = self.attn(q, k, v, forward_batch)\n    output, _ = self.o_proj(attn_output)\n    return output",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/models/llama.py#L188-L199"
  },
  "llama-init": {
    "file": "python/sglang/srt/models/llama.py",
    "symbol": "LlamaAttention.__init__",
    "start": 110,
    "end": 186,
    "code": "def __init__(\n    self,\n    config: LlamaConfig,\n    hidden_size: int,\n    num_heads: int,\n    num_kv_heads: int,\n    layer_id: int = 0,\n    rope_theta: float = 10000,\n    rope_scaling: Optional[Dict[str, Any]] = None,\n    rope_is_neox_style: bool = True,\n    max_position_embeddings: int = 8192,\n    quant_config: Optional[QuantizationConfig] = None,\n    prefix: str = \"\",\n    bias: bool = False,\n) -> None:\n    super().__init__()\n    self.hidden_size = hidden_size\n    tp_size = get_tensor_model_parallel_world_size()\n    self.total_num_heads = num_heads\n    assert self.total_num_heads % tp_size == 0\n    self.num_heads = self.total_num_heads // tp_size\n    self.total_num_kv_heads = num_kv_heads\n    if self.total_num_kv_heads >= tp_size:\n        # Number of KV heads is greater than TP size, so we partition\n        # the KV heads across multiple tensor parallel GPUs.\n        assert self.total_num_kv_heads % tp_size == 0\n    else:\n        # Number of KV heads is less than TP size, so we replicate\n        # the KV heads across multiple tensor parallel GPUs.\n        assert tp_size % self.total_num_kv_heads == 0\n    self.num_kv_heads = max(1, self.total_num_kv_heads // tp_size)\n    # MistralConfig has an optional head_dim introduced by Mistral-Nemo\n    self.head_dim = getattr(\n        config, \"head_dim\", self.hidden_size // self.total_num_heads\n    )\n    partial_rotary_factor = getattr(config, \"partial_rotary_factor\", 1)\n    self.rotary_dim = int(partial_rotary_factor * self.head_dim)\n    self.q_size = self.num_heads * self.head_dim\n    self.kv_size = self.num_kv_heads * self.head_dim\n    self.scaling = self.head_dim**-0.5\n    self.rope_theta = rope_theta\n    self.max_position_embeddings = max_position_embeddings\n\n    self.qkv_proj = QKVParallelLinear(\n        hidden_size,\n        self.head_dim,\n        self.total_num_heads,\n        self.total_num_kv_heads,\n        bias=bias,\n        quant_config=quant_config,\n        prefix=add_prefix(\"qkv_proj\", prefix),\n    )\n    self.o_proj = RowParallelLinear(\n        self.total_num_heads * self.head_dim,\n        hidden_size,\n        bias=bias,\n        quant_config=quant_config,\n        prefix=add_prefix(\"o_proj\", prefix),\n    )\n\n    self.rotary_emb = get_rope(\n        self.head_dim,\n        rotary_dim=self.rotary_dim,\n        max_position=max_position_embeddings,\n        base=rope_theta,\n        rope_scaling=rope_scaling,\n        is_neox_style=rope_is_neox_style,\n    )\n    self.attn = RadixAttention(\n        self.num_heads,\n        self.head_dim,\n        self.scaling,\n        num_kv_heads=self.num_kv_heads,\n        layer_id=layer_id,\n        quant_config=quant_config,\n        prefix=add_prefix(\"attn\", prefix),\n    )",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/models/llama.py#L110-L186"
  },
  "qkv-init": {
    "file": "python/sglang/srt/layers/linear.py",
    "symbol": "QKVParallelLinear.__init__",
    "start": 790,
    "end": 850,
    "code": "def __init__(\n    self,\n    hidden_size: int,\n    head_size: int,\n    total_num_heads: int,\n    total_num_kv_heads: Optional[int] = None,\n    bias: bool = True,\n    skip_bias_add: bool = False,\n    params_dtype: Optional[torch.dtype] = None,\n    quant_config: Optional[QuantizationConfig] = None,\n    prefix: str = \"\",\n    tp_rank: Optional[int] = None,\n    tp_size: Optional[int] = None,\n    load_presharded_attn: bool = False,\n):\n    self.hidden_size = hidden_size\n    self.head_size = head_size\n    self.total_num_heads = total_num_heads\n    if total_num_kv_heads is None:\n        total_num_kv_heads = total_num_heads\n    self.total_num_kv_heads = total_num_kv_heads\n    # Divide the weight matrix along the last dimension.\n    if tp_rank is None:\n        tp_rank = get_tensor_model_parallel_rank()\n    if tp_size is None:\n        tp_size = get_tensor_model_parallel_world_size()\n    self.tp_rank, self.tp_size = tp_rank, tp_size\n    self.num_heads = divide(self.total_num_heads, tp_size)\n    if tp_size >= self.total_num_kv_heads:\n        self.num_kv_heads = 1\n        self.num_kv_head_replicas = divide(tp_size, self.total_num_kv_heads)\n    else:\n        self.num_kv_heads = divide(self.total_num_kv_heads, tp_size)\n        self.num_kv_head_replicas = 1\n    self.q_proj_shard_size = self.num_heads * self.head_size\n    self.kv_proj_shard_size = self.num_kv_heads * self.head_size\n    input_size = self.hidden_size\n    output_size = (\n        (self.num_heads + 2 * self.num_kv_heads) * tp_size * self.head_size\n    )\n    self.output_sizes = [\n        self.num_heads * self.head_size * tp_size,  # q_proj\n        self.num_kv_heads * self.head_size * tp_size,  # k_proj\n        self.num_kv_heads * self.head_size * tp_size,  # v_proj\n    ]\n    self.use_presharded_weights = load_presharded_attn\n    quant_config = None if _disable_hip_linear_quant else quant_config\n\n    super().__init__(\n        input_size=input_size,\n        output_size=output_size,\n        bias=bias,\n        gather_output=False,\n        skip_bias_add=skip_bias_add,\n        params_dtype=params_dtype,\n        quant_config=quant_config,\n        prefix=prefix,\n        tp_rank=tp_rank,\n        tp_size=tp_size,\n        use_presharded_weights=self.use_presharded_weights,\n    )",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/linear.py#L790-L850"
  },
  "linear-forward": {
    "file": "python/sglang/srt/layers/linear.py",
    "symbol": "ColumnParallelLinear.forward",
    "start": 424,
    "end": 436,
    "code": "def forward(self, input_):\n    bias = self.bias if not self.skip_bias_add else None\n\n    # Matrix multiply.\n    assert self.quant_method is not None\n    output_parallel = self.quant_method.apply(self, input_, bias)\n    if self.gather_output:\n        # All-gather across the partitions.\n        output = tensor_model_parallel_all_gather(output_parallel)\n    else:\n        output = output_parallel\n    output_bias = self.bias if self.skip_bias_add else None\n    return output, output_bias",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/linear.py#L424-L436"
  },
  "linear-apply": {
    "file": "python/sglang/srt/layers/quantization/unquant.py",
    "symbol": "UnquantizedLinearMethod.apply",
    "start": 123,
    "end": 143,
    "code": "def apply(\n    self,\n    layer: torch.nn.Module,\n    x: torch.Tensor,\n    bias: Optional[torch.Tensor] = None,\n) -> torch.Tensor:\n    if use_intel_amx_backend(layer):\n        x_shapes = x.shape\n        if len(x_shapes) == 3:\n            x = x.view(-1, x.shape[-1])\n        output = torch.ops.sgl_kernel.weight_packed_linear(\n            x,\n            layer.weight,\n            bias,\n            True,  # is_vnni\n        )\n        if len(x_shapes) == 3:\n            output = output.view(x_shapes[0], x_shapes[1], -1)\n        return output\n\n    return F.linear(x, layer.weight, bias)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/quantization/unquant.py#L123-L143"
  },
  "output-forward": {
    "file": "python/sglang/srt/layers/linear.py",
    "symbol": "RowParallelLinear.forward",
    "start": 1365,
    "end": 1391,
    "code": "def forward(self, input_, skip_all_reduce=False):\n    if self.input_is_parallel:\n        input_parallel = input_\n    else:\n        splitted_input = split_tensor_along_last_dim(\n            input_, num_partitions=self.tp_size\n        )\n        input_parallel = splitted_input[self.tp_rank].contiguous()\n\n    # Matrix multiply.\n    assert self.quant_method is not None\n    # Only fuse bias add into GEMM for rank 0 (this ensures that\n    # bias will not get added more than once in TP>1 case)\n    bias_ = None if (self.tp_rank > 0 or self.skip_bias_add) else self.bias\n    with use_symmetric_memory(\n        get_tp_group(), disabled=not is_allocation_symmetric()\n    ):\n        output_parallel = self.quant_method.apply(self, input_parallel, bias=bias_)\n\n    if self.reduce_results and self.tp_size > 1 and not skip_all_reduce:\n        output = tensor_model_parallel_all_reduce(output_parallel)\n    else:\n        output = output_parallel\n\n    output_bias = self.bias if self.skip_bias_add else None\n\n    return output, output_bias",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/linear.py#L1365-L1391"
  },
  "rope-pair": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "_apply_rotary_emb",
    "start": 62,
    "end": 88,
    "code": "def _apply_rotary_emb(\n    x: torch.Tensor,\n    cos: torch.Tensor,\n    sin: torch.Tensor,\n    is_neox_style: bool,\n) -> torch.Tensor:\n    \"\"\"\n    Args:\n        x: [num_tokens, num_heads, head_size]\n        cos: [num_tokens, head_size // 2]\n        sin: [num_tokens, head_size // 2]\n        is_neox_style: Whether to use the Neox-style or GPT-J-style rotary\n            positional embeddings.\n    \"\"\"\n    cos = cos.unsqueeze(-2).to(x.dtype)\n    sin = sin.unsqueeze(-2).to(x.dtype)\n    if is_neox_style:\n        x1, x2 = torch.chunk(x, 2, dim=-1)\n    else:\n        x1 = x[..., ::2]\n        x2 = x[..., 1::2]\n    o1 = x1 * cos - x2 * sin\n    o2 = x2 * cos + x1 * sin\n    if is_neox_style:\n        return torch.cat((o1, o2), dim=-1)\n    else:\n        return torch.stack((o1, o2), dim=-1).flatten(-2)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L62-L88"
  },
  "rope-freq": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "RotaryEmbedding._compute_inv_freq",
    "start": 140,
    "end": 160,
    "code": "def _compute_inv_freq(self, base: Union[int, float]) -> torch.Tensor:\n    \"\"\"Compute the inverse frequency.\"\"\"\n    # NOTE(woosuk): To exactly match the HF implementation, we need to\n    # use CPU to compute the cache and then move it to GPU. However, we\n    # create the cache on GPU for faster initialization. This may cause\n    # a slight numerical difference between the HF implementation and ours.\n    init_device = (\n        \"cpu\" if get_global_server_args().rl_on_policy_target is not None else None\n    )\n    inv_freq = 1.0 / (\n        base\n        ** (\n            torch.arange(\n                0, self.rotary_dim, 2, dtype=torch.float, device=init_device\n            )\n            / self.rotary_dim\n        )\n    )\n    if get_global_server_args().rl_on_policy_target is not None:\n        inv_freq = inv_freq.cuda()\n    return inv_freq",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L140-L160"
  },
  "rope-cache": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "RotaryEmbedding._compute_cos_sin_cache",
    "start": 162,
    "end": 171,
    "code": "def _compute_cos_sin_cache(self) -> torch.Tensor:\n    \"\"\"Compute the cos and sin cache.\"\"\"\n    inv_freq = self._compute_inv_freq(self.base)\n    t = torch.arange(self.max_position_embeddings, dtype=torch.float)\n\n    freqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\n    cos = freqs.cos()\n    sin = freqs.sin()\n    cache = torch.cat((cos, sin), dim=-1)\n    return cache",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L162-L171"
  },
  "rope-native": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "RotaryEmbedding.forward_native",
    "start": 218,
    "end": 253,
    "code": "def forward_native(\n    self,\n    positions: torch.Tensor,\n    query: torch.Tensor,\n    key: torch.Tensor,\n    offsets: Optional[torch.Tensor] = None,\n    fused_set_kv_buffer_arg: Optional[FusedSetKVBufferArg] = None,\n) -> Tuple[torch.Tensor, torch.Tensor]:\n    \"\"\"A PyTorch-native implementation of forward().\"\"\"\n    assert (\n        fused_set_kv_buffer_arg is None\n    ), \"fused_set_kv_buffer_arg is not supported for native implementation\"\n\n    if offsets is not None:\n        positions = positions + offsets\n    positions = positions.flatten()\n    num_tokens = positions.shape[0]\n    cos_sin = self.cos_sin_cache.index_select(0, positions)\n    cos, sin = cos_sin.chunk(2, dim=-1)\n\n    query_shape = query.shape\n    query = query.view(num_tokens, -1, self.head_size)\n    query_rot = query[..., : self.rotary_dim]\n    query_pass = query[..., self.rotary_dim :]\n    query_rot = self._apply_rotary_emb_wrapped(\n        query_rot, cos, sin, self.is_neox_style\n    )\n    query = torch.cat((query_rot, query_pass), dim=-1).reshape(query_shape)\n\n    key_shape = key.shape\n    key = key.view(num_tokens, -1, self.head_size)\n    key_rot = key[..., : self.rotary_dim]\n    key_pass = key[..., self.rotary_dim :]\n    key_rot = self._apply_rotary_emb_wrapped(key_rot, cos, sin, self.is_neox_style)\n    key = torch.cat((key_rot, key_pass), dim=-1).reshape(key_shape)\n    return query, key",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L218-L253"
  },
  "rope-cuda": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "RotaryEmbedding.forward_cuda",
    "start": 317,
    "end": 353,
    "code": "def forward_cuda(\n    self,\n    positions: torch.Tensor,\n    query: torch.Tensor,\n    key: torch.Tensor,\n    offsets: Optional[torch.Tensor] = None,\n    fused_set_kv_buffer_arg: Optional[FusedSetKVBufferArg] = None,\n) -> Tuple[torch.Tensor, torch.Tensor]:\n    if not self.use_fallback_kernel:\n        apply_rope_with_cos_sin_cache_inplace(\n            positions=positions,\n            query=query,\n            key=key,\n            head_size=self.head_size,\n            cos_sin_cache=self.cos_sin_cache,\n            is_neox=self.is_neox_style,\n            # Compatible with old sgl-kernel\n            **(\n                dict(fused_set_kv_buffer_arg=fused_set_kv_buffer_arg)\n                if fused_set_kv_buffer_arg is not None\n                else {}\n            ),\n        )\n    else:\n        assert (\n            fused_set_kv_buffer_arg is None\n        ), \"save kv cache is not supported for vllm_rotary_embedding.\"\n        self.cos_sin_cache = self.cos_sin_cache.to(query.device, dtype=query.dtype)\n        self.fallback_rotary_embedding(\n            positions,\n            query,\n            key,\n            self.head_size,\n            self.cos_sin_cache,\n            self.is_neox_style,\n        )\n    return query, key",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L317-L353"
  },
  "radix-forward": {
    "file": "python/sglang/srt/layers/radix_attention.py",
    "symbol": "RadixAttention.forward",
    "start": 95,
    "end": 131,
    "code": "def forward(\n    self,\n    q,\n    k,\n    v,\n    forward_batch: ForwardBatch,\n    save_kv_cache: bool = True,\n    **kwargs,\n):\n    if k is not None:\n        # For cross-layer sharing, kv can be None\n        assert v is not None\n        if \"k_rope\" not in kwargs:\n            k = k.view(-1, self.tp_k_head_num, self.qk_head_dim)\n            v = v.view(-1, self.tp_v_head_num, self.v_head_dim)\n        else:\n            k = k.view(-1, self.tp_k_head_num, self.v_head_dim)\n\n    if forward_batch.forward_mode.is_extend() and get_forward_context() is not None:\n        if self.qk_head_dim != self.v_head_dim:\n            output = q.new_empty((q.shape[0], self.tp_q_head_num * self.v_head_dim))\n        else:\n            output = torch.empty_like(q)\n        torch.ops.sglang.unified_attention_with_output(\n            q, k, v, output, save_kv_cache, self.layer_id, **kwargs\n        )\n        return output\n    else:\n        return forward_batch.attn_backend.forward(\n            q,\n            k,\n            v,\n            self,\n            forward_batch,\n            save_kv_cache,\n            **kwargs,\n        )",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/radix_attention.py#L95-L131"
  },
  "sdpa-extend": {
    "file": "python/sglang/srt/layers/attention/torch_native_backend.py",
    "symbol": "TorchNativeAttnBackend._run_sdpa_forward_extend",
    "start": 27,
    "end": 110,
    "code": "def _run_sdpa_forward_extend(\n    self,\n    query: torch.Tensor,\n    output: torch.Tensor,\n    k_cache: torch.Tensor,\n    v_cache: torch.Tensor,\n    req_to_token: torch.Tensor,\n    req_pool_indices: torch.Tensor,\n    seq_lens: torch.Tensor,\n    extend_prefix_lens: torch.Tensor,\n    extend_seq_lens: torch.Tensor,\n    scaling=None,\n    enable_gqa=False,\n    causal=False,\n):\n    \"\"\"Run the extend forward by using torch native sdpa op.\n\n    Args:\n        query: [num_tokens, num_heads, head_size]\n        output: [num_tokens, num_heads, head_size]\n        k_cache: [max_total_num_tokens, num_heads, head_size]\n        v_cache: [max_total_num_tokens, num_heads, head_size]\n        req_to_token: [max_num_reqs, max_context_len]\n        req_pool_indices: [num_seqs]\n        seq_lens: [num_seqs]\n        extend_prefix_lens: [num_seqs]\n        extend_seq_lens: [num_seqs]\n        scaling: float or None\n        enable_gqa: bool\n        causal: bool\n\n    Returns:\n        output: [num_tokens, num_heads, head_size]\n    \"\"\"\n\n    assert seq_lens.shape[0] == extend_prefix_lens.shape[0]\n    assert seq_lens.shape[0] == extend_seq_lens.shape[0]\n\n    # [num_tokens, num_heads, head_size] -> [num_heads, num_tokens, head_size]\n    query = query.movedim(0, query.dim() - 2)\n\n    start_q, start_kv = 0, 0\n    for seq_idx in range(seq_lens.shape[0]):\n        # TODO: this loop process a sequence per iter, this is inefficient.\n        # Need optimize the performance later.\n\n        extend_seq_len_q = extend_seq_lens[seq_idx]\n        prefill_seq_len_q = extend_prefix_lens[seq_idx]\n\n        seq_len_kv = seq_lens[seq_idx]\n        end_q = start_q + extend_seq_len_q\n        end_kv = start_kv + seq_len_kv\n\n        per_req_query = query[:, start_q:end_q, :]\n        per_req_query_redudant = torch.empty(\n            (per_req_query.shape[0], seq_len_kv, per_req_query.shape[2]),\n            dtype=per_req_query.dtype,\n            device=per_req_query.device,\n        )\n\n        per_req_query_redudant[:, prefill_seq_len_q:, :] = per_req_query\n\n        # get key and value from cache. per_req_tokens contains the kv cache\n        # index for each token in the sequence.\n        req_pool_idx = req_pool_indices[seq_idx]\n        per_req_tokens = req_to_token[req_pool_idx, :seq_len_kv]\n        per_req_key = k_cache[per_req_tokens].movedim(0, query.dim() - 2)\n        per_req_value = v_cache[per_req_tokens].movedim(0, query.dim() - 2)\n\n        per_req_out_redudant = (\n            scaled_dot_product_attention(\n                per_req_query_redudant.unsqueeze(0),\n                per_req_key.unsqueeze(0),\n                per_req_value.unsqueeze(0),\n                enable_gqa=enable_gqa,\n                scale=scaling,\n                is_causal=causal,\n            )\n            .squeeze(0)\n            .movedim(query.dim() - 2, 0)\n        )\n        output[start_q:end_q, :, :] = per_req_out_redudant[prefill_seq_len_q:, :, :]\n        start_q, start_kv = end_q, end_kv\n    return output",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/attention/torch_native_backend.py#L27-L110"
  },
  "cache-extend": {
    "file": "python/sglang/srt/layers/attention/torch_native_backend.py",
    "symbol": "TorchNativeAttnBackend.forward_extend",
    "start": 182,
    "end": 227,
    "code": "def forward_extend(\n    self,\n    q,\n    k,\n    v,\n    layer: RadixAttention,\n    forward_batch: ForwardBatch,\n    save_kv_cache=True,\n):\n    if layer.qk_head_dim != layer.v_head_dim:\n        o = q.new_empty((q.shape[0], layer.tp_q_head_num * layer.v_head_dim))\n    else:\n        o = torch.empty_like(q)\n\n    if layer.is_cross_attention:\n        cache_loc = forward_batch.encoder_out_cache_loc\n    else:\n        cache_loc = forward_batch.out_cache_loc\n\n    if save_kv_cache:\n        forward_batch.token_to_kv_pool.set_kv_buffer(layer, cache_loc, k, v)\n\n    use_gqa = layer.tp_q_head_num != layer.tp_k_head_num\n\n    q_ = q.view(-1, layer.tp_q_head_num, layer.qk_head_dim)\n    o_ = o.view(-1, layer.tp_q_head_num, layer.v_head_dim)\n\n    causal = True\n    if layer.is_cross_attention or layer.attn_type == AttentionType.ENCODER_ONLY:\n        causal = False\n\n    self._run_sdpa_forward_extend(\n        q_,\n        o_,\n        forward_batch.token_to_kv_pool.get_key_buffer(layer.layer_id),\n        forward_batch.token_to_kv_pool.get_value_buffer(layer.layer_id),\n        forward_batch.req_to_token_pool.req_to_token,\n        forward_batch.req_pool_indices,\n        forward_batch.seq_lens,\n        forward_batch.extend_prefix_lens,\n        forward_batch.extend_seq_lens,\n        scaling=layer.scaling,\n        enable_gqa=use_gqa,\n        causal=causal,\n    )\n    return o",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/attention/torch_native_backend.py#L182-L227"
  },
  "rope-init": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "RotaryEmbedding.__init__",
    "start": 94,
    "end": 138,
    "code": "def __init__(\n    self,\n    head_size: int,\n    rotary_dim: int,\n    max_position_embeddings: int,\n    base: int,\n    is_neox_style: bool,\n    dtype: torch.dtype,\n) -> None:\n    super().__init__()\n    self.head_size = head_size\n    self.rotary_dim = rotary_dim\n    self.max_position_embeddings = max_position_embeddings\n    self.base = base\n    self.is_neox_style = is_neox_style\n    self.dtype = dtype\n\n    cache = self._compute_cos_sin_cache()\n    # NOTE(ByronHsu): cache needs to be in FP32 for numerical stability\n    if not _is_cuda:\n        cache = cache.to(dtype)\n\n    if (\n        (not (_is_cuda or _is_npu) or self.head_size not in [64, 128, 256, 512])\n        and not (_is_cpu and _is_cpu_amx_available)\n        and not (_is_xpu)\n    ):\n        from vllm._custom_ops import rotary_embedding\n\n        self.use_fallback_kernel = True\n        self.fallback_rotary_embedding = rotary_embedding\n    else:\n        self.use_fallback_kernel = False\n\n    self.cos_sin_cache: torch.Tensor\n    self.register_buffer(\"cos_sin_cache\", cache, persistent=False)\n\n    self._apply_rotary_emb_wrapped = _apply_rotary_emb\n\n    if get_global_server_args().rl_on_policy_target is not None:\n        self._forward_method = self.forward_native\n        self._apply_rotary_emb_wrapped = torch.compile(dynamic=True)(\n            self._apply_rotary_emb_wrapped\n        )\n    self.position_cos, self.position_sin = None, None",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L94-L138"
  },
  "type-linear": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "LinearScalingRotaryEmbedding._compute_cos_sin_cache",
    "start": 431,
    "end": 463,
    "code": "def _compute_cos_sin_cache(self) -> torch.Tensor:\n    inv_freq = self._compute_inv_freq(self.base)\n    cache_list: List[torch.Tensor] = []\n    # offsets to the next cache in a tensor.\n    # Each offset corresponds to the same index in scaling_factors.\n    offsets: List[int] = []\n    for scaling_factor in self.scaling_factors:\n        # NOTE(woosuk): self.max_position_embeddings is the original\n        # maximum length before applying the rope scaling.\n        # Thus, the maximum length after applying the rope scaling is\n        # self.max_position_embeddings * self.scaling_factor.\n        max_len = self.max_position_embeddings * scaling_factor\n        t = torch.arange(max_len, dtype=torch.float)\n        t = t / scaling_factor\n\n        freqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\n        cos = freqs.cos()\n        sin = freqs.sin()\n        cache = torch.cat((cos, sin), dim=-1)\n        if not cache_list:\n            offset = 0\n        else:\n            last_offset = offsets[-1]\n            next_max_len = cache_list[-1].shape[0]\n            offset = last_offset + next_max_len\n        offsets.append(offset)\n        cache_list.append(cache)\n    self._scaling_factor_to_offset = {\n        float(scaling_factor): offsets[i]\n        for i, scaling_factor in enumerate(self.scaling_factors)\n    }\n    assert len(self.scaling_factors) == len(offsets)\n    return torch.cat(cache_list, dim=0)",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L431-L463"
  },
  "type-dynamic": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "DynamicNTKScalingRotaryEmbedding._compute_cos_sin_cache",
    "start": 491,
    "end": 508,
    "code": "def _compute_cos_sin_cache(self) -> torch.Tensor:\n    # NOTE(woosuk): self.max_position_embeddings is the original\n    # maximum length before applying the rope scaling.\n    # Thus, the maximum length after applying the rope scaling is\n    # self.max_position_embeddings * self.scaling_factor.\n    max_len = self.max_position_embeddings * self.scaling_factor\n    base = self.base * (\n        (self.scaling_factor * max_len / self.max_position_embeddings)\n        - (self.scaling_factor - 1)\n    ) ** (self.rotary_dim / (self.rotary_dim - 2))\n    inv_freq = self._compute_inv_freq(base)\n    t = torch.arange(max_len, dtype=torch.float)\n\n    freqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\n    cos = freqs.cos()\n    sin = freqs.sin()\n    cache = torch.cat((cos, sin), dim=-1)\n    return cache",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L491-L508"
  },
  "type-yarn": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "YaRNScalingRotaryEmbedding._compute_inv_freq",
    "start": 589,
    "end": 612,
    "code": "def _compute_inv_freq(self, scaling_factor: float) -> torch.Tensor:\n    pos_freqs = self.base ** (\n        torch.arange(0, self.rotary_dim, 2, dtype=torch.float) / self.rotary_dim\n    )\n    inv_freq_extrapolation = 1.0 / pos_freqs\n    inv_freq_interpolation = 1.0 / (scaling_factor * pos_freqs)\n\n    low, high = _yarn_find_correction_range(\n        self.beta_fast,\n        self.beta_slow,\n        self.rotary_dim,\n        self.base,\n        self.max_position_embeddings,\n    )\n    # Get n-d rotational scaling corrected for extrapolation\n    inv_freq_mask = (\n        1\n        - _yarn_linear_ramp_mask(low, high, self.rotary_dim // 2, dtype=torch.float)\n    ) * self.extrapolation_factor\n    inv_freq = (\n        inv_freq_interpolation * (1 - inv_freq_mask)\n        + inv_freq_extrapolation * inv_freq_mask\n    )\n    return inv_freq",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L589-L612"
  },
  "type-yarn-cache": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "YaRNScalingRotaryEmbedding._compute_cos_sin_cache",
    "start": 614,
    "end": 623,
    "code": "def _compute_cos_sin_cache(self) -> torch.Tensor:\n    inv_freq = self._compute_inv_freq(self.scaling_factor)\n    t = torch.arange(\n        self.max_position_embeddings * self.scaling_factor, dtype=torch.float32\n    )\n    freqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\n    cos = freqs.cos() * self.mscale\n    sin = freqs.sin() * self.mscale\n    cache = torch.cat((cos, sin), dim=-1)\n    return cache",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L614-L623"
  },
  "type-longrope": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "Phi3LongRoPEScaledRotaryEmbedding._compute_inv_freq",
    "start": 695,
    "end": 707,
    "code": "def _compute_inv_freq(self, rescale_factors: List[float]) -> torch.Tensor:\n    rescale_factors = torch.tensor(rescale_factors, dtype=torch.float32)\n    inv_freq = 1.0 / (\n        rescale_factors\n        * (\n            self.base\n            ** (\n                torch.arange(0, self.rotary_dim, 2, dtype=torch.float)\n                / self.rotary_dim\n            )\n        )\n    )\n    return inv_freq",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L695-L707"
  },
  "type-longrope-cache": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "Phi3LongRoPEScaledRotaryEmbedding._compute_cos_sin_cache",
    "start": 709,
    "end": 721,
    "code": "def _compute_cos_sin_cache(\n    self,\n    max_position_embeddings: int,\n    rescale_factors: List[float],\n    mscale: float,\n) -> torch.Tensor:\n    inv_freq = self._compute_inv_freq(rescale_factors)\n    t = torch.arange(max_position_embeddings, dtype=torch.float)\n    freqs = torch.einsum(\"i,j -> ij\", t, inv_freq)\n    cos = freqs.cos() * mscale\n    sin = freqs.sin() * mscale\n    cache = torch.cat((cos, sin), dim=-1)\n    return cache",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L709-L721"
  },
  "type-llama3": {
    "file": "python/sglang/srt/layers/rotary_embedding.py",
    "symbol": "Llama3RotaryEmbedding._compute_inv_freq",
    "start": 981,
    "end": 1002,
    "code": "def _compute_inv_freq(self, base: Union[int, float]) -> torch.Tensor:\n    inv_freqs = super()._compute_inv_freq(base)\n    low_freq_wavelen = self.orig_max_position / self.low_freq_factor\n    high_freq_wavelen = self.orig_max_position / self.high_freq_factor\n\n    wave_len = 2 * math.pi / inv_freqs\n    if self.low_freq_factor != self.high_freq_factor:\n        smooth = (self.orig_max_position / wave_len - self.low_freq_factor) / (\n            self.high_freq_factor - self.low_freq_factor\n        )\n    else:\n        smooth = 0\n    new_freqs = torch.where(\n        wave_len < high_freq_wavelen,\n        inv_freqs,\n        torch.where(\n            wave_len > low_freq_wavelen,\n            inv_freqs / self.scaling_factor,\n            (1 - smooth) * inv_freqs / self.scaling_factor + smooth * inv_freqs,\n        ),\n    )\n    return new_freqs",
    "url": "https://github.com/sgl-project/sglang/blob/7ae368efde14f0b2abe769a5fbb99b8154b2a9b7/python/sglang/srt/layers/rotary_embedding.py#L981-L1002"
  }
};
