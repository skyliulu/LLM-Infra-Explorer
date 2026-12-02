"""A04: Q/K 计算读取权重，V 提供被读取的内容；每个 head 独立 softmax。"""
import numpy as np
from .runtime import Module, check_device
from .layers import Linear
from .rope import RotaryPositionalEmbedding, make_causal_mask
from .tensor_ops import split_heads, merge_heads


def scaled_dot_product_attention(q, k, v, mask=None):
    """[B,H,Q,Dh], [B,H,K,Dh], [B,H,K,Dv] -> [B,H,Q,Dv]."""
    if q.ndim != 4 or k.ndim != 4 or v.ndim != 4:
        raise ValueError('attention inputs must have four axes [B,H,T,D]')
    if q.shape[:2] != k.shape[:2] or k.shape[:2] != v.shape[:2] or q.shape[-1] != k.shape[-1] or k.shape[-2] != v.shape[-2]:
        raise ValueError('Q/K/V shape mismatch')
    # 只转置最后两个轴。除以 sqrt(Dh) 控制随分量累加而增大的分数波动。
    scores = q @ k.swapaxes(-1, -2) / np.sqrt(q.shape[-1])
    allowed = np.ones_like(scores, dtype=bool) if mask is None else np.asarray(mask)
    if allowed.dtype != np.bool_:
        raise TypeError('mask must be bool: True means allowed')
    allowed = np.broadcast_to(allowed, scores.shape)
    masked = np.where(allowed, scores, -np.inf)
    # 先遮蔽，再按每条 query 的 key 轴归一化。不可见的 V 不得影响结果。
    maximum = np.max(masked, axis=-1, keepdims=True)
    maximum = np.where(np.any(allowed, axis=-1, keepdims=True), maximum, 0)
    exp = np.where(allowed, np.exp(masked - maximum), 0)
    total = exp.sum(axis=-1, keepdims=True)
    # 完全不可见的一行输出0，避免 0/0；标准 causal mask 总会允许当前位置。
    probabilities = np.divide(exp, total, out=np.zeros_like(exp), where=total > 0)
    return probabilities @ v


class MultiHeadSelfAttention(Module):
    def __init__(self, d_model, num_heads, max_seq_len, rope_theta=10000.0,
                 *, use_rope=True, device=None, dtype=np.float64):
        check_device(device)
        if d_model <= 0 or num_heads <= 0 or d_model % num_heads:
            raise ValueError('d_model must be divisible by positive num_heads')
        self.num_heads = num_heads
        self.q_proj = Linear(d_model, d_model, dtype=dtype)
        self.k_proj = Linear(d_model, d_model, dtype=dtype)
        self.v_proj = Linear(d_model, d_model, dtype=dtype)
        self.o_proj = Linear(d_model, d_model, dtype=dtype)
        self.rope = RotaryPositionalEmbedding(d_model // num_heads, max_seq_len, rope_theta) if use_rope else None

    def forward(self, x, position_ids=None):
        if x.ndim != 3:
            raise ValueError('MHA input must be [B,T,D]')
        # 先投影，再分头；reshape 本身不增加一套新的权重。
        q = split_heads(self.q_proj(x), self.num_heads)
        k = split_heads(self.k_proj(x), self.num_heads)
        v = split_heads(self.v_proj(x), self.num_heads)
        if self.rope is not None:
            q, k = self.rope(q, position_ids), self.rope(k, position_ids)
        # V 不旋转。各头在自己的 score 矩阵上计算 softmax，之后才拼接。
        out = scaled_dot_product_attention(q, k, v, make_causal_mask(x.shape[1]))
        return self.o_proj(merge_heads(out))
