"""A06: 将前面写的模块真正导入组合，而不是在这里复制一套算法。"""
import numpy as np
from .runtime import Module, check_device
from .layers import RMSNorm
from .attention import MultiHeadSelfAttention
from .ffn import SwiGLU


class TransformerBlock(Module):
    def __init__(self, d_model, num_heads, d_ff, max_seq_len, rope_theta=10000.0,
                 *, device=None, dtype=np.float64):
        # TODO: implement TransformerBlock.__init__ using the lesson contract.
        raise NotImplementedError("Complete TransformerBlock.__init__")

    def forward(self, x, position_ids=None):
        # Pre-norm：先归一化分支输入，但残差保留归一化之前的主干。
        # TODO: implement TransformerBlock.forward using the lesson contract.
        raise NotImplementedError("Complete TransformerBlock.forward")
