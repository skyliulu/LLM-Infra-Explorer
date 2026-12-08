import React from 'react';
import catalog from './official-tensors.json';
import {hf,layerType} from './model';
const types=filter=>[...new Set(catalog.tensors.filter(x=>filter(x.name)).map(x=>x.dtype))].sort().join(' / ');
const attention=type=>types(name=>{const m=name.match(/layers\.(\d+)\.self_attn\./);return m&&layerType(Number(m[1]))===type;});
const storage=[
 'MXFP4 · U8', 'UE8M0 · U8',attention('KDA'),attention('MLA'),types(n=>n.includes('.shared_experts.')),types(n=>n.includes('.layers.0.mlp.')),types(n=>n.includes('.embed_tokens.')||n.includes('.lm_head.')),types(n=>n.startsWith('vision_tower.')||n.startsWith('mm_projector.')),types(n=>/\.block_sparse_moe\.(gate\.|e_score_correction_bias)/.test(n))
];
export default function PrecisionMap({t}){return <div className="ml-precision-map"><h3>{t('officialPrecisionTitle')}</h3><p>{t('officialPrecisionLead')}</p><div className="ml-precision-table"><table><thead><tr>{['moduleColumn','storageColumn','precisionWhy'].map(key=><th key={key}>{t(key)}</th>)}</tr></thead><tbody>{t('precisionModules').map((name,i)=><tr key={name}><td>{name}</td><td>{storage[i]}</td><td>{t('precisionNotes')[i]}</td></tr>)}</tbody></table></div><div className="ml-runtime-note"><strong>{t('runtimePrecisionTitle')}</strong><p>{t('runtimePrecisionNote')}</p><a className="ml-source" href={hf('config.json')} target="_blank" rel="noreferrer">{t('officialSource')}</a></div></div>;}
