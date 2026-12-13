import React from 'react';
import {MathFormula} from '../linear-attention/MathFormula';
import {POOL_IDS,shapeLatex} from './pool-model';
import {anatomyState,anatomyCopy,nativePool} from './pool-anatomy';
import {reasoningCopy,reasoningMetrics} from './pool-reasoning';
import SlotAddressing from './SlotAddressing';
import StateShapeReading from './StateShapeReading';
export function PoolDefinition({m,id,lang,compact=false}){
 const c=anatomyCopy[lang],a=anatomyState(m,id),copy=c.pools[id],r=reasoningCopy[lang],deep=r[id],metrics=reasoningMetrics(m,id);
 return <article className={'lp-definition '+(compact?'compact':'')} data-definition={id}>
 <header><code>{a.name}</code><code>{a.field}</code><span>{a.descriptor.dtype}</span></header>
 <div className="lp-definition-shape"><span>{c.initialShape}<MathFormula>{shapeLatex(a.descriptor.shape)}</MathFormula></span>{['kvAllocator','stateAllocator'].includes(id)&&<span>{c.liveShape}<MathFormula>{shapeLatex(a.liveShape)}</MathFormula></span>}</div>
 <div className="lp-axis-table" aria-label={c.axes}>{a.axes.map((axis,i)=><div key={axis.key}><MathFormula>{axis.symbol+'='+axis.extent}</MathFormula><p>{c.axis[axis.key]}</p></div>)}</div>
 <dl>{['why','contents','reader'].map(key=><React.Fragment key={key}><dt>{c[key]}</dt><dd>{key==='why'?deep.why:copy[key]}</dd></React.Fragment>)}{['alternative','tradeoff','condition'].map(key=><React.Fragment key={key}><dt>{r[key]}</dt><dd>{deep[key]}</dd></React.Fragment>)}</dl>
 <div className="lp-pool-cost"><code>{a.descriptor.capacityBytes.toLocaleString('en-US')} bytes</code> · {c.capacityCost}{['temporal','conv','mla'].includes(id)&&<MathFormula>{id==='temporal'?'\\mathrm{per\\ layer,slot}='+metrics.perLayerStateBytes+'\\ \\mathrm{bytes}':id==='conv'?'\\mathrm{per\\ layer,slot}='+metrics.perLayerConvBytes+'\\ \\mathrm{bytes}':'\\mathrm{per\\ layer,loc}='+metrics.perMlaTokenBytes+'\\ \\mathrm{bytes}'}</MathFormula>}</div>
 <div className="lp-example"><small>{c.example}</small>{a.example===null?<p>{c.notAllocated}</p>:a.example?<code>{a.example}</code>:<p>{c.valuesNotComputed}</p>}</div>
 </article>;
}
export default function PoolAnatomy({m,id,lang,onSelect}){
 const c=anatomyCopy[lang];
 return <div className="lp-anatomy"><h3>{c.title}</h3><p>{c.lead}</p><nav className="lp-definition-tabs">{POOL_IDS.map(key=><button key={key} aria-pressed={key===id} onClick={()=>onSelect(key)}><code>{nativePool(key,m.config).name}</code><small>{nativePool(key,m.config).field}</small></button>)}</nav>
 <PoolDefinition m={m} id={id} lang={lang}/>
 {id==='request'&&<SlotAddressing lang={lang}/>}
 {['temporal','conv'].includes(id)&&<StateShapeReading m={m} id={id} lang={lang}/>}
 <p>{c.dynamicList}</p><details className="lp-all-definitions"><summary>{c.allDefinitions}</summary>{POOL_IDS.map(key=><PoolDefinition key={key} m={m} id={key} lang={lang} compact/>)}</details><p>{c.extraScope}</p></div>;
}
