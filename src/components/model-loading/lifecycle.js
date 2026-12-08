import {TENSORS,source} from './model.js';

// Four pinned checkpoint records, aligned for teaching rather than real iterator order.
export const RECORDS=[
 {id:'q',label:'Q',file:1,name:TENSORS.q.name,shape:[12288,7168],dtype:'BF16',target:TENSORS.q.target,slot:'fused_qkvg[Q]',axis:'qAxis',color:'#2563eb',bytes:176160768},
 {id:'gate',label:'gate',file:1,name:TENSORS.gate.name,shape:[33792,7168],dtype:'BF16',target:TENSORS.gate.target,slot:'gate_up[gate]',axis:'gateAxis',color:'#7c3aed',bytes:484442112},
 {id:'expert',label:'E56 · w1',file:2,name:'language_model.model.layers.1.block_sparse_moe.experts.56.w1.weight_packed',shape:[3072,1792],dtype:'U8 · MXFP4',target:'model.layers.1.mlp.experts.w13_weight',scaleTarget:'model.layers.1.mlp.experts.w13_weight_scale',slot:'w13[local 0, w1]',axis:'expertAxis',color:'#c2410c',bytes:5849088,scaleShape:[3072,112]},
 {id:'embed',label:'Embedding',file:94,name:TENSORS.embed.name,shape:[163840,7168],dtype:'BF16',target:TENSORS.embed.target,slot:'embed_tokens',axis:'embedAxis',color:'#0891b2',bytes:2348810240},
];
export const LAST_STEP=24;
export const PHASES=['read','match','partition','copy','commit'];
export const filename=n=>`model-${String(n).padStart(5,'0')}-of-000096.safetensors`;
export const stageSource=op=>op==='config'?source('hf_transformers/config.py',314):op==='construct'?source('model_loader/loader.py',311):op==='index'?source('model_loader/weight_utils.py',976):op==='read'?source('model_loader/weight_utils.py',1329):op==='match'?source('models/kimi_k3.py',4821):op==='post'?source('model_loader/loader.py',1135):source('layers/linear.py',707);
export function placement(record,rank){
 if(record.id==='expert')return {owned:rank===1,start:56,end:57,shape:[3072,1792],bytes:rank===1?record.bytes:0,localExpert:0};
 const rows=record.shape[0]/16;
 return {owned:true,start:rank*rows,end:(rank+1)*rows,shape:[rows,record.shape[1]],bytes:record.bytes/16};
}
export function deriveLifecycle(rawStep=0,missing=false){
 const requested=Math.max(0,Math.min(LAST_STEP,Math.trunc(Number(rawStep)||0)));
 const step=missing?Math.min(requested,3):requested;
 const blocked=missing&&step===3;
 const index=step>=4?Math.min(3,Math.floor((step-4)/5)):-1;
 const record=index<0?null:RECORDS[index];
 const op=step===0?'idle':step===1?'config':step===2?'construct':step===3?'index':step===24?'post':PHASES[(step-4)%5];
 const ranks=Array.from({length:16},(_,rank)=>({rank,node:Math.floor(rank/8),gpu:rank%8,allocated:step>=2,records:RECORDS.map((r,i)=>({...r,...placement(r,rank),committed:!blocked&&step>=8+i*5&&placement(r,rank).owned})),receiving:op==='copy'&&placement(record,rank).owned}));
 return {step,blocked,op,record,index,ranks,done:step===24&&!blocked,cpuVisible:index>=0&&op!=='post',mapped:['match','partition','copy','commit','post'].includes(op),partitioned:['partition','copy','commit','post'].includes(op),source:record&&['partition','copy','commit'].includes(op)?record.id==='expert'?source('layers/moe/fused_moe_triton/layer.py',1216):record.id==='embed'?source('layers/vocab_parallel_embedding.py',385):stageSource(op):stageSource(op)};
}
