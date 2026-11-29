import React, {useState} from 'react';
import {useLanguage} from '../../lib/LanguageContext';
import {SGLANG_FUNCTIONS} from './sglang-functions';
import {getSGLangExcerpt} from './sglang-excerpts';
import './sglang-ide.css';

const i18n = {
  zh: {
    tabProjection:'投影入口',tabLinear:'线性乘法',tabHeads:'K/V 分头',tabAttention:'SDPA 调用',tabCache:'KV 缓存',tabOutput:'输出投影',tabPair:'旋转乘加',tabNative:'Native 实现',tabCUDA:'CUDA 入口',tabFreq:'频率',tabAngles:'角度查表',tabInit:'缓存初始化',tabPosition:'位置缩放',tabAmplitude:'幅度缩放',
    typesContext:'固定 SGLang v0.5.6 的缩放类。Dynamic 示例按目标缓存长度预计算；LongRoPE 示例是 Phi3 的参数表计算，不复现论文搜索或请求路由。配置对照不执行 SGLang，也不评测长文本质量。',
    ropeTypeDefault:'先按公式生成 cos/sin，再注册为 persistent=False 的缓存；不是从词表 embedding 或训练权重中读出的角度表。',
    ropeTypeLinear:'把每个位置除以同一个 scaling_factor，再生成 cos/sin。等价于所有分量组的频率都除以该倍数。',
    ropeTypeDynamic:'这里先把目标缓存长度设成原长度乘扩展倍数，再改 base；不是读取当前句子含义，也不按当前请求长度更新。',
    ropeTypeYarn:'不同分量组在原频率与拉伸频率间混合；缓存还乘 mscale。Q/K 各乘同一幅度，点积会多出幅度的平方。',
    ropeTypeLongrope:'每组频率分别除以配置数组中的倍率。缓存函数还接受 mscale；这里只对照两组参数，不模拟短表/长表的路由。',
    ropeTypeLlama3:'按原频率的波长分段：短波长不变，长波长除以倍数，中间平滑混合。这里的数值是统一示例，不是 Llama checkpoint 配置。',
    fixed:'固定源码；网页开关只做数值对照，不改写这段代码。', title:'SGLang 源码', complete:'关键片段', source:'打开固定版本源文件', scope:'实现范围',
    context:'v0.5.6 · TP=1 · Q/KV 头数相同 · 无偏置、未量化。源码对应 RoPE、因果掩码和标准缩放启用的 Llama 路径；页面开关只做数值对照，不改写源码，也不执行 SGLang。',
    overview:'LlamaAttention.forward 把投影、位置旋转、注意力和输出投影接在一起。高亮显示这条完整调用链。',
    projection:'split 拆出 Q/K/V；分头另用 view 完成。F.linear 存储的权重，是讲解中参数矩阵的转置。',
    score:'点积、缩放、掩码、softmax 和乘 V 都由这次 SDPA 调用完成。SGLang 在这里调用 PyTorch 算子，没有五个独立的计算函数。',
    scale:'head_dim**-0.5 就是除以每头维度的平方根。标准差推导解释这个系数的选择，不是推理时另外计算标准差。',
    mask:'is_causal 把因果可见性传给 SDPA；本例对应单请求、无已缓存前缀的 extend。decode 的历史已由索引限定，调用使用 causal=False。',
    normalize:'行 softmax 在 SDPA 算子内部进行，源码中的高亮仍是同一次算子调用；不保证物化本页用于讲解的 P 矩阵。',
    value:'SDPA 同时完成权重与 V 的汇总。cache 包装函数先写旋转后的 K 和原始 V，再按请求索引读取历史。',
    output:'backend 返回的扁平输出已按头排列，相当于 C；o_proj 再做输出投影。单卡不需要模拟跨卡归约。',
    rope:'native 通过两组逐元素乘加旋转分量；NeoX 配对前后两半，另一个分支配对相邻分量。二维时两种布局一致。',
    ropeCalc:'positions 查表得到 cos/sin，Q 与 K 各自 reshape、旋转并恢复形状；V 不进入这个函数。',
    ropePosition:'位置与频率做外积，产生角度表，再缓存 cos/sin。位置不是向量的内容分量。',
    ropeFrequency:'这里预设每组的频率。模型训练生成 Q/K 的参数，频率不是每次临时挑选的一种。',
    dispatch:'native 是数学参考；普通 CUDA 通常走融合旋转入口。',
    selected:'当前高亮', lines:'行', functionLabel:'查看函数', alias:'调用入口',
  },
  en: {
    tabProjection:'Projection',tabLinear:'F.linear',tabHeads:'K/V heads',tabAttention:'SDPA',tabCache:'KV cache',tabOutput:'Output',tabPair:'Pair rotation',tabNative:'Native',tabCUDA:'CUDA',tabFreq:'Frequencies',tabAngles:'Angle cache',tabInit:'Cache init',tabPosition:'Position scale',tabAmplitude:'Amplitude',
    typesContext:'Pinned SGLang v0.5.6 scaling classes. Dynamic precomputes for the target cache length; LongRoPE compares Phi3 parameter tables without reproducing paper search or request routing. No SGLang execution or long-context quality measurement.',
    ropeTypeDefault:'Compute cos/sin from formulas, then register a persistent=False buffer. This is not an angle table read from a vocabulary embedding or learned weights.',
    ropeTypeLinear:'Divide every position by the same scaling_factor before computing cos/sin. Equivalently, divide every pair frequency by that factor.',
    ropeTypeDynamic:'This class sets the target cache length to original length times the factor before changing base. It neither reads sentence meaning nor updates from the active request length.',
    ropeTypeYarn:'Mix original and stretched frequencies by component group, then multiply the cache by mscale. Scaling Q and K each by the amplitude multiplies their dot product by its square.',
    ropeTypeLongrope:'Divide each frequency by a configured per-pair factor. The cache also accepts mscale. This compares parameter sets, not short/long-cache routing.',
    ropeTypeLlama3:'Use wavelength bands: keep short wavelengths, stretch long wavelengths and blend the middle. Values here are a common fixture, not a Llama checkpoint configuration.',
    fixed:'Fixed source; page switches compare numerical states without rewriting this code.', title:'SGLang source', complete:'Key excerpt', source:'Open the pinned source file', scope:'Implementation scope',
    context:'v0.5.6 · TP=1 · equal Q/KV head counts · no bias or quantization. The fixed Llama path enables RoPE, causal masking and standard scaling. Page switches are numerical comparisons; they neither rewrite nor execute SGLang.',
    overview:'LlamaAttention.forward connects projection, positional rotation, attention and output projection. The complete call chain is highlighted.',
    projection:'split separates Q/K/V; a separate view organizes heads. F.linear stores the transpose of the parameter matrices used below.',
    score:'This single SDPA call performs dot products, scaling, masking, softmax and weighted V. SGLang delegates to the PyTorch operator here rather than defining five independent functions.',
    scale:'head_dim**-0.5 is the inverse square root of head dimension. The standard-deviation argument explains this choice; inference does not compute another standard deviation.',
    mask:'is_causal passes causal visibility to SDPA. This example maps to one extend request without a cached prefix. Decode history is already bounded by request indices and uses causal=False.',
    normalize:'Row softmax runs inside SDPA, so the highlighted source is the same operator call. It does not guarantee materializing the explanatory P matrix shown here.',
    value:'SDPA also combines V using the weights. The cache wrapper first writes rotated K and original V, then retrieves history using request indices.',
    output:'The backend’s flat output is already head-ordered, corresponding to C; o_proj applies the output projection. This single-rank example does not simulate a collective reduction.',
    rope:'The native helper rotates components with two elementwise multiply-add expressions. NeoX pairs matching halves; the other branch pairs adjacent components. Both layouts coincide in two dimensions.',
    ropeCalc:'positions indexes the cos/sin cache. Q and K are reshaped, rotated and restored independently; V is not an argument to this function.',
    ropePosition:'An outer product of positions and frequencies builds angles before caching cos/sin. Position is distinct from the vector’s content components.',
    ropeFrequency:'Frequencies are preset per pair. Training learns the parameters producing Q/K; it does not select one frequency on each call.',
    dispatch:'Native is the arithmetic reference; ordinary CUDA uses a fused rotation entry.',
    selected:'Highlighted', lines:'lines', functionLabel:'Inspect function', alias:'Call entry',
  },
};

