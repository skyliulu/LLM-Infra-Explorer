import React,{useState} from 'react';
import {MathFormula} from '../linear-attention/MathFormula';
import {source,decode4BitCode} from './model';
import PrecisionMap from './PrecisionMap';
const bits=x=>x.toString(2).padStart(4,'0');
export default function QuantizedLoad({t}){
 const[code,setCode]=useState(5);
 const {value,scale,restored}=decode4BitCode('mxfp4',code);
 return <div className="ml-quant-load"><h3 data-section-anchor="modelloading-quant">{t('quantLoadTitle')}</h3><p>{t('quantLoadLead')}</p><div className="ml-quant-comparison"><div className="ml-quant-number"><strong>MXFP4 · E2M1</strong><label>{t('fourBits')}<input type="range" min="0" max="15" value={code} onChange={e=>setCode(Number(e.target.value))}/><code>{bits(code)}</code></label><div className="ml-bit-cells">{bits(code).split('').map((bit,i)=><div key={i} data-role={i===0?'sign':i<3?'exponent':'mantissa'}><strong>{bit}</strong><small>{t(i===0?'signBit':i<3?'exponentBit':'mantissaBit')}</small></div>)}</div><MathFormula className="ml-math-scroll">{String.raw`v_{E2M1}=${Object.is(value,-0)?'-0':value},\quad s=${scale},\quad \hat w=s\cdot v=${restored}`}</MathFormula><p>{t('mxEncoding')}</p></div><div className="ml-scale-group"><strong>{t('mxBlock')}</strong><div className="ml-32-values">{Array.from({length:32},(_,i)=><span key={i}>{bits(i%16)}</span>)}</div><div className="ml-scale-byte"><code>01111110</code><span>UE8M0 · scale = 0.5</span></div><MathFormula>{String.raw`32\times4+8=136\ \mathrm{bits}\quad(4.25\ \mathrm{bits/weight})`}</MathFormula><p>{t('scaleAccounting')}</p></div></div><PrecisionMap t={t}/><p>{t('quantKernelNote')}</p><div className="ml-budget-sources"><a href={source('models/kimi_k3.py',645)} target="_blank" rel="noreferrer">K3: Mxfp4Config</a><a href={source('layers/quantization/mxfp4.py',608)} target="_blank" rel="noreferrer">process_weights_after_loading</a><a href="#quantization">{t('moreQuantization')}</a></div></div>;
}
