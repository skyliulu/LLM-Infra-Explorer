import React,{useId,useState} from 'react';
import {ExternalLink,Maximize2,Minimize2,FileBox,Server} from 'lucide-react';
import {DiagramArrowMarker} from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {hf} from './model';
import {ParameterRegion} from './WeightPrimer';
import {RECORDS,filename,placement} from './lifecycle';
import {usePhoneLayout} from '../diagram/DiagramViewport';
import PhoneLoadingMap from './PhoneLoadingMap';
const shapeLatex=shape=>String.raw`[${shape.join(',\\;')}]`;
const gpuGeometry=rank=>({x:724+(rank%4)*82,y:(rank<8?149:426)+(Math.floor(rank%8/4))*117,w:76,h:104});
const path=(x1,y1,x2,y2)=>y1===y2?`M${x1} ${y1}H${x2}`:`M${x1} ${y1}H${x1+12}Q${x1+20} ${y1} ${x1+20} ${y1+(y2>y1?8:-8)}V${y2+(y2>y1?-8:8)}Q${x1+20} ${y2} ${x1+28} ${y2}H${x2}`;
const files=[{id:'config',name:'config.json',note:'configFileNote',y:99},{id:'index',name:'model.safetensors.index.json',note:'indexFileNote',y:212},{id:'f1',name:filename(1),note:'qFileNote',y:325},{id:'f2',name:filename(2),note:'expertFileNote',y:438},{id:'f94',name:filename(94),note:'embedFileNote',y:551}];
function Actor({x=249,y,h=91,title,code,note,active,t}){return <div className={`ml-map-actor ${active?'active':''}`} style={{left:x,top:y,width:210,height:h}}><strong>{title}</strong><code>{code}</code><span>{t(note)}</span></div>;}
function ObjectBox({y,h=91,title,active,children,t}){return <div className={`ml-map-object ${active?'active':''}`} style={{left:492,top:y,width:174,height:h}}><small>{t(title)}</small>{children}</div>;}
export default function LoadingScene({model,t,controls}){
 const phone=usePhoneLayout();
 const[rank,setRank]=useState(1),[expanded,setExpanded]=useState(false);
 const uid=useId().replace(/:/g,''),marker=`ml-arrow-${uid}`;
 const {op,record,blocked}=model,r=record||RECORDS[0],local=placement(r,rank);
 const activeFile=op==='config'?'config':op==='index'?'index':record&&op==='read'?`f${record.file}`:null;
 const targets=model.ranks.filter(g=>op==='construct'||(op==='copy'&&g.receiving)).map(g=>g.rank);
 const copyPath=n=>{const g=gpuGeometry(n),y=g.y-16;return `M666 611H679Q689 611 689 601V${y+8}Q689 ${y} 697 ${y}H${g.x+g.w/2-8}Q${g.x+g.w/2} ${y} ${g.x+g.w/2} ${y+8}V${g.y-1}`;};
 const routes=[
 {id:'config',d:path(212,137,248,137),on:op==='config'},
 {id:'config-object',d:'M459 144H491',on:op==='config'},
 {id:'construct-input',d:'M576 190V205Q576 213 568 213H482Q474 213 474 221V261Q474 269 466 269H460',on:op==='construct'},
 {id:'construct-object',d:'M459 294H491',on:op==='construct'},
 ...files.filter(f=>f.id!=='config').map(f=>({id:f.id,d:path(212,f.y+38,248,446),on:activeFile===f.id&&!blocked})),
 {id:'read-object',d:'M459 447H491',on:op==='read'},
 {id:'cpu-match',d:'M576 505V523Q576 531 568 531H359Q351 531 351 539V549',on:op==='match'},
 {id:'match-local',d:'M459 611H491',on:op==='match'||op==='partition'},
 ];
 return <div className={expanded?'ml-map-overlay':''} role={expanded?'dialog':undefined} aria-modal={expanded||undefined} aria-label={expanded?t('traceTitle'):undefined}>
 <div className="ml-lifecycle-workbench">
 {controls}<div className="ml-map-toolbar"><div><strong>{t('topology')}</strong><span>{t('dpMeaning')}</span>{record&&<small className="ml-current-meaning">{t('weightNames')[r.id]} · {t('weightRoles')[r.id]}</small>}</div><button onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>} {t(expanded?'closeGraph':'expandGraph')}</button></div>
 {phone&&!expanded?<PhoneLoadingMap model={model} record={r} files={files} rank={rank} setRank={setRank} activeFile={activeFile} t={t}/>:<div className="ml-map-scroll" tabIndex={0} aria-label={t('traceTitle')}>
 <div className="ml-loading-map" data-op={op} style={{'--record-color':r.color}}>
 <div className="ml-map-heading" style={{left:18}}>{t('graphFiles')}</div><div className="ml-map-heading" style={{left:249}}>{t('graphActors')}</div><div className="ml-map-heading" style={{left:724}}>{t('graphDevices')}</div>
 <div className="ml-map-orchestrator"><code>DefaultModelLoader.load_model</code><span>{t('orchestrator')}</span></div>
 <svg className="ml-map-wires" width="1080" height="714" aria-hidden="true"><defs><DiagramArrowMarker id={marker}/></defs>
 {routes.map(route=><g key={route.id} className={route.on?'flow-active':'flow-pending'}><path d={route.d} markerEnd={`url(#${marker})`}/>{route.on&&!blocked&&<circle key={`${route.id}-${model.step}`} r="4" fill="currentColor" stroke="none"><animateMotion dur="1.1s" path={route.d} fill="freeze"/></circle>}</g>)}
 <g className="flow-pending"><path d="M666 611H679Q689 611 689 601V133"/>{[0,1,2,3].map(row=>{const y=gpuGeometry(row*4).y-16;return <g key={row}><path d={`M689 ${y}H1008`}/>{[0,1,2,3].map(col=>{const g=gpuGeometry(row*4+col);return <path key={col} d={`M${g.x+38} ${y}V${g.y-1}`} markerEnd={`url(#${marker})`}/>;})}</g>;})}</g>
 {targets.length>0&&<g className="flow-active"><path d={op==='construct'?'M666 294H681Q689 294 689 286V133 M681 294Q689 294 689 302V527':`M666 611H679Q689 611 689 601V${Math.min(...targets.map(n=>gpuGeometry(n).y))-16}`}/>{[0,1,2,3].map(row=>{const members=targets.filter(n=>Math.floor(n/4)===row);if(!members.length)return null;const y=gpuGeometry(row*4).y-16;return <g key={row}><path d={`M689 ${y}H${Math.max(...members.map(n=>gpuGeometry(n).x+38))}`}/>{members.map(n=>{const g=gpuGeometry(n);return <g key={n}><path d={`M${g.x+38} ${y}V${g.y-1}`} markerEnd={`url(#${marker})`}/>{op==='copy'&&<circle key={`${n}-${model.step}`} r="4" fill="currentColor" stroke="none"><animateMotion dur="1.3s" path={copyPath(n)} fill="freeze"/></circle>}</g>;})}</g>;})}</g>}

 </svg>
 {files.map(f=><a key={f.id} className={`ml-map-file ${activeFile===f.id?'active':''} ${blocked&&f.id==='f94'?'error':''}`} style={{left:18,top:f.y,width:194,height:77}} href={hf(f.name)} target="_blank" rel="noreferrer"><FileBox size={14}/><code>{f.name}</code><span>{t(f.note)}</span></a>)}
 <Actor y={99} title="ModelConfig / KimiK3Config" code={'hf_transformers/config.py\nget_config(...)'} note="configAction" active={op==='config'} t={t}/>
 <ObjectBox y={99} title="configObject" active={op==='config'} t={t}><code>architectures<br/>text_config / vision_config<br/>quantization_config</code></ObjectBox>
 <Actor y={238} h={115} title="_initialize_model" code={'ModelRegistry (models/registry.py)\nKimiK3ForConditionalGeneration\n(models/kimi_k3.py) .__init__'} note="constructAction" active={op==='construct'} t={t}/>
 <ObjectBox y={238} h={115} title="moduleObject" active={op==='construct'} t={t}><div className="ml-empty-slots">{model.ranks[rank].records.map(x=><i key={x.id} style={x.committed?{background:x.color,color:'#fff',borderColor:x.color}:undefined}>{x.label}{x.committed?' ✓':''}</i>)}</div><span>{t(model.step<2?'storagePlan':model.step>=8?'writeStatusOnGpu':'emptyParameter')}</span></ObjectBox>
 <Actor y={401} h={104} title={op==='index'?'DefaultModelLoader':'Safetensors iterator'} code={op==='index'?'_prepare_weights(...)\nfilter_duplicate_safetensors_files\njson.load(index)':'model_loader/weight_utils.py\nsafe_open(device="cpu")\nget_tensor(name)'} note={op==='index'?'indexAction':'readAction'} active={op==='read'||op==='index'} t={t}/>
 <ObjectBox y={401} h={104} title="cpuObject" active={op==='read'} t={t}>{model.cpuVisible?<><code>{r.label} · {r.dtype}</code><MathFormula>{shapeLatex(r.shape)}</MathFormula>{r.scaleShape&&<code>scale U8 [3072,112]</code>}<div className="ml-cpu-matrix">{Array.from({length:16},(_,i)=><i key={i}/>)}</div></>:<span>{t(op==='post'?'cpuFinished':'cpuWaiting')}</span>}</ObjectBox>
 <Actor y={550} h={127} title={op==='post'?'quant_method':'K3.load_weights'} code={op==='post'?'process_weights_after_loading\n(module) → backend layout':`K3 outer → language_model\n${r.id==='expert'?'FusedMoE':r.id==='embed'?'VocabParallelEmbedding':'MergedColumnParallelLinear'}\n.weight_loader(...) → copy_`} note={op==='post'?'postAction':'matchAction'} active={['match','partition','copy','commit','post'].includes(op)} t={t}/>
 <ObjectBox y={550} h={127} title="localObject" active={['partition','copy','commit'].includes(op)} t={t}>{model.mapped?<><code>{r.slot}</code>{model.partitioned?<><span>{r.id==='expert'?t('expertOwnerLine'):'TP rank r'}</span><div className="ml-local-slices">{Array.from({length:16},(_,i)=><i key={i} style={{opacity:r.id==='expert'&&i!==1?.12:1}}>{i}</i>)}</div></>:<span>{t('partitionPending')}</span>}</>:<span>{t('localWaiting')}</span>}</ObjectBox>
 <div className="ml-map-dp"><strong>DP 0</strong><span>{t('dpMeaning')}</span></div>
 {[0,1].map(node=><div key={node} className="ml-map-node" style={{left:711,top:node===0?102:379,width:353,height:270}}><h4><Server size={13}/>{t('node')} {node} · 8 × H20 3e</h4></div>)}
 {model.ranks.map(g=>{const geometry=gpuGeometry(g.rank);return <button key={g.rank} className={`ml-map-gpu ${rank===g.rank?'selected':''} ${g.receiving?'receiving':''}`} style={{left:geometry.x,top:geometry.y,width:geometry.w,height:geometry.h}} onClick={()=>setRank(g.rank)} aria-pressed={rank===g.rank} data-rank={g.rank} data-written={g.records.filter(x=>x.committed).length} aria-label={`${t('node')} ${g.node} · GPU ${g.gpu} · rank ${g.rank}`}><strong>rank {g.rank}</strong><small>GPU {g.gpu} · TP {g.rank}</small><div>{g.records.map(x=><span key={x.id} title={t('weightNames')[x.id]} style={{'--slot-color':x.color}} className={x.committed?'written':!x.owned?'not-owned':''}>{x.id==='expert'?'E56':x.label}<b>{x.committed?'✓':!x.owned?'—':'·'}</b></span>)}</div><small>{g.allocated?t('allocatedShort'):t('unallocatedShort')}</small></button>;})}
 <div className="ml-map-bottom">{t('inspectRank')} · EP rank = TP rank · PP rank 0</div>
 </div></div>}
 <div className="ml-map-footnote"><span>{t('perRankNote')}</span><span>{t('scrollGraph')}</span></div>
 <div className="ml-map-inspector" data-testid="ml-destination"><header><strong>{t('inspectTitle')} · {t('node')} {Math.floor(rank/8)} / GPU {rank%8} / rank {rank}</strong><span>DP 0 · TP {rank} · EP {rank} · PP 0</span></header><div className="ml-destination-grid"><div><small>{t('globalTensor')}</small><code>{r.name}</code><MathFormula>{shapeLatex(r.shape)}</MathFormula>{r.scaleShape&&<code>{r.name.replace('weight_packed','weight_scale')} · U8 [3072,112]</code>}<small>{t('nativeTensor')}</small>{model.mapped?<><code>{r.target}{local.owned&&<><br/>{r.slot}</>}</code>{r.id==='expert'&&<code>{r.scaleTarget}{local.owned&&<><br/>w13_scale[local 0, w1]</>}</code>}</>:<span>{t('mappingPending')}</span>}</div><div>{!model.partitioned?<p>{t('partitionPending')}</p>:<>{r.id==='expert'?<><MathFormula>{String.raw`896/16=56,\quad \mathrm{rank}\ ${rank}: [${rank*56},\;${(rank+1)*56})`}</MathFormula><p>{t(local.owned?'expertDetail':'expertSkip')}</p>{local.owned&&<code>packed [3072,1792] · 5.25 MiB<br/>scale [3072,112] · 0.328125 MiB</code>}</>:<><small>{t(r.axis)}</small><MathFormula>{String.raw`[${local.start},\;${local.end})\ \longmapsto\ [0,\;${local.shape[0]})`}</MathFormula><p>{t('rowNumbers')}</p><span>{t('allColumns')}</span></>}<div className="ml-destination-values"><span>{t('localShape')}<MathFormula>{shapeLatex(local.owned?local.shape:[0])}</MathFormula></span><span>{t('localSize')}<strong>{local.bytes/1048576} MiB</strong></span></div></>}</div></div></div>
 <ParameterRegion record={r} owned={local.owned} committed={model.ranks[rank].records.find(x=>x.id===r.id).committed} t={t}/><p className="ml-note">{t('topologyNote')} {t('graphScope')}</p>
 </div></div>;
}
