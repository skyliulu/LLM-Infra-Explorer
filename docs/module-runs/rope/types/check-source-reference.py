"""Run extracted SGLang arithmetic with a float64 NumPy tensor adapter.
This is a source-formula oracle, not a PyTorch/GPU/runtime execution test.
"""
import ast, json, math, copy
from pathlib import Path
import numpy as np
class Tensor(np.ndarray):
    def cos(self): return wrap(np.cos(self))
    def sin(self): return wrap(np.sin(self))
    def to(self,*args,**kwargs): return self
    def cuda(self): return self

def wrap(x): return np.asarray(x,dtype=np.float64).view(Tensor)
class Torch:
    Tensor=Tensor;float=np.float64;float32=np.float64
    @staticmethod
    def arange(*args,**kwargs): return wrap(np.arange(*args,dtype=np.float64))
    @staticmethod
    def tensor(x,**kwargs): return wrap(x)
    @staticmethod
    def einsum(spec,*args): return wrap(np.einsum(spec,*args))
    @staticmethod
    def cat(xs,dim=0): return wrap(np.concatenate(xs,axis=dim))
    @staticmethod
    def clamp(x,lo,hi): return wrap(np.clip(x,lo,hi))
    @staticmethod
    def where(c,a,b): return wrap(np.where(c,a,b))
class ReferenceBase:
    def __init__(self,head_size=None,rotary_dim=None,max_position_embeddings=None,base=None,is_neox_style=True,dtype=None):
        if head_size is not None:
            self.head_size=head_size;self.rotary_dim=rotary_dim;self.max_position_embeddings=max_position_embeddings;self.base=base
    def register_buffer(self,name,value,persistent=False): setattr(self,name,value)
class Args: rl_on_policy_target=None
root=Path(__file__).resolve().parents[4]
source=Path.home()/'sglang/python/sglang/srt/layers/rotary_embedding.py'
tree=ast.parse(source.read_text())
ns={'__name__':'sglang_formula_reference','torch':Torch,'math':math,'ReferenceBase':ReferenceBase,'get_global_server_args':lambda:Args()}
future=ast.ImportFrom(module='__future__',names=[ast.alias(name='annotations')],level=0)
def execute(nodes):
    module=ast.fix_missing_locations(ast.Module(body=[copy.deepcopy(future),*nodes],type_ignores=[]));exec(compile(module,str(source),'exec'),ns)
for node in tree.body:
    if isinstance(node,ast.FunctionDef) and node.name in ['_yarn_find_correction_dim','_yarn_find_correction_range','_yarn_linear_ramp_mask','_yarn_get_mscale']: execute([copy.deepcopy(node)])
classes={
 'RotaryEmbedding':['_compute_inv_freq','_compute_cos_sin_cache'],
 'LinearScalingRotaryEmbedding':['__init__','_compute_cos_sin_cache'],
 'DynamicNTKScalingRotaryEmbedding':['__init__','_compute_cos_sin_cache'],
 'YaRNScalingRotaryEmbedding':['__init__','_compute_inv_freq','_compute_cos_sin_cache'],
 'Phi3LongRoPEScaledRotaryEmbedding':['__init__','_compute_inv_freq','_compute_cos_sin_cache'],
 'Llama3RotaryEmbedding':['__init__','_compute_inv_freq'],
}
for name,methods in classes.items():
    node=copy.deepcopy(next(n for n in tree.body if isinstance(n,ast.ClassDef) and n.name==name))
    node.body=[f for f in node.body if isinstance(f,ast.FunctionDef) and f.name in methods]
    node.bases=[ast.Name(id='ReferenceBase' if name in ['RotaryEmbedding','Phi3LongRoPEScaledRotaryEmbedding'] else 'RotaryEmbedding',ctx=ast.Load())]
    node.decorator_list=[];execute([node])
fixtures=json.loads((Path(__file__).parent/'reference-fixtures.json').read_text());count=0
for case in fixtures:
    typ,s=case['type'],case['factor'];common=dict(head_size=case['dim'],rotary_dim=case['dim'],max_position_embeddings=case['length'],base=case['base'],is_neox_style=True,dtype=Torch.float)
    if typ=='default':obj=ns['RotaryEmbedding'](**common);cache=obj._compute_cos_sin_cache()
    elif typ=='linear':obj=ns['LinearScalingRotaryEmbedding'](**common,scaling_factors=float(s));cache=obj._compute_cos_sin_cache()
    elif typ=='dynamic':obj=ns['DynamicNTKScalingRotaryEmbedding'](**common,scaling_factor=s);cache=obj._compute_cos_sin_cache()
    elif typ=='yarn':obj=ns['YaRNScalingRotaryEmbedding'](**common,scaling_factor=s);cache=obj._compute_cos_sin_cache()
    elif typ=='longrope':
        common['max_position_embeddings']=case['length']*s
        obj=ns['Phi3LongRoPEScaledRotaryEmbedding'](**common,original_max_position_embeddings=case['length'],short_factor=case['shortFactors'],long_factor=case['longFactors'])
        cache=getattr(obj,'short_cos_sin_cache' if case['table']=='short' else 'long_cos_sin_cache')
    else:
        obj=ns['Llama3RotaryEmbedding'](**common,scaling_factor=s,low_freq_factor=1,high_freq_factor=4,orig_max_position=case['length']);cache=obj._compute_cos_sin_cache()
    half=case['dim']//2;actual_amp=float(cache[0,0]);freq=np.arctan2(cache[1,half:],cache[1,:half])
    np.testing.assert_allclose(freq,case['frequencies'],rtol=1e-12,atol=1e-14,err_msg=str((typ,s,case['table'])))
    np.testing.assert_allclose(actual_amp,case['amplitude'],rtol=1e-12)
    np.testing.assert_allclose(cache[31,:half],case['amplitude']*np.cos(31*np.array(case['frequencies'])),rtol=1e-12,atol=1e-12)
    np.testing.assert_allclose(cache[31,half:],case['amplitude']*np.sin(31*np.array(case['frequencies'])),rtol=1e-12,atol=1e-12)
    count+=1
print(f'PASS {count} extracted SGLang scaling/cache fixtures: every pair frequency, default magnitude and position31 cache row; NumPy adapter, no PyTorch/GPU execution.')
