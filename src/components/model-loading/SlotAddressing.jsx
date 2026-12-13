import React,{useEffect,useMemo,useState} from 'react';
import {Play,Pause,SkipForward,RotateCcw,ExternalLink} from 'lucide-react';
import DiagramArrow,{DiagramConnector} from '../diagram/DiagramArrow';
import {MathFormula} from '../linear-attention/MathFormula';
import {deriveAddressState,ADDRESS_LAST,ADDRESS_PAGES} from './pool-model';
import {slotCopy} from './pool-content';
import {source} from './model';
export function SlotGlossary({lang}){
 const c=slotCopy[lang];
 return <div className="lp-slot-glossary"><h3>{c.title}</h3><p>{c.lead}</p><dl>{c.terms.map(([name,meaning])=><div key={name}><dt><code>{name}</code></dt><dd>{meaning}</dd></div>)}</dl></div>;
}
export default function SlotAddressing({lang}){
 const c=slotCopy[lang],[step,setStep]=useState(0),[position,setPosition]=useState(2),[playing,setPlaying]=useState(false);
 const m=useMemo(()=>deriveAddressState(step,position),[step,position]);
 const next=()=>setStep(s=>Math.min(ADDRESS_LAST,s+1));
 useEffect(()=>{if(!playing||m.done)return;const timer=setTimeout(next,1800);return()=>clearTimeout(timer);},[playing,m.step,m.done]);
 return <section className="lp-addressing" data-testid="lp-addressing" data-address-step={m.step}>
 <h3>{c.labTitle}</h3><p>{c.labScope}</p>
 <div className="lg-local-controls"><strong>{c.phases[m.step]}</strong><div className="chapter-playback"><button aria-label={c.reset} onClick={()=>{setStep(0);setPlaying(false);}}><RotateCcw size={16}/></button><button aria-label={playing&&!m.done?c.pause:c.play} onClick={()=>{if(m.done)setStep(0);setPlaying(m.done?true:!playing);}}>{playing&&!m.done?<Pause size={16}/>:<Play size={16}/>}</button><button aria-label={c.next} disabled={m.done} onClick={()=>{setPlaying(false);next();}}><SkipForward size={16}/></button></div></div>
 <div className="lp-address-rail">{['RadixCache.match_prefix','PagedTokenToKVPoolAllocator','write_cache_indices','Attention metadata'].map((name,i)=><React.Fragment key={name}>{i>0&&<DiagramConnector className="lp-address-cross" length={20}/>}<button aria-pressed={m.step===i} onClick={()=>{setStep(i);setPlaying(false);}}><code>{name}</code><span>{i===0?'prefix locs: [12,13,14,15]':i===1?(m.step>=1?'out_cache_loc: [4,5]':'out_cache_loc: —'):i===2?(m.step>=2?'[12,13,14,15,4,5]':'req_to_token: —'):'req_to_token[r,p]'}</span></button></React.Fragment>)}</div>
 <p className="lp-address-caption">{c.details[m.step]}</p>
 <div className="lp-address-select"><span>{c.choose}</span>{Array.from({length:6},(_,p)=><button key={p} aria-pressed={m.position===p} onClick={()=>setPosition(p)}>{p}</button>)}</div>
 <p>{c.formulaLead}</p><div className="lp-address-compare"><article><h4>{c.pageTable}</h4><code>page_table = [{[3,m.step>=1?1:'?'].join(', ')}]</code><MathFormula>{'b=\\lfloor p/P\\rfloor,\\quad o=p\\bmod P'}</MathFormula><MathFormula>{'\\mathrm{loc}=\\mathrm{page\\_table}[b]\\cdot P+o'}</MathFormula><MathFormula>{m.addressKnown?'\\mathrm{loc}='+m.page+'\\times4+'+m.offset+'='+m.loc:'\\mathrm{loc}=?'}</MathFormula></article>
 <article><h4>{c.flatTable}</h4><code>{c.row}</code><div className="lp-flat-map">{m.mapping.map((loc,p)=><div key={p} className={p===m.position?'selected':''}><small>{p}</small><b>{loc??'—'}</b></div>)}</div><MathFormula>{'\\mathrm{loc}=\\mathrm{req\\_to\\_token}[r,p]'}</MathFormula><strong>{m.step>=2?'req_to_token[4,'+m.position+'] = '+m.loc:'—'}</strong></article></div>
 <div className="lp-address-target"><DiagramArrow direction="down" size={22}/><strong>{m.step===3?(m.position<4?c.existingTarget:c.newTarget):c.awaitLookup}</strong></div>
 <h4>{c.physical}</h4><div className="lp-address-slots">{m.slots.map(cell=><div key={cell.id} data-address-loc={cell.id} className={cell.kind+(cell.active?' selected':'')}><small>{cell.id}</small><b>{cell.kind==='prefix'?'KV':cell.kind==='suffix'&&m.step>=1&&cell.id<6?'…':'·'}</b></div>)}</div>
 <div className="lp-legend">{['prefix','suffix','other','padding','free'].map(key=><span key={key}><i className={'address-'+key}/>{c[key]}</span>)}</div>
 <p>{c.conclusion}</p><p>{c.radixBoundary}</p><a className="ml-source" href={source('mem_cache/allocation.py',350)} target="_blank" rel="noreferrer">{c.source}<ExternalLink size={12}/></a>
 </section>;
}
