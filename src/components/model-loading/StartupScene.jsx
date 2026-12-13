import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw,Check,ExternalLink} from 'lucide-react';
import {DiagramConnector} from '../diagram/DiagramArrow';
import {useExperimentState} from '../../lib/ExperimentContext';
import {deriveStartup,STARTUP_LAST} from './startup';
const fields=['weights','pools','backend','execution','reported'];
export default function StartupScene({t}){
 const[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[delay,setDelay]=useState(false);
 const[graphs,setGraphs]=useExperimentState('ModelLoading.startupGraphs',true);
 const m=useMemo(()=>deriveStartup(step,graphs,delay),[step,graphs,delay]);
 const next=()=>setStep(s=>Math.min(STARTUP_LAST,s+1));
 useEffect(()=>{if(!playing||m.done||m.blocked)return;const timer=setTimeout(next,1400);return()=>clearTimeout(timer);},[playing,m.done,m.blocked,step]);
 return <div className="lg-startup" data-testid="ml-startup" data-step={m.step} data-up={m.up}>
 <small>{t('startupEntry')}</small><pre className="lg-command">python -m sglang.launch_server \{'\n'}  --model-path /models/Ling-3.0-flash \{'\n'}  --tp-size 4 --ep-size 4 --disable-shared-experts-fusion</pre>
 <div className="lg-local-controls"><label><input type="checkbox" checked={graphs} onChange={e=>{setGraphs(e.target.checked);setPlaying(false);}}/>{t('startupGraphs')}</label><div className="chapter-playback"><button onClick={()=>{setStep(0);setPlaying(false);setDelay(false);}} aria-label={t('startupReset')}><RotateCcw size={16}/></button><button disabled={m.blocked} onClick={()=>{if(m.done)setStep(0);setPlaying(m.done?true:!playing);}} aria-label={t(playing&&!m.done?'startupPause':'startupPlay')}>{playing&&!m.done?<Pause size={16}/>:<Play size={16}/>}</button><button disabled={m.done||m.blocked} onClick={()=>{setPlaying(false);next();}} aria-label={t('startupNext')}><SkipForward size={16}/></button></div></div>
 <label className="lp-timeline">{t('startupRun')}<input type="range" min="0" max={delay?8:STARTUP_LAST} value={m.step} onChange={e=>{setStep(Number(e.target.value));setPlaying(false);}}/><output>{m.step} / {STARTUP_LAST}</output></label>
 <div className={'lg-caption '+(m.blocked?'blocked':'')} aria-live="polite"><strong>{t('startupStage')[m.step]}</strong><p>{m.blocked?t('startupBlocked'):t('startupDetails')[m.step]}</p></div>
 <div className="lg-startup-path" data-ready-reports={m.step===8}><article className="lg-parent"><h3>{t('startupParent')}</h3><code>ServerArgs → TokenizerManager</code><span>{m.localReplies} / 4 · {t('startupResources')[4]}</span><strong className={m.up?'lg-ready':''}>{t(m.up?'startupUp':m.listener?'startupHttpOn':'startupHttpOff')}</strong></article><DiagramConnector length={30} className="lg-cross"/>
 <div className="lg-workers"><h3>{t('startupWorker')} · TP4 / EP4</h3><div className="lg-worker-table"><div><strong>GPU / rank</strong>{t('startupResources').map(x=><small key={x}>{x}</small>)}</div>{m.ranks.map(r=><div key={r.rank} data-startup-rank={r.rank} className={r.spawned?'spawned':''}><strong>{r.gpu} / {r.rank}</strong>{fields.map((f,i)=><span key={f} className={r[f]?'complete':''} aria-label={t('startupResources')[i]+': '+r[f]}>{r[f]?<Check size={15}/>:<i/>}</span>)}</div>)}</div><small>{t(m.step>=5?'startupCapacity':'startupNoPools')}</small></div></div>
 <div className="ml-trace-footer"><button className={'ml-fault '+(delay?'active':'')} aria-pressed={delay} onClick={()=>{setDelay(!delay);setStep(8);setPlaying(false);}}>{t(delay?'startupRestore':'startupDelay')}</button><a className="ml-source" href={m.source} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={12}/></a><a href="#modelloading?section=modelloading-pools">{t('startupPools')}</a></div><p className="ml-note">{t('startupBoundary')}</p></div>;
}
