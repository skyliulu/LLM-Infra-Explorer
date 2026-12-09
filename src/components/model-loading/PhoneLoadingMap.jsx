import React,{useLayoutEffect,useRef} from 'react';
import {Server} from 'lucide-react';
import {ArrowDown} from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {hf} from './model';
import {placement} from './lifecycle';

function LoaderStage({active, title, children}) {return <article data-active={active}><details open={active}><summary>{title}</summary>{children}</details></article>;}

const shape = value => String.raw`[${value.join(',\\;')}]`;

// The same lifecycle snapshot and selected rank drive both desktop and phone views.
export default function PhoneLoadingMap({model, record, files, rank, setRank, activeFile, t}) {
  const root=useRef(null),lastRank=useRef(rank);
  useLayoutEffect(()=>{
    if(lastRank.current===rank)return;lastRank.current=rank;
    const card=root.current?.querySelector(`[data-rank="${rank}"]`),result=root.current?.querySelector('.ml-phone-rank-result'),toolbar=document.querySelector('.ml-map-playback');
    if(!card||!result)return;
    const top=card.getBoundingClientRect().top,bottom=result.getBoundingClientRect().bottom,safe=(toolbar?.getBoundingClientRect().bottom||52)+10;
    if(top<safe||bottom>window.innerHeight-16)window.scrollBy({top:top-safe,behavior:'instant'});
  },[rank]);
  const {op, blocked} = model;
  const slots = model.ranks[rank].records;
  const local=placement(record,rank);
  const currentFile=files.find(file=>file.id===activeFile)||files.find(file=>file.id===`f${record.file}`)||files[0];
  const loader = record.id === 'expert' ? 'FusedMoE' : record.id === 'embed' ? 'VocabParallelEmbedding' : 'MergedColumnParallelLinear';
  return <div ref={root} className="ml-phone-map" data-testid="ml-phone-map" data-op={op}>
    <div className="ml-phone-files">
      <h3>{t('graphFiles')}</h3>
      <a href={hf(currentFile.name)} target="_blank" rel="noreferrer"><code>{currentFile.name}</code><span>{t(currentFile.note)}</span></a>
      <details><summary>{t('graphFiles')} · {files.length}</summary>{files.map(file => <a href={hf(file.name)} target="_blank" rel="noreferrer" key={file.id} data-active={activeFile === file.id} data-error={blocked && file.id === 'f94'}><code>{file.name}</code><span>{t(file.note)}</span></a>)}</details>
    </div>
    <ArrowDown/>
    <div className="ml-phone-loader" aria-label={t('graphActors')}>
      <LoaderStage active={op === 'config'} title="ModelConfig / KimiK3Config"><code>get_config(config.json)</code><p>{t('configAction')}</p><small>{t('configObject')}</small><code>architectures · text_config · quantization_config</code></LoaderStage>
      <ArrowDown/>
      <LoaderStage active={op === 'construct'} title="ModelRegistry → _initialize_model"><code>KimiK3ForConditionalGeneration.__init__</code><p>{t('constructAction')}</p><small>{t('moduleObject')}</small><div className="ml-empty-slots">{slots.map(slot => <i key={slot.id} style={slot.committed ? {background: slot.color, color: '#fff', borderColor: slot.color} : undefined}>{slot.label}{slot.committed ? ' ✓' : ''}</i>)}</div></LoaderStage>
      <ArrowDown/>
      <LoaderStage active={op === 'index' || op === 'read'} title={op === 'index' ? 'DefaultModelLoader' : 'Safetensors iterator'}><code>{op === 'index' ? '_prepare_weights(index.json)' : 'safe_open(device="cpu") → get_tensor(name)'}</code><p>{t(op === 'index' ? 'indexAction' : 'readAction')}</p><small>{t('cpuObject')}</small>{model.cpuVisible ? <><code>{record.name} · {record.dtype}</code><MathFormula>{shape(record.shape)}</MathFormula>{record.scaleShape && <MathFormula>{shape(record.scaleShape)}</MathFormula>}</> : <span>{t(op === 'post' ? 'cpuFinished' : 'cpuWaiting')}</span>}</LoaderStage>
      <ArrowDown/>
      <LoaderStage active={['match', 'partition', 'copy', 'commit', 'post'].includes(op)} title={op === 'post' ? 'quant_method' : 'K3.load_weights'}><code>{op === 'post' ? 'process_weights_after_loading(module)' : `${loader}.weight_loader → copy_`}</code><p>{t(op === 'post' ? 'postAction' : 'matchAction')}</p><small>{t('localObject')}</small>{model.mapped ? <><code>{record.slot}</code><span>{t(model.partitioned ? record.id === 'expert' ? 'expertOwnerLine' : 'allColumns' : 'partitionPending')}</span></> : <span>{t('localWaiting')}</span>}</LoaderStage>
    </div>
    <ArrowDown/>
    <div className="ml-phone-fleet"><h3>{t('graphDevices')} · DP 0</h3><p>{t('dpMeaning')}</p>
      {[0, 1].map(node => <section key={node} className="ml-phone-machine"><h4><Server size={15}/>{t('node')} {node} · 8 × H20 3e</h4><div className="ml-phone-ranks">
        {model.ranks.filter(gpu => gpu.node === node).map(gpu => <React.Fragment key={gpu.rank}><button type="button" key={gpu.rank} className={`ml-phone-gpu ${gpu.receiving ? 'receiving' : ''}`} onClick={() => setRank(gpu.rank)} aria-pressed={rank === gpu.rank} aria-label={`${t('node')} ${node} · GPU ${gpu.gpu} · rank ${gpu.rank}`} data-rank={gpu.rank} data-written={gpu.records.filter(slot => slot.committed).length}>
          <strong>rank {gpu.rank}</strong><small>GPU {gpu.gpu} · TP {gpu.rank}</small><div>{gpu.records.map(slot => <span key={slot.id} className={slot.committed ? 'written' : !slot.owned ? 'not-owned' : ''} style={{'--slot-color': slot.color}}>{slot.id === 'expert' ? 'E56' : slot.label}<b>{slot.committed ? '✓' : !slot.owned ? '—' : '·'}</b></span>)}</div><small>{t(gpu.allocated ? 'allocatedShort' : 'unallocatedShort')}</small>
        </button>{rank===gpu.rank&&<div className="ml-phone-rank-result" aria-live="polite"><strong>{t('inspectTitle')} · rank {rank}</strong>{model.partitioned?<><code>{record.target}{local.owned?` · ${record.slot}`:''}</code><MathFormula>{shape(local.owned?local.shape:[0])}</MathFormula><span>{t('localSize')}: {local.bytes/1048576} MiB</span>{record.id==='expert'&&<p>{t(local.owned?'expertDetail':'expertSkip')}</p>}</>:<p>{t('partitionPending')}</p>}</div>}</React.Fragment>)}
      </div></section>)}
    </div>
  </div>;
}
