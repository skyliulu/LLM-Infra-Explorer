"""A07: 输入 token ids，输出词表分数；最后才选择下一个 token。"""
from dataclasses import dataclass
import numpy as np
from .runtime import Module, RNG, check_device
from .layers import Embedding, Linear, RMSNorm
from .block import TransformerBlock
from .functional import stable_softmax


@dataclass(frozen=True)
class TransformerConfig:
    vocab_size: int
    context_length: int
    d_model: int
    num_layers: int
    num_heads: int
    d_ff: int
    rope_theta: float = 10000.0

    def __post_init__(self):
        dimensions = (self.vocab_size, self.context_length, self.d_model,
                      self.num_layers, self.num_heads, self.d_ff)
        if any(not isinstance(v, int) or isinstance(v, bool) or v <= 0 for v in dimensions):
            raise ValueError('configuration dimensions must be positive integers')
        if self.d_model % self.num_heads or (self.d_model // self.num_heads) % 2:
            raise ValueError('d_model must divide into even-width RoPE heads')
        if self.rope_theta <= 0:
            raise ValueError('rope_theta must be positive')


class TransformerLM(Module):
    def __init__(self, config, *, device=None, dtype=np.float64):
        check_device(device)
        self.config = config
        self.token_embedding = Embedding(config.vocab_size, config.d_model, dtype=dtype)
        self.blocks = [TransformerBlock(config.d_model, config.num_heads, config.d_ff,
                                       config.context_length, config.rope_theta, dtype=dtype)
                       for _ in range(config.num_layers)]
        self.final_norm = RMSNorm(config.d_model, dtype=dtype)
        # lm_head 是独立权重。本项目不将它与 embedding 绑定。
        self.lm_head = Linear(config.d_model, config.vocab_size, dtype=dtype)

    def forward(self, token_ids):
        if token_ids.ndim != 2 or not 0 < token_ids.shape[1] <= self.config.context_length:
            raise ValueError('token ids need [B,T] within positive context length')
        hidden = self.token_embedding(token_ids)
        for block in self.blocks:
            hidden = block(hidden)
        # logits[B,T,V] 还不是概率，也还没有产生一个离散的 token。
        return self.lm_head(self.final_norm(hidden))

    def generate(self, token_ids, max_new_tokens, temperature=1.0):
        if max_new_tokens < 0 or temperature < 0 or not np.isfinite(temperature):
            raise ValueError('generation length and temperature must be nonnegative')
        output = token_ids.copy()
        for _ in range(max_new_tokens):
            # 教学版每轮重算窗口，没有 KV cache；生成出的 id 追加为下一轮输入。
            window = output[:, -self.config.context_length:]
            logits = self(window)[:, -1, :]
            if temperature == 0:
                next_id = np.argmax(logits, axis=-1)
            else:
                # subtract before dividing: tiny positive temperatures stay stable.
                with np.errstate(over='ignore'):
                    scaled = (logits - logits.max(axis=-1, keepdims=True)) / temperature
                probabilities = stable_softmax(scaled)
                next_id = np.array([RNG.choice(self.config.vocab_size, p=p) for p in probabilities])
            output = np.concatenate([output, next_id[:, None]], axis=1)
        return output