const stages = {
  ropeTypeDefault:{functions:['rope-init','rope-freq','rope-cache'],ranges:{'rope-init':[111,129],'rope-freq':[149,156],'rope-cache':[164,170]}},
  ropeTypeLinear:{functions:['type-linear'],ranges:{'type-linear':[442,449]}},
  ropeTypeDynamic:{functions:['type-dynamic'],ranges:{'type-dynamic':[496,507]}},
  ropeTypeYarn:{functions:['type-yarn','type-yarn-cache'],ranges:{'type-yarn':[593,612],'type-yarn-cache':[619,623]}},
  ropeTypeLongrope:{functions:['type-longrope','type-longrope-cache'],ranges:{'type-longrope':[695,707],'type-longrope-cache':[715,721]}},
  ropeTypeLlama3:{functions:['type-llama3'],ranges:{'type-llama3':[993,1002]}},
  overview:{functions:['llama-forward'], ranges:{'llama-forward':[194,198]}},
  input:{functions:['llama-forward'],ranges:{'llama-forward':[194,195]}},
  project:{functions:['llama-forward','linear-apply','radix-forward'],ranges:{'llama-forward':[194,196],'linear-apply':[143,143],'linear-forward':[429,429],'qkv-init':[824,834],'radix-forward':[108,109],'cache-extend':[206,207]}},
  score:{functions:['sdpa-extend','llama-forward'],ranges:{'sdpa-extend':[97,104],'llama-forward':[197,197]}},
  scale:{functions:['llama-init','sdpa-extend'],ranges:{'llama-init':[149,149],'sdpa-extend':[102,102]}},
  mask:{functions:['sdpa-extend','cache-extend'],ranges:{'sdpa-extend':[103,103],'cache-extend':[209,211]}},
  normalize:{functions:['sdpa-extend'],ranges:{'sdpa-extend':[97,104]}},
  value:{functions:['sdpa-extend','cache-extend','radix-forward'],ranges:{'sdpa-extend':[97,104],'cache-extend':[201,207],'radix-forward':[108,109]}},
  output:{functions:['llama-forward','output-forward','cache-extend'],ranges:{'llama-forward':[197,198],'output-forward':[1382,1391],'cache-extend':[206,207]}},
  rope:{functions:['rope-pair'],ranges:{'rope-pair':[78,88],'rope-native':[235,252],'rope-cuda':[326,341]}},
  ropeCalc:{functions:['rope-native','rope-cuda'],ranges:{'rope-native':[235,252],'rope-pair':[83,84],'llama-forward':[196,196],'rope-cuda':[326,341]}},
  ropePosition:{functions:['rope-cache','rope-native'],ranges:{'rope-cache':[164,170],'rope-native':[235,236]}},
  ropeFrequency:{functions:['rope-freq','rope-cache'],ranges:{'rope-freq':[149,156],'rope-cache':[164,170]}},
};
export const SGLANG_IDE_STAGES = stages;
function Syntax({line}) {
  const pieces=line.split(/(#.*$|"[^"\n]*"|'[^'\n]*'|\b(?:def|class|if|else|elif|for|in|return|assert|from|import|None|True|False|and|or|not|with|as)\b)/g);
  return pieces.map((part,i)=><span key={i} className={part.startsWith('#')?'sg-code-comment':/^['"]/.test(part)?'sg-code-string':/^(def|class|if|else|elif|for|in|return|assert|from|import|None|True|False|and|or|not|with|as)$/.test(part)?'sg-code-keyword':undefined}>{part}</span>);
}
export default function SGLangIDE({stage='overview'}) {
  const [lang]=useLanguage(),t=key=>i18n[lang][key];
  const definition=stages[stage]||stages.overview;
  const [selected,setSelected]=useState(definition.functions[0]);
  const id=definition.functions.includes(selected)?selected:definition.functions[0], source=SGLANG_FUNCTIONS[id];
  const range=definition.ranges[id], excerpt=getSGLangExcerpt(id,range);
  const note=['input','project'].includes(stage)?'projection':stage;
  return <aside className="sg-ide" data-testid={`source-ide-${stage}`} data-function={id} aria-label={t('title')}>
    <div className="sg-ide-title"><span><i/><i/><i/></span><strong>{t('title')}</strong><span>{t('complete')}</span></div>
    <div className="sg-ide-tabs" role="group" aria-label={t('functionLabel')}>{definition.functions.map(key=><button type="button" key={key} aria-pressed={id===key} onClick={()=>setSelected(key)} title={SGLANG_FUNCTIONS[key].symbol} aria-label={SGLANG_FUNCTIONS[key].symbol}>{t({'llama-forward':stage==='output'?'alias':'tabProjection','linear-apply':'tabLinear','radix-forward':'tabHeads','sdpa-extend':'tabAttention','cache-extend':'tabCache','output-forward':'tabOutput','rope-pair':'tabPair','rope-native':'tabNative','rope-cuda':'tabCUDA','rope-freq':'tabFreq','rope-cache':'tabAngles','rope-init':'tabInit','type-linear':'tabPosition','type-dynamic':'tabFreq','type-yarn':'tabFreq','type-yarn-cache':'tabAmplitude','type-longrope':'tabFreq','type-longrope-cache':'tabAmplitude','type-llama3':'tabFreq'}[key])}</button>)}</div>
    <div className="sg-ide-file"><a href={source.url} target="_blank" rel="noreferrer" title={t('source')}>{source.file.replace('python/sglang/srt/','')}</a><span>{excerpt.find(line=>line.number!==null).number}–{excerpt.at(-1).number}</span></div>
    <div className="sg-ide-code"><pre><code>{excerpt.map(({number:n,text:line},index)=>{const active=n!==null&&n>=range[0]&&n<=range[1];return <span className="sg-code-line" data-active={active} data-line={n??undefined} key={n??`gap-${index}`}><span className="sg-line-number" aria-hidden="true">{n??'⋯'}</span><span className="sg-line-content"><Syntax line={line}/>{!line&&' '}</span></span>;})}</code></pre></div>
    <div className="sg-ide-explanation"><p>{t(note)}</p>{stage.startsWith('rope')&&!stage.startsWith('ropeType')&&<p>{t('dispatch')}</p>}<details><summary>{t('scope')}</summary><p>{t(stage.startsWith('ropeType')?'typesContext':'context')}</p></details></div>
    <footer><span>{t('selected')} {range[0]}–{range[1]} · {t('lines')}</span><a href={source.url} target="_blank" rel="noreferrer">{t('source')} ↗</a></footer>
  </aside>;
}
