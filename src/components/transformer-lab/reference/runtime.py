"""Provided plumbing, not an answer to any assignment.
浏览器用 NumPy 前向计算；这个小基类只提供调用、初始化与权重保存，不包含网络算法。
"""
import numpy as np

RNG = np.random.default_rng(7)


def check_device(device):
    if device not in (None, 'cpu'):
        raise ValueError('Browser exercises use CPU NumPy arrays: device must be cpu.')


def weight(shape, dtype=np.float64):
    # 小随机值打破对称性。这里没有训练：随机初始化不代表模型已经学会语言。
    return (RNG.standard_normal(shape) * 0.08).astype(dtype)


class Module:
    def __call__(self, *args, **kwargs):
        return self.forward(*args, **kwargs)

    def named_parameters(self, prefix=''):
        for name, value in vars(self).items():
            if name.startswith('_'):
                continue
            path = prefix + name
            if isinstance(value, np.ndarray) and name == 'weight':
                yield path, value
            elif isinstance(value, Module):
                yield from value.named_parameters(path + '.')
            elif isinstance(value, list):
                for i, module in enumerate(value):
                    if isinstance(module, Module):
                        yield from module.named_parameters(path + '.' + str(i) + '.')

    def state_dict(self):
        return {name: value.copy() for name, value in self.named_parameters()}

    def load_state_dict(self, state):
        parameters = dict(self.named_parameters())
        if set(parameters) != set(state):
            raise ValueError('state_dict parameter names do not match')
        for name, value in parameters.items():
            if value.shape != np.asarray(state[name]).shape:
                raise ValueError('state_dict shape mismatch: ' + name)
            value[...] = state[name]
