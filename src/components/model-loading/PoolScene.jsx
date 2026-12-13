import React,{memo,useEffect,useMemo,useState} from 'react';
import {motion,useReducedMotion} from 'framer-motion';
import {Play,Pause,SkipForward,RotateCcw,ExternalLink,ArrowDownToLine,Layers,Server,AlertCircle} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import {useExperimentState} from '../../lib/ExperimentContext';
import {MathFormula} from '../linear-attention/MathFormula';
import DiagramArrow from '../diagram/DiagramArrow';
import {i18n} from './pool-content';
import {POOL_DEFAULTS,POOL_PROMPT,POOL_EVENTS,POOL_LAST,POOL_LANDMARKS,derivePoolState,shapeLatex,historyLatex,LING_CONFIG_URL} from './pool-model';
import {nativePool,anatomyCopy} from './pool-anatomy';
import PoolAnatomy from './PoolAnatomy';
import {SlotGlossary} from './SlotAddressing';
import './pool.css';

const Shape=memo(function Shape({value}){return <MathFormula className="lp-shape">{value}</MathFormula>;});
const countBytes=value=>(value/(1024*1024)).toFixed(2);
function Tokens({values,pending=false,t}){return values.length?values.map((id,i)=><span key={`${i}-${id}`} className={pending&&i===values.length-1?'lp-token pending':'lp-token'} title={pending&&i===values.length-1?t('pendingToken'):undefined}>{id}</span>):<small>{t('noOutput')}</small>;}

function caption(m,t){
 const e=m.event,token=m.inputTokens[0],count=3+(e.pass||0);
 if(m.blocked)return t('blockedCopy');
 if(e.kind==='forward')return t(`${m.currentLayer.kind}${e.pass===0?'Prefill':'Decode'}`,{layer:e.layer,token,count,loc:m.config.pageSize+count-1,locs:[0,1,2].map(i=>m.config.pageSize+i).join(', ')});
 if(e.kind==='reserve')return m.newPages===0?t('reuseCopy',{loc:m.config.pageSize+count-1}):t('allocateCopy',{pages:m.newPages,reserved:m.allocatedTokens,count:e.pass===0?3:1});
 if(e.kind==='sample')return t('sampleCopy',{token:m.outputs.at(-1)});
 return t('initCopy')[e.kind];
}

