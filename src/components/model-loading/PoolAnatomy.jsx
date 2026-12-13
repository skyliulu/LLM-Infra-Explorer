import React from 'react';
import {MathFormula} from '../linear-attention/MathFormula';
import {POOL_IDS,POOL_STATE_SLOTS,shapeLatex} from './pool-model';
import { anatomyState,anatomyCopy,nativePool, reasoningCopy,reasoningMetrics } from './pool-anatomy';
import SlotAddressing from './SlotAddressing';
import DiagramArrow from '../diagram/DiagramArrow';
import {OriginalCode} from '../attention/HistoryReading';
import {lingStateShape} from '../attention/history-model';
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

const i18n={
 zh:{title:'从单 head 到整张卡',lead:'沿同一个 state slot 展开每条轴。上方 Attention TP 改变后，本卡 head 数和 Q/K/V 通道数一起变化；128 维由模型定义。',layers:'本 PP rank 的 KDA 层',slots:'state slot 容量与保留位',heads:'本 Attention TP rank 的 heads',matrix:'每个 head 的 Value × Key 矩阵',window:'卷积宽度 4，只留前 3 项',channels:'Q、K、V 三组投影通道',allocated:'torch.zeros 已按上述 shape 预分配',planned:'计划 shape · 当前尚未分配',dtype:'默认原精度路径：conv 为 BF16，temporal 为 FP32；没有 dtype 环境覆盖。',meaning:'shape 变量只是规格。MambaPool 才按层数和 slot 容量加前缀，在本 rank 的 device 上创建张量。初始零值表示空历史；是否可用由 allocator 和请求映射决定。',convMeaning:'时间轴上的 3 是三个过去位置；通道分组里的 3 是 Q/K/V 三支。conv[0] 是 conv 张量列表的第一个元素，不是模型第 0 层。它保存卷积前的原始投影。',temporalMeaning:'temporal 最后两轴是 Value、Key 特征通道，不是 token 数。Decode 读上次 S 并写回同一 slot；请求变长不会给它再加 token 轴。',perSlot:'一个活跃 state slot 覆盖全部 35 层',headCost:'单 head FP32：64 KiB',convLink:'为什么需要短卷积？看窗口滚动和影响范围',axesLink:'128 × 128 从哪里来？看关联矩阵的读写',source:'规格与实际张量创建',scope:'普通 CUDA、PP1 的形状示例；不包含统一内存 envelope、speculation、checkpoint 或其他可选缓冲。不是 H20 部署容量配置。'},
 en:{title:'From one head to a device pool',lead:'Expand each axis for the same state slot. Changing Attention TP above changes local head and Q/K/V channel counts together. The model fixes the 128-dimensional heads.',layers:'KDA layers on this PP rank',slots:'State slot capacity plus reserved slot',heads:'Heads on this Attention TP rank',matrix:'Value × Key matrix per head',window:'Width 4 retains three previous inputs',channels:'Three projection groups: Q, K, V',allocated:'torch.zeros has preallocated this shape',planned:'Planned shape · not allocated yet',dtype:'Default original-precision path: BF16 conv and FP32 temporal, without dtype environment overrides.',meaning:'The shape variable is a specification. MambaPool prefixes layer and slot capacities and creates tensors on this rank’s device. Initial zeros represent empty history; allocator and request mappings determine availability.',convMeaning:'The time-axis 3 means three past positions; the channel-group 3 means Q/K/V branches. conv[0] is the first tensor in the conv list, not model layer 0. It stores raw pre-convolution projections.',temporalMeaning:'The last temporal axes are Value and Key feature channels, not token counts. Decode reads the previous S and writes the same slot. A longer request does not add a token axis.',perSlot:'One active state slot across all 35 layers',headCost:'One FP32 head: 64 KiB',convLink:'Why short convolution? Explore its window and influence',axesLink:'Why 128 × 128? Read and update an association matrix',source:'Shape specification and tensor creation',scope:'Ordinary CUDA, PP1 shape example; excludes unified-memory envelopes, speculation, checkpoints and optional buffers. This is not an H20 deployment capacity recipe.'}
};
function StateShapeReading({m,id,lang}){
 const t=key=>i18n[lang][key],s=lingStateShape(m.config.tp,POOL_STATE_SLOTS),conv=id==='conv';
 const parts=conv?[[t('layers'),'35'],[t('slots'),String.raw`M+1=${s.slots+1}`],[t('window'),'4-1=3'],[t('channels'),String.raw`3\times${s.heads}\times128=${3*s.channels}`]]:[[t('layers'),'35'],[t('slots'),String.raw`M+1=${s.slots+1}`],[t('heads'),String.raw`32/${s.tp}=${s.heads}`],[t('matrix'),'[128,128]']];
 return <section className="lp-shape-reading" data-testid="pool-shape-reading" data-shape-kind={id}>
 <h4>{t('title')}</h4><p>{t('lead')}</p><div className="lp-shape-parts">{parts.map(([label,formula],i)=><React.Fragment key={label}>{i>0&&<MathFormula>{String.raw`\times`}</MathFormula>}<div><small>{label}</small><MathFormula>{formula}</MathFormula></div></React.Fragment>)}</div>
 <div className="lp-shape-output"><DiagramArrow direction="down" size={20}/><span>{m.poolReady[id]?t('allocated'):t('planned')}</span><code>{conv?'mamba_cache.conv[0]':'mamba_cache.temporal'}</code><MathFormula>{shapeLatex(conv?s.conv:s.temporal)}</MathFormula></div>
 <p>{t(conv?'convMeaning':'temporalMeaning')}</p><p>{t('meaning')}</p><p>{t('dtype')}</p>
 <div className="lp-shape-cost"><span>{t('perSlot')}</span><MathFormula>{String.raw`\mathrm{${conv?'conv':'temporal'}}=${((conv?s.convSlotBytes:s.temporalSlotBytes)/(1024*1024)).toFixed(3)}\ \mathrm{MiB}`}</MathFormula>{!conv&&<small>{t('headCost')}</small>}</div>
 <a href={'#attention?section='+(conv?'attention-kda-conv':'attention-kda-state-axes')}>{t(conv?'convLink':'axesLink')}</a>
 <div aria-label={t('source')}><OriginalCode id="stateShape"/><OriginalCode id={conv?'convAllocate':'temporalAllocate'}/></div><p>{t('scope')}</p>
 </section>;
}
