export const MEMORY_DEFAULTS=Object.freeze({filter:'blend',neighbor:0,readKey:0});
export const MEMORY_INPUTS=Object.freeze([1,2,3,4,0,0,0,0]);
export const MEMORY_LAST=MEMORY_INPUTS.length-1;
export function validMemoryConfig(c){return !!c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).length===3&&['blend','difference'].includes(c.filter)&&[0,1].includes(c.neighbor)&&[0,1].includes(c.readKey);}
export function normalizeMemoryConfig(c={}){return {filter:['blend','difference'].includes(c.filter)?c.filter:'blend',neighbor:c.neighbor===1?1:0,readKey:c.readKey===1?1:0};}
export const MEMORY_FORMULAS=Object.freeze({
 conv:String.raw`u_{t,c}=(Wh_t)_c,\quad z_{t,c}=\sum_{j=0}^{3}a_{c,j}u_{t-j,c}`,
 prepare:String.raw`q_t=\operatorname{L2Norm}(\operatorname{SiLU}(z^Q_t)),\quad k_t=\operatorname{L2Norm}(\operatorname{SiLU}(z^K_t)),\quad v_t=\operatorname{SiLU}(z^V_t)`,
 scalar:String.raw`\bar S_t=0.8S_{t-1},\quad v_t=\operatorname{SiLU}(z_t),\quad S_t=\bar S_t+0.5(v_t-\bar S_t)=0.4S_{t-1}+0.5v_t`,
 axes:String.raw`S\in\mathbb R^{d_v\times d_k},\quad e=v-\bar S k\in\mathbb R^{d_v},\quad \Delta S=\beta e k^\top\in\mathbb R^{d_v\times d_k},\quad o=S q\in\mathbb R^{d_v}`,
 projection:String.raw`W_{Q,K,V}:\ [4096,2560],\qquad4096=32\times128`,
});
export const silu=x=>x/(1+Math.exp(-x));
export function causalConvTrace(inputs,coefficients){
 let state=0;
 return inputs.map((input,t)=>{
  const before=Array.from({length:3},(_,i)=>({position:t-3+i,value:inputs[t-3+i]??0}));
  const terms=Array.from({length:4},(_,i)=>{const position=t-3+i,value=inputs[position]??0,weight=coefficients[3-i];return {position,value,weight,product:value*weight};});
  const z=terms.reduce((s,v)=>s+v.product,0),v=silu(z),stateBefore=state;
  // One V channel; q=k=1, beta=.5 and alpha=.8 isolate the two history mechanisms.
  state=.4*state+.5*v;
  return {t,input,before,terms,z,v,stateBefore,state,after:[...before.slice(1),{position:t,value:input}]};
 });
}
export function deriveMemoryProbe(rawStep=3,rawConfig=MEMORY_DEFAULTS){
 const config=normalizeMemoryConfig(rawConfig),step=Math.max(0,Math.min(MEMORY_LAST,Math.trunc(Number(rawStep)||0)));
 const coefficients=config.filter==='blend'?[4,3,2,1]:[1,-1,0,0];
 const frames=causalConvTrace(MEMORY_INPUTS,coefficients),without=causalConvTrace([0,...MEMORY_INPUTS.slice(1)],coefficients);
 const frame=frames[step],previous=config.neighbor===0?[1,0]:[0,1],current=[0,1];
 const keyZ=current.map((v,i)=>v+previous[i]),keySilu=keyZ.map(silu),length=Math.hypot(...keySilu),key=keySilu.map(v=>v/length);
 const state=[[10,30],[20,40]],query=config.readKey===0?[1,0]:[0,1],output=state.map(row=>row.reduce((sum,v,i)=>sum+v*query[i],0));
 return {config,step,done:step===MEMORY_LAST,phase:step===MEMORY_LAST?'done':step===0?'idle':'running',coefficients,frames,frame,without:without[step],probeEffect:frame.state-without[step].state,probeDirect:step<=3&&coefficients[step]!==0,previous,current,keyZ,key,state,query,output};
}
export function lingStateShape(tp=4,slots=4){
 const degree=[2,4,8].includes(tp)?tp:4,heads=32/degree;
 return {tp:degree,heads,channels:heads*128,layers:35,slots,temporal:[35,slots+1,heads,128,128],conv:[35,slots+1,3,3*heads*128],headBytes:128*128*4,temporalSlotBytes:35*heads*128*128*4,convSlotBytes:35*3*3*heads*128*2};
}
