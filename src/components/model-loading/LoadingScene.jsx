import React,{useState} from 'react';
import {motion,useReducedMotion} from 'framer-motion';
import {MathFormula} from '../linear-attention/MathFormula';
import DiagramArrow,{DiagramConnector} from '../diagram/DiagramArrow';
import {placement,RECORDS,filename} from './lifecycle';
const shape=s=>'\\left['+s.join(',\\,')+'\\right]';
const mib=b=>(b/1048576).toFixed(2);
export default function LoadingScene({model:m,t,controls}){
 const[rank,setRank]=useState(0),reduced=useReducedMotion();
 const record=m.record||RECORDS[0],local=placement(record,rank);
 return <div className="lg-weight-map" data-testid="ml-weight-map" data-step={m.step}>
 {controls}
 <div className="lg-topology"><strong>{t('weightsTopology')}</strong><span>{t('devices')}</span></div>
 <div className="lg-weight-pipeline">
 <article data-active={m.op==='config'||m.op==='construct'}><small>{t('configNode')}</small><code>config.json</code><DiagramArrow direction="down" size={18}/><code>BailingHybridConfig</code><code>BailingMoeV3ForCausalLM</code><span>{m.step>=2?t('storageExists'):t('storagePending')}</span></article>
 <DiagramConnector className="lg-cross" length={24}/>
 <article data-active={m.op==='read'||m.op==='index'}><small>{t('fileNode')}</small><code>model.safetensors.index.json</code><DiagramArrow direction="down" size={18}/><code>{filename(1)}</code><span>safe_open(device="cpu")</span><code>{m.cpuVisible?record.name:t('waitingRecord')}</code></article>
 <DiagramConnector className="lg-cross" length={24}/>
 <article data-active={m.mapped&&!m.done}><small>{t('loaderNode')}</small><code>DefaultModelLoader</code><DiagramArrow direction="down" size={18}/><code>BailingMoeV3ForCausalLM.load_weights</code><code>param.weight_loader</code><span>{t('lifecycleOps')[m.op]}</span></article>
 </div>
 <div className="lg-to-devices"><span>{t('parallelWrites')}</span><DiagramArrow direction="down" size={23}/></div>
 <div className="lg-weight-ranks">{m.ranks.map(r=>{
  const p=placement(record,r.rank),filled=r.records.filter(x=>x.committed).length,active=r.receiving;
  return <article key={r.rank} data-weight-rank={r.rank} data-receiving={active} data-owned={p.owned} className={rank===r.rank?'selected':''}>
   <DiagramArrow direction="down" size={20}/><button onClick={()=>setRank(r.rank)} aria-pressed={rank===r.rank} aria-label={t('selectedRank',{rank:r.rank})}><strong>{t('rankLabel',{rank:r.rank})}</strong><small>DP0 · TP{r.rank} · EP{r.rank}</small></button>
   <div className="lg-local-storage" data-allocated={r.allocated}>
    <small>{r.allocated?t('storageExists'):t('storagePending')}</small>
    <div className="lg-loaded-records">{r.records.map(x=><span key={x.id} className={x.committed?'committed':m.record?.id===x.id?'current':''}>{t('weightNames')[x.id]} {!x.owned?t('skippedRecord'):x.committed?'✓':''}</span>)}</div>
    <span>{filled} / {r.records.filter(x=>x.owned).length} · {t('representatives')}</span>
   </div>
   <div className={'lg-slice '+(!p.owned?'skipped':'')}><small>{p.owned?t(record.id==='expert'?'expertRange':'globalRows'):t('skipsRecord')}</small><strong>{p.owned?'['+p.start+', '+p.end+')':'—'}</strong>{p.owned&&<MathFormula>{shape(p.shape)}</MathFormula>}</div>
   {active&&!reduced&&<motion.i className="lg-write-packet" initial={{opacity:0,y:-30}} animate={{opacity:[0,1,0],y:18}} transition={{duration:1,repeat:1}}/>}
  </article>;
 })}</div>
 <div className="lg-weight-inspector">
 <h3>{t('selectedRank',{rank:rank})} · {t('weightNames')[record.id]}</h3>
 <dl><dt>{t('globalTensor')}</dt><dd><code>{record.name}</code><MathFormula>{shape(record.shape)}</MathFormula><span>BF16 · {mib(record.bytes)} MiB</span></dd><dt>{t('nativeTensor')}</dt><dd><code>{record.target}</code><MathFormula>{shape(local.targetShape)}</MathFormula></dd></dl>
 {!local.owned?<p>{t('notOwner')}</p>:<><div className="lg-local-metrics"><span>{t('localShape')}<MathFormula>{shape(local.shape)}</MathFormula></span><span>{t('localSize')}<strong>{mib(local.bytes)} MiB</strong></span><span>{t(record.id==='expert'?'expertRange':'globalRows')}<strong>[{local.start}, {local.end})</strong></span></div>{local.regions.length>0&&<div className="lg-fusion"><small>{t('fusion')}</small><div>{local.regions.map(([name,start,end],i)=><span key={name} className={i===0&&m.partitioned?'filled':''}><strong>{name}</strong><code>[{start}, {end})</code></span>)}</div><p>{t('fusionNote')}</p></div>}</>}
 <p>{t(record.id==='expert'?'expertOwner':record.id==='embed'?'embeddingRows':'localRows')}</p><p className="ml-note">{t('recordScope')}</p>
 </div></div>;
}
