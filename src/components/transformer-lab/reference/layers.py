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
        check_device(device)
        if in_features <= 0 or out_features <= 0:
            raise ValueError('feature dimensions must be positive')
        self.weight = weight((out_features, in_features), dtype)

    def forward(self, x):
        if x.shape[-1] != self.weight.shape[1]:
            raise ValueError('Linear input feature dimension mismatch')
        # W 存为 [Dout,Din]；图解中的逻辑矩阵是它的转置，所以行向量乘 W.T。
        # matmul 保留所有前导轴：同一权重独立作用于每个 batch、每个 token。
        return x @ self.weight.T


class Embedding(Module):
    def __init__(self, num_embeddings, embedding_dim, *, device=None, dtype=np.float64):
        check_device(device)
        if num_embeddings <= 0 or embedding_dim <= 0:
            raise ValueError('embedding dimensions must be positive')
        self.weight = weight((num_embeddings, embedding_dim), dtype)

    def forward(self, token_ids):
        if not np.issubdtype(token_ids.dtype, np.integer):
            raise TypeError('Embedding token ids must have integer dtype')
        if np.any(token_ids < 0) or np.any(token_ids >= len(self.weight)):
            raise ValueError('token id outside vocabulary')
        # id 是表的行号，不是词向量。查表给 ids 的每个位置追加一个 feature 轴。
        return self.weight[token_ids]


class RMSNorm(Module):
    def __init__(self, d_model, eps=1e-5, *, device=None, dtype=np.float64):
        check_device(device)
        if d_model <= 0 or eps <= 0:
            raise ValueError('d_model and epsilon must be positive')
        self.weight = np.ones(d_model, dtype=dtype)
        self.eps = eps

    def forward(self, x):
        if not np.issubdtype(x.dtype, np.floating):
            raise TypeError('RMSNorm expects floating hidden states')
        if x.shape[-1] != self.weight.shape[0]:
            raise ValueError('RMSNorm feature dimension mismatch')
        # 仅对最后一维求均方；keepdims 保留长度 1 的轴，方便广播回每个分量。
        # epsilon 在根号内；weight(gamma) 是可学习缩放，不是学习率。
        denominator = np.sqrt(np.mean(x * x, axis=-1, keepdims=True) + self.eps)
        return (x / denominator * self.weight).astype(x.dtype)
