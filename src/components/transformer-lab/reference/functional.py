"""A02: 稳定 softmax 与交叉熵。logits 是任意实数，不是概率。"""
import numpy as np


def stable_softmax(x, dim=-1):
    """Normalize along dim; subtracting a row constant preserves probabilities."""
    # 减去最大值后，最大的指数是 exp(0)=1，避免 exp(10000) 溢出。
    shifted = x - np.max(x, axis=dim, keepdims=True)
    exp = np.exp(shifted)
    return exp / np.sum(exp, axis=dim, keepdims=True)


def next_token_cross_entropy(logits, targets):
    """Mean negative log probability of supplied target ids.
    调用者负责右移标签：model(ids[:,:-1]) 对齐 ids[:,1:]；不要在函数内再移一次。
    """
    if logits.shape[:-1] != targets.shape:
        raise ValueError('logits/targets shape mismatch')
    if not np.issubdtype(targets.dtype, np.integer):
        raise TypeError('targets must have integer dtype')
    if np.any(targets < 0) or np.any(targets >= logits.shape[-1]):
        raise ValueError('target outside vocabulary')
    # 用 log-sum-exp 直接计算 log 概率；先 softmax 再 log 可能遇到 log(0)。
    shifted = logits - np.max(logits, axis=-1, keepdims=True)
    log_probs = shifted - np.log(np.sum(np.exp(shifted), axis=-1, keepdims=True))
    chosen = np.take_along_axis(log_probs, targets[..., None], axis=-1)
    return float(-np.mean(chosen))
