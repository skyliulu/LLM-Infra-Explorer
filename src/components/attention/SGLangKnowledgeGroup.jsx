import React from 'react';
import {useLanguage} from '../../lib/LanguageContext';
import SGLangIDE from './SGLangIDE';

const groups = {
  types:{stage:'ropeTypeLinear',anchor:'rope-types',zh:['RoPE 的缩放类型','type 是生成旋转频率和角度表的方案名。它不是词表；配置规则、搜索参数和训练模型是不同环节。'],en:['RoPE scaling types','A type names a rule for generating rotary frequencies and angle caches. It is not a vocabulary; configuration, parameter search and model training are separate steps.']},
  projection:{stage:'project',anchor:'attention-projection-code',zh:['QKV 投影与分头','同一段投影代码，对照下面的输入矩阵、三套参数和分头结果。'],en:['QKV projection and heads','Compare the projection entry with the input, three parameter matrices and head organization below.']},
  attention:{stage:'value',anchor:'attention-sdpa-code',zh:['SDPA：从匹配分数到输出','这一次调用包含点积、缩放、掩码、softmax 和 V 汇总；下面按计算顺序展开。'],en:['SDPA: from matching scores to output','This single call covers dot products, scaling, masking, softmax and weighted V. The diagrams below follow that calculation order.']},
  output:{stage:'output',anchor:'attention-output-code',zh:['多头合并与输出投影','先看输出入口，再用两组头输出、拼接矩阵和输出投影展开计算。'],en:['Head combination and output projection','Start with the output entry, then expand both head outputs, concatenation and the output projection.']},
  rotation:{stage:'rope',anchor:'rope-rotation-code',zh:['旋转算术与向量图解','把分量乘加与向量分解、基向量和旋转矩阵放在一起对照。'],en:['Rotation arithmetic and vector geometry','Start with component arithmetic, then follow the decomposition, basis vectors and rotation matrix below.']},
  apply:{stage:'ropeCalc',anchor:'rope-apply-code',zh:['位置查表与 Q/K 旋转','代码负责取出旋转角度并应用到 Q、K；下面用投影向量逐项代入。'],en:['Position lookup and Q/K rotation','The code looks up rotations and applies them to Q and K; the projected vectors below make each substitution explicit.']},
  frequency:{stage:'ropeFrequency',anchor:'rope-frequency-code',zh:['位置、相对旋转与多频率','把频率与角度表的实现，对照共同平移、注意力分数和多组频率的实验。'],en:['Position, relative rotation and frequencies','Compare the frequency and angle-cache implementation with common shifts, attention scores and multiple frequencies.']},
};
const i18n={zh:{label:'源码与图解',more:'完整源码见固定版本链接；省略号表示省略的源码。网页开关仅做数值对照，不改写或执行 SGLang。'},en:{label:'Source and diagrams',more:'The pinned link retains the full source; ellipses mark omissions. Page switches compare numerical states without rewriting or executing SGLang.'}};
export default function SGLangKnowledgeGroup({kind,children,sourceStage}) {
  const [lang]=useLanguage(),t=key=>i18n[lang][key],group=groups[kind],copy=group[lang];
  return <section className="attn-section sg-knowledge-group sg-stage-top" data-testid={`knowledge-group-${kind}`}>
    <header><span>{t('label')}</span><h2 data-section-anchor={group.anchor}>{copy[0]}</h2><p>{copy[1]}</p></header>
    <div className="sg-knowledge-layout"><div className="sg-stage-source"><SGLangIDE stage={sourceStage||group.stage}/><p>{t('more')}</p></div><div className="sg-stage-knowledge">{children}</div></div>
  </section>;
}
