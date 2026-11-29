"""Execute only upstream pair arithmetic with a NumPy tensor API adapter.
This does not import/run PyTorch, SGLang servers, CUDA dispatch or GPU kernels.
"""
import ast, math
from pathlib import Path
from types import SimpleNamespace
import numpy as np
source=Path('/Users/carintimber/sglang/python/sglang/srt/layers/rotary_embedding.py').read_text()
fn=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef) and n.name=='_apply_rotary_emb')
class Tensor(np.ndarray):
    def unsqueeze(self,dim):return np.expand_dims(self,dim)
    def to(self,dtype):return self.astype(dtype)
    def flatten(self,dim=0):return self.reshape((*self.shape[:dim],-1))
def tensor(x):return np.asarray(x,dtype=float).view(Tensor)
torch=SimpleNamespace(Tensor=Tensor,chunk=lambda x,n,dim:np.split(x,n,axis=dim),cat=lambda xs,dim:np.concatenate(xs,axis=dim).view(Tensor),stack=lambda xs,dim:np.stack(xs,axis=dim).view(Tensor))
ns={'torch':torch};exec(compile(ast.Module(body=[fn],type_ignores=[]),'pinned-sglang-_apply_rotary_emb','exec'),ns)
cases=0
for d in [2,4,8,16]:
    for position in [0,1,7,32]:
        x=tensor(np.sin(np.arange(2*3*d).reshape(2,3,d)+.3));freq=10000**(-np.arange(0,d,2)/d);angles=tensor(np.tile(position*freq,(2,1)))
        adjacent=ns['_apply_rotary_emb'](x,tensor(np.cos(angles)),tensor(np.sin(angles)),False)
        expected=np.empty_like(x)
        for t in range(2):
            for h in range(3):
                for pair in range(d//2):
                    a,b=x[t,h,2*pair:2*pair+2];radius=math.hypot(a,b);phase=math.atan2(b,a)+position*freq[pair];expected[t,h,2*pair:2*pair+2]=[radius*math.cos(phase),radius*math.sin(phase)]
        np.testing.assert_allclose(adjacent,expected,atol=1e-12)
        neox_input=torch.cat((x[...,::2],x[...,1::2]),dim=-1)
        neox=ns['_apply_rotary_emb'](neox_input,tensor(np.cos(angles)),tensor(np.sin(angles)),True)
        restored=torch.stack((neox[...,:d//2],neox[...,d//2:]),dim=-1).flatten(-2)
        np.testing.assert_allclose(restored,expected,atol=1e-12)
        cases+=2
print(f'PASS extracted native pair arithmetic: {cases} cases, dimensions2/4/8/16, positions0/1/7/32, both layouts; independent polar oracle and consistent permutation. NumPy adapter only; no PyTorch/GPU execution.')
