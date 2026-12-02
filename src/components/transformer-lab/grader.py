"""Forward-only browser tests. Oracles are scalar formulas and pinned upstream fixtures.
This grader never fills missing student code with reference code.
"""
import contextlib
import importlib
import io
import json
import math
from pathlib import Path
import tempfile
import traceback
import numpy as np

TESTS = []
CHECKS = []
GOLDEN = {}


def test(stage, name):
    def register(fn):
        TESTS.append((stage, name, fn))
        return fn
    return register


def show(value):
    if isinstance(value, np.ndarray):
        return 'shape=' + str(value.shape) + '\n' + np.array2string(value, precision=6, threshold=24, edgeitems=2, max_line_width=68)
    return repr(value)[:1800]


class CheckFailure(AssertionError):
    pass


def close(actual, expected, note='', atol=1e-6, rtol=1e-5):
    a, e = np.asarray(actual), np.asarray(expected)
    passed = a.shape == e.shape and np.allclose(a, e, atol=atol, rtol=rtol, equal_nan=False)
    CHECKS.append({'note': note, 'expected': show(e), 'actual': show(a), 'passed': bool(passed)})
    if not passed:
        raise CheckFailure(note or 'shape or numerical mismatch')


def equal(actual, expected, note=''):
    passed = actual == expected
    if isinstance(passed, np.ndarray):
        passed = bool(np.all(passed))
    CHECKS.append({'note': note, 'expected': show(expected), 'actual': show(actual), 'passed': bool(passed)})
    if not passed:
        raise CheckFailure(note or 'exact-value mismatch')


def rejects(fn, types=(ValueError, TypeError)):
    try:
        fn()
    except types as error:
        CHECKS.append({'note': 'invalid input', 'expected': 'clear ValueError/TypeError', 'actual': str(error), 'passed': True})
        return
    raise CheckFailure('invalid input was accepted')


def module(name):
    return importlib.import_module('mytransformer.' + name)


def fixture(name):
    def decode(x):
        if isinstance(x, dict) and x.get('__tensor__'):
            dtype = np.int64 if 'int' in x['dtype'] else np.float64
            return np.asarray(x['data'], dtype=dtype).reshape(x['shape'])
        if isinstance(x, dict):
            return {k: decode(v) for k, v in x.items()}
        if isinstance(x, list):
            return [decode(v) for v in x]
        return x
    return decode(GOLDEN[name]['fixture'])


def set_weights(layer, state):
    # Upstream fixtures may include derived RoPE buffers. Learnable weights keep exact names.
    parameters = dict(layer.named_parameters())
    for key, value in state.items():
        if key in parameters:
            equal(parameters[key].shape, value.shape, 'parameter shape ' + key)
            parameters[key][...] = value
    missing = set(parameters) - set(state)
    if missing:
        raise CheckFailure('fixture parameter names missing: ' + ', '.join(sorted(missing)))


@test('tensors', 'Head splitting preserves every batch/token/feature index')
def tensors_split():
    ops = module('tensor_ops')
    x = np.arange(48).reshape(2, 3, 8)
    expected = np.array([[[[x[b, t, h*4+c] for c in range(4)] for t in range(3)] for h in range(2)] for b in range(2)])
    close(ops.split_heads(x, 2), expected, '[2,3,8] -> [2,2,3,4]')


@test('tensors', 'Merge is the inverse, including four heads')
def tensors_merge():
    ops = module('tensor_ops')
    for heads in [1, 2, 4]:
        x = np.arange(64).reshape(2, 4, 8)
        close(ops.merge_heads(ops.split_heads(x, heads)), x, 'heads=' + str(heads))
    rejects(lambda: ops.split_heads(np.ones((1, 2, 7)), 2))
    rejects(lambda: ops.merge_heads(np.ones((2, 3, 4))))


@test('bpe', 'All bytes, special-token order, known first merge')
def bpe_train():
    tok = module('tokenizer')
    with tempfile.TemporaryDirectory() as path:
        corpus = Path(path) / 'corpus.txt'
        corpus.write_text('abab ab zz', encoding='utf-8')
        vocab, merges = tok.train_bpe(corpus, 259, ['<eos>', '<pad>'])
        equal([vocab[i] for i in range(256)], [bytes([i]) for i in range(256)], 'byte alphabet')
        equal((vocab[256], vocab[257]), (b'<eos>', b'<pad>'), 'special order')
        equal(merges, [(b'a', b'b')], 'highest frequency pair')
        equal(len(vocab), 259)
        rejects(lambda: tok.train_bpe(corpus, 255, []))


