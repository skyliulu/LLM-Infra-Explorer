export const LESSONS=[
 {id:'tensors',number:'A00',files:['tensor_ops.py'],deps:[],chapter:'modelarch',section:'modelarch-handoff',source:'docs/00_学习路线与接口总览.md',shape:String.raw`(B,T,D)\leftrightarrow(B,H,T,D_h)`,formula:String.raw`D=H D_h`},
 {id:'bpe',number:'A01',files:['tokenizer.py'],deps:[],chapter:'modelarch',section:'modelarch-overview',source:'src/mytransformer/tokenizer.py',shape:String.raw`\mathrm{text}\leftrightarrow\mathrm{ids}\in\mathbb{N}^{T}`,formula:String.raw`(a^*,b^*)=\arg\max_{(a,b)}\mathrm{count}(a,b)`},
 {id:'primitives',number:'A02',files:['layers.py','functional.py'],deps:[],chapter:'modelarch',section:'modelarch-rmsnorm',source:'src/mytransformer/layers.py',shape:String.raw`\begin{aligned}X&:(B,T,D_{\rm in})\\W&:(D_{\rm out},D_{\rm in})\end{aligned}`,formula:String.raw`\begin{aligned}Y&=XW^\top\\r_t&=\sqrt{\frac1d\sum_kX_{t,k}^2+\varepsilon}\\\mathrm{RMSNorm}(X)_{t,j}&=\gamma_j X_{t,j}/r_t\end{aligned}`},
 {id:'rope',number:'A03',files:['rope.py'],deps:[],chapter:'rope',section:'rope-rotation',source:'src/mytransformer/rope.py',shape:String.raw`Q,K:(B,H,T,D_h)`,formula:String.raw`\begin{aligned}\alpha&=p\theta_i\\x'_{2i}&=x_{2i}\cos\alpha-x_{2i+1}\sin\alpha\\x'_{2i+1}&=x_{2i}\sin\alpha+x_{2i+1}\cos\alpha\end{aligned}`},
 {id:'attention',number:'A04',files:['attention.py'],deps:['tensors','primitives','rope'],chapter:'attention',section:'attention-formula',source:'src/mytransformer/attention.py',shape:String.raw`\begin{aligned}Q&:(B,H,Q,D_h)\\S&:(B,H,Q,K)\end{aligned}`,formula:String.raw`O_h=\mathrm{softmax}\!\left(\frac{Q_hK_h^\top}{\sqrt{D_h}}+M\right)V_h`},
 {id:'ffn',number:'A05',files:['ffn.py'],deps:['primitives'],chapter:'ffn',section:'ffn-equation',source:'src/mytransformer/ffn.py',shape:String.raw`(B,T,D)\to(B,T,D_{\rm ff})\to(B,T,D)`,formula:String.raw`\begin{aligned}G&=\mathrm{SiLU}(XW_1^\top)\\U&=XW_3^\top\\F(X)&=(G\odot U)W_2^\top\end{aligned}`},
 {id:'block',number:'A06',files:['block.py'],deps:['tensors','primitives','rope','attention','ffn'],chapter:'modelarch',section:'modelarch-block',source:'src/mytransformer/block.py',shape:String.raw`(B,T,D)\to(B,T,D)`,formula:String.raw`\begin{aligned}R&=X+\mathrm{Attention}(\mathrm{RMSNorm}(X))\\Y&=R+\mathrm{SwiGLU}(\mathrm{RMSNorm}(R))\end{aligned}`},
 {id:'lm',number:'A07',files:['model.py'],deps:['tensors','bpe','primitives','rope','attention','ffn','block'],chapter:'modelarch',section:'modelarch-output',source:'src/mytransformer/model.py',shape:String.raw`\mathrm{ids}:(B,T)\to\mathrm{logits}:(B,T,V)`,formula:String.raw`\begin{aligned}h&=\mathrm{Embedding}(\mathrm{ids})\\h&=\mathrm{Block}_{L-1}(\cdots\mathrm{Block}_0(h))\\\mathrm{logits}&=\mathrm{Linear}_{\rm head}(\mathrm{RMSNorm}(h))\end{aligned}`},
];
export const LESSON_IDS=LESSONS.map(x=>x.id);
export const validLesson=value=>LESSON_IDS.includes(value);
export const lessonForFile=file=>LESSONS.find(lesson=>lesson.files.includes(file));
export function invalidateResults(results,file){
 const owner=lessonForFile(file)?.id;
 if(!owner)return file==='demo.py'||file==='corpus.txt'?results:{};
 return Object.fromEntries(Object.entries(results).filter(([id])=>id!==owner&&!LESSONS.find(l=>l.id===id)?.deps.includes(owner)));
}
export function workspaceFingerprint(files){
 let hash=2166136261;
 for(const key of Object.keys(files).sort())for(const char of key+'\0'+files[key]){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
 return (hash>>>0).toString(16);
}
export const EXAMPLES={
 tensors:{input:'x = np.arange(8).reshape(1, 2, 4)\nsplit_heads(x, 2)',expected:'shape: (1, 2, 2, 2)\n[[[[0, 1], [4, 5]],\n  [[2, 3], [6, 7]]]]'},
 bpe:{input:'merges = [(b"b", b"c"), (b"a", b"b")]\n# vocab[258] = b"bc"\ntokenizer.encode("abc")',expected:'[97, 258]  # a + bc, following rank 0'},
 primitives:{input:'layer.weight = np.array([[3., 4.], [5., 6.]])\nlayer(np.array([[1., 2.]]))',expected:'[[11., 17.]]'},
 rope:{input:'make_causal_mask(query_length=2, key_length=4)',expected:'[[True, True, True, False],\n [True, True, True, True]]'},
 attention:{input:'q = k = np.zeros((1, 1, 2, 2))\nv = np.array([[[[2., 4.], [6., 8.]]]])\nscaled_dot_product_attention(q, k, v)',expected:'[[[[4., 6.], [4., 6.]]]]'},
 ffn:{input:'silu(np.array([-1., 0., 1.]))',expected:'[-0.268941, 0., 0.731059]'},
 block:{input:'block.attn.o_proj.weight[...] = 0\nblock.ffn.w2.weight[...] = 0\nblock(x)',expected:'x  # zero branch updates preserve the backbone'},
 lm:{input:'ids.shape  # (2, 3)\n# config: vocab_size=16\nmodel(ids).shape',expected:'(2, 3, 16)  # [batch, tokens, vocabulary]'},
};
