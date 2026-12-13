import {TENSORS,source,filename} from './model.js';
export {filename};
const targets={q:'model.layers.0.attention.fused_qkvbfg_proj.weight',gate:'model.layers.0.mlp.gate_up_proj.weight',expert:'model.layers.2.mlp.experts.w13_weight',embed:'model.word_embeddings.weight'};
export const RECORDS=['q','gate','expert','embed'].map(id=>({...TENSORS[id],id,file:1,target:targets[id],dtype:'BF16',bytes:TENSORS[id].shape.reduce((a,b)=>a*b)*2}));
export const LAST_STEP=24;
export const PHASES=['read','match','partition','copy','commit'];
export const stageSource=op=>op==='config'?source('hf_transformers/config.py',314):op==='construct'?source('model_loader/loader.py',311):op==='index'?source('model_loader/weight_utils.py',976):op==='read'?source('model_loader/weight_utils.py',1329):op==='match'?source('models/bailing_moe_v3.py',1778):op==='post'?source('model_loader/loader.py',1135):source('layers/linear.py',707);
export function placement(record,rank){
 if(record.id==='expert')return {owned:rank===1,start:128,end:129,shape:[768,2560],bytes:rank===1?record.bytes:0,localExpert:0,regions:[['gate',0,768],['up',768,1536]],targetShape:[128,1536,2560]};
 const rows=record.shape[0]/4;
 return {owned:true,start:rank*rows,end:(rank+1)*rows,shape:[rows,record.shape[1]],bytes:record.bytes/4,
  regions:record.id==='q'?[['Q',0,1024],['K',1024,2048],['V',2048,3072],['B',3072,3080],['F',3080,4104],['G',4104,5128]]:record.id==='gate'?[['gate',0,1536],['up',1536,3072]]:[],
  targetShape:record.id==='q'?[5128,2560]:record.id==='gate'?[3072,2560]:[rows,2560]};
}
export function deriveLifecycle(rawStep=0,missing=false){
 const requested=Math.max(0,Math.min(LAST_STEP,Math.trunc(Number(rawStep)||0))),step=missing?Math.min(requested,3):requested,blocked=missing&&step===3;
 const index=step>=4?Math.min(3,Math.floor((step-4)/5)):-1,record=index<0?null:RECORDS[index];
 const op=step===0?'idle':step===1?'config':step===2?'construct':step===3?'index':step===24?'post':PHASES[(step-4)%5];
 const ranks=Array.from({length:4},(_,rank)=>({rank,gpu:rank,allocated:step>=2,records:RECORDS.map((r,i)=>({...r,...placement(r,rank),committed:step>=8+i*5&&placement(r,rank).owned})),receiving:op==='copy'&&placement(record,rank).owned}));
 return {step,blocked,op,record,index,ranks,done:step===24,cpuVisible:index>=0&&op!=='post',mapped:['match','partition','copy','commit','post'].includes(op),partitioned:['partition','copy','commit','post'].includes(op),source:record&&['partition','copy','commit'].includes(op)?record.id==='expert'?source('layers/moe/fused_moe_triton/layer.py',1216):record.id==='embed'?source('layers/vocab_parallel_embedding.py',385):stageSource(op):stageSource(op)};
}