@test('bpe', 'Tie-breaking is deterministic, independent of dictionary order')
def bpe_tie():
    tok = module('tokenizer')
    with tempfile.TemporaryDirectory() as path:
        corpus = Path(path) / 'corpus.txt'
        corpus.write_text('cd\nab', encoding='utf-8')
        first = tok.train_bpe(corpus, 257, [])
        equal(first[1], [(b'a', b'b')])
        equal(first, tok.train_bpe(corpus, 257, []))


def tokenizer():
    vocab = {i: bytes([i]) for i in range(256)}
    vocab.update({256:b'ab', 257:b'abc', 258:b'bc', 259:b'<A>', 260:b'<A><B>'})
    return module('tokenizer').BPETokenizer(vocab, [(b'b', b'c'), (b'a', b'b')], ['<A>', '<A><B>'])


@test('bpe', 'Merge rank wins over greedy longest vocabulary match')
def bpe_rank():
    equal(tokenizer().encode('abc'), [97, 258], 'abc exists in vocab but has no applicable merge')
    equal(tokenizer().encode('<A><B><A>'), [260, 259], 'longest atomic special')


@test('bpe', 'Unicode round-trip, lazy iterable, unknown id')
def bpe_unicode():
    tok = tokenizer()
    for text in ['', 'hello', '中文🙂', 'é\n a', '<A><B>abc']:
        equal(tok.decode(tok.encode(text)), text, 'UTF-8 round-trip')
    stream = tok.encode_iterable(iter(['ab', 'c']))
    equal(iter(stream) is stream, True, 'iterator, not materialized list')
    equal(list(stream), [256, 99])
    rejects(lambda: tok.decode([999]), (KeyError, ValueError))


@test('primitives', 'Linear uses stored [out,in] weights on arbitrary leading axes')
def primitive_linear():
    linear = module('layers').Linear(3, 2)
    linear.weight[...] = [[1, 2, 3], [-1, .5, 2]]
    x = np.arange(24, dtype=float).reshape(2, 4, 3) / 7
    expected = np.array([[[sum(x[b,t,k]*linear.weight[o,k] for k in range(3)) for o in range(2)] for t in range(4)] for b in range(2)])
    close(linear(x), expected)
    linear.weight[...] = 0
    close(linear(x), np.zeros((2, 4, 2)), 'no bias')


@test('primitives', 'Embedding appends a feature axis and checks integer ids')
def primitive_embedding():
    emb = module('layers').Embedding(5, 3)
    emb.weight[...] = np.arange(15).reshape(5, 3)
    ids = np.array([[[0, 4]], [[2, 1]]])
    close(emb(ids), np.array([[[[0,1,2],[12,13,14]]], [[[6,7,8],[3,4,5]]]]))
    rejects(lambda: emb(np.array([1.0])))
    rejects(lambda: emb(np.array([5])))


@test('primitives', 'RMSNorm is per token, gamma per feature, epsilon inside root')
def primitive_norm():
    norm = module('layers').RMSNorm(4, eps=.01)
    norm.weight[...] = [1, .8, 1.2, 1]
    x = np.array([[[1., -2, 3, -4], [0, 0, 0, 0]], [[.001, .002, -.003, .004], [2, 2, 2, 2]]])
    expected = np.zeros_like(x)
    for b in range(2):
        for t in range(2):
            denominator = math.sqrt(sum(float(v)**2 for v in x[b,t])/4 + .01)
            expected[b,t] = [float(v)/denominator*float(w) for v,w in zip(x[b,t], norm.weight)]
    close(norm(x), expected)
    close(norm(x[:1]), expected[:1], 'batch independence')
    rejects(lambda: norm(np.array([[1,2,3,4]], dtype=int)))


@test('primitives', 'Softmax remains finite at large logits and honors the requested axis')
def primitive_softmax():
    fn = module('functional').stable_softmax
    x = np.array([[10000.,10001.,9999.],[-10000.,-9999.,-9998.]])
    a = fn(x)
    expected = np.array([[math.exp(v-max(row))/sum(math.exp(w-max(row)) for w in row) for v in row] for row in x])
    close(a, expected)
    close(fn(x, dim=0).sum(0), np.ones(3), 'axis 0')


