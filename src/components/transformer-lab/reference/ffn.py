"""A05: FFN 逐个 token 变换特征，不在不同 token 行之间交换信息。"""
import numpy as np
from .runtime import Module, check_device
from .layers import Linear


def silu(x):
    """SiLU(x)=x*sigmoid(x). Evaluate both signs without overflowing exp."""
    # exp(-abs(x)) 始终 <=1；负数不能简单截断成0。
    exp = np.exp(-np.abs(x))
    sigmoid = np.where(x >= 0, 1 / (1 + exp), exp / (1 + exp))
    return x * sigmoid


class SwiGLU(Module):
    def __init__(self, d_model, d_ff, *, device=None, dtype=np.float64):
        check_device(device)
        self.w1 = Linear(d_model, d_ff, dtype=dtype)
        self.w3 = Linear(d_model, d_ff, dtype=dtype)
        self.w2 = Linear(d_ff, d_model, dtype=dtype)

    def forward(self, x):
        # 两路投影：w1 经过非线性形成门控；w3 提供另一组特征。
        # * 是逐元素乘法，不是矩阵乘法；w2 再投回主干宽度。
        return self.w2(silu(self.w1(x)) * self.w3(x))
