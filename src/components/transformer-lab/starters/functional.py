"""A02: 稳定 softmax 与交叉熵。logits 是任意实数，不是概率。"""
import numpy as np


def stable_softmax(x, dim=-1):
    """Normalize along dim; subtracting a row constant preserves probabilities."""
    # TODO: implement stable_softmax using the lesson contract.
    raise NotImplementedError("Complete stable_softmax")


def next_token_cross_entropy(logits, targets):
    """Mean negative log probability of supplied target ids.
    调用者负责右移标签：model(ids[:,:-1]) 对齐 ids[:,1:]；不要在函数内再移一次。
    """
    # TODO: implement next_token_cross_entropy using the lesson contract.
    raise NotImplementedError("Complete next_token_cross_entropy")
