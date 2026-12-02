"""A06: 将前面写的模块真正导入组合，而不是在这里复制一套算法。"""
import numpy as np
from .runtime import Module, check_device
from .layers import RMSNorm
from .attention import MultiHeadSelfAttention
from .ffn import SwiGLU


class TransformerBlock(Module):
    def __init__(self, d_model, num_heads, d_ff, max_seq_len, rope_theta=10000.0,
                 *, device=None, dtype=np.float64):
        check_device(device)
        self.attn_norm = RMSNorm(d_model, dtype=dtype)
        self.attn = MultiHeadSelfAttention(d_model, num_heads, max_seq_len, rope_theta, dtype=dtype)
        self.ffn_norm = RMSNorm(d_model, dtype=dtype)
        self.ffn = SwiGLU(d_model, d_ff, dtype=dtype)

    def forward(self, x, position_ids=None):
        # Pre-norm：先归一化分支输入，但残差保留归一化之前的主干。
        x = x + self.attn(self.attn_norm(x), position_ids)
        # 第二次保留的是第一次已经更新后的 x，不是最初的 Block 输入。
        return x + self.ffn(self.ffn_norm(x))
