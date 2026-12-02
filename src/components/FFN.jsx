import PracticeBridge from './transformer-lab/PracticeBridge';
import React,{useMemo,useRef,useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {ArrowUp,ArrowRight} from './diagram/DiagramArrow';
import ChapterIcon from './ChapterIcon';
import {useLanguage} from '../lib/LanguageContext';
import {useExperimentState} from '../lib/ExperimentContext';
import {MathFormula} from './linear-attention/MathFormula';
import {Heading,Matrix,VectorCells,Formula} from './attention/AttentionPrimitives';
import {FFN_DEFAULTS,deriveFFN,inspectFFN,FORMULAS,COEFFICIENTS,silu} from './ffn/model';
import {i18n} from './ffn/i18n';
import {V3_URL,SGLANG_SHA} from './ffn/source';
import SourcePanel from './ffn/SourcePanel';
import './attention/attention.css';
import './ffn/ffn.css';
const fmt=(x,n=3)=>Number(x.toFixed(n)).toString();
function Dot({a,b,result,symbol}) {
 const terms=a.map((v,i)=>'('+fmt(v,4)+')('+fmt(b[i],4)+')');
 const lines=[];for(let i=0;i<terms.length;i+=2)lines.push((i===0?symbol+'&=':'&\\quad+')+terms.slice(i,i+2).join('+'));
 return <Formula>{'\\begin{aligned}'+lines.join('\\\\')+'\\\\&\\approx'+fmt(result,5)+'\\end{aligned}'}</Formula>;
}
function Product({left,right,result,selectedRow,selectedColumn,onSelect}){return <div className="ff-matrix-product"><Matrix name={left.name} values={left.values} selectedRow={selectedRow}/><MathFormula>{'\\times'}</MathFormula><Matrix name={right.name} values={right.values} selectedColumn={selectedColumn} onColumnSelect={onSelect}/><MathFormula>{'='}</MathFormula><Matrix name={result.name} values={result.values} selectedRow={selectedRow} selectedColumn={selectedColumn} onColumnSelect={onSelect}/></div>;}
function SiLUPlot({g,t}) {
 const px=x=>150+x*25,py=y=>135-y*24;
 const d=Array.from({length:101},(_,i)=>{const x=-5+i/10;return(i?'L':'M')+px(x)+','+py(silu(x));}).join(' ');
 return <div className="ff-silu-plot"><h3>{t('siluCurve')}</h3><svg role="img" aria-label={t('siluCurve')} viewBox="0 0 300 165"><path d="M20 135H280 M150 10V155" className="ff-axis"/><path d={d} className="ff-curve"/><line x1={px(g)} y1="135" x2={px(g)} y2={py(silu(g))} className="ff-guide"/><circle cx={px(g)} cy={py(silu(g))} r="4" className="ff-point"/></svg><MathFormula>{'g='+fmt(g,3)+',\\quad\\operatorname{SiLU}(g)='+fmt(silu(g),3)}</MathFormula></div>;
}
export default function FFN() {
 const [lang]=useLanguage(),t=key=>i18n[lang][key];
 const [config,setConfig]=useExperimentState('FFN.config',{...FFN_DEFAULTS});
 const [expert,setExpert]=useState('shared'),[token,setToken]=useState(1),[channel,setChannel]=useState(0),[out,setOut]=useState(0);
 const model=useMemo(()=>deriveFFN(config),[config]);
 const selected=inspectFFN(model,{expert,token,channel,output:out}),{calc,row,col}=selected;
 const top=useRef(null),formula=useRef(null);
 const change=(key,value)=>setConfig(c=>({...c,[key]:value}));
 const scroll=ref=>ref.current?.scrollIntoView({behavior:'smooth',block:'start'});
 const zoom=id=>{setExpert(id);scroll(formula);};
 const reset=()=>{setConfig({...FFN_DEFAULTS});setExpert('shared');setToken(1);setChannel(0);setOut(0);};
 const symbol=model.moe?(calc.kind==='shared'?'F_{\\mathrm{shared}}':calc.kind==='routed7'?'F_7':'F_{42}'):'F';
 const g=calc.g[row][col],u=calc.u[row][col],s=calc.s[row][col],z=calc.z[row][col];
 const counter=[1,2].map(x=>silu(x)*x);
 return <div className="chapter-page attn-page ffn-page" data-chapter="ffn"><div className="chapter-layout">
  <header className="chapter-header attn-header"><div><h1><ChapterIcon chapter="ffn"/>{t('title')}</h1><p>{t('subtitle')}</p></div><button type="button" className="attn-reset" onClick={reset} data-testid="ffn-reset"><RotateCcw size={15}/>{t('reset')}</button></header>
  <div className="chapter-body attn-body">
   <section ref={top} className="attn-section ff-context" data-testid="ffn-architecture">
    <Heading n="01" id="ffn-architecture" title={t('contextTitle')} lead={t('contextLead')}/>
    <a className="attn-link" href="#modelarch">{t('wholeModel')} ↗</a>
    <div className="attn-config"><label>{t('selectBlock')}<select data-testid="ffn-layer" value={config.layer} onChange={e=>change('layer',Number(e.target.value))}>{model.blocks.map(b=><option key={b.id} value={b.id}>{t('block')} {b.id} · {b.id<3?'Dense FFN':'MoE'}</option>)}</select></label></div>
    <div className="ff-context-chain"><div><MathFormula>{'H_{'+config.layer+'}'}</MathFormula><span>{t('blockInput')}</span></div><ArrowRight size={20}/><div><strong>{t('attention')}</strong><span>{t('contextAttention')}</span></div><ArrowRight size={20}/><div className="ff-context-active"><strong>{model.moe?t('moe'):t('dense')}</strong><span>{t('contextFFN')}</span>{model.moe&&<span>{t('perExpert')}</span>}<MathFormula>{'7168\\to'+model.realWidth+'\\to7168'}</MathFormula></div><ArrowRight size={20}/><div><MathFormula>{'H_{'+(config.layer+1)+'}'}</MathFormula><span>{config.layer===60?t('toFinal'):t('nextBlock')}</span></div></div>
    <p>{t('roleBody')}</p><button className="attn-link" type="button" onClick={()=>zoom(model.moe?'shared':'dense')} data-testid="ffn-zoom-dense">{t('zoom')} ↓</button>
   </section>
   <section className="attn-section ff-equation" ref={formula} data-testid="ffn-equation">
    <div className="ff-breadcrumb"><span>{t('breadcrumb')} · DeepSeek-V3 / {t('block')} {config.layer} / {model.moe?t(calc.kind==='shared'?'expertShared':calc.kind==='routed7'?'expert7':'expert42'):'Dense FFN'}</span><button className="attn-link" type="button" onClick={()=>scroll(top)} data-testid="ffn-back"><ArrowUp size={14}/>{t('backModel')}</button></div>
    <Heading n="02" id="ffn-equation" title={t('formula')} lead={t('formulaLead')}/>
    <SourcePanel t={t}/>
    <Formula>{'\\begin{aligned}G&=XW_g,\\quad U=XW_u\\\\F(X)&=[\\operatorname{SiLU}(G)\\odot U]W_d\\end{aligned}'}</Formula>
    <div className="ff-shape-bridge"><div><span>{t('realShape')}</span><MathFormula>{'7168\\to'+model.realWidth+'\\to7168'}</MathFormula></div><div><span>{t('toyShape')}</span><MathFormula>{'4\\to'+calc.w.width+'\\to4'}</MathFormula></div></div><p>{t('shapeNote')}</p>
    {model.moe&&<><div className="attn-config"><label>{t('expert')}<select data-testid="ffn-expert" value={calc.kind} onChange={e=>setExpert(e.target.value)}>{['shared','routed7','routed42'].map((id,i)=><option value={id} key={id}>{t(['expertShared','expert7','expert42'][i])}</option>)}</select></label></div><p className="attn-caption" data-testid="ffn-moe-scope">{t('moeFixture')}</p></>}
    <p className="attn-caption">{t('fixture')}</p>
   </section>
   <section className="attn-section" data-testid="ffn-input">
    <Heading n="03" id="ffn-input" title={t('inputTitle')}/>
    <div className="attn-config ff-config"><label>{t('inputPreset')}<select data-testid="ffn-input-preset" value={config.input} onChange={e=>change('input',e.target.value)}>{['context','contrast','zero'].map(key=><option key={key} value={key}>{t(key)}</option>)}</select></label><label className="ff-perturb">{t('perturb')}<input data-testid="ffn-delta" type="range" min="-2" max="2" step=".25" value={config.delta} onChange={e=>change('delta',Number(e.target.value))}/><output>{fmt(config.delta,2)}</output></label></div>
    <div className="attn-selection"><div><span>{t('row')}</span>{[0,1,2].map(id=><button key={id} type="button" aria-pressed={row===id} onClick={()=>setToken(id)} data-testid={'ffn-token-'+id}>{id}</button>)}</div></div>
    <p>{t('normBody')} <a className="attn-link" href="#rmsnorm">{t('normChapter')} ↗</a></p><Formula>{FORMULAS.norm}</Formula>
    <div className="ff-input-matrices"><Matrix name="R" values={model.r} selectedRow={row}/><MathFormula>{'\\xrightarrow{\\operatorname{RMSNorm}}'}</MathFormula><Matrix name="X" values={model.x} selectedRow={row}/><div><span>{t('gamma')}</span><VectorCells name={'\\gamma'} values={[1,.8,1.2,1]}/></div></div>
    <Formula>{'r_{'+row+'}=\\sqrt{'+fmt(model.stats[row].meanSquare,4)+'+10^{-6}}\\approx'+fmt(model.stats[row].rms,5)}</Formula>
   </section>
   <section className="attn-section" data-testid="ffn-projection">
    <Heading n="04" id="ffn-projection" title={t('projection')} lead={t('projectionLead')}/>
    <div className="attn-selection"><div><span>{t('channel')}</span>{Array.from({length:calc.w.width},(_,i)=><button key={i} type="button" aria-pressed={col===i} onClick={()=>setChannel(i)} data-testid={'ffn-channel-'+i}>{i}</button>)}</div></div>
    <p className="attn-caption">{t('cellHint')}</p>
    <h3>{t('gateProjection')}</h3><Product left={{name:'X',values:model.x}} right={{name:'W_g',values:calc.w.gate}} result={{name:'G',values:calc.g}} selectedRow={row} selectedColumn={col} onSelect={setChannel}/>
    <h3>{t('upProjection')}</h3><Product left={{name:'X',values:model.x}} right={{name:'W_u',values:calc.w.up}} result={{name:'U',values:calc.u}} selectedRow={row} selectedColumn={col} onSelect={setChannel}/>
    <h3>{t('scalar')}</h3><div className="ff-scalars"><Dot symbol={'G_{'+row+','+col+'}'} a={model.x[row]} b={calc.w.gate.map(r=>r[col])} result={g}/><Dot symbol={'U_{'+row+','+col+'}'} a={model.x[row]} b={calc.w.up.map(r=>r[col])} result={u}/></div>
    <p className="attn-caption">{t('weightLayout')}</p><div className="ff-packed"><h3>{t('packed')}</h3><Formula>{'[G\\;U]=X[W_g\\;W_u]'}</Formula><p>{t('packedBody')}</p><MathFormula>{'(3\\times4)(4\\times'+(2*calc.w.width)+')=3\\times'+(2*calc.w.width)}</MathFormula></div>
   </section>
   <section className="attn-section" data-testid="ffn-gating">
    <Heading n="05" id="ffn-gating" title={t('gating')} lead={t('gatingLead')}/>
    <Formula>{FORMULAS.silu}</Formula><div className="ff-gate-layout"><div><div className="ff-elementwise"><Matrix name="G" values={calc.g} selectedRow={row} selectedColumn={col}/><MathFormula>{'\\xrightarrow{\\operatorname{SiLU}}'}</MathFormula><Matrix name="S" values={calc.s} selectedRow={row} selectedColumn={col}/></div><p>{t('siluBody')}</p></div><SiLUPlot g={g} t={t}/></div>
    <Formula>{'S_{'+row+','+col+'}=\\frac{'+fmt(g,5)+'}{1+e^{-('+fmt(g,5)+')}}\\approx'+fmt(s,5)}</Formula>
    <div className="ff-matrix-product"><Matrix name="S" values={calc.s} selectedRow={row} selectedColumn={col}/><MathFormula>{'\\odot'}</MathFormula><Matrix name="U" values={calc.u} selectedRow={row} selectedColumn={col}/><MathFormula>{'='}</MathFormula><Matrix name="Z" values={calc.z} selectedRow={row} selectedColumn={col}/></div>
    <Formula>{'Z_{'+row+','+col+'}=('+fmt(s,5)+')('+fmt(u,5)+')\\approx'+fmt(z,5)}</Formula><p>{t('productBody')}</p>
    <div className="ff-nonlinear"><h3>{t('nonlinear')}</h3><Formula>{FORMULAS.nonlinear}</Formula><Formula>{'f(2)\\approx'+fmt(counter[1],4)+',\\quad2f(1)\\approx'+fmt(2*counter[0],4)}</Formula><p>{t('nonlinearBody')}</p></div>
   </section>
   <section className="attn-section" data-testid="ffn-down">
    <Heading n="06" id="ffn-down" title={t('down')} lead={t('downLead')}/>
    <div className="attn-selection"><div><span>{t('outChannel')}</span>{[0,1,2,3].map(id=><button type="button" key={id} aria-pressed={selected.out===id} onClick={()=>setOut(id)} data-testid={'ffn-output-'+id}>{id}</button>)}</div></div>
    <Product left={{name:'Z',values:calc.z}} right={{name:'W_d',values:calc.w.down}} result={{name:symbol,values:calc.f}} selectedRow={row} selectedColumn={selected.out} onSelect={setOut}/>
    <h3>{t('scalar')}</h3><Dot symbol={symbol+'['+row+','+selected.out+']'} a={calc.z[row]} b={calc.w.down.map(r=>r[selected.out])} result={calc.f[row][selected.out]}/><p>{t('downMeaning')}</p>
   </section>
   <section className="attn-section" data-testid="ffn-output">
    <Heading n="07" id="ffn-output" title={t('output')} lead={t('outputLead')}/>
    {model.moe&&<div className="ff-aggregation"><h3>{t('aggregate')}</h3><p>{t('aggregateBody')}</p><Formula>{FORMULAS.moe}</Formula><div className="ff-contributions">{model.contributions.map((values,i)=><div key={i}><span>{t(['sharedTerm','expert7Term','expert42Term'][i])}</span><Matrix name={['F_{\\mathrm{shared}}','1.5F_7','F_{42}'][i]} values={values} selectedRow={row}/></div>)}</div><Dot symbol={'F_{\\mathrm{toy}}['+row+','+selected.out+']'} a={model.experts.map(e=>e.f[row][selected.out])} b={COEFFICIENTS} result={model.update[row][selected.out]}/></div>}
    <div className="ff-matrix-product"><Matrix name="R" values={model.r} selectedRow={row}/><MathFormula>{'+'}</MathFormula><Matrix name={model.moe?'F_{\\mathrm{toy}}':'F'} values={model.update} selectedRow={row}/><MathFormula>{'='}</MathFormula><Matrix name="Y" values={model.y} selectedRow={row}/></div>
    <p className="attn-note">{t('residualMeaning')}</p><h3>{t('training')}</h3><p>{t('trainingBody')}</p><button className="attn-link" type="button" onClick={()=>scroll(top)}><ArrowUp size={14}/>{t('backModel')}</button>
   </section>
<PracticeBridge chapter="ffn"/>
   <section className="attn-section attn-sources"><h2 data-section-anchor="ffn-sources">{t('sources')}</h2><div><a href={'https://github.com/sgl-project/sglang/blob/'+SGLANG_SHA+'/python/sglang/srt/models/deepseek_v2.py#L442'} target="_blank" rel="noreferrer">{t('sourceSGLang')}</a><a href={V3_URL+'model.py#L707'} target="_blank" rel="noreferrer">{t('sourceV3')}</a><a href="https://arxiv.org/html/2412.19437v2#S2" target="_blank" rel="noreferrer">{t('sourcePaper')}</a></div><p>{t('scope')}</p><a className="attn-link" href="#modelarch">{t('nextRead')}</a></section>
  </div>
 </div></div>;
}
