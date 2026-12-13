import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import {useExperimentState} from '../../lib/ExperimentContext';
import DiagramArrow from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {Formula,Matrix,VectorCells} from './AttentionPrimitives';
import {OriginalCode} from './HistoryReading';
import {MEMORY_DEFAULTS,MEMORY_LAST,MEMORY_FORMULAS as F,deriveMemoryProbe} from './memory-model';
import {i18n} from './memory-content';
import './memory.css';
const Vector=props=><VectorCells {...props} dimensionOnly/>;
const num=x=>Math.abs(x)<.0001?'0':x.toFixed(4);
function Window({values,t}){return <div className="am-window">{values.map((entry,i)=><div key={i} data-probe={entry.position===0}><MathFormula>{entry.position<0?'0':String.raw`u_{${entry.position+1}}`}</MathFormula><b>{entry.value}</b>{entry.position<0&&<small>{t('padding')}</small>}</div>)}</div>;}
export default function MemoryReading(){
 const[lang]=useLanguage(),t=key=>i18n[lang][key];
 const[config,setConfig]=useExperimentState('Attention.memoryConfig',MEMORY_DEFAULTS),[step,setStep]=useState(3),[isPlaying,setPlaying]=useState(false);
 const m=useMemo(()=>deriveMemoryProbe(step,config),[step,config]),f=m.frame;
 const jump=value=>{setStep(value);setPlaying(false);},change=(key,value)=>{setConfig({...m.config,[key]:value});setPlaying(false);};
 const handleNextStep=()=>setStep(s=>Math.min(MEMORY_LAST,s+1));
 const togglePlay=()=>{if(m.done)setStep(0);setPlaying(m.done?true:!isPlaying);};
 useEffect(()=>{if(!isPlaying||m.done){if(m.done)setPlaying(false);return;}const timer=setTimeout(handleNextStep,1500);return()=>clearTimeout(timer);},[isPlaying,m.step,m.done]);
 return <div className="ar-reading am-reading" data-testid="kda-memory-review" data-memory-step={m.step} data-memory-phase={m.phase}>
  <h3 data-section-anchor="attention-kda-conv">{t('title')}</h3>
  <div className="ar-question"><strong>{t('question')}</strong><p>{t('answer')}</p></div>
  <Formula>{F.conv}</Formula><p className="ah-scope">{t('scope')}</p>
  <div className="am-toolbar"><label>{t('filter')}<select value={m.config.filter} onChange={e=>change('filter',e.target.value)}><option value="blend">{t('blend')}</option><option value="difference">{t('difference')}</option></select></label><div className="chapter-playback"><button aria-label={t('reset')} onClick={()=>jump(0)}><RotateCcw size={17}/></button><button aria-label={t(isPlaying?'pause':'play')} onClick={togglePlay}>{isPlaying?<Pause size={17}/>:<Play size={17}/>}</button><button aria-label={t('next')} disabled={m.done} onClick={()=>{setPlaying(false);handleNextStep();}}><SkipForward size={17}/></button></div></div>
  <label className="ah-timeline">{t('timeline')}<input type="range" min="0" max={MEMORY_LAST} value={m.step} onChange={e=>jump(Number(e.target.value))}/><output>{m.step+1} / {MEMORY_LAST+1}</output></label>
  <div className="am-inputs">{m.frames.map(frame=><button key={frame.t} aria-pressed={frame.t===m.step} data-probe={frame.t===0} data-direct={frame.t<=3} onClick={()=>jump(frame.t)}><MathFormula>{String.raw`u_{${frame.t+1}}=${frame.input}`}</MathFormula></button>)}</div>
  <div className="am-conv"><article><h4>{t('before')}</h4><Window values={f.before} t={t}/></article><DiagramArrow direction="down" size={20}/><article><h4>{t('compute')}</h4><div className="am-terms">{f.terms.map((v,i)=><div key={i} data-probe={v.position===0} data-current={i===3}><MathFormula>{v.position<0?'0':String.raw`u_{${v.position+1}}`}</MathFormula><MathFormula>{String.raw`${v.value}\times(${v.weight})=${v.product}`}</MathFormula></div>)}</div><div className="am-result"><span>{t('sum')}<MathFormula>{String.raw`z_{${m.step+1}}=${num(f.z)}`}</MathFormula></span><DiagramArrow size={20}/><span>{t('prepared')}<MathFormula>{String.raw`v_{${m.step+1}}=${num(f.v)}`}</MathFormula></span></div></article><DiagramArrow direction="down" size={20}/><article><h4>{t('after')}</h4><Window values={f.after} t={t}/></article></div>
  <div className="am-state"><div><small>{t('previousState')}</small><MathFormula>{String.raw`S_{${m.step}}=${num(f.stateBefore)}`}</MathFormula></div><DiagramArrow size={20}/><div><small>{t('nextState')}</small><MathFormula>{String.raw`S_{${m.step+1}}=${num(f.state)}`}</MathFormula></div></div><Formula>{F.scalar}</Formula>
  <div className="am-influence" data-direct={m.probeDirect} data-state-effect={m.probeEffect}><strong>{t(m.probeDirect?'direct':'indirect')}</strong><span>{t('effect')}</span><MathFormula>{String.raw`\Delta S=${m.probeEffect.toExponential(3).replace(/e([+-]?\d+)/,'\\times10^{$1}')}`}</MathFormula></div>
  <p>{t('windowMeaning')}</p><p>{t('signed')}</p><p>{t('survival')}</p>
  <OriginalCode id="convCall"/><OriginalCode id="convShift"/>
  <h3>{t('neighborsTitle')}</h3><p>{t('neighborsScope')}</p>
  <div className="ar-scale-controls"><span>{t('neighbor')}</span>{[0,1].map(id=><button key={id} aria-pressed={m.config.neighbor===id} onClick={()=>change('neighbor',id)}>{t(id===0?'neighborA':'neighborB')}</button>)}</div>
  <div className="am-key-chain"><div><small>{t('oldProjection')}</small><Vector name="u^K_{t-1}" values={m.previous}/></div><MathFormula>{'+'}</MathFormula><div><small>{t('currentProjection')}</small><Vector name="u^K_t" values={m.current}/></div><DiagramArrow size={20}/><div><small>{t('keySum')}</small><Vector name="z^K_t" values={m.keyZ}/></div><DiagramArrow size={20}/><div><small>{t('preparedKey')}</small><Vector name="k_t" values={m.key}/></div></div>
  <Formula>{F.prepare}</Formula><p>{t('norm')}</p><p>{t('stateLimit')}</p><OriginalCode id="qkNorm"/>
  <h3 data-section-anchor="attention-kda-state-axes">{t('axesTitle')}</h3><div className="ar-question"><strong>{t('axesQuestion')}</strong><p>{t('axesAnswer')}</p></div>
  <p>{t('columns')}</p><div className="am-axis-canvas"><div><small>{t('rows')}</small><Matrix name="S" values={m.state} selectedColumn={m.config.readKey} onColumnSelect={id=>change('readKey',id)}/></div><MathFormula>{String.raw`\times`}</MathFormula><div><small>{t('query')}</small><Vector name="q" values={m.query}/></div><DiagramArrow size={20}/><div><small>{t('read')}</small><Vector name="o=S q" values={m.output}/></div></div>
  <Formula>{F.axes}</Formula><p>{t('axisScope')}</p><p>{t('projection')}</p><Formula>{F.projection}</Formula><p>{t('headCost')}</p><OriginalCode id="stateShape"/>
  <a className="ah-local-link" href="#modelloading?section=modelloading-pools">{t('poolLink')}</a>
 </div>;
}
