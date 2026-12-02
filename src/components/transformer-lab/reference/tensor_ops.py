"""A00: 认识轴，再改变轴。B=batch, T=token, D=feature, H=head.
reshape changes grouping; transpose changes which axis comes first.
"""
import numpy as np


def split_heads(x, num_heads):
    """[B,T,D] -> [B,H,T,Dh], Dh = D // H."""
    if x.ndim != 3 or num_heads <= 0 or x.shape[-1] % num_heads:
        raise ValueError('split_heads needs [B,T,D] and D divisible by positive heads')
    batch, tokens, width = x.shape
    # 先将 feature 列分组：每个 token 拆成 H 组，每组 Dh 个数。
    grouped = x.reshape(batch, tokens, num_heads, width // num_heads)
    # 再把 head 轴放到 token 轴前面；每个头随后独立计算自己的注意力。
    return grouped.transpose(0, 2, 1, 3)


def merge_heads(x):
    """[B,H,T,Dh] -> [B,T,D]. Undo split_heads, without mixing token order."""
    if x.ndim != 4:
        raise ValueError('merge_heads needs [B,H,T,Dh]')
    batch, heads, tokens, head_width = x.shape
    # 先回到 [B,T,H,Dh]，才能沿最后两维拼接。直接 reshape 会混淆位置。
    return x.transpose(0, 2, 1, 3).reshape(batch, tokens, heads * head_width)
