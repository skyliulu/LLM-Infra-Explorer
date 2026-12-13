import React from 'react';
import {ExternalLink} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import {useExperimentState} from '../../lib/ExperimentContext';
import DiagramArrow from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {Formula,Matrix,VectorCells} from './AttentionPrimitives';
import {REVIEW_DEFAULTS,REVIEW_FORMULAS as F,deriveGateProbe} from './history-model';
import {reviewCopy as i18n} from './history-content';
import source from './review-source.json';
import './history.css';

const useCopy=()=>{const[lang]=useLanguage();return key=>i18n[lang][key];};
const Vector=props=><VectorCells {...props} dimensionOnly/>;
const number=x=>x.toFixed(3);

export function ReviewQuestion({question,answer}){
 const t=useCopy();
 return <div className="ar-question"><strong>{t(question)}</strong><p>{t(answer)}</p></div>;
}

export function OriginalCode({id}){
 const t=useCopy(),entry=source.entries[id];
 return <details className="ar-source">
  <summary>{t('source')} · {entry.path.split('/').at(-1)}</summary>
  <a href={'https://github.com/sgl-project/sglang/blob/'+source.revision+'/'+entry.path+'#L'+entry.segments[0].start} target="_blank" rel="noreferrer"><code>{entry.path}</code><ExternalLink size={13}/></a>
  <pre tabIndex={0}><code>{entry.segments.map((segment,index)=><React.Fragment key={segment.start}>
   {index>0&&<span className="ar-source-gap">{t('sourceOmitted')}</span>}
   {segment.lines.map((line,i)=><span className="ar-source-line" key={segment.start+i}><small aria-hidden="true">{segment.start+i}</small>{line}</span>)}
  </React.Fragment>)}</code></pre><small>{t('sourceScope')}</small>
 </details>;
}

export function MlaProjectionReview({model,record,head,review,setReview}){
 const t=useCopy(),h=model.heads[head],expanded=h.expanded[record.i];
 return <div className="ar-reading" data-testid="mla-projection-review">
  <h3 data-section-anchor="attention-mla-projection">{t('projectionTitle')}</h3>
  <ReviewQuestion question="projectionQuestion" answer="projectionAnswer"/>
  <p>{t('downMeaning')}</p>
  <div className="ar-role-line"><span>{t('trained')}</span><MathFormula>{String.raw`D=W^{DKV},\ U_K,\ U_V`}</MathFormula></div>
  <div className="ar-projection" data-testid="mla-down-projection">
   <div><small>{t('downWeight')}</small><Matrix name="D" values={model.weights.down}/></div>
   <MathFormula>{String.raw`\times`}</MathFormula>
   <div><small>{t('downInput')}</small><Vector name={'h_'+record.i} values={record.h}/></div>
   <DiagramArrow size={20}/>
   <div><small>{t('downRaw')}<MathFormula>{String.raw`\rho=${review.latentScale}`}</MathFormula></small><Vector name={'r_'+record.i} values={record.rawC}/></div>
  </div>
  <OriginalCode id="down"/>
  <h3>{t('normTitle')}</h3>
  <ReviewQuestion question="normQuestion" answer="normAnswer"/>
  <div className="ar-scale-controls"><span>{t('normScale')}</span>{[1,10].map(scale=><button key={scale} aria-pressed={review.latentScale===scale} onClick={()=>setReview({...review,latentScale:scale})}>{t(scale===1?'scaleNormal':'scaleTen')}</button>)}</div>
  <div className="ar-normalization" data-testid="mla-rmsnorm" data-raw={JSON.stringify(record.rawC)} data-normalized={JSON.stringify(record.c)}>
   <Vector name="r_j" values={record.rawC}/><DiagramArrow size={20}/>
   <div><small>{t('normDenominator')}</small><MathFormula>{String.raw`\sqrt{\operatorname{mean}(r_j^2)+\varepsilon}=${number(record.rms)}`}</MathFormula></div>
   <DiagramArrow size={20}/><div><small>{t('normalized')}</small><Vector name="c_j^{KV}" values={record.c}/></div>
  </div>
  <Formula>{F.rms}</Formula><p>{t('normObserve')}</p><p className="ah-note">{t('normScope')}</p><p>{t('normBoundary')}</p>
  <a className="ah-local-link" href="#modelarch?section=modelarch-rmsnorm">{t('normLink')}</a><OriginalCode id="norm"/>
  <h3>{t('upTitle')}</h3><ReviewQuestion question="upQuestion" answer="upAnswer"/>
  <div className="ar-up-branches">
   <article><Matrix name={'U_{K,'+head+'}'} values={model.weights.uk[head]}/><DiagramArrow size={18}/><Vector name={'k^C_{'+record.i+','+head+'}'} values={expanded.k}/></article>
   <article><Matrix name={'U_{V,'+head+'}'} values={model.weights.uv[head]}/><DiagramArrow size={18}/><Vector name={'v_{'+record.i+','+head+'}'} values={expanded.v}/></article>
  </div><p>{t('upScope')}</p>
  <div className="ar-role-line"><span>{t('tokenData')}</span><MathFormula>{String.raw`h_j,\ r_j,\ c_j^{KV}`}</MathFormula></div>
  <ReviewQuestion question="cacheQuestion" answer="cacheAnswer"/>
 </div>;
}

