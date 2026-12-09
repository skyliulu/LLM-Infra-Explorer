import PracticeBridge from './transformer-lab/PracticeBridge';
import {usePhoneLayout} from './diagram/DiagramViewport';
import PhoneResidual from './model-architecture/PhoneResidual';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {X} from 'lucide-react';
import {ArrowDown,ArrowRight,DiagramConnector} from './diagram/DiagramArrow';
import {useLanguage} from '../lib/LanguageContext';
import {useExperimentState} from '../lib/ExperimentContext';
import {createShareHash} from '../lib/experiment-sharing';
import {normalizeChapterHash} from '../lib/chapter-routing';
import {FFN_DEFAULTS} from './ffn/model';
import ChapterIcon from './ChapterIcon';
import {Heading} from './attention/AttentionPrimitives';
import {MathFormula} from './linear-attention/MathFormula';
import {deriveArchitecture,FORMULAS} from './model-architecture/model';
import {i18n} from './model-architecture/i18n';
import {V3_URL} from './ffn/source';
import MoERouting from './model-architecture/MoERouting';
import {ConceptCards,ConceptDialog} from './model-architecture/ModelConcepts';
import './attention/attention.css';
import './model-architecture/model-architecture.css';

const Down=()=> <ArrowDown className="ma-down" size={17} aria-hidden="true"/>;
function TensorShape({depth,rows,t}){
 return <div className="ma-tensor-shape"><MathFormula>{'H_{'+depth+'}:'+rows+'\\times7168'}</MathFormula><div className="ma-plane-wrap"><span className="ma-row-axis"><span>{t('tokenRows')} {rows}</span></span><div className="ma-tensor-plane" data-depth={depth%3}>{Array.from({length:rows*5},(_,i)=><i key={i} data-row={Math.floor(i/5)}>{i%5===4?'⋯':null}</i>)}</div></div><span className="ma-column-axis"><span>{t('featureColumns')} 7168</span></span></div>;
}
function Residual({children,t,onExplain}){
 const phone=usePhoneLayout();
 if(phone)return <PhoneResidual t={t} onExplain={onExplain}>{children}</PhoneResidual>;
 return <div className="ma-residual"><span className="ma-residual-label">{t('residual')}</span><div className="ma-transform"><DiagramConnector className="ma-norm-inlet" length={25}/>{children}</div><DiagramConnector length={24}/><ArrowDown className="ma-shortcut-arrow" size={17} aria-hidden="true"/><button type="button" className="ma-add" aria-label={t('residualTitle')} onClick={onExplain}><b>+</b><span>{t('add')}</span></button></div>;
}
export default function ModelArchitecture(){
 const [lang]=useLanguage(),t=key=>i18n[lang][key];
 const [layer,setLayer]=useExperimentState('ModelArchitecture.layer',3);
 const [token,setToken]=useState(1),[tensorMode,setTensorMode]=useState('prefill');
 const model=useMemo(()=>deriveArchitecture({layer,token}),[layer,token]);
 const top=useRef(null),dialog=useRef(null);
 const [isOpen,setOpen]=useState(false),[showAll,setShowAll]=useState(false);
 const readConcept=()=>{const section=new URLSearchParams(normalizeChapterHash(location.hash).split('?')[1]).get('section');return section==='modelarch-rmsnorm'?'rmsnorm':section==='modelarch-residual'?'residual':null;};
 const [concept,setConcept]=useState(readConcept);
 useEffect(()=>{const openLinkedConcept=()=>{const next=readConcept();if(next)setConcept(next);};window.addEventListener('hashchange',openLinkedConcept);return()=>window.removeEventListener('hashchange',openLinkedConcept);},[]);
 const closeConcept=()=>{setConcept(null);const [id,query='']=location.hash.split('?'),params=new URLSearchParams(query);if(['modelarch-rmsnorm','modelarch-residual'].includes(params.get('section'))){params.delete('section');history.replaceState(null,'',id+(params.size?'?'+params:''));}};

 const openBlock=id=>{setLayer(id);setShowAll(false);setOpen(true);};
 useEffect(()=>{if(isOpen)dialog.current.showModal();},[isOpen]);
 const modalOpen=Boolean(isOpen||concept);
 useEffect(()=>{if(!modalOpen)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous;};},[modalOpen]);

 const ffnHref=createShareHash('ffn',{'FFN.config':{...FFN_DEFAULTS,layer:model.layer}});
 const visibleLayers=showAll?Array.from({length:61},(_,id)=>id):[...new Set([0,1,2,3,layer,60].filter(id=>id>=0&&id<61))].sort((a,b)=>a-b);
 const stackEntries=[];for(const [i,id] of visibleLayers.entries()){const previous=visibleLayers[i-1];if(i>0&&id>previous+1)stackEntries.push({start:previous+1,end:id-1});stackEntries.push({id});}
 const blockButton=id=><button type="button" className="ma-block" aria-pressed={layer===id} data-testid={'modelarch-block-'+id} onClick={()=>openBlock(id)}><span className="ma-stack-input"><small>{t('stateIn')}</small><MathFormula>{'H_{'+id+'}'}</MathFormula></span><strong>{t('block')} {id}</strong><small>{t(id<3?'denseFFN':'moeFFN')}</small></button>;
 return <div className="chapter-page attn-page model-architecture-page" data-chapter="modelarch"><div className="chapter-layout">
  <header className="chapter-header attn-header"><div><h1><ChapterIcon chapter="modelarch"/>{t('title')}</h1><p>{t('subtitle')}</p></div></header>
  <div className="chapter-body attn-body">
   <section className="attn-section" ref={top} data-testid="modelarch-overview">
    <Heading n="01" id="modelarch-overview" title={t('whole')} lead={t('wholeLead')}/>
    <div className="ma-architecture">
     <div className="ma-stack-guide"><span>{t('denseGroup')}</span><span>{t('moeGroup')}</span><MathFormula>{String.raw`H_{\ell}:T\times7168`}</MathFormula>{showAll&&<button type="button" className="attn-link" onClick={()=>setShowAll(false)}>{t('fold')}</button>}</div>
     <div className="ma-backbone-scroll" tabIndex={0} role="region" aria-label={t('whole')}>
      <div className="ma-backbone">
       <div className="ma-input-preparation"><div className="ma-node"><strong>{t('text')}</strong></div><DiagramConnector length={14} stretch/><div className="ma-node"><strong>{t('tokenizer')}</strong></div><DiagramConnector length={14} stretch/><div className="ma-node"><strong>{t('ids')}</strong><MathFormula>{String.raw`\mathrm{ids}:T`}</MathFormula></div><DiagramConnector length={14} stretch/><div className="ma-node"><strong>{t('embeddingShort')}</strong><MathFormula>{String.raw`\begin{gathered}H_0\\T\times7168\end{gathered}`}</MathFormula></div></div>
       <DiagramConnector length={18}/>
       <div className="ma-stack" data-expanded={showAll} data-testid="modelarch-stack">{stackEntries.map((entry,index)=><React.Fragment key={entry.id??'gap-'+entry.start}>{index>0&&<DiagramConnector length={14} stretch/>}<div className="ma-stack-item">{entry.id!==undefined?<>{blockButton(entry.id)}<span className="ma-stack-shape"><small>{t('stateOut')}</small><MathFormula>{'\\begin{gathered}H_{'+(entry.id+1)+'}\\\\T\\times7168\\end{gathered}'}</MathFormula></span></>:<button type="button" className="ma-collapsed" onClick={()=>setShowAll(true)} title={t('omitted')} aria-expanded={false}><MathFormula>{'\\begin{gathered}\\mathrm{Block}\\\\'+entry.start+(entry.end>entry.start?'\\ldots'+entry.end:'')+'\\end{gathered}'}</MathFormula><small>{t('omittedCompact')}</small><MathFormula>{String.raw`T\times7168`}</MathFormula></button>}</div></React.Fragment>)}</div>
       <DiagramConnector length={18}/><div className="ma-backbone-output" data-testid="modelarch-output"><h3 data-section-anchor="modelarch-output">{t('outputSide')}</h3><div className="ma-output-stage ma-node"><button type="button" className="ma-concept-trigger" onClick={()=>setConcept('rmsnorm')}>{t('finalNorm')}</button><MathFormula>{String.raw`\begin{gathered}\widehat H_{61}\\T\times7168\end{gathered}`}</MathFormula></div><DiagramConnector length={14} stretch/><div className="ma-output-stage ma-node"><span>{t('lastRow')}</span><MathFormula>{String.raw`\begin{gathered}h_{\mathrm{last}}\\1\times7168\end{gathered}`}</MathFormula></div><DiagramConnector length={14} stretch/><div className="ma-output-stage ma-node"><strong>{t('headShort')}</strong><MathFormula>{String.raw`\begin{gathered}z\\1\times129280\end{gathered}`}</MathFormula><span>{t('vocabScores')}</span></div><DiagramConnector length={14} stretch/><div className="ma-output-stage ma-node"><strong>{t('sample')}</strong><MathFormula>{String.raw`\begin{gathered}\mathrm{next\_id}\\1\end{gathered}`}</MathFormula><span>{t('oneToken')}</span></div></div>
      </div>
     </div>
     <div className="ma-stack-controls"><h3 data-section-anchor="modelarch-block">{t('inside')}</h3><p>{t('stackHint')}</p><MathFormula block>{FORMULAS.recurrence}</MathFormula><p>{t('shapeGuide')}</p></div>
    </div>
    <p>{t('loop')}</p>
   </section>
   <section className="attn-section" data-testid="modelarch-handoff">
    <Heading n="02" id="modelarch-handoff" title={t('chain')} lead={t('chainLead')}/>
    <div className="attn-selection ma-shape-modes">{['prefill','decode'].map(mode=><button type="button" key={mode} aria-pressed={tensorMode===mode} data-testid={'modelarch-shape-'+mode} onClick={()=>setTensorMode(mode)}>{t('shape_'+mode)}</button>)}</div><p>{t(tensorMode==='prefill'?'shapePrefill':'shapeDecode')}</p><div className="ma-shape-chain">{model.window.map((b,i)=><React.Fragment key={b.id}><button type="button" className="ma-block" onClick={()=>openBlock(b.id)} aria-pressed={b.selected} data-testid={'modelarch-window-'+b.id}><strong>{t('block')} {b.id}</strong><small>{t(b.moe?'moeFFN':'denseFFN')}</small></button>{i<2&&<div className="ma-tensor-handoff"><ArrowRight size={17}/><TensorShape depth={b.id+1} rows={tensorMode==='prefill'?3:1} t={t}/><ArrowRight size={17}/></div>}</React.Fragment>)}</div>

    <p className="attn-caption">{t('chainScope')}</p><div className="attn-note">{t('layerWeights')}</div>
   </section>
   <section className="attn-section" data-testid="modelarch-comparison">
    <Heading n="03" id="modelarch-dense-moe" title={t('comparison')} lead={t('comparisonLead')}/>
    <div className="ma-model-meaning"><strong>{t('modelMeaning')}</strong><p>{t('modelMeaningBody')}</p></div>
    <div className="attn-selection"><div><span>{t('selectToken')}</span>{[0,1,2].map(id=><button key={id} type="button" data-testid={'modelarch-token-'+id} aria-pressed={token===id} onClick={()=>setToken(id)}>{id}</button>)}</div></div>
    <p className="attn-caption">{t('toy')}</p>
    <div className="ma-comparison-scroll" tabIndex={0} role="region" aria-label={t('comparison')}><div className="ma-comparison">
     <div className="ma-comparison-side ma-dense-lane" data-testid="modelarch-dense"><h3>{t('denseColumn')}</h3><div className="ma-token-inputs">{model.routes.map(r=><button type="button" key={r.id} aria-pressed={r.selected} onClick={()=>setToken(r.id)}>{t('token')} {r.id}<MathFormula>{'x_{'+r.id+'}'}</MathFormula></button>)}</div><DiagramConnector className="ma-lane-entry" length={28}/><div className="ma-ffn"><strong>{t('sameMLP')}</strong><MathFormula>{'f(x_0),\\ f(x_1),\\ f(x_2)'}</MathFormula><span>{t('differentRows')}</span></div><DiagramConnector className="ma-lane-exit" length={28}/><div className="ma-output-row"><span>{t('token')} {token}</span><MathFormula>{'f_{\\mathrm{Dense}}(x_{'+token+'})'}</MathFormula><span>{t('outputRow')}</span></div><div className="ma-local-formula"><MathFormula block>{FORMULAS.dense}</MathFormula></div></div>
     <div className="ma-comparison-side ma-moe-lane" data-testid="modelarch-moe"><h3>{t('moeColumn')}</h3><div className="ma-token-inputs">{model.routes.map(r=><button type="button" key={r.id} aria-pressed={r.selected} onClick={()=>setToken(r.id)}>{t('token')} {r.id}<MathFormula>{'x_{'+r.id+'}'}</MathFormula></button>)}</div><DiagramConnector className="ma-lane-entry" length={28} head={false}/><MoERouting model={model} token={token} t={t}/><DiagramConnector className="ma-lane-exit" length={28}/><div className="ma-output-row"><span>{t('token')} {token}</span><MathFormula>{'f_{\\mathrm{MoE}}(x_{'+token+'})'}</MathFormula><span>{t('outputRow')}</span></div></div>
    </div></div>
    <div className="ma-mlp-explainer"><h3>{t('mlpTitle')}</h3><p>{t('mlpBody')}</p><div className="ma-mlp-flow"><div><MathFormula>{String.raw`x:1\times7168`}</MathFormula><span>{t('mlpInput')}</span></div><ArrowRight/><div><strong>{t('mlpExpand')}</strong><MathFormula>{String.raw`g=xW_g,\quad u=xW_u`}</MathFormula><MathFormula>{String.raw`1\times d_{\mathrm{ff}}`}</MathFormula></div><ArrowRight/><div><strong>{t('mlpGate')}</strong><MathFormula>{String.raw`\operatorname{SiLU}(g)\odot u`}</MathFormula></div><ArrowRight/><div><strong>{t('mlpDown')}</strong><MathFormula>{String.raw`f(x):1\times7168`}</MathFormula></div></div><MathFormula block>{String.raw`\begin{aligned}g&=xW_g,\quad u=xW_u\\f(x)&=[\operatorname{SiLU}(g)\odot u]W_d\end{aligned}`}</MathFormula><p>{t('mlpWidths')}</p><a className="attn-link" href="#ffn">{t('moreFFN')} ↗</a></div>
    <p className="attn-note">{t('real')}</p><p>{t('independent')}</p><p className="attn-caption">{t('routerDetail')}</p><h3>{t('why')}</h3><p>{t('whyBody')}</p>
   </section>
   <ConceptCards t={t} onOpen={setConcept}/>
