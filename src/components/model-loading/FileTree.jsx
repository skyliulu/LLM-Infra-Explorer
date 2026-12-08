import React,{useState} from 'react';
import {Folder,FolderOpen,FileCode2,ChevronRight,ChevronDown,Layers} from 'lucide-react';
import {FILES} from './model';

export default function FileTree({selected,onSelect,t}){
 const[open,setOpen]=useState({'.':true,assets:false,'.eval_results':false,'@weights':false});
 const toggle=name=>{setOpen(v=>({...v,[name]:!v[name]}));onSelect(name);};
 const fileNode=(f,nested=false)=><button type="button" className={`ml-tree-leaf ${nested?'nested':''}`} key={f.name} aria-pressed={selected===f.name} onClick={()=>onSelect(f.name)} title={f.name}><FileCode2 size={14}/><span>{nested?f.name.split('/').at(-1):f.name}</span></button>;
 const folderNode=(name,label,children,virtual=false)=><div className="ml-tree-folder" key={name}><button type="button" className="ml-tree-folder-button" aria-expanded={open[name]} aria-pressed={selected===name} onClick={()=>toggle(name)}>{open[name]?<ChevronDown size={13}/>:<ChevronRight size={13}/>} {virtual?<Layers size={15}/>:open[name]?<FolderOpen size={15}/>:<Folder size={15}/>}<span>{label}</span><small>{children.length}</small></button>{open[name]&&<div className="ml-tree-children">{children.map(f=>fileNode(f,true))}</div>}</div>;
 return <div className="ml-file-tree" aria-label={t('fileList')}>
  <button type="button" className="ml-tree-root" aria-expanded={open['.']} aria-pressed={selected==='.'} onClick={()=>toggle('.')}>{open['.']?<ChevronDown size={14}/>:<ChevronRight size={14}/>}<FolderOpen size={16}/><strong>Kimi-K3/</strong><small>119</small></button>
  {open['.']&&<div className="ml-tree-children">{FILES.filter(f=>!f.name.includes('/')&&f.kind!=='shard').map(f=>fileNode(f))}
  {folderNode('@weights',t('weightFiles'),FILES.filter(f=>f.kind==='shard'),true)}
  {folderNode('assets','assets/',FILES.filter(f=>f.name.startsWith('assets/')))}
  {folderNode('.eval_results','.eval_results/',FILES.filter(f=>f.name.startsWith('.eval_results/')))}
  </div>}
 </div>;
}
