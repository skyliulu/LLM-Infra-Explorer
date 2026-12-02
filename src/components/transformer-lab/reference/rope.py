"""A03: 位置决定旋转角；mask 决定哪些位置允许读取。两者不是一回事。"""
import numpy as np
from .runtime import Module, check_device


class RotaryPositionalEmbedding(Module):
    def __init__(self, head_dim, max_seq_len, theta=10000.0, *, device=None):
        check_device(device)
        if head_dim <= 0 or head_dim % 2 or max_seq_len <= 0 or theta <= 0:
            raise ValueError('RoPE needs positive context/theta and even head dimension')
        self.head_dim, self.max_seq_len = head_dim, max_seq_len
        # 每一对分量采用一个频率；这些频率按公式产生，不是训练出的参数。
        self._frequencies = theta ** (-np.arange(0, head_dim, 2) / head_dim)

    def forward(self, x, position_ids=None):
        if not np.issubdtype(x.dtype, np.floating):
            raise TypeError('RoPE expects floating hidden states; positions are integers')
        if x.ndim != 4 or x.shape[-1] != self.head_dim:
            raise ValueError('RoPE input must be [B,H,T,Dh]')
        batch, _, tokens, _ = x.shape
        if position_ids is None:
            position_ids = np.arange(tokens)
        positions = np.asarray(position_ids)
        if not np.issubdtype(positions.dtype, np.integer):
            raise TypeError('position ids must be integers')
        if positions.shape == (tokens,):
            positions = np.broadcast_to(positions, (batch, tokens))
        if positions.shape != (batch, tokens):
            raise ValueError('position ids must be [T] or [B,T]')
        if np.any(positions < 0) or np.any(positions >= self.max_seq_len):
            raise ValueError('position outside RoPE context')
        # angles[B,1,T,Dh/2] 可广播到每个 head；Q/K 使用同一套位置规则。
        # None 插入长度1的轴：[B,T] → [B,1,T,1]，乘每对频率后得到角度。
        angles = positions[:, None, :, None] * self._frequencies
        cos, sin = np.cos(angles), np.sin(angles)
        # ... 保留前面的轴；0::2 取第0、2、4…列，1::2 取第1、3、5…列。
        even, odd = x[..., 0::2], x[..., 1::2]
        out = np.empty_like(x)
        out[..., 0::2] = even * cos - odd * sin
        out[..., 1::2] = even * sin + odd * cos
        return out


def make_causal_mask(query_length, key_length=None, device=None):
    """[Q,K] bool: True=allowed. Queries align with the final Q key positions."""
    check_device(device)
    key_length = query_length if key_length is None else key_length
    if query_length <= 0 or key_length <= 0 or query_length > key_length:
        raise ValueError('query/key lengths must be positive, query <= key')
    # Q=1,K=4 时 query 在位置3，而不是位置0；可读全部四个历史/当前位置。
    query_positions = np.arange(key_length-query_length, key_length)[:, None]
    key_positions = np.arange(key_length)[None, :]
    return key_positions <= query_positions