<PracticeBridge chapter="modelarch"/>
   <section className="attn-section attn-sources"><h2 data-section-anchor="modelarch-sources">{t('sources')}</h2><div><a href="https://arxiv.org/html/2412.19437v2#S2" target="_blank" rel="noreferrer">{t('paper')}</a><a href={V3_URL+'model.py#L640'} target="_blank" rel="noreferrer">{t('source')}</a><a href={V3_URL+'configs/config_671B.json'} target="_blank" rel="noreferrer">{t('config')}</a><a href="https://arxiv.org/html/2412.19437v2/basic_arch.png" target="_blank" rel="noreferrer">{t('figure')}</a></div><a className="attn-link" href="#attention">{t('next')} →</a></section>
  </div>

  <dialog ref={dialog} className="ma-dialog" data-testid="modelarch-dialog" aria-labelledby="ma-dialog-title" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.current.close();}}}>
   <div className="ma-dialog-header"><h2 id="ma-dialog-title">{t('block')} {layer} · {t(model.moe?'moeFFN':'denseFFN')}</h2><button type="button" data-testid="modelarch-close" aria-label={t('close')} onClick={()=>dialog.current.close()}><X size={18}/></button></div>
     <div className="ma-expanded" data-testid="modelarch-expanded">

      <p className="attn-caption">{t('layerHint')}</p>
      <div className="ma-position" data-testid="modelarch-position"><span>{model.previous===null?t('firstInput'):t('block')+' '+model.previous}</span><ArrowRight size={17}/><strong>{t('block')} {layer}</strong><ArrowRight size={17}/><span>{model.next===null?t('lastOutput'):t('block')+' '+model.next}</span></div>
      <h3>{t('inside')}</h3><p>{t('insideLead')}</p>
      <div className="ma-selected-block" data-testid="modelarch-block-detail">
       <div className="ma-block-caption"><strong>{t('block')} {layer}</strong><span>{t(model.moe?'moeFFN':'denseFFN')}</span></div>
       <div className="ma-block-flow"><div className="ma-node ma-block-input">{t('input')}<MathFormula>{'H_{'+layer+'}:T\\times7168'}</MathFormula></div>
       <DiagramConnector length={24} head={false}/><Residual t={t} onExplain={()=>setConcept('residual')}><button type="button" className="ma-node" onClick={()=>setConcept('rmsnorm')}>{t('norm')}<small>{t('normRole')}</small><MathFormula>{String.raw`T\times7168`}</MathFormula></button><DiagramConnector length={24}/><a href="#attention" className="ma-attention"><strong>{t('attention')}</strong><span>{t('attentionRole')}</span><small>{t('position')}</small><small>{t('cache')}</small></a></Residual>
       <DiagramConnector length={24} head={false}/><Residual t={t} onExplain={()=>setConcept('residual')}><button type="button" className="ma-node" onClick={()=>setConcept('rmsnorm')}>{t('norm')}<small>{t('normRole')}</small><MathFormula>{String.raw`T\times7168`}</MathFormula></button><DiagramConnector length={24}/><a href={ffnHref} className="ma-ffn" data-testid="modelarch-to-ffn"><strong>{t(model.moe?'moeFFN':'denseFFN')}</strong><span>{t(model.moe?'moeRole':'denseRole')}</span>{model.moe&&<small>{t('perExpert')}</small>}<MathFormula>{model.moe?'\\begin{aligned}T_i\\times7168&\\to T_i\\times2048\\\\&\\to T_i\\times7168\\end{aligned}':'\\begin{aligned}T\\times7168&\\to T\\times18432\\\\&\\to T\\times7168\\end{aligned}'}</MathFormula>{model.moe&&<small>{t('expertRows')}</small>}</a></Residual>
       <DiagramConnector length={24}/><div className="ma-node ma-block-output">{t('output')}<MathFormula>{'H_{'+(layer+1)+'}:T\\times7168'}</MathFormula></div></div><div className="ma-modal-equations"><div className="ma-local-formula"><MathFormula>{String.raw`R:T\times7168`}</MathFormula><MathFormula block>{FORMULAS.attention}</MathFormula></div><div className="ma-local-formula"><MathFormula block>{FORMULAS.ffn}</MathFormula></div></div>
      </div>
      <p>{t('ffnRole')}</p><div className="ma-links"><a href="#attention">{t('moreAttention')} ↗</a><a href={ffnHref}>{t('moreFFN')} ↗</a></div>
     </div>
  </dialog>
  <ConceptDialog concept={concept} t={t} onClose={closeConcept}/>
 </div></div>;
}
