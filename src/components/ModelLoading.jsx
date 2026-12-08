import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw,FileCode2,ExternalLink,AlertCircle} from 'lucide-react';
import ChapterIcon from './ChapterIcon';
import {DiagramConnector} from './diagram/DiagramArrow';
import {MathFormula} from './linear-attention/MathFormula';
import {useLanguage} from '../lib/LanguageContext';
import {FILES,FOLDERS,hf,source} from './model-loading/model';
import {i18n,previews} from './model-loading/content';
import FileTree from './model-loading/FileTree';
import TensorTree from './model-loading/TensorTree';
import LayerStack from './model-loading/LayerStack';
import CodeBridge from './model-loading/CodeBridge';
import LoadingScene from './model-loading/LoadingScene';
import SafeTensors from './model-loading/SafeTensors';
import {deriveLifecycle,LAST_STEP,RECORDS} from './model-loading/lifecycle';
import HardwareBudget from './model-loading/HardwareBudget';
import QuantizedLoad from './model-loading/QuantizedLoad';
import StartupScene from './model-loading/StartupScene';
import {WeightPrimer} from './model-loading/WeightPrimer';
import './model-loading/lesson.css';

const CONFIG_TEXT={text:'text_config\n  num_hidden_layers: 93\n  hidden_size: 7168\n  num_experts: 896\n  num_experts_per_token: 16\n  first_k_dense_replace: 1',visual:'vision_config\n  vt_num_hidden_layers: 27\n  vt_hidden_size: 1024\n  text_hidden_size: 7168\n  patch_size: 14',quant:'text_config.quantization_config\n  quant_method: compressed-tensors\n  format: mxfp4-pack-quantized\n  group_size: 32\n  num_bits: 4\n  scale_dtype: torch.uint8'};
function Title({id,n,t,lead}){return <div className="ml-section-title"><span>{n}</span><div><h2 data-section-anchor={id}>{t}</h2><p>{lead}</p></div></div>;}

