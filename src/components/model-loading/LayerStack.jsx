import React from 'react';
import {ArrowDown} from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {layerType,source} from './model';

export default function LayerStack({layer,setLayer,t}){
 return <div className="ml-stack-workbench"><div className="ml-stack-toolbar"><p>{t('scrollStackLead')}</p><span>69 KDA · 24 MLA</span></div>
 <div className="ml-stack-layout"><div className="ml-stack-scroll" tabIndex={0} role="region" aria-label={t('allLayers')}><div className="ml-vertical-stack"><div className="ml-stack-terminal"><code>Embedding</code><MathFormula>{String.raw`H_0\in\mathbb{R}^{T\times7168}`}</MathFormula></div><ArrowDown size={20}/>
 {Array.from({length:93},(_,i)=><React.Fragment key={i}><button className={`ml-stack-block ${layerType(i).toLowerCase()}`} aria-pressed={layer===i} aria-label={`${t('layer')} ${i} · ${layerType(i)}`} onClick={()=>setLayer(i)}><span className="ml-stack-layer-id">{i}</span><div><strong>Block {i}</strong><span>{layerType(i)} · {i===0?'Dense':'MoE'}</span></div><MathFormula>{String.raw`H_{${i}}\to H_{${i+1}}`}</MathFormula></button><ArrowDown size={20}/></React.Fragment>)}
 <div className="ml-stack-terminal"><code>Norm · LM Head</code><MathFormula>{String.raw`H_{93}\to\mathrm{logits}`}</MathFormula></div></div></div>
 <aside className="ml-stack-inspector"><small>{t('layer')} {layer}</small><h3>{layerType(layer)}</h3><code>{layerType(layer)==='KDA'?'KimiK3DeltaAttention':'KimiK3MLAAttention'}</code><p>{t(layerType(layer)==='KDA'?'kdaNote':'mlaNote')}</p><div className="ml-stack-contract"><small>{t('layerInput')}</small><MathFormula>{String.raw`H_{${layer}}:T\times7168`}</MathFormula><ArrowDown size={20}/><code>{layerType(layer)} · {layer===0?'Dense':'MoE'}</code><ArrowDown size={20}/><small>{t('layerOutput')}</small><MathFormula>{String.raw`H_{${layer+1}}:T\times7168`}</MathFormula></div><p>{t('layerOrder')}</p><p>{t('attnResScope')}</p><a className="ml-source" href={source('models/kimi_k3.py',3212)} target="_blank" rel="noreferrer">KimiK3DecoderLayer</a></aside></div></div>;
}
