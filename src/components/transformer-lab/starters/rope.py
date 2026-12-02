"""A03: 位置决定旋转角；mask 决定哪些位置允许读取。两者不是一回事。"""
import numpy as np
from .runtime import Module, check_device


class RotaryPositionalEmbedding(Module):
    def __init__(self, head_dim, max_seq_len, theta=10000.0, *, device=None):
        # TODO: implement RotaryPositionalEmbedding.__init__ using the lesson contract.
        raise NotImplementedError("Complete RotaryPositionalEmbedding.__init__")

    def forward(self, x, position_ids=None):
        # TODO: implement RotaryPositionalEmbedding.forward using the lesson contract.
        raise NotImplementedError("Complete RotaryPositionalEmbedding.forward")


def make_causal_mask(query_length, key_length=None, device=None):
    """[Q,K] bool: True=allowed. Queries align with the final Q key positions."""
    # TODO: implement make_causal_mask using the lesson contract.
    raise NotImplementedError("Complete make_causal_mask")
