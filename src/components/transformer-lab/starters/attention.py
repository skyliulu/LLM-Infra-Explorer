"""A04: Q/K 计算读取权重，V 提供被读取的内容；每个 head 独立 softmax。"""
import numpy as np
from .runtime import Module, check_device
from .layers import Linear
from .rope import RotaryPositionalEmbedding, make_causal_mask
from .tensor_ops import split_heads, merge_heads


def scaled_dot_product_attention(q, k, v, mask=None):
    """[B,H,Q,Dh], [B,H,K,Dh], [B,H,K,Dv] -> [B,H,Q,Dv]."""
    # TODO: implement scaled_dot_product_attention using the lesson contract.
    raise NotImplementedError("Complete scaled_dot_product_attention")


class MultiHeadSelfAttention(Module):
    def __init__(self, d_model, num_heads, max_seq_len, rope_theta=10000.0,
                 *, use_rope=True, device=None, dtype=np.float64):
        # TODO: implement MultiHeadSelfAttention.__init__ using the lesson contract.
        raise NotImplementedError("Complete MultiHeadSelfAttention.__init__")

    def forward(self, x, position_ids=None):
        # TODO: implement MultiHeadSelfAttention.forward using the lesson contract.
        raise NotImplementedError("Complete MultiHeadSelfAttention.forward")
