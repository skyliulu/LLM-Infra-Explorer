"""A02: 三个基础模块。参数是权重；激活是每次输入产生的中间结果。
All weights use the original PyTorch storage convention [out_features,in_features].
__init__ creates parameters once; forward computes activations for each new input.
Module routes layer(x) to layer.forward(x).
"""
import numpy as np
from .runtime import Module, weight, check_device


class Linear(Module):
    def __init__(self, in_features, out_features, *, device=None, dtype=np.float64):
        """No bias. x[...,Din] -> y[...,Dout]."""
        # TODO: implement Linear.__init__ using the lesson contract.
        raise NotImplementedError("Complete Linear.__init__")

    def forward(self, x):
        # TODO: implement Linear.forward using the lesson contract.
        raise NotImplementedError("Complete Linear.forward")


class Embedding(Module):
    def __init__(self, num_embeddings, embedding_dim, *, device=None, dtype=np.float64):
        # TODO: implement Embedding.__init__ using the lesson contract.
        raise NotImplementedError("Complete Embedding.__init__")

    def forward(self, token_ids):
        # TODO: implement Embedding.forward using the lesson contract.
        raise NotImplementedError("Complete Embedding.forward")


class RMSNorm(Module):
    def __init__(self, d_model, eps=1e-5, *, device=None, dtype=np.float64):
        # TODO: implement RMSNorm.__init__ using the lesson contract.
        raise NotImplementedError("Complete RMSNorm.__init__")

    def forward(self, x):
        # TODO: implement RMSNorm.forward using the lesson contract.
        raise NotImplementedError("Complete RMSNorm.forward")
