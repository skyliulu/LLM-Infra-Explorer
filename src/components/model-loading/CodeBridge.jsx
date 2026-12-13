import React,{useState} from 'react';
import {ExternalLink,CornerDownRight,Undo2,FolderGit2} from 'lucide-react';
import {CODE_FILES} from './code-files';
export default function CodeBridge({t}){
 const[id,setId]=useState('hf-config'),[history,setHistory]=useState([]);
 const file=CODE_FILES.find(f=>f.id===id);
 const visit=next=>{setHistory(h=>[...h,id]);setId(next);};
 return <div className="ml-code-browser"><div className="ml-code-browser-title"><h3 data-section-anchor="modelloading-config">{t('codeBrowserTitle')}</h3><span>{t('excerptNote')}</span></div><div className="ml-code-browser-grid">
 <nav aria-label={t('relatedCodeFiles')}>{['HF','SGLang'].map(repo=><div key={repo}><strong><FolderGit2 size={14}/>{repo==='HF'?'HF · inclusionAI/Ling-3.0-flash':'SGLang · python/sglang/srt'}</strong>{CODE_FILES.filter(f=>f.repo===repo).map(f=><button key={f.id} onClick={()=>visit(f.id)} aria-pressed={id===f.id}><code>{f.path}</code></button>)}</div>)}</nav>
 <div className="ml-code-editor"><div className="ml-editor-tab"><span>{file.repo}</span><code>{file.path}</code><a href={file.url} target="_blank" rel="noreferrer" aria-label={t('openFile')}><ExternalLink size={14}/></a></div><div className="ml-editor-lines">{file.lines.map((line,i)=>{const links=file.edges.filter(e=>e.line===i+1);return <div key={i} className={links.length?'linked':''}><small>{i+1}</small><code>{line}</code>{links.map((edge,j)=><button key={j} onClick={()=>visit(edge.to)} title={t(edge.kind)} aria-label={`${t(edge.kind)} · ${CODE_FILES.find(f=>f.id===edge.to).path}`}><CornerDownRight size={14}/></button>)}</div>;})}</div><div className="ml-code-explanation"><p>{t(file.note)}</p>{file.base&&<div><small>{t('pythonBase')}</small><code>{file.base}</code></div>}</div></div>
 <aside className="ml-file-relations"><h4>{t('crossFileRelations')}</h4>{file.edges.map((e,i)=>{const target=CODE_FILES.find(f=>f.id===e.to);return <button key={i} onClick={()=>visit(e.to)}><span>{t(e.kind)}</span><strong>{target.repo}</strong><code>{target.path}</code><CornerDownRight size={15}/></button>;})}<p>{t('codeRelationNote')}</p><button className="ml-back-file" disabled={!history.length} onClick={()=>{setId(history.at(-1));setHistory(h=>h.slice(0,-1));}}><Undo2 size={14}/>{t('backToPreviousFile')}</button></aside>
 </div></div>;
}