export function MlaKeyReadout({model,head,selected,onSelect}){
 const t=useCopy(),h=model.heads[head],record=model.records[selected],value=h.expanded[selected].v;
 return <div className="ar-reading" data-testid="mla-key-readout">
  <h3 data-section-anchor="attention-mla-key">{t('positionTitle')}</h3>
  <ReviewQuestion question="positionQuestion" answer="positionAnswer"/>
  <p>{t('positionMeaning')}</p><Formula>{F.scoreParts}</Formula>
  <div className="ar-score-products">
   <article><h4>{t('contentScore')}</h4><Vector name="q^C" values={h.qc}/><Vector name="k_j^C" values={h.expanded[selected].k}/><MathFormula>{'s^C_{'+selected+'}='+number(h.contentScores[selected])}</MathFormula></article>
   <article><h4>{t('positionScore')}</h4><Vector name="q^R" values={h.qr}/><Vector name="k_j^R" values={record.kr}/><MathFormula>{'s^R_{'+selected+'}='+number(h.positionScores[selected])}</MathFormula></article>
  </div>
  <p className="ah-note">{t('scoreScope')}</p>
  <div className="ar-table-scroll"><table><thead><tr>{['record','contentScore','positionScore','totalScore','weight'].map(key=><th key={key}>{t(key)}</th>)}</tr></thead><tbody>
   {model.records.map((r,j)=><tr key={j} data-selected={j===selected}><td><button aria-label={t('inspectRead')+' '+j} aria-pressed={j===selected} onClick={()=>onSelect(j)}>{j}</button></td><td>{number(h.contentScores[j])}</td><td>{number(h.positionScores[j])}</td><td>{number(h.scores[j])}</td><td>{(h.weights[j]*100).toFixed(1)}%</td></tr>)}
  </tbody></table></div>
  <div className="ar-value-read"><MathFormula>{'a_{'+selected+'}='+number(h.weights[selected])}</MathFormula><Vector name={'v_'+selected} values={value}/><DiagramArrow size={18}/><div><small>{t('contribution')}</small><Vector name={'a_'+selected+'v_'+selected} values={value.map(x=>x*h.weights[selected])}/></div></div>
  <p>{t('scoreToValue')}</p><OriginalCode id="position"/>
 </div>;
}

export function KdaGateReview(){
 const t=useCopy(),[cfg,setCfg]=useExperimentState('Attention.reviewConfig',REVIEW_DEFAULTS),m=deriveGateProbe(cfg);
 return <div className="ar-reading" data-testid="kda-gate-review">
  <h3 data-section-anchor="attention-kda-gates">{t('gateTitle')}</h3>
  <ReviewQuestion question="gateQuestion" answer="gateAnswer"/>
  <p className="ah-scope">{t('gateScope')}</p>
  <div className="ar-gate-layout">
   <article><h4>{t('stateBranch')}</h4>
    <label className="ar-range">{t('forgetRaw')}<span><input aria-label={t('forgetRaw')} type="range" min="-4" max="4" step=".5" value={cfg.forgetRaw} onChange={e=>setCfg({...cfg,forgetRaw:Number(e.target.value)})}/><output>{cfg.forgetRaw.toFixed(1)}</output></span></label>
    <Formula>{F.retention}</Formula><div className="ar-value-read"><Matrix name="S_{old}" values={m.before}/><Vector name="F" values={m.f}/><Vector name={String.raw`\alpha`} values={m.alpha}/></div>
    <div className="ar-state" data-testid="kda-gate-state" data-values={JSON.stringify(m.state)}><strong>{t('newState')}</strong><Matrix name="S_{new}" values={m.state}/></div>
   </article>
   <article><h4>{t('outputBranch')}</h4>
    <label className="ar-range">{t('outputRaw')}<span><input aria-label={t('outputRaw')} type="range" min="-4" max="4" step=".5" value={cfg.outputRaw} onChange={e=>setCfg({...cfg,outputRaw:Number(e.target.value)})}/><output>{cfg.outputRaw.toFixed(1)}</output></span></label>
    <Formula>{F.output}</Formula><div className="ar-value-read"><div><small>{t('readOutput')}</small><Vector name="o" values={m.rawOutput}/></div><div><small>{t('normOutput')}</small><Vector name={String.raw`\operatorname{RMSNorm}(o)`} values={m.normalized}/></div><div><small>{t('outputGate')}</small><Vector name={String.raw`\sigma(G)`} values={m.gate}/></div></div>
    <div className="ar-state" data-testid="kda-gated-output" data-values={JSON.stringify(m.gated)}><strong>{t('gatedOutput')}</strong><Vector name="y" values={m.gated}/></div>
   </article>
  </div><p>{t('gateObserve')}</p><OriginalCode id="recurrence"/><OriginalCode id="gate"/>
  <ReviewQuestion question="lowRankQuestion" answer="lowRankAnswer"/>
  <div className="ar-rank-comparison"><article><strong>{t('lowRank')}</strong><Formula>{F.lowRank}</Formula></article><article><strong>{t('direct')}</strong><Formula>{F.direct}</Formula></article></div>
  <p>{t('lowRankBoundary')}</p><a className="ah-local-link" href="#ling3adaptation?section=ling-architecture">{t('adaptationLink')}</a>
 </div>;
}

export function HybridReview(){return <ReviewQuestion question="hybridQuestion" answer="hybridAnswer"/>;}
