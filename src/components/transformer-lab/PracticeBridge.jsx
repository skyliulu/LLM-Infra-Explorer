import React from 'react';
import {useLanguage} from '../../lib/LanguageContext';
import {MathFormula} from '../linear-attention/MathFormula';
import {createShareHash} from '../../lib/experiment-sharing';
const i18n={zh:{title:'从图解到可运行的代码',open:'进入这一节编程练习',
 modelarch:'图中的一行对应一个 token。代码再增加 batch 轴 B，同时处理多条序列。RMSNorm 沿最后的特征轴归约；两次残差都逐元素相加，保留相同的 B、T、D。Block 练习会真实导入你写的归一化、Attention 和 FFN。',
 attention:'手算图省略了 batch 轴。代码先投影，再把特征轴拆为 head 和 head_dim；只转置 K 的最后两条轴。课程的 Linear.weight 存为 [out,in]，所以投影用 X @ weight.T；bool mask 的 True 表示允许读取，转换为 score 上的 0 / -∞ 后再 softmax。',
 rope:'代码给每个 token 一个位置编号，cos/sin 在 head 轴上广播；不是每个 head 单独训练角度。网页课程按相邻分量 (0,1)、(2,3) 配对，且只旋转 Q/K。后续位置要显式传入，不能把每次新输入都当作位置0。',
 ffn:'图中的逻辑投影矩阵与代码的存储布局互为转置。w1/w3.weight 的形状是 [Dff,D]，w2.weight 是 [D,Dff]。w1 对应 gate，w3 对应 up，w2 对应 down。它们是可学习参数；每次 forward 得到的 gate/up 则是输入相关的激活。门控处逐元素相乘，不混合不同 token。'},
 en:{title:'From the diagram to executable code',open:'Open this coding lesson',
 modelarch:'Each row in the diagram represents a token. Code adds a batch axis B for multiple sequences. RMSNorm reduces the final feature axis; both residual additions preserve B, T and D elementwise. The Block exercise really imports your normalization, Attention and FFN implementations.',
 attention:'The hand-calculated diagram omits batch. Code projects first, then splits features into heads and head_dim; transpose only K’s final two axes. Course Linear.weight is stored [out,in], so projection uses X @ weight.T. Its bool mask uses True=allowed, mapped to score values 0 / negative infinity before softmax.',
 rope:'Code assigns a position to each token and broadcasts cos/sin across heads; heads do not train separate angles. The browser course pairs adjacent features (0,1), (2,3), and rotates Q/K only. Supply later logical positions explicitly instead of treating every new input as position zero.',
 ffn:'Diagram projection matrices are transposes of the stored weights. w1/w3.weight are [Dff,D] and w2.weight is [D,Dff]. w1 is gate, w3 is up, and w2 is down. They are learned parameters; gate/up values computed during forward are input-dependent activations. Gating is elementwise and does not mix tokens.'}};
const formulas={
 modelarch:String.raw`\begin{aligned}X&:(B,T,D)\\R&=X+A(X)\\Y&=R+F(R)\end{aligned}`,
 attention:String.raw`\begin{aligned}Q,K,V&:(B,H,T,D_h)\\S,P&:(B,H,T,T)\\O&:(B,T,D)\end{aligned}`,
 rope:String.raw`\begin{aligned}\alpha_{b,t,i}&=p_{b,t}\theta_i\\\cos,\sin&:(B,1,T,D_h/2)\end{aligned}`,
 ffn:String.raw`\begin{aligned}W_1,W_3&:(D_{\rm ff},D)\\W_2&:(D,D_{\rm ff})\end{aligned}`,
};
const lessons={modelarch:'block',attention:'attention',rope:'rope',ffn:'ffn'};
export default function PracticeBridge({chapter}){const[lang]=useLanguage(),t=key=>i18n[lang][key];return <section className={chapter==='rope'?'rope-section':'attn-section'}><h2 data-section-anchor={chapter+'-practice'}>{t('title')}</h2><p>{t(chapter)}</p><MathFormula block>{formulas[chapter]}</MathFormula><a className="attn-link" href={createShareHash('transformerlab',{'TransformerLab.lesson':lessons[chapter]},'lab-workspace')}>{t('open')} ↗</a></section>;}