export default function PoolScene(){
 const[lang]=useLanguage();
 const t=(key,values={})=>{const value=i18n[lang][key];return typeof value==='string'?value.replace(/\{(\w+)\}/g,(_,name)=>values[name]??`{${name}}`):value;};
 const[config,setConfig]=useExperimentState('ModelLoading.poolConfig',POOL_DEFAULTS);
 const[step,setStep]=useState(0),[isPlaying,setPlaying]=useState(false),[selection,setSelection]=useState({rank:0,pool:'mla'}),[follow,setFollow]=useState(true),[inspectLayer,setInspectLayer]=useState(0);
 const reducedMotion=useReducedMotion();
 const m=useMemo(()=>derivePoolState(step,config),[step,config]);
 const rank=Math.min(selection.rank,m.ranks.length-1),poolId=follow?(m.activePool||'mla'):selection.pool;
 const descriptor=m.ranks[rank].pools.find(p=>p.id===poolId);
 const layerId=follow&&m.currentLayer?.kind==='kda'?m.currentLayer.id:inspectLayer;
 const kda=m.kdaLayers.find(l=>l.id===layerId)||m.kdaLayers[0];
 const jump=value=>{setStep(value);setPlaying(false);};
 const handleNextStep=()=>setStep(s=>Math.min(m.maxStep,s+1));
 const reset=()=>{setStep(0);setPlaying(false);setFollow(true);};
 const togglePlay=()=>{if(m.done){setStep(0);setPlaying(true);}else setPlaying(v=>!v);};
 const change=(key,value)=>{setConfig({...m.config,[key]:value});setStep(0);setPlaying(false);setSelection(s=>({...s,rank:Math.min(s.rank,(key==='tp'?value:m.config.tp)-1)}));setFollow(true);};
 useEffect(()=>{
  if(m.done||m.blocked){setPlaying(false);return;}
  if(!isPlaying)return;
  const timer=setTimeout(handleNextStep,m.event.kind==='forward'?(m.currentLayer.kind==='mla'?420:220):1250);
  return()=>clearTimeout(timer);
 },[isPlaying,m.step,m.done,m.blocked]);
 const inspect=(r,id)=>{setSelection({rank:r,pool:id});setFollow(false);};
 const phase=m.event.pass===0?t('prefillName'):t('decodeName',{pass:m.event.pass});
 const allForward=m.event.kind==='forward';
 const group=allForward?Math.floor(m.event.layer/6):0;
 const groupStart=group*6;
 const groupStages=POOL_EVENTS.filter(e=>e.kind==='forward'&&e.pass===(m.event.pass||0)&&e.layer>=groupStart&&e.layer<groupStart+6);
 const activeMacro=POOL_LANDMARKS.filter(l=>l.step<=m.step).at(-1)?.key;
 return <section className="ml-section lp-workbench" data-testid="ml-pools" data-pool-step={m.step} data-pool-phase={m.event.phase} data-blocked={m.blocked}>
  <div className="ml-section-title"><span>06</span><div><h2 data-section-anchor="modelloading-pools">{t('title')}</h2><p>{t('lead')}</p></div></div>
  <div className="lp-profile"><strong><Layers size={15}/>{t('profile')}</strong><span>{t('topology',{tp:m.config.tp})}</span></div>
  <p className="lp-scope-lead">{t('scale')}</p>
  <div className="lp-ownership"><h3>{anatomyCopy[lang].ownership}</h3><div>
   <code>HybridReqToTokenPool : ReqToTokenPool<br/>├ req_to_token<br/>├ req_index_to_mamba_index_mapping<br/>└ mamba_pool: MambaPool</code>
   <code>HybridLinearKVPool<br/>├ full_kv_pool: MLATokenToKVPool<br/>└ mamba_pool: MambaPool</code>
  </div><p>{anatomyCopy[lang].ownershipNote}</p><p>{anatomyCopy[lang].modelDifference}</p></div>
  <SlotGlossary lang={lang}/>
  <div className="lp-toolbar"><span className="lp-now">{allForward?t("pass",{phase,layer:m.event.layer}):t("eventTitles")[m.event.kind]} · {m.step}/{POOL_LAST}</span>
   <div className="lp-config">
    {[['tp','tp',[2,4,8]],['pageSize','pageSize',[1,4]],['tokenCapacity','capacity',[4,8]]].map(([key,label,options])=><label key={key}>{t(label)}<select aria-label={t(label)} value={m.config[key]} onChange={e=>change(key,Number(e.target.value))}>{options.map(value=><option key={value} value={value}>{value}</option>)}</select></label>)}
   </div>
   <div className="chapter-playback lp-playback"><button onClick={reset} aria-label={t('reset')} title={t('reset')}><RotateCcw size={17}/></button><button disabled={m.blocked} onClick={togglePlay} aria-label={t(isPlaying?'pause':'play')} title={t(isPlaying?'pause':'play')}>{isPlaying?<Pause size={17}/>:<Play size={17}/>}</button><button disabled={m.done||m.blocked} onClick={()=>{setPlaying(false);handleNextStep();}} aria-label={t('next')} title={t('next')}><SkipForward size={17}/></button></div>
  </div>
  <div className="lp-landmarks">{POOL_LANDMARKS.map(item=><button key={item.key} aria-pressed={activeMacro===item.key} disabled={item.step>m.maxStep} onClick={()=>jump(item.step)}>{t('landmarks')[item.key]}</button>)}</div>
  <label className="lp-timeline">{t('timeline')}<input type="range" min="0" max={m.maxStep} value={m.step} onChange={e=>jump(Number(e.target.value))}/><output>{m.step} / {POOL_LAST}</output></label>
  <div className={`lp-caption ${m.blocked?'blocked':''}`} aria-live={isPlaying?'off':'polite'}>{m.blocked&&<AlertCircle size={18}/>}<div><strong>{allForward?t('pass',{phase,layer:m.event.layer}):t('eventTitles')[m.event.kind]}</strong><p>{caption(m,t)}</p></div></div>
  <div className="lp-request" data-testid="lp-request">
   <strong>{t('request')}</strong>
   <div><small>{t('prompt')}</small><div className="lp-tokens"><Tokens values={POOL_PROMPT} t={t}/></div></div>
   <div className="lp-current-input"><small>{t(allForward?'input':'pendingInput')}</small><div className="lp-tokens">{m.inputTokens.length?<Tokens values={m.inputTokens} t={t}/>:<small>{t('noInput')}</small>}</div></div>
   <div><small>{t('output')}</small><div className="lp-tokens"><Tokens values={m.outputs} pending={m.outputPending} t={t}/></div></div>
   <span className="lp-request-status">{m.admitted?t('row',{row:m.requestRow}):t('noRequest')}</span>
  </div>
  <div className="lp-execution-path"><span>{t('modelPath')}</span><strong>{t('group',{group:group+1})}</strong><div>{groupStages.map(e=><button key={e.layer} disabled={e.index>m.maxStep} onClick={()=>jump(e.index)} data-kind={(e.layer+1)%6===0?'mla':'kda'} data-active={allForward&&m.event.layer===e.layer} aria-label={`${t('layer',{layer:e.layer})} · ${(e.layer+1)%6===0?'MLA':'KDA'}`}><small>{t('layer',{layer:e.layer})}</small><b>{(e.layer+1)%6===0?'MLA':'KDA'}</b></button>)}</div></div>
  <div className="lp-dispatch"><span>{t('dispatch')}</span><DiagramArrow direction="down" size={22}/>{allForward&&!reducedMotion&&<motion.i key={m.step} initial={{opacity:0,y:-16}} animate={{opacity:[0,1,0],y:8}} transition={{duration:.5}}/>}</div>
  <div className="lp-device-group"><h3><Server size={15}/>{t('diagramTitle')}</h3>
   <p className="lp-mobile-rank-hint">{t('rankHint')}</p><div className="lp-ranks">{m.ranks.map(r=><article key={r.rank} className={rank===r.rank?'lp-rank selected':'lp-rank'} data-pool-rank={r.rank}>
    <header><button aria-label={t('selected',{rank:r.rank})} aria-pressed={rank===r.rank} onClick={()=>inspect(r.rank,poolId)}><strong>{t('rank',{rank:r.rank,gpu:r.gpu})}</strong><small>{t('headRange',{start:r.headStart,end:r.headEnd})}</small></button></header>
    {r.pools.map(p=><button key={p.id} className={`lp-pool-row ${m.accessedPools.includes(p.id)?'accessed':''} ${poolId===p.id&&rank===r.rank?'inspected':''}`} data-pool-id={p.id} data-allocated={p.allocated} data-shape={(p.id==='kvAllocator'?[m.freePages]:p.id==='stateAllocator'?[m.freeStates]:p.shape).join(',')} data-dtype={p.dtype} aria-label={t('inspect',{rank:r.rank,pool:nativePool(p.id,m.config).name+'.'+nativePool(p.id,m.config).field})} aria-pressed={poolId===p.id&&rank===r.rank} onClick={()=>inspect(r.rank,p.id)}>
     <span><code>{nativePool(p.id,m.config).name}</code><small>{nativePool(p.id,m.config).field}</small></span><b className={`lp-dtype ${p.dtype.toLowerCase()}`}>{p.dtype}</b><div><Shape value={shapeLatex(p.id==='kvAllocator'?[m.freePages]:p.id==='stateAllocator'?[m.freeStates]:p.shape)}/>{p.copies&&<small>×{p.copies}</small>}<i className={p.allocated?'allocated':''} title={t(p.allocated?'owned':'planned')}/></div>
    </button>)}
   </article>)}</div>
   <p>{t('parallelNote')} {t('allocationLegend')}</p>
  </div>
  <div className="lp-inspector" style={{"--lp-map-cols":m.rowWidth,"--lp-kv-cols":m.config.tokenCapacity+m.config.pageSize}} data-testid="lp-inspector" data-inspected-pool={poolId} data-inspected-rank={rank}>
   <header><div><strong>{t('selected',{rank})}</strong><code>{nativePool(poolId,m.config).name}.{nativePool(poolId,m.config).field}</code></div><button onClick={()=>{if(follow)setSelection({rank,pool:poolId});setFollow(!follow);}} aria-pressed={follow}>{t(follow?'follow':'locked')}</button></header>
   <div className="lp-inspector-purpose"><p>{t('inspectPurpose')[poolId]}</p><div><Shape value={shapeLatex(descriptor.shape)}/><b className="lp-dtype">{descriptor.dtype}</b><span>{countBytes(descriptor.capacityBytes)} MiB</span><span>{t(descriptor.allocated?'owned':'planned')}</span></div></div>
   <div className={`lp-request-mapping ${poolId==='request'||poolId==='stateMap'?'highlight':''}`}>
    <div><h4>req_to_token</h4><small>{m.admitted?t('row',{row:m.requestRow}):t('noRequest')}</small><div className="lp-mapping-row"><span>{t('position')}</span>{m.mapping.map(x=><i key={x.position}>{x.position}</i>)}</div><div className="lp-mapping-row"><span>{t('location')}</span>{m.mapping.map(x=><b key={x.position} className={x.valid?'mapped':''}>{x.loc}</b>)}</div></div>
    <div className="lp-state-map"><h4>req_index_to_mamba_index_mapping</h4><span>{m.admitted?t('row',{row:m.requestRow}):'—'}</span><DiagramArrow size={19}/><strong>{m.admitted?t('slot',{slot:m.stateSlot}):'—'}</strong></div>
   </div>
   <div className="lp-local-arrows"><DiagramArrow direction="down" size={22}/><DiagramArrow direction="down" size={22}/></div>
   <div className="lp-pool-trace">
    {!descriptor.allocated&&<p className="lp-not-allocated">{t('noPool')}</p>}
    <article data-exists={m.poolReady.mla} className={`lp-mla ${poolId==='mla'?'highlight':''}`}><h4><code>MLATokenToKVPool.kv_buffer[i]</code><small>{t('mlaTitle')}</small></h4>
     <div className="lp-kv-table"><div className="lp-kv-row lp-loc-header"><span>loc</span>{Array.from({length:m.config.tokenCapacity+m.config.pageSize},(_,i)=><small key={i}>{i}</small>)}</div>{m.mlaLayers.map(l=><div key={l.id} className="lp-kv-row" data-mla-layer={l.id}><span>L{l.id}</span>{l.cells.map(cell=><div key={cell.loc} role="img" aria-label={t('slotAria',{layer:l.id,loc:cell.loc,status:t(cell.status)})} className={`lp-kv-cell ${cell.status} ${cell.write?'write':''} ${cell.read?'read':''}`} data-loc={cell.loc} data-status={cell.status} data-write={cell.write} title={cell.token===null?t(cell.status):t('tokenLabel',{id:cell.token})}>
      {m.poolReady.mla?(cell.token??(cell.status==='padding'?'·':'')):''}
     </div>)}</div>)}</div>
     <div className="lp-legend">{['padding','free','reserved','valid','currentLayer','read'].map((key,i)=><span key={key}><i className={['padding','free','reserved','valid','write','read'][i]}/>{t(key)}</span>)}</div><p>{t('mlaLegend')}</p>
    </article>
    <article data-exists={m.poolReady.temporal} className={`lp-kda ${['temporal','conv','stateAllocator'].includes(poolId)?'highlight':''}`}><div className="lp-kda-map"><code>req_index_to_mamba_index_mapping</code><div><span>{m.admitted?t('row',{row:m.requestRow}):'—'}</span><DiagramArrow size={19}/><strong>{m.admitted?t('slot',{slot:m.stateSlot}):'—'}</strong></div><DiagramArrow direction="down" size={22}/></div><h4><code>MambaPool.mamba_cache.temporal</code><small>{t('kdaTitle')}</small></h4>
     <div className="lp-state-layers">{m.kdaLayers.map(l=><button key={l.id} data-kda-layer={l.id} data-processed={l.processed} data-write={l.write} aria-label={t('stateAria',{layer:l.id,count:l.processed})} aria-pressed={kda.id===l.id} onClick={()=>{setInspectLayer(l.id);setFollow(false);setSelection({rank,pool:'temporal'});}} className={`${l.processed?'valid':''} ${l.write?'write':''}`}><small>L{l.id}</small><b>{m.poolReady.temporal?l.processed:'—'}</b></button>)}</div>
     <p>{t('stateLegend')}</p>
     <div className="lp-state-focus" data-exists={m.poolReady.temporal}><div><small>{t('layer',{layer:kda.id})} · {t('slot',{slot:1})}</small><Shape value={historyLatex(kda.processed)}/><Shape value={shapeLatex([m.heads,128,128])}/><span>{t('fixedShape')}</span></div><div><small>mamba_cache.conv[0] · BF16</small><div className="lp-conv-window">{kda.convSources.map((id,i)=><div key={i} className={id===null?'':'valid'}><small>{i}</small><b>{!m.poolReady.conv?'—':id===null?'0':`qkv(${id})`}</b></div>)}</div><small>{t('sourceVector')}</small></div></div><p>{t('convLegend')}</p>
    </article>
   </div>
   <div className="lp-management"><span>{!m.poolReady.request?t('noPool'):m.admitted?t('requestUse',{row:m.requestRow,free:m.freeRequests}):t('empty')}</span><span>{!m.poolReady.temporal?t('noPool'):m.admitted?t('stateUse',{slot:1,free:m.freeStates}):t('empty')}</span><span><code>{nativePool('kvAllocator',m.config).name}.free_pages</code>: {m.poolReady.kvAllocator?Array.from({length:m.freePages},(_,i)=>m.allocatedPages+i+1).join(', ')||'∅':'—'}</span></div>
   <div className="lp-metrics"><div><small>{t('storageMetric')}</small><strong>{countBytes(m.storageBytes)} MiB</strong></div><div><small>{t('mappedMetric')}</small><strong>{m.mappedLength}</strong></div><div><small>{t('processedMetric')}</small><strong>{m.processedLength}</strong></div><div><small>{t('freeMetric')}</small><strong>{m.poolReady.kvAllocator?m.freePages+' / '+m.capacityPages:'—'}</strong></div></div>
   <PoolAnatomy m={m} id={poolId} lang={lang} onSelect={id=>inspect(rank,id)}/>
  </div>
  <p className="lp-operation-note">{t('stageAfter')} {t('diagramScope')}</p>
  <div className="lp-links"><a href={m.source} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={12}/></a><a href={descriptor.source} target="_blank" rel="noreferrer">{t('poolSource')}<ExternalLink size={12}/></a><a href="#modelloading?section=modelloading-ready">{t('startupLink')}</a></div>
  <details className="lp-sources"><summary>{t('scopeTitle')}</summary><p>{t('scope')}</p><p>{t('shapeNote')}</p><p>{t('precisionNote')}</p><a href={LING_CONFIG_URL} target="_blank" rel="noreferrer">{t('configLink')}<ExternalLink size={12}/></a></details>
  <nav className="lp-links"><a href="#linearattn">{t('algorithmLink')}</a><a href="#radixcache?section=hicache-hybrid">{t('cacheLink')}</a></nav>
 </section>;
}
