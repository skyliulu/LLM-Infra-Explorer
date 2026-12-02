import React,{useEffect,useLayoutEffect,useRef} from 'react';
import {basicSetup} from 'codemirror';
import {EditorState,Compartment} from '@codemirror/state';
import {EditorView,keymap} from '@codemirror/view';
import {indentWithTab} from '@codemirror/commands';
import {python} from '@codemirror/lang-python';
import {autocompletion,completeFromList} from '@codemirror/autocomplete';
import {HighlightStyle,syntaxHighlighting} from '@codemirror/language';
import {tags} from '@lezer/highlight';

const completion=completeFromList([
 ...['def','class','return','import','from','for','in','if','else','elif','raise','with','yield','None','True','False','self'].map(label=>({label,type:'keyword'})),
 ...['split_heads','merge_heads','Linear','Embedding','RMSNorm','stable_softmax','RotaryPositionalEmbedding','make_causal_mask','scaled_dot_product_attention','MultiHeadSelfAttention','SwiGLU','TransformerBlock','TransformerConfig','TransformerLM','train_bpe','BPETokenizer'].map(label=>({label,type:'function'})),
]);
const colors=HighlightStyle.define([
 {tag:tags.keyword,color:'#c4b5fd'},{tag:[tags.string,tags.special(tags.string)],color:'#86efac'},
 {tag:tags.comment,color:'#94a3b8'},{tag:[tags.number,tags.bool],color:'#fbbf24'},
 {tag:tags.function(tags.variableName),color:'#7dd3fc'},{tag:tags.typeName,color:'#f9a8d4'},
]);
const theme=EditorView.theme({
 '&':{backgroundColor:'#0d1117',color:'#e2e8f0',height:'100%'},
 '.cm-content':{fontFamily:'ui-monospace,SFMono-Regular,Menlo,monospace',fontSize:'12px',lineHeight:'1.75',padding:'12px 0',caretColor:'#a5f3fc'},
 '.cm-gutters':{backgroundColor:'#0d1117',color:'#64748b',borderRight:'1px solid #263245'},
 '.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'#172335'},
 '.cm-scroller':{overflow:'auto'},'.cm-selectionBackground':{backgroundColor:'#334155 !important'},
 '.cm-tooltip':{backgroundColor:'#172335',color:'#e2e8f0',border:'1px solid #475569'},
},{dark:true});

export default function PythonEditor({file,value,onChange,onRun,readOnly=false,label,line}){
 const host=useRef(null),view=useRef(null),current=useRef(file),cache=useRef(new Map()),muted=useRef(false),callbacks=useRef({onChange,onRun});callbacks.current={onChange,onRun};
 const editing=useRef(new Compartment());
 const editExtensions=()=>[EditorState.readOnly.of(readOnly),EditorView.editable.of(!readOnly),EditorView.contentAttributes.of({'aria-label':label,'data-testid':readOnly?'lab-reference-code':'lab-editor-input','spellcheck':'false'})];
 const create=()=>EditorState.create({doc:value,extensions:[
  basicSetup,...(file.endsWith('.py')?[python(),autocompletion({override:[completion]})]:[]),
  syntaxHighlighting(colors),theme,EditorView.lineWrapping,
  editing.current.of(editExtensions()),
  keymap.of([indentWithTab,{key:'Mod-Enter',run:()=>{callbacks.current.onRun?.();return true;}}]),
  EditorView.updateListener.of(update=>{if(update.docChanged&&!muted.current)callbacks.current.onChange?.(update.state.doc.toString());}),
 ]});
 useLayoutEffect(()=>{view.current=new EditorView({state:create(),parent:host.current});return()=>view.current?.destroy();},[]);
 useEffect(()=>{
  const editor=view.current;if(!editor)return;
  if(current.current!==file){cache.current.set(current.current,editor.state);const cached=cache.current.get(file);editor.setState(cached?.doc.toString()===value?cached:create());current.current=file;}
  else if(editor.state.doc.toString()!==value){muted.current=true;editor.dispatch({changes:{from:0,to:editor.state.doc.length,insert:value}});muted.current=false;}
  editor.dispatch({effects:editing.current.reconfigure(editExtensions())});
 },[file,value,readOnly,label]);
 useEffect(()=>{if(!line||!view.current||readOnly)return;const doc=view.current.state.doc,number=Math.max(1,Math.min(line,doc.lines)),from=doc.line(number).from;view.current.dispatch({selection:{anchor:from},effects:EditorView.scrollIntoView(from,{y:'center'})});view.current.focus();},[line,file]);
 return <div ref={host} className="tl-code"/>;
}
