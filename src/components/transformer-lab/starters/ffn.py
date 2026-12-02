"""A05: FFN 逐个 token 变换特征，不在不同 token 行之间交换信息。"""
import numpy as np
from .runtime import Module, check_device
from .layers import Linear


def silu(x):
    """SiLU(x)=x*sigmoid(x). Evaluate both signs without overflowing exp."""
    # TODO: implement silu using the lesson contract.
    raise NotImplementedError("Complete silu")


class SwiGLU(Module):
    def __init__(self, d_model, d_ff, *, device=None, dtype=np.float64):
        # TODO: implement SwiGLU.__init__ using the lesson contract.
        raise NotImplementedError("Complete SwiGLU.__init__")

    def forward(self, x):
        # 两路投影：w1 经过非线性形成门控；w3 提供另一组特征。
        # * 是逐元素乘法，不是矩阵乘法；w2 再投回主干宽度。
        # TODO: implement SwiGLU.forward using the lesson contract.
        raise NotImplementedError("Complete SwiGLU.forward")
