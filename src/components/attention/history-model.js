const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const mv=(a,x)=>a.map(r=>dot(r,x));
const tr=a=>a[0].map((_,j)=>a.map(r=>r[j]));
const sumWeighted=(weights,vectors)=>vectors[0].map((_,d)=>weights.reduce((s,w,i)=>s+w*vectors[i][d],0));
const softmax=xs=>{const e=xs.map(x=>Math.exp(x-Math.max(...xs))),z=e.reduce((a,b)=>a+b);return e.map(x=>x/z);};
const rotate=(x,p,on)=>on?[Math.cos(p)*x[0]-Math.sin(p)*x[1],Math.sin(p)*x[0]+Math.cos(p)*x[1]]:[...x];
export function normalizeRms(input,eps=1e-6){
 const denominator=Math.sqrt(input.reduce((s,x)=>s+x*x,0)/input.length+eps);
 return {denominator,values:input.map(x=>x/denominator)};
}
export const MLA_DEFAULTS=Object.freeze({tokens:3,query:0.6,rope:true});
export const KDA_DEFAULTS=Object.freeze({alpha0:0.3,alpha1:0.95,beta:1,readKey:1});
const bounded=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
export const validMlaConfig=c=>!!c&&Object.keys(c).length===3&&Number.isInteger(c.tokens)&&c.tokens>=1&&c.tokens<=6&&bounded(c.query,-1,1)&&typeof c.rope==='boolean';
export const validKdaConfig=c=>!!c&&Object.keys(c).length===4&&bounded(c.alpha0,.05,1)&&bounded(c.alpha1,.05,1)&&bounded(c.beta,0,1)&&[0,1].includes(c.readKey);
export const HISTORY_WEIGHTS=Object.freeze({
 down:[[.7,-.2,.3,.1],[.1,.6,-.4,.2]],
 kr:[[.2,.1,.4,-.2],[-.1,.5,.1,.3]],
 uk:[[[1,.2],[-.3,.8],[.5,-.4]],[[.4,.9],[.7,-.2],[-.6,.5]]],
 uv:[[[.6,-.2],[.4,.9]],[[-.3,.8],[.7,.1]]],
 qc:[[[.5,.1,-.2,.3],[.2,.7,.1,-.2],[-.4,.2,.6,.1]],[[.1,-.3,.6,.2],[.5,.4,-.2,.1],[.2,.1,.3,-.4]]],
 qr:[[[.2,.3,-.1,.4],[.4,-.2,.2,.1]],[[-.1,.4,.3,.2],[.5,.1,-.2,.3]]],
});
const INPUTS=[[1,0,.5,-.5],[0,1,-.5,.5],[.5,-.5,1,0],[-.5,.75,.2,1],[.2,.1,.8,-.4],[.9,-.3,.1,.6]];
export function deriveMlaModel(raw=MLA_DEFAULTS,rawLatentScale=1){
 const c=validMlaConfig(raw)?raw:MLA_DEFAULTS,w=HISTORY_WEIGHTS;
 const latentScale=[1,10].includes(rawLatentScale)?rawLatentScale:1;
 const queryInput=[.4+c.query,.2,-.3,1],records=INPUTS.slice(0,c.tokens).map((h,i)=>{
  const rawC=mv(w.down,h).map(x=>x*latentScale),norm=normalizeRms(rawC);
  return {i,h,rawC,rms:norm.denominator,c:norm.values,kr:rotate(mv(w.kr,h),i,c.rope)};
 });
 const heads=[0,1].map(id=>{
  const qc=mv(w.qc[id],queryInput),qr=rotate(mv(w.qr[id],queryInput),c.tokens,c.rope),qAbsorbed=mv(tr(w.uk[id]),qc);
  const expanded=records.map(r=>({k:mv(w.uk[id],r.c),v:mv(w.uv[id],r.c)}));
  const scores=expanded.map((r,j)=>(dot(qc,r.k)+dot(qr,records[j].kr))/Math.sqrt(5));
  const contentScores=expanded.map(r=>dot(qc,r.k)/Math.sqrt(5));
  const positionScores=records.map(r=>dot(qr,r.kr)/Math.sqrt(5));
  const absorbedScores=records.map(r=>(dot(qAbsorbed,r.c)+dot(qr,r.kr))/Math.sqrt(5));
  const weights=softmax(scores),absorbedWeights=softmax(absorbedScores);
  const expandedOutput=sumWeighted(weights,expanded.map(r=>r.v)),latentOutput=sumWeighted(absorbedWeights,records.map(r=>r.c)),absorbedOutput=mv(w.uv[id],latentOutput);
  const badUp=[0,1].map(p=>{const cols=tr(w.uk[id]).map(col=>{const xy=rotate(col.slice(0,2),p,c.rope);return [...xy,col[2]];});return tr(cols);});
  return {id,qc,qr,qAbsorbed,expanded,scores,contentScores,positionScores,absorbedScores,weights,absorbedWeights,expandedOutput,latentOutput,absorbedOutput,badUp,
   maxError:Math.max(...scores.map((x,j)=>Math.abs(x-absorbedScores[j])),...expandedOutput.map((x,j)=>Math.abs(x-absorbedOutput[j])))};
 });
 const expandedCache=records.map((r,j)=>heads.flatMap(h=>[...h.expanded[j].k,...r.kr,...h.expanded[j].v]));
 return {config:c,latentScale,queryInput,records,heads,weights:w,expandedCache,latentCache:records.map(r=>[...r.c,...r.kr]),expandedElements:c.tokens*14,latentElements:c.tokens*4,expandedBytes:c.tokens*28,latentBytes:c.tokens*8,scale:Math.sqrt(5)};
}
export const KDA_LAST=17;
export const KDA_STAGES=Object.freeze(['input','decay','retrieve','residual','write','read']);
export function delta(before,k,v,alpha,beta,q){
 const decayed=before.map(row=>row.map((x,j)=>x*alpha[j])),prediction=mv(decayed,k),error=v.map((x,j)=>x-prediction[j]);
 const update=error.map(x=>k.map(y=>beta*x*y)),after=decayed.map((row,i)=>row.map((x,j)=>x+update[i][j]));
 return {before,decayed,prediction,error,update,after,output:mv(after,q),alpha,beta,k,v,q};
}
export function deriveKdaModel(rawStep=0,raw=KDA_DEFAULTS){
 const config=validKdaConfig(raw)?raw:KDA_DEFAULTS,step=Math.max(0,Math.min(KDA_LAST,Math.trunc(Number(rawStep)||0))),token=Math.floor(step/6),stage=step%6;
 const inputs=[{k:[1,0],v:[1,0],q:[1,0]},{k:[0,1],v:[0,1],q:[0,1]},{k:[1,0],v:[-1,0],q:config.readKey===0?[1,0]:[0,1]}];
 const lanes=['gdn','kda'].map(id=>{
  let before=[[0,0],[0,0]];
  for(let t=0;t<token;t++){const e=inputs[t];before=delta(before,e.k,e.v,[1,1],1,e.q).after;}
  const e=inputs[token],alpha=token<2?[1,1]:id==='gdn'?[config.alpha0,config.alpha0]:[config.alpha0,config.alpha1],beta=token<2?1:config.beta;
  const result=delta(before,e.k,e.v,alpha,beta,e.q);
  return {...result,id,state:stage>=4?result.after:before,outputVisible:stage===5,writeVisible:stage>=4,
   recall0:mv(result.after,[1,0]),recall1:mv(result.after,[0,1])};
 });
 return {step,token,stage,stageId:KDA_STAGES[stage],done:step===KDA_LAST,config,input:inputs[token],lanes,written:token+(stage>=4?1:0),completed:token+(stage===5?1:0)};
}
export const HISTORY_FORMULAS={
 mlaCompress:'\\begin{aligned}r_j&=\\rho W^{DKV}h_j,\\quad c_j^{KV}=\\operatorname{RMSNorm}(r_j)\\\\k^C_{j,h}&=W^{UK}_h c_j^{KV},\\quad v_{j,h}=W^{UV}_h c_j^{KV}\\end{aligned}',
 mlaScore:'s_{t,j,h}=\\frac{(q^C_{t,h})^\\top W^{UK}_h c_j^{KV}+(q^R_{t,h})^\\top k^R_j}{\\sqrt{d_{nope}+d_R}}',
 mlaAbsorb:'\\widehat q_{t,h}=(W^{UK}_h)^\\top q^C_{t,h},\\quad s_{t,j,h}=\\frac{\\widehat q_{t,h}^\\top c_j^{KV}+(q^R_{t,h})^\\top k^R_j}{\\sqrt{d_{nope}+d_R}}',
 mlaOutput:'a_{t,:,h}=\\operatorname{softmax}(s_{t,:,h}),\\quad o_{t,h}=W^{UV}_h\\!\\left(\\sum_j a_{t,j,h}c_j^{KV}\\right)',
 ropeBarrier:'q_t^\\top R_t^\\top R_j W^{UK}_h c_j^{KV}\\quad (R_t^\\top R_j\\text{ depends on }j)',
 kdaDecay:'\\bar S_t=S_{t-1}\\operatorname{Diag}(\\alpha_t)',
 kdaResidual:'\\widehat v_t=\\bar S_t k_t,\\quad e_t=v_t-\\widehat v_t',
 kdaWrite:'S_t=\\bar S_t+\\beta_t e_t k_t^\\top,\\quad o_t=S_tq_t',
 kdaCompact:'S_t=S_{t-1}\\operatorname{Diag}(\\alpha_t)(I-\\beta_tk_tk_t^\\top)+\\beta_t v_tk_t^\\top',
 stateLayout:'S_t\\in\\mathbb R^{d_v\\times d_k},\\quad q_t,k_t,\\alpha_t\\in\\mathbb R^{d_k},\\quad v_t,o_t\\in\\mathbb R^{d_v}',
};

