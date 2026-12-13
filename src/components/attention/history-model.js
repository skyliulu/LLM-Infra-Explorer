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
