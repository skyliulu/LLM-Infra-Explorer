import React,{useEffect,useRef} from 'react';
import {X} from 'lucide-react';
import {MathFormula} from '../linear-attention/MathFormula';
import {FORMULAS} from './model';
import {SOURCES} from '../rmsnorm/source';
import {SOURCE} from '../residual/source';

export function ConceptCards({t,onOpen}) {
 return <section className="attn-section ma-concepts"><h2 data-section-anchor="modelarch-concepts">{t('conceptsTitle')}</h2><p>{t('conceptsLead')}</p><div className="ma-concept-cards">{['rmsnorm','residual'].map(concept=><button type="button" key={concept} onClick={()=>onOpen(concept)} data-testid={'modelarch-explain-'+concept}><strong data-section-anchor={'modelarch-'+concept}>{t(concept+'Title')}</strong><span>{t(concept+'Purpose')}</span><span className="attn-link">{t('conceptOpen')}</span></button>)}</div></section>;
}
export function ConceptDialog({concept,t,onClose}) {
 const ref=useRef(null);
 useEffect(()=>{if(concept)ref.current.showModal();},[concept]);
 if(!concept)return null;
 const norm=concept==='rmsnorm';
 return <dialog ref={ref} className="ma-dialog ma-concept-dialog" data-testid="modelarch-concept-dialog" aria-labelledby="ma-concept-title" onClose={onClose} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)ref.current.close();}}}>
  <div className="ma-dialog-header"><h2 id="ma-concept-title">{t(concept+'Title')}</h2><button type="button" onClick={()=>ref.current.close()} aria-label={t('close')} data-testid="modelarch-concept-close"><X size={18}/></button></div>
  <p className="ma-concept-purpose">{t(concept+'Purpose')}</p>
  <div className="ma-concept-formula"><MathFormula block>{norm?FORMULAS.norm:FORMULAS.residual}</MathFormula></div>
  {norm?<><p>{t('normRow')}</p><dl>{['rms','epsilon','gamma'].map(key=><div key={key}><dt><MathFormula>{({rms:'r_t',epsilon:'\\varepsilon',gamma:'\\gamma_j'})[key]}</MathFormula></dt><dd>{t('concept_'+key)}</dd></div>)}</dl><p>{t('normPlacement')}</p></>:<><p>{t('residualVariables')}</p><p>{t('residualWhy')}</p><p className="attn-note">{t('residualSecond')}</p><p>{t('residualShape')}</p></>}
  <details><summary>{t('conceptSource')}</summary><a className="attn-link" href={norm?SOURCES.wrapper.url:SOURCE.url} target="_blank" rel="noreferrer">{t('source')}</a></details>
 </dialog>;
}