@test('primitives', 'Cross entropy consumes already aligned target ids, using stable log probabilities')
def primitive_ce():
    fn = module('functional').next_token_cross_entropy
    logits = np.array([[[10000.,10001.,9999.],[0.,0.,0.]]])
    targets = np.array([[1,2]])
    expected = (math.log(1+math.exp(-1)+math.exp(-2))+math.log(3))/2
    close(fn(logits, targets), expected)
    rejects(lambda: fn(logits, np.array([[1]])))


@test('rope', 'Position zero is identity; rotations preserve each pair norm')
def rope_identity():
    rope = module('rope').RotaryPositionalEmbedding(4, 16)
    x = np.arange(24, dtype=float).reshape(1, 2, 3, 4)/7
    close(rope(x, np.zeros(3, dtype=int)), x)
    y = rope(x, np.array([0,2,7]))
    close(np.sum(y*y, axis=-1), np.sum(x*x, axis=-1), 'norm preservation')
    rejects(lambda: rope(np.ones((1,1,1,4), dtype=int)))


@test('rope', 'RoPE matches the independently generated upstream golden fixture')
def rope_golden():
    f = fixture('rope_v1')
    rope = module('rope').RotaryPositionalEmbedding(**f['config'])
    close(rope(f['input'], f['position_ids']), f['expected'], 'upstream rope_v1')


@test('rope', 'Causal bool masks include the current token and align trailing query windows')
def rope_mask():
    fn = module('rope').make_causal_mask
    close(fn(3), np.array([[1,0,0],[1,1,0],[1,1,1]], dtype=bool))
    equal(fn(3).dtype, np.dtype(bool), 'True means allowed')
    close(fn(2,4), np.array([[1,1,1,0],[1,1,1,1]], dtype=bool))
    rejects(lambda: fn(0))
    rejects(lambda: fn(4,3))
    rejects(lambda: module('rope').RotaryPositionalEmbedding(3,8))


@test('attention', 'Zero queries/keys average visible V; masked V has exactly no effect')
def attention_mask():
    fn = module('attention').scaled_dot_product_attention
    q = np.zeros((1,1,1,2));k=np.zeros((1,1,2,2));v=np.array([[[[2.,4.],[1000.,1000.]]]])
    close(fn(q,k,v), np.array([[[[501.,502.]]]]))
    close(fn(q,k,v,np.array([[True,False]])), v[...,:1,:])
    close(fn(q,k,v,np.array([[False,False]])), np.zeros((1,1,1,2)), 'fully masked row')


@test('attention', 'Dot products are scaled by sqrt(head width), not head count')
def attention_scale():
    fn = module('attention').scaled_dot_product_attention
    q=np.eye(2)[None,None];v=np.array([[[[1.],[3.]]]])
    a=math.exp(1/math.sqrt(2));expected=np.array([[[[(a+3)/(a+1)],[(1+3*a)/(a+1)]]]])
    close(fn(q,q,v),expected)


def scalar_mha(x, layer):
    # Independent loop oracle: no student head-splitting, softmax, or attention helper.
    b,t,d=x.shape;h=layer.num_heads;dh=d//h
    q,k,v=[np.einsum('btd,od->bto',x,p.weight) for p in [layer.q_proj,layer.k_proj,layer.v_proj]]
    joined=np.zeros_like(x)
    for batch in range(b):
        for head in range(h):
            for row in range(t):
                scores=[sum(float(q[batch,row,head*dh+c])*float(k[batch,col,head*dh+c]) for c in range(dh))/math.sqrt(dh) for col in range(row+1)]
                exp=[math.exp(s-max(scores)) for s in scores];total=sum(exp)
                for c in range(dh):
                    joined[batch,row,head*dh+c]=sum(e/total*float(v[batch,col,head*dh+c]) for col,e in enumerate(exp))
    return np.einsum('btd,od->bto',joined,layer.o_proj.weight)


@test('attention', 'MHA independently projects, splits, softmaxes, merges and applies W_O')
def attention_mha():
    layer=module('attention').MultiHeadSelfAttention(8,2,8,use_rope=False)
    x=np.arange(48,dtype=float).reshape(2,3,8)/20-1
    close(layer(x),scalar_mha(x,layer), 'scalar MHA oracle')
    rejects(lambda: module('attention').MultiHeadSelfAttention(7,2,8))


