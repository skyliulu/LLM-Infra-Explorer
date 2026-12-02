import React,{useState} from 'react';
import {SOURCE,SGLANG_SHA} from './source';
import '../attention/sglang-ide.css';
export default function SourcePanel({t}){
 const [tab,setTab]=useState('projection'),s=SOURCE[tab];
 return <div className="sg-ide ff-source" data-testid="ffn-source"><div className="sg-ide-title"><span aria-hidden="true">● ● ●</span><strong>{t('sourceSGLang')}</strong></div><div className="sg-ide-tabs">{Object.entries(SOURCE).map(([id,item])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)} data-testid={'ffn-source-'+id}>{t(item.label)}</button>)}</div><div className="ff-source-body"><div><div className="sg-file-bar"><code>{s.path}</code><span>{s.start}–{s.start+s.code.length-1}</span></div><pre>{s.code.map((line,i)=><div className="sg-code-line" key={i} data-line={s.start+i}><span className="sg-line-number">{s.start+i}</span><code className="sg-line-content">{line}</code></div>)}</pre></div><div className="ff-source-note"><p>{t(s.note)}</p><p>{t('sourceNote')}</p></div></div><footer><span>{t('sourceRange')}</span><a href={'https://github.com/sgl-project/sglang/blob/'+SGLANG_SHA+'/python/sglang/srt/'+s.path+'#L'+s.start} target="_blank" rel="noreferrer">{t('sourceLink')} ↗</a></footer></div>;
}
