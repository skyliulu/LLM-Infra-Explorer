import LabResults from './transformer-lab/LabResults';
import LessonGuide from './transformer-lab/LessonGuide';
import React,{useRef,useState} from 'react';
import {Play,Square,RotateCcw,Download,Upload,FileCode2,Check,ChevronRight} from 'lucide-react';
import ChapterIcon from './ChapterIcon';
import {useLanguage} from '../lib/LanguageContext';
import {useExperimentState} from '../lib/ExperimentContext';
import {MathFormula} from './linear-attention/MathFormula';
import {DiagramConnector} from './diagram/DiagramArrow';
import PythonEditor from './transformer-lab/PythonEditor';
import usePythonRunner from './transformer-lab/usePythonRunner';
import {LESSONS,lessonForFile,invalidateResults,workspaceFingerprint} from './transformer-lab/course-model';
import {REFERENCES,STARTERS,UPSTREAM,FILES,PROVIDED,UPSTREAM_SHA,UPSTREAM_URL,upstreamHref,workspacePath,session} from './transformer-lab/project';
import {exportProject,importProject} from './transformer-lab/export-project';
import {i18n} from './transformer-lab/i18n';
import './transformer-lab/transformer-lab.css';

export default function TransformerLab(){
 const[lang]=useLanguage(),t=key=>i18n[lang][key];
 const[lessonId,setLessonId]=useExperimentState('TransformerLab.lesson','tensors');
 const lesson=LESSONS.find(x=>x.id===lessonId)||LESSONS[0],copy=t('lessons')[lesson.id];
 const[files,setFiles]=useState(()=>session.files),[scores,setScores]=useState(()=>session.results),[file,setFile]=useState(lesson.files[0]);
 const[panel,setPanel]=useState('guide'),[notice,setNotice]=useState(''),[line,setLine]=useState(null);
 const importInput=useRef(null);
 const runner=usePythonRunner(result=>{
  if(result.source!=='student'||result.demo||result.fingerprint!==workspaceFingerprint(session.files))return;
  const checked={};
  for(const test of result.results){
   const score=checked[test.stage]??={passed:0,total:0};
   score.total++;if(test.passed)score.passed++;
  }
  const next={...session.results,...checked};
  session.results=next;setScores(next);
 });
 const {status,result,error,busy}=runner;
 const provided=PROVIDED.has(file),passed=Object.values(scores).filter(s=>s.passed===s.total&&s.total>0).length;
 const update=(nextFiles,changed)=>{
  session.files=nextFiles;setFiles(nextFiles);const next=changed?invalidateResults(scores,changed):{};session.results=next;setScores(next);runner.reset();setNotice('');
 };
 const edit=code=>update({...files,[file]:code},file);
 const chooseLesson=id=>{setLessonId(id);setFile(LESSONS.find(x=>x.id===id).files[0]);setPanel('guide');runner.reset();setLine(null);};
 const chooseFile=name=>{setFile(name);setLine(null);};
 const run=(source='student',stage=lesson.id)=>{
  const snapshot=source==='reference'?REFERENCES:files;
  runner.run(snapshot,stage,{source,stage,fingerprint:workspaceFingerprint(snapshot)});
 };
 const locate=location=>{if(!FILES.includes(location.file))return;setFile(location.file);setLine(location.line);document.querySelector('.tl-ide')?.scrollIntoView({behavior:'smooth',block:'start'});};
 const loadProject=async e=>{try{const next=await importProject(e.target.files[0]);update(next);setNotice('imported');}catch{setNotice('badImport');}finally{e.target.value='';}};
 const exportFiles=reference=>{exportProject(reference?REFERENCES:files,reference);setNotice('saved');};
 const guideLesson=lessonForFile(file)||lesson,guideCopy=t('lessons')[guideLesson.id];
 const sourceFile=file==='tensor_ops.py'?'tensor-contracts.md':file;
 const upstreamPath=UPSTREAM[sourceFile]?(sourceFile==='tensor-contracts.md'?LESSONS[0].source:'src/mytransformer/'+sourceFile):'ASSIGNMENT.md';
 const displayedFile=panel==='upstream'?sourceFile:file;
 const readonlyCode=panel==='upstream'?UPSTREAM[sourceFile]:REFERENCES[file];
 const next=LESSONS[LESSONS.indexOf(lesson)+1];
 return <div className="chapter-page transformer-lab-page" data-chapter="transformerlab"><div className="chapter-layout">
  <header className="chapter-header tl-header"><div><h1><ChapterIcon chapter="transformerlab"/>{t('title')}</h1><p>{t('subtitle')}</p></div><span className="tl-progress" data-testid="lab-progress">{passed} / {LESSONS.length} {t('completed')}</span></header>
  <div className="chapter-body tl-body">
   <section className="tl-section tl-overview"><h2 data-section-anchor="lab-course">{t('whole')} <small className="tl-edition">{t('edition')}</small></h2><p>{t('wholeLead')}</p><div className="tl-pipeline-scroll"><div className="tl-pipeline">{[['text',String.raw`\mathrm{UTF8}`],['tokenizer',String.raw`(B,T)`],['embedding',String.raw`(B,T,D)`],['blocks',String.raw`(B,T,D)`],['normHead',String.raw`(B,T,V)`],['next',String.raw`(B,1)`]].map(([key,shape],i)=><React.Fragment key={key}>{i>0&&<DiagramConnector length={20}/>}<div><strong>{t(key)}</strong><MathFormula>{shape}</MathFormula></div></React.Fragment>)}</div></div><p className="tl-block-note">{t('decodeInside')}</p></section>
   <section className="tl-section tl-course"><h2>{t('course')}</h2><div className="tl-lessons" role="group" aria-label={t('course')}>{LESSONS.map(item=><button type="button" disabled={busy} key={item.id} aria-pressed={lesson.id===item.id} onClick={()=>chooseLesson(item.id)} data-testid={'lab-lesson-'+item.id}><span>{item.number}{scores[item.id]?.passed===scores[item.id]?.total&&scores[item.id]?.total>0&&<Check size={13}/>}</span><strong>{t('lessons')[item.id].title}</strong><small>{item.files.join(' + ')}</small></button>)}</div></section>
   <section className="tl-section tl-assignment"><div className="tl-assignment-heading"><div><span>{lesson.number}</span><h2 data-section-anchor="lab-workspace">{copy.question}</h2></div>{next&&<button className="tl-link" type="button" disabled={busy} onClick={()=>chooseLesson(next.id)}>{t('nextLesson')}<ChevronRight size={14}/></button>}</div><p>{copy.purpose}</p><div className="tl-deps"><strong>{t('deps')}</strong>{lesson.deps.length?lesson.deps.map(id=><button type="button" key={id} disabled={busy} onClick={()=>chooseLesson(id)}>{LESSONS.find(x=>x.id===id).number} · {t('lessons')[id].title}</button>):<span>{t('noDeps')}</span>}</div>{lesson.deps.length>0&&<p className="tl-caption">{t('depsHint')}</p>}</section>
   <section className="tl-ide" aria-label={t('workspace')}>
    <div className="tl-toolbar"><strong>{t('workspace')}</strong><div><button type="button" disabled={busy} onClick={()=>exportFiles(false)} data-testid="lab-export"><Download size={13}/>{t('export')}</button><button type="button" disabled={busy} onClick={()=>importInput.current?.click()}><Upload size={13}/>{t('import')}</button><input ref={importInput} type="file" accept=".zip" hidden onChange={loadProject} data-testid="lab-import"/></div></div>
    <nav className="tl-filetree" aria-label={t('files')}>{LESSONS.map(item=><div key={item.id}><span>{item.number}</span>{item.files.map(name=><button type="button" key={name} disabled={busy} aria-current={file===name?'page':undefined} onClick={()=>chooseFile(name)} data-testid={'lab-file-'+name}><FileCode2 size={12}/>{name}{files[name]!==STARTERS[name]&&<i/>}</button>)}</div>)}<div><span>{t('provided')}</span>{['demo.py','corpus.txt','runtime.py','__init__.py'].map(name=><button type="button" key={name} disabled={busy} aria-current={file===name?'page':undefined} onClick={()=>chooseFile(name)} data-testid={'lab-file-'+name}><FileCode2 size={12}/>{name}</button>)}</div></nav>
    <div className="tl-editor-pane"><div className="tl-filebar"><span>{workspacePath(file)}</span><small>{lessonForFile(file)?.number} · {t(provided?'readonly':'draft')}</small></div><PythonEditor file={file} value={files[file]} onChange={edit} onRun={()=>{if(!busy)run();}} readOnly={provided||busy} label={t('draft')+' '+file} line={line}/><div className="tl-editor-note">{t('editorHint')}</div></div>
    <aside className="tl-reference-pane"><div className="tl-panel-tabs">{['guide','reference','upstream'].map(id=><button type="button" key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)} data-testid={'lab-panel-'+id}>{t(id)}</button>)}</div>
     {panel==='guide'?<LessonGuide file={file} guideLesson={guideLesson} guideCopy={guideCopy} t={t}/>:<><p className="tl-reference-notice">{t(panel==='reference'?'referenceNotice':'upstreamNotice')}</p>{readonlyCode?<PythonEditor file={panel+'.'+displayedFile} value={readonlyCode} readOnly label={t(panel)+' '+displayedFile}/>:<p className="tl-reference-notice">{t('noUpstream')}</p>}<div className="tl-reference-footer">{panel==='reference'?<><button type="button" disabled={busy||provided} onClick={()=>edit(REFERENCES[file])} data-testid="lab-use-reference">{t('useReference')}</button><button type="button" disabled={busy} onClick={()=>run('reference')} data-testid="lab-run-reference"><Play size={12}/>{t('runReference')} · {lesson.number}</button></>:<a href={upstreamHref(upstreamPath)} target="_blank" rel="noreferrer">{t('source')} ↗</a>}</div></>}
    </aside>
    <div className="tl-ide-footer">{t('fileVsLesson')} {t('draftNotice')}</div>
   </section>
   <div className="tl-actions"><button type="button" className="tl-primary" disabled={busy} onClick={()=>run()} data-testid="lab-run"><Play size={14}/>{t('test')}</button><button type="button" disabled={busy} onClick={()=>run('student','all')} data-testid="lab-run-all">{t('allTests')}</button>{(lesson.id==='lm'||file==='demo.py')&&<><button type="button" disabled={busy} onClick={()=>run('student','demo')} data-testid="lab-run-demo">{t('runDemo')}</button><button type="button" disabled={busy} onClick={()=>run('reference','demo')} data-testid="lab-run-reference-demo">{t('runReferenceDemo')}</button></>}{busy&&<button type="button" onClick={runner.cancel} data-testid="lab-stop"><Square size={13}/>{t('stop')}</button>}<button type="button" disabled={busy||provided} onClick={()=>edit(STARTERS[file])}><RotateCcw size={13}/>{t('reset')}</button></div>
   <p className="tl-caption">{t('runtime')} {t('progressStale')}</p>{notice&&<p role="status" className="tl-notice">{t(notice)}</p>}
   <LabResults status={status} result={result} error={error} locate={locate} t={t}/>
   <section className="tl-section tl-sources"><h2 data-section-anchor="lab-sources">{t('authorship')}</h2><p>{t('attribution')}</p><p>{t('scope')}</p><a href={UPSTREAM_URL} target="_blank" rel="noreferrer">yiboban/MyTransformer ↗</a><span>{t('version')} · <a href={upstreamHref('ASSIGNMENT.md')} target="_blank" rel="noreferrer">{UPSTREAM_SHA.slice(0,7)}</a></span><details><summary>{t('license')}</summary><pre>{UPSTREAM.LICENSE}</pre></details><details><summary>{t('local')}</summary><p>{t('localBody')}</p><button type="button" onClick={()=>exportFiles(true)}><Download size={13}/>{t('exportReference')}</button></details></section>
  </div>
 </div></div>;
}