export default function ModelLoading(){
 const[lang]=useLanguage(),t=key=>i18n[lang][key];
 const[step,setStep]=useState(0),[isPlaying,setPlaying]=useState(false),[missing,setMissing]=useState(false);
 const[packageView,setPackageView]=useState('tensors'),[fileName,setFileName]=useState('.'),[configPart,setConfigPart]=useState('text'),[layer,setLayer]=useState(0),[hint,setHint]=useState(null);
 const model=useMemo(()=>deriveLifecycle(step,missing),[step,missing]);
 const file=[...FILES,...FOLDERS].find(f=>f.name===fileName)||FILES[0];
 const reset=()=>{setStep(0);setPlaying(false);};
 const go=s=>{setStep(s);setPlaying(false);};
 const handleNextStep=()=>{setStep(s=>Math.min(LAST_STEP,s+1));};
 const togglePlay=()=>{if(model.blocked)return;if(model.done){setStep(0);setPlaying(true);return;}setPlaying(v=>!v);};
 useEffect(()=>{if(!isPlaying||model.blocked||model.done)return;const timer=setTimeout(handleNextStep,model.op==='copy'?2300:1800);return()=>clearTimeout(timer);},[isPlaying,model.blocked,model.done,step]);
 const playback=<div className="ml-map-playback">    <div className="ml-controls ml-fleet-controls"><span>{t('lifecycleOps')[model.op]} · {model.record?t('weightNames')[model.record.id]:t('overviewRecord')}</span>
     <div className="chapter-playback"><button onClick={reset} aria-label={t('reset')} title={t('reset')}><RotateCcw size={17}/></button><button onClick={togglePlay} disabled={model.blocked} aria-label={isPlaying&&!model.done?t('pause'):t('play')} title={isPlaying&&!model.done?t('pause'):t('play')}>{isPlaying&&!model.done?<Pause size={17}/>:<Play size={17}/>}</button><button onClick={()=>{setPlaying(false);handleNextStep();}} disabled={model.done||model.blocked} aria-label={t('next')} title={t('next')}><SkipForward size={17}/></button></div>
    </div>
    <div className="ml-lifecycle-jumps">{[[0,'overviewRecord'],...RECORDS.map((r,i)=>[4+i*5,r.id]),[24,'post']].map(([n,label])=><button key={n} aria-pressed={label==='post'?model.done:n===0?model.index<0:model.index===Math.floor((n-4)/5)&&!model.done} disabled={missing&&n>3} onClick={()=>go(n)}>{label==='post'?t('lifecycleOps').post:label==='overviewRecord'?t(label):t('weightNames')[label]}</button>)}</div>
    <label className="ml-lifecycle-slider">{t('traceProgress')}<input type="range" min="0" max={missing?3:LAST_STEP} value={model.step} onChange={e=>go(Number(e.target.value))}/><output>{model.step} / {LAST_STEP}</output></label>
    <div className="ml-stage-copy" aria-live="polite">{model.blocked?<><AlertCircle size={18}/><span>{t('blockedNote')}</span></>:<p>{t('lifecycleCopy')[model.op]}</p>}</div>
</div>;
 return <div className="chapter-page ml-page bg-slate-50 text-slate-800" data-chapter="modelloading"><div className="chapter-layout">
  <header className="chapter-header"><div><h1><ChapterIcon chapter="modelloading"/>{t('title')}</h1><p>{t('subtitle')}</p></div></header>
  <div className="chapter-body ml-body">
   <p className="ml-lead">{t('lead')}</p>
   <section className="ml-section" data-testid="ml-files"><Title id="modelloading-files" n="01" t={t('fileTitle')} lead={t('fileLead')}/>
    <div className="ml-repo"><a href={hf('config.json')} target="_blank" rel="noreferrer">moonshotai/Kimi-K3 <ExternalLink size={13}/></a><code>0352df43 · {t('fileCount')}</code></div>
    <div className="ml-tabs ml-package-tabs">{['tensors','files'].map(id=><button key={id} onClick={()=>setPackageView(id)} aria-pressed={packageView===id}>{t(id==='tensors'?'tensorView':'diskView')}</button>)}<span>{t('twoDirectoryViews')}</span></div>
    {packageView==='tensors'?<TensorTree t={t}/>:<div className="ml-file-workbench"><FileTree selected={fileName} onSelect={setFileName} t={t}/>
     <article className="ml-file-inspector" data-testid="ml-file-inspector"><small>{t('selectedFile')}</small><h3>{file.name==='.'?'Kimi-K3/':file.name==='@weights'?t('weightFiles'):file.name+(file.isFolder?'/':'')}</h3><dl><dt>{t('purpose')}</dt><dd>{t('fileDescriptions')[file.kind][0]}</dd><dt>{t('consumer')}</dt><dd>{t('fileDescriptions')[file.kind][1]}</dd></dl>
      {(file.isFolder||file.isCollection)&&<div className="ml-folder-summary"><h4>{t('folderContents')}</h4>{(file.name==='.'?['config.json','tokenizer_config.json','preprocessor_config.json','modeling_kimi_k3.py','model.safetensors.index.json'].map(n=>FILES.find(f=>f.name===n)):file.isCollection?FILES.filter(f=>f.kind==='shard').filter((_,i)=>i===0||i===95):FILES.filter(f=>f.name.startsWith(file.name+'/'))).map(child=><button key={child.name} onClick={()=>setFileName(child.name)}><FileCode2 size={14}/><div><strong>{child.name}</strong><span>{t('fileDescriptions')[child.kind][0]}</span></div></button>)}</div>}
      {(previews[file.kind]||file.kind==='shard')&&<><h4>{t('payload')}</h4><pre>{file.kind==='shard'&&!file.name.startsWith('model-00001-')?'Safetensors: { name, dtype, shape, data_offsets }':previews[file.kind]}</pre></>}
      <a className="ml-source" href={file.isCollection?hf('model.safetensors.index.json'):file.isFolder?hf(file.name==='.'?'':file.name).replace('/blob/','/tree/'):hf(file.name)} target="_blank" rel="noreferrer">{t('openFile')}<ExternalLink size={13}/></a>
     </article></div>}
    <details className="ml-package-code"><summary data-section-anchor="modelloading-config">{t('packageCode')}</summary><p>{t('packageCodeLead')}</p>
    <CodeBridge t={t}/>
    <div className="ml-tabs">{['text','visual','quant'].map(p=><button key={p} onClick={()=>setConfigPart(p)} aria-pressed={configPart===p}>{t(p)}</button>)}</div>
    <div className="ml-construction"><div className="ml-config-input"><code>config.json</code><pre>{CONFIG_TEXT[configPart]}</pre></div><DiagramConnector length={30} className="ml-cross-arrow"/><div className="ml-built"><small>{t('native')}</small><code>KimiK3ForConditionalGeneration</code><div className="ml-components"><div className={configPart==='text'?'selected':''}><code>language_model</code><span>{t('decoderCount')}</span></div><div className={configPart==='visual'?'selected':''}><code>vision_tower</code><span>MoonViT3d</span></div><div className={configPart==='visual'?'selected':''}><code>mm_projector</code><span>{t('patchMerge')}</span><MathFormula>{String.raw`4096\to4096\to7168`}</MathFormula></div></div></div></div>
    <p className="ml-note">{t(configPart==='text'?'constructorNote':configPart==='visual'?'visionNote':'quantNote')}</p>
    <p>{t(configPart==='quant'?'quantData':'nativeNote')}</p><a className="ml-source" href={source('models/kimi_k3.py',4430)} target="_blank" rel="noreferrer">KimiK3ForConditionalGeneration.__init__<ExternalLink size={13}/></a>
    </details>
   </section>
   <section className="ml-section" data-testid="ml-overview"><Title id="modelloading-overview" n="02" t={t('overviewTitle')} lead={t('overviewLead')}/><LayerStack layer={layer} setLayer={setLayer} t={t}/><HardwareBudget t={t}/></section>
   <section className="ml-section" data-testid="ml-safetensors"><Title id="modelloading-safetensors" n="03" t={t('safeSection')} lead={t('safeSectionLead')}/><SafeTensors t={t}/><QuantizedLoad t={t}/></section>
   <section className="ml-section" data-testid="ml-trace"><Title id="modelloading-trace" n="04" t={t('traceTitle')} lead={t('traceLead')}/>
    <WeightPrimer t={t}/>
    <LoadingScene model={model} t={t} controls={playback}/>
    <div className="ml-trace-footer"><button className={missing?'ml-fault active':'ml-fault'} aria-pressed={missing} onClick={()=>{setMissing(v=>!v);reset();setStep(3);}}>{missing?t('restore'):t('missing')}</button><a className="ml-source" href={model.source} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13}/></a></div>
   </section>
   <section className="ml-section" data-testid="ml-ready"><Title id="modelloading-ready" n="05" t={t('readyTitle')} lead={t('readyLead')}/>
    <StartupScene t={t}/>
   </section>
   <section className="ml-section"><Title id="modelloading-debug" n="06" t={t('errorsTitle')} lead={t('errorsLead')}/><div className="ml-bugs">{t('bugs').map(([question,answer],i)=><article key={i}><span>{String(i+1).padStart(2,'0')}</span><div><h3>{question}</h3>{hint===i&&<p>{answer}</p>}</div><button aria-expanded={hint===i} onClick={()=>setHint(hint===i?null:i)}>{t(hint===i?'hideHint':'hint')}</button></article>)}</div></section>
   <section className="ml-section ml-sources"><Title id="modelloading-sources" n="07" t={t('sourcesTitle')} lead={t('sourcesLead')}/><div>{[[hf('config.json'),'readConfig'],[hf('model.safetensors.index.json'),'readIndex'],[source('models/kimi_k3.py',4375),'readImpl'],[source('model_loader/loader.py',1053),'readLoader']].map(([url,key])=><a key={key} href={url} target="_blank" rel="noreferrer">{t(key)}<ExternalLink size={13}/></a>)}</div><nav><a href="#scheduler">{t('nextScheduler')}</a><a href="#llm">{t('nextInference')}</a><a href="#parallel">{t('nextParallel')}</a></nav></section>
  </div>
 </div></div>;
}
