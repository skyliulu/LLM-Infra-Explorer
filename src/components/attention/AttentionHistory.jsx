import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw,ExternalLink} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import {useExperimentState} from '../../lib/ExperimentContext';
import DiagramArrow,{DiagramConnector} from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {Heading,Formula,Matrix,VectorCells as BaseVectorCells} from './AttentionPrimitives';
import {MLA_DEFAULTS,KDA_DEFAULTS,KDA_LAST,KDA_STAGES,deriveMlaModel,deriveKdaModel,HISTORY_FORMULAS as F} from './history-model';
import {historyCopy} from './history-content';
import {REVIEW_DEFAULTS} from './review-model';
import {MlaProjectionReview,MlaKeyReadout,KdaGateReview,HybridReview} from './HistoryReading';
import MemoryReading from './MemoryReading';
import {source} from '../model-loading/model';
import './history.css';
const VectorCells=props=><BaseVectorCells {...props} dimensionOnly/>;
const fixed=x=>Math.abs(x)<.05?'0':x.toFixed(1).replace('0.','.');
function Sources({t,kind}){return <div className="ah-links"><a href={kind==='mla'?'https://arxiv.org/html/2405.04434v5#S2.SS1':'https://arxiv.org/html/2510.26692v1#S3'} target="_blank" rel="noreferrer">{t(kind==='mla'?'sourceMla':'sourceKda')}<ExternalLink size={12}/></a><a href={source('models/bailing_moe_v3.py',kind==='mla'?121:853)} target="_blank" rel="noreferrer">{t('sourceNative')}<ExternalLink size={12}/></a></div>;}
function Cache({values,kind,selected,onSelect,head,t}){
 return <div className="ah-cache" style={{'--ah-cols':values[0].length}} data-testid={'mla-cache-'+kind}>
 <MathFormula>{kind==='expanded'?'[K^C_0,K^R,V_0,K^C_1,K^R,V_1]':'[c^{KV},k^R]'}</MathFormula>
 {values.map((row,j)=><button key={j} className={selected===j?'selected':''} aria-label={t('selectedRecord')+' '+j+' · '+t(kind)} aria-pressed={selected===j} onClick={()=>onSelect(j)}><small>{j}</small>{row.map((v,k)=><span key={k} className={kind==='latent'||Math.floor(k/7)===head?'used':''}>{fixed(v)}</span>)}</button>)}
 </div>;
}
function MlaPrinciple({t}){
 const[cfg,setCfg]=useExperimentState('Attention.mlaConfig',MLA_DEFAULTS),[head,setHead]=useState(0),[selected,setSelected]=useState(0);
 const[review,setReview]=useExperimentState('Attention.reviewConfig',REVIEW_DEFAULTS);
 const m=useMemo(()=>deriveMlaModel(cfg,review.latentScale),[cfg,review.latentScale]),h=m.heads[head],record=m.records[Math.min(selected,m.records.length-1)];
 const change=(key,value)=>{setCfg({...m.config,[key]:value});if(key==='tokens')setSelected(j=>Math.min(j,value-1));};
 return <section className="attn-section ah" data-testid="attention-mla"><Heading id="attention-mla" n="08" title={t('mlaTitle')} lead={t('mlaLead')}/>
 <p className="ah-scope">{t('toyScope')}</p>
 <div className="ah-controls"><label>{t('tokens')}<span className="ah-range-value"><input type="range" min="1" max="6" step="1" value={m.config.tokens} onChange={e=>change('tokens',Number(e.target.value))}/><output>{m.config.tokens}</output></span></label><label>{t('querySignal')}<span className="ah-range-value"><input type="range" min="-1" max="1" step=".1" value={m.config.query} onChange={e=>change('query',Number(e.target.value))}/><output>{m.config.query.toFixed(1)}</output></span></label><label className="ah-check"><input type="checkbox" checked={m.config.rope} onChange={e=>change('rope',e.target.checked)}/>{t('rope')}</label><div className="ah-head-select"><span>{t('head')}</span>{[0,1].map(id=><button key={id} aria-label={t('head')+' '+id} aria-pressed={head===id} onClick={()=>setHead(id)}>{id}</button>)}</div></div>
 <Formula>{F.mlaCompress}</Formula>
 <div className="ah-cache-pair"><article><h3>{t('expanded')}</h3><Cache values={m.expandedCache} kind="expanded" selected={record.i} onSelect={setSelected} head={head} t={t}/><strong>{m.expandedBytes} bytes · {t('cacheBytes')}</strong><div className="ah-byte-bar"><i style={{width:'100%'}}/></div></article><article><h3>{t('latent')}</h3><Cache values={m.latentCache} kind="latent" selected={record.i} onSelect={setSelected} head={head} t={t}/><strong>{m.latentBytes} bytes · {t('cacheBytes')}</strong><div className="ah-byte-bar"><i style={{width:(m.latentBytes/m.expandedBytes*100)+'%'}}/></div></article></div>
 <p className="ah-note">{t('memoryScope')}</p>
 <MlaProjectionReview model={m} record={record} head={head} review={review} setReview={setReview}/>
 <h3>{t('queryTitle')}</h3><p>{t('queryMeaning')}</p><div className="ah-record"><VectorCells name="h_t" values={m.queryInput}/><VectorCells name={'q^C_{t,'+head+'}'} values={h.qc}/><VectorCells name={'q^R_{t,'+head+'}'} values={h.qr}/></div>
 <MlaKeyReadout model={m} head={head} selected={record.i} onSelect={setSelected}/>
 <h3>{t('absorbTitle')}</h3><p>{t('absorbMeaning')}</p><Formula>{F.mlaScore}</Formula><Formula>{F.mlaAbsorb}</Formula><div className="ah-record"><Matrix name={'W^{UK}_'+head} values={m.weights.uk[head]}/><DiagramArrow size={20}/><VectorCells name="q^C" values={h.qc}/><DiagramArrow size={20}/><VectorCells name={'\\widehat q'} values={h.qAbsorbed}/></div>
 <p className="ah-note">{t('scaleNote')}</p><div className="ah-compute-pair">{[['expanded',h.scores,h.weights,h.expandedOutput],['latent',h.absorbedScores,h.absorbedWeights,h.absorbedOutput]].map(([kind,scores,weights,out])=><article key={kind}><h3>{t(kind)}</h3><h4>{t('score')}</h4><VectorCells name="s_{t,:,h}" values={scores}/><h4>{t('probability')}</h4><div className="ah-probabilities">{weights.map((w,j)=><button key={j} aria-pressed={record.i===j} onClick={()=>setSelected(j)}><small>{j}</small><span><i style={{width:(w*100)+'%'}}/></span><b>{(w*100).toFixed(1)}%</b></button>)}</div><h4>{t('headOutput')}</h4><VectorCells name="o_{t,h}" values={out}/></article>)}</div>
 <div className="ah-equality"><strong>{t('scoreEqual')}</strong><code data-testid="mla-equality">{h.maxError.toExponential(2)}</code></div>
 <p>{t('valueMeaning')}</p><Formula>{F.mlaOutput}</Formula><div className="ah-record"><VectorCells name={'\\sum_j a_j c_j'} values={h.latentOutput}/><DiagramArrow size={20}/><Matrix name={'W^{UV}_'+head} values={m.weights.uv[head]}/><DiagramArrow size={20}/><VectorCells name="o_{t,h}" values={h.absorbedOutput}/></div>
 <details className="ah-detail"><summary>{t('weightsTitle')}</summary><p>{t('projectionScope')}</p><div className="ah-record"><Matrix name="W^{DKV}" values={m.weights.down}/><Matrix name="W^{KR}" values={m.weights.kr}/><Matrix name={'W^{QC}_'+head} values={m.weights.qc[head]}/></div></details>
 <details className="ah-detail"><summary>{t('ropeTitle')}</summary><p>{t('ropeMeaning')}</p><Formula>{F.ropeBarrier}</Formula><p>{t('ropeMatrices')}</p><div className="ah-record">{h.badUp.map((matrix,j)=><Matrix key={j} name={'R_'+j+'W^{UK}_'+head} values={matrix}/>)}</div>{!m.config.rope&&<p>{t('ropeOff')}</p>}</details>
 <p className="ah-boundary">{t('mlaBoundary')}</p><p>{t('lingMla')}</p><Sources t={t} kind="mla"/></section>;
}
function KdaPrinciple({t}){
 const[cfg,setCfg]=useExperimentState('Attention.kdaConfig',KDA_DEFAULTS),[step,setStep]=useState(0),[isPlaying,setIsPlaying]=useState(false);
 const m=useMemo(()=>deriveKdaModel(step,cfg),[step,cfg]);
 const next=()=>setStep(s=>Math.min(KDA_LAST,s+1)),jump=s=>{setStep(s);setIsPlaying(false);};
 const change=(key,value)=>{setCfg({...m.config,[key]:value});jump(0);};
 const togglePlay=()=>{if(m.done)setStep(0);setIsPlaying(m.done?true:!isPlaying);};
 useEffect(()=>{if(m.done){setIsPlaying(false);return;}if(!isPlaying)return;const timer=setTimeout(next,1250);return()=>clearTimeout(timer);},[isPlaying,m.step,m.done]);
 return <section className="attn-section ah" data-testid="attention-kda" data-kda-step={m.step}><Heading id="attention-kda" n="09" title={t('kdaTitle')} lead={t('kdaLead')}/>
 <p className="ah-scope">{t('kdaScope')}</p><Formula>{F.stateLayout}</Formula><p>{t('stateOrientation')}</p>
 <div className="ah-controls">{[['alpha0',.05,1],['alpha1',.05,1],['beta',0,1]].map(([key,min,max])=><label key={key}>{t(key)}<span className="ah-range-value"><input type="range" min={min} max={max} step=".05" value={m.config[key]} onChange={e=>change(key,Number(e.target.value))}/><output>{m.config[key].toFixed(2)}</output></span></label>)}<label>{t('recall')}<select value={m.config.readKey} onChange={e=>change('readKey',Number(e.target.value))}><option value="0">{t('recall0')}</option><option value="1">{t('recall1')}</option></select></label></div>
 <p>{t('gateMeaning')}</p>
 <div className="ah-kda-experiment">
 <div className="ah-playback"><small className="ah-now">{m.token+1} / 3 · {t("stageNames")[m.stage]}</small><div className="chapter-playback"><button aria-label={t('reset')} onClick={()=>jump(0)}><RotateCcw size={17}/></button><button aria-label={t(isPlaying?'pause':'play')} onClick={togglePlay}>{isPlaying?<Pause size={17}/>:<Play size={17}/>}</button><button aria-label={t('next')} disabled={m.done} onClick={()=>{setIsPlaying(false);next();}}><SkipForward size={17}/></button></div><div className="ah-jumps">{[[0,'write1'],[6,'write2'],[12,'overwrite']].map(([s,key])=><button key={s} onClick={()=>jump(s)} aria-pressed={m.token===Math.floor(s/6)}>{t(key)}</button>)}</div></div>
 <label className="ah-timeline">{t('timeline')}<input type="range" min="0" max={KDA_LAST} value={m.step} onChange={e=>jump(Number(e.target.value))}/><output>{m.step} / {KDA_LAST}</output></label>
 <div className="ah-stage-rail">{KDA_STAGES.map((id,i)=><React.Fragment key={id}>{i>0&&<DiagramConnector className="ah-stage-connector" length={18}/>}<button aria-pressed={m.stage===i} onClick={()=>jump(m.token*6+i)} data-status={i===m.stage?'active':i<m.stage?'passed':'pending'}>{t('stageNames')[i]}</button></React.Fragment>)}</div>
 <div className="ah-input"><strong>{m.token+1} / 3 · {t('stageNames')[m.stage]}</strong><VectorCells name="k_t" values={m.input.k}/><VectorCells name="v_t" values={m.input.v}/><VectorCells name="q_t" values={m.input.q}/></div>
 <div className="ah-kda-lanes">{m.lanes.map(l=><article key={l.id} data-kda-lane={l.id}><h3>{t(l.id)}</h3><div className="ah-kda-core"><Matrix name="S_{t-1}" values={l.before}/><DiagramArrow size={18}/><VectorCells name={'\\alpha_t'} values={l.alpha}/><DiagramArrow size={18}/>{m.stage>=1?<Matrix name={'\\bar S_t'} values={l.decayed}/>:<div className="ah-placeholder">{t("pending")}</div>}</div>
 <div className="ah-kda-read"><div><h4>{t("prediction")}</h4>{m.stage>=2?<VectorCells name={'\\widehat v_t'} values={l.prediction}/>:<div className="ah-placeholder">{t("pending")}</div>}</div><div><h4>{t("residual")}</h4>{m.stage>=3?<VectorCells name="e_t" values={l.error}/>:<div className="ah-placeholder">{t("pending")}</div>}</div></div>
 <div className="ah-kda-update"><div><h4>{t('rankUpdate')}</h4>{m.stage>=4?<Matrix name={'\\beta_t e_t k_t^\\top'} values={l.update}/>:<div className="ah-placeholder">{t("pending")}</div>}</div><DiagramArrow size={19}/><div><h4>{t('stateCurrent')}</h4><Matrix name="S_t" values={l.state}/></div></div>
 <div className="ah-kda-output"><h4>{t('output')}</h4>{l.outputVisible?<VectorCells name="o_t=S_tq_t" values={l.output}/>:<small>{t('pending')}</small>}</div></article>)}</div>
 <div className="ah-kda-count"><span>{t('written')}<strong>{m.written}</strong></span><span>{t('completed')}<strong>{m.completed}</strong></span><MathFormula>{'S:\\ 2\\times2'}</MathFormula></div>
 <Formula>{F.kdaDecay}</Formula><Formula>{F.kdaResidual}</Formula><Formula>{F.kdaWrite}</Formula><p>{t('kdaVariables')}</p><p>{t('deltaMeaning')}</p><p className="ah-note">{t('betaLimit')}</p><details className="ah-detail"><summary>{t('kdaTitle')}</summary><Formula>{F.kdaCompact}</Formula></details>
 </div>
 <KdaGateReview/>
 <MemoryReading/>
 <p className="ah-boundary">{t('kdaCost')}</p><p>{t('prefillBoundary')}</p><p>{t('kdaNative')}</p><Sources t={t} kind="kda"/><a className="ah-local-link" href="#linearattn">{t('moreLinear')}</a></section>;
}
function RuntimeState({t}){
 return <section className="attn-section ah" data-testid="attention-state-storage"><Heading id="attention-state-storage" n="10" title={t('runtimeTitle')} lead={t('runtimeLead')}/>
 <HybridReview/>
 <div className="ah-runtime"><header><code>Ling3 Flash · HybridLinearKVPool</code></header><div className="ah-runtime-branches"><article><h3>{t('runtimeMla')}</h3><DiagramArrow direction="down" size={22}/><code>MLATokenToKVPool.kv_buffer[i]</code><MathFormula>{'[N+P,1,512+64]\\ \\mathrm{BF16}'}</MathFormula></article><article><h3>{t('runtimeKda')}</h3><DiagramArrow direction="down" size={22}/><code>MambaPool.mamba_cache</code><code>temporal · FP32</code><MathFormula>{'[L_{KDA},M+1,H_{TP},128,128]'}</MathFormula><code>conv[0] · BF16</code><MathFormula>{'[L_{KDA},M+1,3,3H_{TP}\\cdot128]'}</MathFormula></article></div></div>
 <p>{t('runtimeAxes')}</p><p>{t('runtimePrecision')}</p><p>{t('runtimeState')}</p><p>{t('runtimeMeta')}</p><p className="ah-boundary">{t('noMandate')}</p>
 <details className="ah-detail"><summary>{t('optionalTitle')}</summary><p>{t('optionalScope')}</p><dl className="ah-optional">{t('optionalRows').map(([name,meaning])=><div key={name}><dt><code>{name}</code></dt><dd>{meaning}</dd></div>)}</dl></details>
 <div className="ah-links"><a href="#modelloading?section=modelloading-pools">{t('poolLink')}</a><a href="#modelloading">{t('modelLink')}</a><a href={source('mem_cache/memory_pool.py',613)} target="_blank" rel="noreferrer">{t('sourcePools')}<ExternalLink size={12}/></a></div></section>;
}
export default function AttentionHistory(){const[lang]=useLanguage(),t=key=>historyCopy[lang][key];return <><MlaPrinciple t={t}/><KdaPrinciple t={t}/><RuntimeState t={t}/></>;}