@test('attention', 'MHA with RoPE matches upstream golden output and has no future leakage')
def attention_golden():
    f=fixture('mha_rope_v1');layer=module('attention').MultiHeadSelfAttention(**f['config']);set_weights(layer,f['state_dict'])
    close(layer(f['input'],f['position_ids']),f['expected'],'upstream mha_rope_v1')
    x=np.arange(40,dtype=float).reshape(1,5,8)/11
    changed=x.copy();changed[:,3:]+=100
    close(layer(x)[:,:3],layer(changed)[:,:3], 'future tokens cannot change prefix outputs')


@test('ffn', 'SiLU keeps negative values and is stable on both signs')
def ffn_silu():
    x=np.array([-1000.,-2.,-1.,0.,1.,2.,1000.]);expected=np.array([-0.,-2/(1+math.exp(2)),-1/(1+math.e),0,1/(1+math.exp(-1)),2/(1+math.exp(-2)),1000])
    close(module('ffn').silu(x),expected)


@test('ffn', 'SwiGLU has three projections and elementwise gating, with no cross-token mixing')
def ffn_full():
    f=module('ffn').SwiGLU(4,6);x=np.arange(24,dtype=float).reshape(2,3,4)/9
    g=np.einsum('btd,od->bto',x,f.w1.weight);u=np.einsum('btd,od->bto',x,f.w3.weight)
    gate=np.array([float(v)/(1+math.exp(-float(v))) for v in g.flat]).reshape(g.shape)
    expected=np.einsum('btd,od->bto',gate*u,f.w2.weight)
    close(f(x),expected)
    close(f(x[:,:1]),expected[:,:1], 'each token is independent')


@test('block', 'Pre-norm block matches the upstream fixed-weight golden fixture')
def block_golden():
    f=fixture('block_v1');b=module('block').TransformerBlock(**f['config']);set_weights(b,f['state_dict'])
    close(b(f['input']),f['expected'],'upstream block_v1')


@test('block', 'Zero branch-output weights make the residual block an identity')
def block_identity():
    b=module('block').TransformerBlock(8,2,12,8);b.attn.o_proj.weight[...]=0;b.ffn.w2.weight[...]=0
    x=np.arange(48,dtype=float).reshape(2,3,8)/11
    close(b(x),x)


@test('block', 'Second normalization and residual receive the updated backbone')
def block_order():
    b=module('block').TransformerBlock(4,2,6,8);seen=[]
    b.attn_norm=lambda x:(seen.append(('attn_norm',x.copy())) or x)
    b.attn=lambda x,p=None:np.ones_like(x)
    b.ffn_norm=lambda x:(seen.append(('ffn_norm',x.copy())) or x)
    b.ffn=lambda x:2*x
    x=np.arange(8,dtype=float).reshape(1,2,4)
    close(b(x),3*x+3)
    equal([name for name,_ in seen],['attn_norm','ffn_norm'])
    close(seen[0][1],x)
    close(seen[1][1],x+1,'FFN uses updated R, not original H')


@test('lm', 'Full decoder LM matches upstream golden logits')
def lm_golden():
    f=fixture('lm_v1');m=module('model').TransformerLM(module('model').TransformerConfig(**f['config']));set_weights(m,f['state_dict'])
    close(m(f['token_ids']),f['expected'],'upstream lm_v1')


def small_model():
    mod=module('model');return mod.TransformerLM(mod.TransformerConfig(16,12,8,2,2,12))


@test('lm', 'Logits shape, independent LM head, causality and batch independence')
def lm_contract():
    m=small_model();ids=np.array([[1,2,3,4],[4,3,2,1]])
    output=m(ids);equal(output.shape,(2,4,16));equal(m.lm_head.weight is m.token_embedding.weight,False)
    changed=ids.copy();changed[:,2:]=[9,10]
    close(m(changed)[:,:2],output[:,:2],'causal decoder')
    close(m(ids[:1])[0],output[0],'batch independence')
    rejects(lambda:m(np.zeros((1,13),dtype=int)))


