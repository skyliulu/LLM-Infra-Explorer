import React,{useState} from 'react';
import {ExternalLink} from 'lucide-react';
import {MathFormula} from '../linear-attention/MathFormula';
import {RELEASE,TENSORS,filename} from './model';
export default function SafeTensors({t}){
 const[part,setPart]=useState('header'),q=TENSORS.q,h=RELEASE.firstShard;
 const header='"'+q.name+'": {\n  "dtype": "BF16",\n  "shape": [4096, 2560],\n  "data_offsets": [889559680, 910531200]\n}';
 return <div className="lg-safe"><code>{filename(1)} · {h.fileBytes.toLocaleString('en-US')} bytes</code>
 <div className="lg-safe-parts">{['length','header','data'].map((id,i)=><button key={id} onClick={()=>setPart(id)} aria-pressed={part===id}><small>{t('safeParts')[i]}</small><strong>{[8,h.headerLength,h.fileBytes-h.headerLength-8][i].toLocaleString('en-US')} bytes</strong></button>)}</div>
 <div className="lg-safe-detail">{part==='header'?<pre>{header}</pre>:part==='length'?<><code>uint64 · little-endian · {h.headerLength}</code><p>{t('safeLength')}</p></>:<><code>Q · [889559680, 910531200) · 20 MiB · BF16</code><p>{t('safeData')}</p></>}</div>
 <p>{t('safeOffset')}</p><MathFormula className="ml-math-scroll">{'\\mathrm{Q\\ file\\ start}=8+'+h.headerLength+'+'+q.data_offsets[0]+'='+(8+h.headerLength+q.data_offsets[0])}</MathFormula>
 <p className="ml-note">{t('safeNotCode')}</p><a className="ml-source" href="https://github.com/huggingface/safetensors#format" target="_blank" rel="noreferrer">{t('formatSpec')}<ExternalLink size={12}/></a></div>;
}
