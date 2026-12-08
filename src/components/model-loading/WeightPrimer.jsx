import React from 'react';
import {RECORDS} from './lifecycle';
import {MathFormula} from '../linear-attention/MathFormula';
export function WeightPrimer({t}){return <div className="ml-weight-primer"><h3>{t('weightPrimerTitle')}</h3><p>{t('weightPrimerLead')}</p><div>{RECORDS.map(r=><article key={r.id} style={{'--record-color':r.color}}><strong>{t('weightNames')[r.id]}</strong><code>{r.id==='expert'?'…layers.1.block_sparse_moe.experts.56.w1':r.id==='q'?'layers.0.self_attn.q_proj':r.id==='gate'?'layers.0.mlp.gate_proj':'model.embed_tokens'}</code><p>{t('weightRoles')[r.id]}</p></article>)}</div></div>;}
export function ParameterRegion({record,committed,owned=true,t}){
 if(record.id==='expert'&&!owned)return <div className="ml-parameter-region"><h4>{t('slotTitle')}</h4><p>{t('expertSkip')}</p></div>;
 const parts=record.id==='q'?['Q','K','V','G']:record.id==='gate'?['gate','up']:record.id==='expert'?['w1','w3']:['vocab partition'];
 const rows=record.id==='q'?768:record.id==='gate'?2112:null;
 return <div className="ml-parameter-region"><h4>{t('slotTitle')}</h4><p>{t('slotLead')}</p><div className="ml-region-bar">{parts.map((part,i)=><div key={part} className={i===0?'current-region':''} style={i===0?{'--region-color':record.color,background:committed?record.color:undefined,color:committed?'white':undefined}:undefined}><strong>{part}</strong>{rows&&<MathFormula>{String.raw`[${i*rows},\;${(i+1)*rows})`}</MathFormula>}</div>)}</div>{record.id==='expert'&&<div className="ml-region-bar ml-region-scale"><div className="current-region" style={{'--region-color':record.color,background:committed?record.color:undefined,color:committed?'white':undefined}}>w13_weight_scale · w1</div><div>w13_weight_scale · w3</div></div>}<p>{t(record.id==='q'?'slotStatus':record.id==='gate'?'slotGateNote':record.id==='expert'?'slotExpertNote':'slotEmbedNote')}</p></div>;
}
