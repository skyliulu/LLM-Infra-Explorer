import React,{useState} from 'react';
import {ExternalLink} from 'lucide-react';
import {MathFormula} from '../linear-attention/MathFormula';
const header=`"language_model.model.layers.0.self_attn.q_proj.weight": {\n  "dtype": "BF16",\n  "shape": [12288, 7168],\n  "data_offsets": [1988891648, 2165052416]\n}`;
export default function SafeTensors({t}){
 const[part,setPart]=useState('header');
 return <div className="ml-format"><code>model-00001-of-000096.safetensors · 2,341,216,112 bytes</code><div className="ml-safe-structure">{['length','header','data'].map((id,i)=><button key={id} onClick={()=>setPart(id)} aria-pressed={part===id}><small>{t('byteRanges')[i]}</small><strong>{t('safeParts')[i]}</strong><span>{['8 bytes','2,920 bytes','2,341,213,184 bytes'][i]}</span></button>)}</div><div className="ml-safe-inspector">{part==='header'?<pre>{header}</pre>:part==='length'?<div><code>N = 2920 · uint64 · little-endian</code><p>{t('safeLength')}</p></div>:<div><div className="ml-tensor-bytes">{Array.from({length:24},(_,i)=><i key={i} className={i>8&&i<17?'q-bytes':''}/>)}</div><p>{t('safeData')}</p></div>}<div><strong>{t('safeInterpretation')}</strong><p>{t('safeOffset')}</p><MathFormula className="ml-math-scroll">{String.raw`\mathrm{file\_offset}=8+2920+1988891648=1988894576`}</MathFormula><p>{t('safeNotCode')}</p><a className="ml-source" href="https://github.com/safetensors/safetensors#format" target="_blank" rel="noreferrer">{t('formatSpec')}<ExternalLink size={12}/></a></div></div></div>;
}
