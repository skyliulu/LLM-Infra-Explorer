"""A00: 认识轴，再改变轴。B=batch, T=token, D=feature, H=head.
reshape changes grouping; transpose changes which axis comes first.
"""
import numpy as np


def split_heads(x, num_heads):
    """[B,T,D] -> [B,H,T,Dh], Dh = D // H."""
    # TODO: implement split_heads using the lesson contract.
    raise NotImplementedError("Complete split_heads")


def merge_heads(x):
    """[B,H,T,Dh] -> [B,T,D]. Undo split_heads, without mixing token order."""
    # TODO: implement merge_heads using the lesson contract.
    raise NotImplementedError("Complete merge_heads")
