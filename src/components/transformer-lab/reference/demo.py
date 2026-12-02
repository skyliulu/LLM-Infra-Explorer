"""Run the complete authored project: text -> ids -> decoder -> logits -> next ids.
随机权重只验证流程连通；没有在浏览器中执行反向传播或语言模型预训练。
"""
from pathlib import Path
import numpy as np
from mytransformer.tokenizer import train_bpe, BPETokenizer
from mytransformer.model import TransformerConfig, TransformerLM
from mytransformer.functional import next_token_cross_entropy

corpus = Path('corpus.txt')
vocab, merges = train_bpe(corpus, 272, ['<eos>'])
tokenizer = BPETokenizer(vocab, merges, ['<eos>'])
text = 'hello decoder'
ids = np.array([tokenizer.encode(text)], dtype=np.int64)
config = TransformerConfig(len(vocab), 64, 8, 2, 2, 12)
model = TransformerLM(config)
logits = model(ids)
loss = next_token_cross_entropy(model(ids[:, :-1]), ids[:, 1:])
generated = model.generate(ids, max_new_tokens=3, temperature=0)

print('Text:', text)
print('Token ids:', ids.tolist())
print('Embedding:', model.token_embedding(ids).shape)
print('Decoder logits [B,T,V]:', logits.shape)
print('Next-token cross entropy:', round(loss, 6))
print('Greedy ids after 3 steps:', generated.tolist())
print('Random-weight decoded text:', repr(tokenizer.decode(generated[0].tolist())))
