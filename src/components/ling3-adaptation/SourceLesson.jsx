import React,{useRef,useState} from 'react';
import {ExternalLink,FileCode2} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import DiagramArrow from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import excerpts from './source-excerpts.json';
import release from '../model-loading/ling-release.json';
import {i18n} from './source-content';
import './source-lesson.css';

const roles={config:'native','config-registry':'reuse',registration:'reuse',entry:'native',decoder:'native',kda:'native','kda-projection':'shared',mapping:'native',hybrid:'native',state:'reuse',backend:'reuse',moe:'native',kernel:'reuse',precision:'reuse',parser:'optional',nextn:'optional',validation:'reuse'};
export function deriveSourceLesson(work,selection,focus=0){
 const choices=excerpts.entries.filter(entry=>entry.work===work);
 const selected=choices.find(entry=>entry.id===selection)||choices[0];
 return {choices,selected,focus:Number.isInteger(focus)&&focus>=0?focus:0};
}
export function CodeText({text}){
 // Only tokenize the original text; no rewriting, synthetic lines or translated comments.
 return text.split(/("[^"\n]*"|'[^'\n]*'|#[^\n]*|\b(?:class|def|if|elif|else|return|for|in|from|import|None|True|False|super|self|assert)\b)/g).map((token,i)=>
  <span key={i} className={token.startsWith('#')?'sl-comment':/^['"]/.test(token)?'sl-string':/^(class|def|if|elif|else|return|for|in|from|import|None|True|False|super|self|assert)$/.test(token)?'sl-keyword':undefined}>{token}</span>);
}
export function ProjectionComparison({t}){
 return <div className="sl-comparison"><h4>{t('compare')}</h4><p>{t('comparisonScope')}</p><div className="sl-compare-lanes">
  <article><strong>{t('kimi')}</strong><small>{t('lowRank')}</small><div className="sl-matrix"><code>hidden_states</code><MathFormula>{'[T,2560]'}</MathFormula></div><DiagramArrow direction="down" size={18}/><div className="sl-matrix"><code>{t('firstGemm')}</code><MathFormula>{'F_a,G_a:[T,128]'}</MathFormula></div><DiagramArrow direction="down" size={18}/><div className="sl-matrix"><code>{t('secondGemm')}</code><MathFormula>{'F,G:[T,4096]'}</MathFormula></div></article>
  <article><strong>{t('ling')}</strong><small>{t('direct')}</small><div className="sl-matrix"><code>hidden_states</code><MathFormula>{'[T,2560]'}</MathFormula></div><DiagramArrow direction="down" size={18}/><div className="sl-matrix"><code>{t('directGemm')}</code><MathFormula>{'F,G:[T,4096]'}</MathFormula><MathFormula>{'W_F,W_G:[4096,2560]'}</MathFormula></div></article>
 </div><p>{t('comparisonEnd')}</p></div>;
}
export default function SourceLesson({work,context}){
 const[lang]=useLanguage(),t=key=>i18n[lang][key],[selection,setSelection]=useState(null),[focus,setFocus]=useState(0),codeRef=useRef(null);
 const m=deriveSourceLesson(work,selection,focus),entry=m.selected;
 if(!entry)return null;
 const copy=t('lessons')[entry.id],point=copy.points[m.focus]||copy.points[0];
 const select=id=>{setSelection(id);setFocus(0);if(codeRef.current)codeRef.current.scrollTop=0;};
 const locate=(index,start)=>{setFocus(index);const panel=codeRef.current,line=panel?.querySelector('[data-line="'+start+'"]');if(panel&&line){panel.scrollTo({top:line.offsetTop-20,behavior:'auto'});const box=panel.getBoundingClientRect();if(box.top<70||box.bottom>window.innerHeight)panel.scrollIntoView({block:'start',behavior:'auto'});}};
 return <div className="sl-lesson" data-testid={'source-lesson-'+work} data-source-id={entry.id}>
  <header><h3 data-section-anchor={work+'-code'}>{t('title')}</h3><span>{t('original')} · {excerpts.revision.slice(0,8)}</span></header><p>{t('lead')}</p>
  {work==='ling-architecture'&&<details className="sl-family"><summary>{t('family')}</summary><p>{t('familyText')}</p></details>}
  <nav className="sl-steps" aria-label={t('read')}>{m.choices.map((item,index)=><button key={item.id} aria-pressed={item.id===entry.id} onClick={()=>select(item.id)}><small>{String(index+1).padStart(2,'0')}</small><span>{t('lessons')[item.id].title}</span></button>)}</nav>
  <div className="sl-file"><FileCode2 size={16}/><code>{entry.path}</code><span>{t(roles[entry.id])}</span><a href={'https://github.com/sgl-project/sglang/blob/'+excerpts.revision+'/'+entry.path+'#L'+entry.segments[0].start} target="_blank" rel="noreferrer" aria-label={t('source')} title={t('source')}><ExternalLink size={15}/></a></div>
  <p className="sl-role"><strong>{t('role')}</strong>{copy.role}</p>
  {['kda','kda-projection'].includes(entry.id)&&<div className="sl-checkpoint"><a href={'https://huggingface.co/'+release.repo+'/blob/'+release.revision+'/config.json'} target="_blank" rel="noreferrer">{t('checkpointFlags')}<ExternalLink size={12}/></a><code>{JSON.stringify(Object.fromEntries(['no_kda_lora','kda_safe_gate','kda_lower_bound'].map(key=>[key,release.config[key]])),null,2)}</code></div>}
  <div className="sl-workbench"><div className="sl-code-column"><div className="sl-code" ref={codeRef} tabIndex={0} role="region" aria-label={t('original')}><pre><code>{entry.segments.map((segment,si)=><React.Fragment key={segment.start}>{si>0&&<span className="sl-gap">{t('omitted')}</span>}{segment.lines.map((line,i)=>{const n=segment.start+i;return <span key={n} className="sl-line" data-line={n} data-highlight={n>=point[1]&&n<=point[2]}><span className="sl-line-number" aria-hidden="true">{n}</span><span><CodeText text={line}/>{!line&&' '}</span></span>;})}</React.Fragment>)}</code></pre></div>
  <ol className="sl-points">{copy.points.map(([text,start,end],index)=><li key={start}><button aria-pressed={index===m.focus} onClick={()=>locate(index,start)}><code>{'L'+start+(end!==start?'–'+end:'')}</code><span>{text}</span></button></li>)}</ol></div>
  <aside className="sl-inspector"><h4>{t('implement')}</h4><p>{copy.implement}</p><div className="sl-object-flow">{copy.nodes.map((node,index)=><React.Fragment key={index}>{index>0&&<DiagramArrow direction="down" size={20}/>}<article data-node={index}><small>{t(['input','operation','output'][index])}</small><code>{node}</code>{entry.id==='mapping'&&index===2?<><code>{'TP'+(context?.tp||4)}</code><MathFormula>{'['+(4096/(context?.tp||4))+',2560]'}</MathFormula></>:<span>{copy.facts[index]}</span>}</article></React.Fragment>)}</div></aside></div>
  {entry.id==='kda-projection'&&<ProjectionComparison t={t}/>}
  {work==='ling-architecture'&&<p className="sl-boundary">{t('boundary')}</p>}
 </div>;
}
