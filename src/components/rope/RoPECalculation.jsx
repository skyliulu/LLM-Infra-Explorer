import React,{useMemo,useState} from 'react';
import {useLanguage} from '../../lib/LanguageContext';
import {MathFormula} from '../linear-attention/MathFormula';
import {Formula,RoPEPairArithmetic} from '../attention/AttentionPrimitives';

import {deriveRoPECalculation} from './calculation-model';
import {FORMULAS} from '../attention/model';
import {format} from './model';
export const i18n = {
  "zh": {
    "projectionNote": "沿用 Attention 章节的两头投影样例。选择一个 token 的 Q/K 行；下方竖写向量就是该行在所选头内的两个分量。",
    "projectionLink": "查看这些向量怎样由 H 投影得到",
    "ropeCalculation": "RoPE：把位置变成 Q/K 的旋转",
    "ropeAcronym": "RoPE 是 Rotary Position Embedding，中文叫旋转位置编码；名称中的 E 是 Embedding（编码）。",
    "ropePurpose": "仅比较内容向量时，同样的 Q、K 放在不同位置也会得到同样的点积。RoPE 按 token 位置旋转 Q、K，让后续打分同时受内容和相对位置影响；V 不旋转。",
    "ropeSymbols": "R 是二维旋转矩阵，θ 是这组分量每前进一个位置增加的角度。位置乘 θ 得到实际角度 α。本例每头只有一对分量，θ 为每个位置 1 弧度；多频率在后面展开。",
    "inputChoice": "输入表示",
    "queryRow": "Q 来自哪一行",
    "keyRow": "K 来自哪一行",
    "head": "注意力头",
    "shift": "所有 token 的位置一起后移",
    "ropeBeforeScore": "旋转前的点积",
    "ropeAfterScore": "旋转后的点积",
    "ropeRounding": "向量在这里竖写，便于左乘旋转矩阵。角度用弧度，显示值经过舍入；计算始终使用完整精度。",
    "base": "样例一",
    "contrast": "样例二",
    "ropeAngle": "位置 → 角度",
    "ropeComponents": "把三角值和原分量代入",
    "token0": "我",
    "token1": "喜欢",
    "token2": "北京",
    "token3": "秋天"
  },
  "en": {
    "projectionNote": "Use the two-head projected fixtures from Attention. Select a token’s Q/K row; each column vector below contains that row’s two components in the selected head.",
    "projectionLink": "See how H is projected into these vectors",
    "ropeCalculation": "RoPE: turn position into Q/K rotation",
    "ropeAcronym": "RoPE stands for Rotary Position Embedding; E means Embedding.",
    "ropePurpose": "A content-only dot product gives the same score for the same Q/K placed at different positions. RoPE rotates Q and K according to token position so their scores depend on both content and relative position. V is not rotated.",
    "ropeSymbols": "R is a 2D rotation matrix. Theta is the angle added per position for this component pair; position times theta gives the actual angle alpha. This head has one pair with one radian per position. Multiple frequencies are expanded later.",
    "inputChoice": "Input representation",
    "queryRow": "Q input row",
    "keyRow": "K input row",
    "head": "Attention head",
    "shift": "Shift all token positions together",
    "ropeBeforeScore": "Dot product before rotation",
    "ropeAfterScore": "Dot product after rotation",
    "ropeRounding": "The same components are written as columns here to left-multiply by R. Angles are radians; displayed values are rounded and computation uses full precision.",
    "base": "Fixture one",
    "contrast": "Fixture two",
    "ropeAngle": "Position to angle",
    "ropeComponents": "Substitute trigonometric values and components",
    "token0": "I",
    "token1": "like",
    "token2": "Beijing",
    "token3": "autumn"
  }
};
export default function RoPECalculation({config,setConfig}) {
 const [lang]=useLanguage(),t=key=>i18n[lang][key];
 const [headId,setHeadId]=useState(0),[keyId,setKeyId]=useState(0);
 const {model,inspection:ropeCalculation}=useMemo(()=>deriveRoPECalculation(config,headId,keyId),[config,headId,keyId]);
 const change=(key,value)=>setConfig(current=>({...current,[key]:value}));
 return (      <section className="attn-section" data-testid="rope-calculation"><div className="algorithm-explanation"><div className="attn-heading"><span>02</span><div><h2 data-section-anchor="rope-calculation">{t('ropeCalculation')}</h2><p>{t('ropeAcronym')}</p></div></div>
        <p>{t('ropePurpose')}</p><p className="attn-caption">{t('ropeSymbols')}</p><Formula>{FORMULAS.rotationMatrix}</Formula>
        <p className="attn-caption">{t('projectionNote')} <a className="attn-link" href="#attention?section=attention-workbench">{t('projectionLink')}</a></p><div className="attn-config attn-rope-controls"><label>{t('inputChoice')}<select value={config.input} onChange={event=>change('input',event.target.value)} data-testid="rope-projection-input">{['base','contrast'].map(key=><option key={key} value={key}>{t(key)}</option>)}</select></label><label>{t('queryRow')}<select data-testid="attention-rope-query" value={config.query} onChange={event=>change('query',Number(event.target.value))}>{model.hidden.map((_,i)=><option key={i} value={i}>{i} · {t(`token${i}`)}</option>)}</select></label><label>{t('keyRow')}<select data-testid="attention-rope-key" value={keyId} onChange={event=>setKeyId(Number(event.target.value))}>{model.hidden.map((_,i)=><option key={i} value={i}>{i} · {t(`token${i}`)}</option>)}</select></label><label>{t('head')}<select data-testid="attention-rope-head" value={headId} onChange={event=>setHeadId(Number(event.target.value))}>{model.heads.map(item=><option key={item.id} value={item.id}>{item.id}</option>)}</select></label><label>{t('shift')}<input type="number" min="0" max="32" value={config.shift} onChange={event=>change('shift',Math.max(0,Math.min(32,Math.round(Number(event.target.value)))))} data-testid="attention-rope-shift"/></label></div>
        <div className="attn-rope-arithmetic"><RoPEPairArithmetic kind="q" pair={ropeCalculation.q} headId={headId} t={t}/><RoPEPairArithmetic kind="k" pair={ropeCalculation.k} headId={headId} t={t}/></div>
        <div className="attn-rope-scores"><div><span>{t('ropeBeforeScore')}</span><MathFormula>{String.raw`q^\top k=${format(ropeCalculation.rawBefore,4)}`}</MathFormula></div><div><span>{t('ropeAfterScore')}</span><MathFormula>{String.raw`q'^\top k'\approx${format(ropeCalculation.rawAfter,4)}`}</MathFormula></div></div>
        <p className="attn-caption">{t('ropeRounding')}</p>
      </div></section>);
}