export const REVIEW_DEFAULTS=Object.freeze({latentScale:1,forgetRaw:-2,outputRaw:0});
export const validReviewConfig=c=>!!c&&Object.keys(c).length===3&&[1,10].includes(c.latentScale)&&['forgetRaw','outputRaw'].every(k=>typeof c[k]==='number'&&Number.isFinite(c[k])&&c[k]>=-4&&c[k]<=4);
const sigmoid=x=>1/(1+Math.exp(-x));

// A fixed two-channel specimen of Ling's safe-gate Decode path.
// Q/K and V are already prepared; projections, convolution and L2Norm are outside this specimen.
export function deriveGateProbe(raw=REVIEW_DEFAULTS){
 const config=validReviewConfig(raw)?raw:REVIEW_DEFAULTS;
 const f=[config.forgetRaw,-2],logRetention=f.map(x=>-5*sigmoid(x)),alpha=logRetention.map(Math.exp);
 const result=delta([[2,4],[0,1]],[1,0],[0,2],alpha,.5,[1,0]);
 const normalized=normalizeRms(result.output).values,gate=[sigmoid(config.outputRaw),sigmoid(config.outputRaw)];
 return {config,f,logRetention,alpha,state:result.after,rawOutput:result.output,normalized,gate,gated:normalized.map((x,i)=>x*gate[i]),before:result.before};
}

export const REVIEW_FORMULAS={
 rms:String.raw`c_i=\gamma_i\frac{r_i}{\sqrt{\frac1d\sum_j r_j^2+\varepsilon}}`,
 nativeDown:String.raw`h:\ 2560\;\xrightarrow{D}\;512\;\xrightarrow{\mathrm{RMSNorm}}\;512`,
 nativeUp:String.raw`c:\ 512\;\xrightarrow{U_K,U_V}\;32\times128\ \text{each}`,
 retention:String.raw`\lambda=-5\,\sigma(F),\qquad\alpha=e^\lambda`,
 output:String.raw`y=\operatorname{RMSNorm}(Sq)\odot\sigma(G)`,
 lowRank:String.raw`2560\xrightarrow{W_a}128\xrightarrow{W_b}4096`,
 direct:String.raw`2560\xrightarrow{W}4096`,
 scoreParts:String.raw`s_j=\frac{(q^C)^\top k_j^C}{\sqrt{d_C+d_R}}+\frac{(q^R)^\top k_j^R}{\sqrt{d_C+d_R}}`,
};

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