@test('lm', 'Weight round-trip preserves output; greedy generation reuses the growing prefix')
def lm_generation():
    m=small_model();ids=np.array([[1,2,3]])
    clone=small_model();clone.load_state_dict(m.state_dict());close(clone(ids),m(ids))
    expected=ids.copy()
    for _ in range(3):
        expected=np.concatenate([expected,np.argmax(m(expected)[:,-1],axis=-1)[:,None]],axis=1)
    close(m.generate(ids,3,temperature=0),expected,'greedy autoregression')
    rejects(lambda:m.generate(ids,1,temperature=-1))
    # Cross the context boundary: feed only the window, retain the full history.
    long_ids=np.arange(11,dtype=int)[None,:] % m.config.vocab_size
    expected=long_ids.copy()
    for _ in range(4):
        window=expected[:,-m.config.context_length:]
        expected=np.concatenate([expected,np.argmax(m(window)[:,-1],axis=-1)[:,None]],axis=1)
    close(m.generate(long_ids,4,temperature=0),expected,'context crop with complete returned history')
    # Use the course's provided RNG interface to inspect sampling without probability luck.
    class ChoiceSpy:
        def __init__(self): self.calls=[]
        def choice(self,count,p):
            self.calls.append((count,np.asarray(p).copy()))
            return 0
    mod=module('model');sample_model=mod.TransformerLM(mod.TransformerConfig(3,3,4,1,2,6))
    sample_model.forward=lambda batch:np.broadcast_to(np.array([0.,1.,2.]),batch.shape+(3,))
    old_rng=mod.RNG;spy=ChoiceSpy();mod.RNG=spy
    try:
        generated=sample_model.generate(np.array([[0,1]]),1,temperature=.5)
        equal(len(spy.calls),1,'positive temperature calls the provided RNG.choice')
        expected_p=np.array([math.exp(-4),math.exp(-2),1.]);expected_p/=expected_p.sum()
        equal(spy.calls[0][0],3)
        close(spy.calls[0][1],expected_p,'softmax(logits / temperature)')
        close(generated,np.array([[0,1,0]]),'append the sampled id, not greedy id from another path')
        sample_model.generate(np.array([[0,1]]),1,temperature=1e-320)
        close(spy.calls[-1][1],np.array([0.,0.,1.]),'tiny positive temperature remains finite')
    finally:
        mod.RNG=old_rng



@test('lm', 'Text -> authored tokenizer -> authored decoder -> vocabulary scores -> ids')
def lm_end_to_end():
    tok=module('tokenizer');mod=module('model')
    with tempfile.TemporaryDirectory() as path:
        corpus=Path(path)/'tiny.txt';corpus.write_text('hello hello decoder decoder',encoding='utf-8')
        vocab,merges=tok.train_bpe(corpus,264,['<eos>'])
    tokenizer_=tok.BPETokenizer(vocab,merges,['<eos>']);text='hello decoder';ids=np.array([tokenizer_.encode(text)])
    equal(tokenizer_.decode(ids[0].tolist()),text)
    m=mod.TransformerLM(mod.TransformerConfig(len(vocab),64,8,2,2,12))
    logits=m(ids);equal(logits.shape,(1,ids.shape[1],len(vocab)))
    loss=module('functional').next_token_cross_entropy(m(ids[:,:-1]),ids[:,1:]);equal(math.isfinite(loss),True,'aligned next-token loss')
    generated=m.generate(ids,2,temperature=0);equal(generated.shape,(1,ids.shape[1]+2));close(generated[:,:ids.shape[1]],ids,'prompt retained')


class LimitedOutput(io.StringIO):
    def write(self, value):
        remaining=max(0,12000-self.tell())
        super().write(value[:remaining])
        return len(value)


def run_course(stage, golden):
    global GOLDEN,CHECKS
    GOLDEN=golden;results=[];output=LimitedOutput()
    for group,name,fn in TESTS:
        if stage!='all' and group!=stage:
            continue
        CHECKS=[];error=None;location=None
        with contextlib.redirect_stdout(output),contextlib.redirect_stderr(output):
            try:
                fn()
            except Exception as exc:
                error=''.join(traceback.format_exception(type(exc),exc,exc.__traceback__))[-5000:]
                frames=traceback.extract_tb(exc.__traceback__)
                frame=next((f for f in reversed(frames) if '/mytransformer/' in f.filename),None)
                if isinstance(exc,SyntaxError):
                    location={'file':Path(exc.filename).name,'line':exc.lineno or 1}
                elif frame:
                    location={'file':Path(frame.filename).name,'line':frame.lineno}
        results.append({'name':name,'stage':group,'passed':error is None,'checks':CHECKS,'error':error,'location':location})
    if not results:
        raise ValueError('Unknown lesson: '+stage)
    return {'results':results,'stdout':output.getvalue(),'passed':sum(r['passed'] for r in results),'total':len(results)}
