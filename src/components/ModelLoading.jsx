import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw,FileCode2,ExternalLink} from 'lucide-react';
import ChapterIcon from './ChapterIcon';
import {useLanguage} from '../lib/LanguageContext';
import {FILES,FOLDERS,RELEASE,PACKAGE_BYTES,hf,source} from './model-loading/model';
import {i18n} from './model-loading/content';
import FileTree from './model-loading/FileTree';
import TensorTree from './model-loading/TensorTree';
import LayerStack from './model-loading/LayerStack';
import CodeBridge from './model-loading/CodeBridge';
import LoadingScene from './model-loading/LoadingScene';
import SafeTensors from './model-loading/SafeTensors';
import {deriveLifecycle,LAST_STEP,RECORDS} from './model-loading/lifecycle';
import StartupScene from './model-loading/StartupScene';
import PoolScene from './model-loading/PoolScene';
import './model-loading/lesson.css';
import './model-loading/ling.css';
function Title({id,n,t,lead}){return <div className="ml-section-title"><span>{n}</span><div><h2 data-section-anchor={id}>{t}</h2><p>{lead}</p></div></div>;}
function preview(file){
 if(file.kind==='config')return JSON.stringify(RELEASE.config,null,2);
 if(file.kind==='shard'&&!file.name.startsWith('model-00001-'))return null;
 if(file.kind==='shard')return JSON.stringify({[RELEASE.records[0].name]:{dtype:'BF16',shape:RELEASE.records[0].shape,data_offsets:RELEASE.records[0].data_offsets}},null,2);
 if(file.kind==='index')return JSON.stringify({metadata:{total_size:PACKAGE_BYTES},weight_map:Object.fromEntries(RELEASE.records.map(r=>[r.name,'model-00001-of-00024.safetensors']))},null,2);
 if(file.name==='tokenizer_config.json')return '{\n  "tokenizer_class": "PreTrainedTokenizerFast"\n}';
 if(file.kind==='code')return file.name.startsWith('configuration')?'class BailingMoeV3Config(PretrainedConfig):\n    def __init__(self, ...):':'class BailingMoeV3ForCausalLM(BailingMoeV3PreTrainedModel, GenerationMixin):\n    self.model = BailingMoeV3Model(config)\n    self.lm_head = nn.Linear(...)';
 return null;
}
export default function ModelLoading(){
 const[lang]=useLanguage(),t=(key,values={})=>{const v=i18n[lang][key];return typeof v==='string'?v.replace(/\{(\w+)\}/g,(_,n)=>values[n]??'{'+n+'}'):v;};
 const[step,setStep]=useState(0),[isPlaying,setPlaying]=useState(false),[missing,setMissing]=useState(false);
 const[packageView,setPackageView]=useState('files'),[fileName,setFileName]=useState('.'),[layer,setLayer]=useState(0),[hint,setHint]=useState(null);
 const m=useMemo(()=>deriveLifecycle(step,missing),[step,missing]),file=[...FILES,...FOLDERS].find(f=>f.name===fileName)||FOLDERS[0];
 const reset=()=>{setStep(0);setPlaying(false);},go=s=>{setStep(s);setPlaying(false);},next=()=>setStep(s=>Math.min(LAST_STEP,s+1));
 useEffect(()=>{if(!isPlaying||m.blocked||m.done)return;const timer=setTimeout(next,m.op==='copy'?1900:1400);return()=>clearTimeout(timer);},[isPlaying,m.blocked,m.done,step]);
 const fileCopy=t('fileSpecific')[file.name]||t('fileDescriptions')[file.kind];
 const children=file.name==='.'?FILES.filter(f=>!f.name.includes('/')&&f.kind!=='shard'):file.isCollection?FILES.filter(f=>f.kind==='shard'):FILES.filter(f=>f.name.startsWith(file.name+'/'));
 const controls=<div className="lg-weight-controls"><div className="lg-local-controls"><strong>{t('lifecycleOps')[m.op]} · {m.record?t('weightNames')[m.record.id]:t('overviewRecord')}</strong><div className="chapter-playback"><button onClick={reset} aria-label={t('reset')}><RotateCcw size={17}/></button><button disabled={m.blocked} onClick={()=>{if(m.done)setStep(0);setPlaying(m.done?true:!isPlaying);}} aria-label={t(isPlaying&&!m.done?'pause':'play')}>{isPlaying&&!m.done?<Pause size={17}/>:<Play size={17}/>}</button><button disabled={m.done||m.blocked} onClick={()=>{setPlaying(false);next();}} aria-label={t('next')}><SkipForward size={17}/></button></div></div>
 <div className="lp-landmarks">{[[0,t('overviewRecord')],...RECORDS.map((r,i)=>[4+i*5,t('weightNames')[r.id]]),[24,t('lifecycleOps').post]].map(([n,label])=><button key={n} disabled={missing&&n>3} aria-pressed={n===24?m.done:n===0?m.index<0:m.index===Math.floor((n-4)/5)&&!m.done} onClick={()=>go(n)}>{label}</button>)}</div>
 <label className="lp-timeline">{t('traceProgress')}<input type="range" min="0" max={missing?3:LAST_STEP} value={m.step} onChange={e=>go(Number(e.target.value))}/><output>{m.step} / {LAST_STEP}</output></label><div className={'lg-caption '+(m.blocked?'blocked':'')} aria-live={isPlaying?'off':'polite'}>{m.blocked?t('blockedNote'):t('lifecycleCopy')[m.op]}</div></div>;
 return <div className="chapter-page ml-page lg-page bg-slate-50 text-slate-800" data-chapter="modelloading"><div className="chapter-layout">
 <header className="chapter-header"><div><h1><ChapterIcon chapter="modelloading"/>{t('title')}</h1><p>{t('subtitle')}</p></div></header>
 <div className="chapter-body ml-body"><p className="ml-lead">{t('lead')}</p>
 <section className="ml-section" data-testid="ml-files"><Title id="modelloading-files" n="01" t={t('fileTitle')} lead={t('fileLead')}/>
 <div className="ml-repo"><a href={hf('config.json')} target="_blank" rel="noreferrer">inclusionAI/Ling-3.0-flash <ExternalLink size={13}/></a><code>{RELEASE.revision.slice(0,8)} · {t('fileCount')}</code></div>
 <div className="ml-tabs ml-package-tabs">{['files','tensors'].map(id=><button key={id} onClick={()=>setPackageView(id)} aria-pressed={packageView===id}>{t(id==='tensors'?'tensorView':'diskView')}</button>)}</div>
 {packageView==='tensors'?<TensorTree t={t}/>:<div className="ml-file-workbench"><FileTree selected={fileName} onSelect={setFileName} t={t}/><article className="ml-file-inspector" data-testid="ml-file-inspector"><small>{t('selectedFile')}</small><h3>{file.name==='.'?'Ling-3.0-flash/':file.name==='@weights'?t('weightFiles'):file.name+(file.isFolder?'/':'')}</h3><dl><dt>{t('purpose')}</dt><dd>{fileCopy[0]}</dd><dt>{t('consumer')}</dt><dd>{fileCopy[1]}</dd></dl>
 {(file.isFolder||file.isCollection)?<div className="ml-folder-summary"><h4>{t('folderContents')}</h4>{children.map(child=><button key={child.name} onClick={()=>setFileName(child.name)}><FileCode2 size={14}/><div><strong>{child.name}</strong><span>{t('fileDescriptions')[child.kind][0]}</span></div></button>)}</div>:preview(file)&&<><h4>{t('payload')}</h4><small>{t('excerptNote')}</small><pre>{preview(file)}</pre></>}
 <a className="ml-source" href={file.isCollection?hf('model.safetensors.index.json'):file.isFolder?hf(file.name==='.'?'':file.name).replace('/blob/','/tree/'):hf(file.name)} target="_blank" rel="noreferrer">{t('openFile')}<ExternalLink size={13}/></a></article></div>}
 <div className="lg-code-section"><p>{t('packageCodeLead')}</p><CodeBridge t={t}/></div></section>
 <section className="ml-section" data-testid="ml-overview"><Title id="modelloading-overview" n="02" t={t('overviewTitle')} lead={t('overviewLead')}/><LayerStack layer={layer} setLayer={setLayer} t={t}/>
 <div className="lg-budget"><h3>{t('hardwareTitle')}</h3><p>{t('hardwareLead')}</p><div><span>{t('packageBytes')}<strong>{(PACKAGE_BYTES/1e9).toFixed(3)} GB</strong></span><span>{t('mainPayload')}<strong>248.829 GB</strong></span><span>{t('perRankAverage')}<strong>{(PACKAGE_BYTES/4/1e9).toFixed(3)} GB</strong></span></div><p className="ml-note">{t('budgetNote')}</p></div></section>
 <section className="ml-section" data-testid="ml-safetensors"><Title id="modelloading-safetensors" n="03" t={t('safeTitle')} lead={t('safeLead')}/><SafeTensors t={t}/><div className="lg-precision"><h3>{t('precisionTitle')}</h3><p>{t('precisionLead')}</p>{t('precisionRows').map(([a,b,c])=><div key={a}><strong>{a}</strong><code>{b}</code><span>{c}</span></div>)}</div></section>
 <section className="ml-section" data-testid="ml-trace"><Title id="modelloading-trace" n="04" t={t('traceTitle')} lead={t('traceLead')}/><LoadingScene model={m} t={t} controls={controls}/><div className="ml-trace-footer"><button className={'ml-fault '+(missing?'active':'')} aria-pressed={missing} onClick={()=>{setMissing(!missing);go(3);}}>{t(missing?'restore':'missing')}</button><a className="ml-source" href={m.source} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13}/></a></div></section>
 <section className="ml-section" data-testid="ml-ready"><Title id="modelloading-ready" n="05" t={t('readyTitle')} lead={t('readyLead')}/><StartupScene t={t}/></section>
 <PoolScene/>
 <section className="ml-section"><Title id="modelloading-debug" n="07" t={t('errorsTitle')} lead={t('errorsLead')}/><div className="ml-bugs">{t('bugs').map(([question,answer],i)=><article key={i}><span>{String(i+1).padStart(2,'0')}</span><div><h3>{question}</h3>{hint===i&&<p>{answer}</p>}</div><button aria-expanded={hint===i} onClick={()=>setHint(hint===i?null:i)}>{t(hint===i?'hideHint':'hint')}</button></article>)}</div></section>
 <section className="ml-section ml-sources"><Title id="modelloading-sources" n="08" t={t('sourcesTitle')} lead={t('sourcesLead')}/><div>{[[hf('config.json'),'configSource'],[hf('model.safetensors.index.json'),'indexSource'],[source('models/bailing_moe_v3.py',1358),'modelSource'],[source('mem_cache/kv_cache_configurator.py',594),'poolSource']].map(([url,key])=><a key={key} href={url} target="_blank" rel="noreferrer">{t(key)}<ExternalLink size={13}/></a>)}</div><nav><a href="#scheduler">{t('nextScheduler')}</a><a href="#llm">{t('nextInference')}</a><a href="#parallel">{t('nextParallel')}</a></nav></section>
 </div></div></div>;
}
