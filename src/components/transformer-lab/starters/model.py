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
        # TODO: implement TransformerLM.__init__ using the lesson contract.
        raise NotImplementedError("Complete TransformerLM.__init__")

    def forward(self, token_ids):
        # TODO: implement TransformerLM.forward using the lesson contract.
        raise NotImplementedError("Complete TransformerLM.forward")

    def generate(self, token_ids, max_new_tokens, temperature=1.0):
        # TODO: implement TransformerLM.generate using the lesson contract.
        raise NotImplementedError("Complete TransformerLM.generate")
