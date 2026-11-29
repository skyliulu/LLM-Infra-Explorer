import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {SGLANG_SOURCE} from '../../../../src/components/attention/sglang-source.js';
import {deriveAttentionModel,INPUTS,WEIGHTS} from '../../../../src/components/attention/model.js';
const excerptIds=[];
for(const[id,s]of Object.entries(SGLANG_SOURCE)){
 const lines=readFileSync('/Users/carintimber/sglang/'+s.file,'utf8').split('\n').slice(s.start-1,s.end);
 const indent=Math.min(...lines.filter(x=>x.trim()).map(x=>x.match(/^ */)[0].length));
 assert.equal(lines.map(x=>x.slice(indent)).join('\n'),s.code,id);excerptIds.push(id);
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
let configurations=0,checkedValues=0;
for(const input of ['base','contrast'])for(const values of ['base','alternate'])for(const shift of [0,7,32]){
 const model=deriveAttentionModel({input,values,shift,rope:true,causal:true,scaled:true});
 const weights=[WEIGHTS.q,WEIGHTS.k,values==='base'?WEIGHTS.v:WEIGHTS.alternateV];
 // PyTorch's packed [out,in] weight and F.linear x @ weight.T.
 const packed=weights.flatMap(w=>[0,1,2,3].map(out=>w.map(row=>row[out])));
 const projected=INPUTS[input].map(row=>packed.map(outWeight=>outWeight.reduce((s,w,i)=>s+w*row[i],0)));
 const q=projected.map(row=>row.slice(0,4)),k=projected.map(row=>row.slice(4,8)),v=projected.map(row=>row.slice(8,12));
 const rotate=(row,position)=>[0,1].flatMap(head=>{
  const re=row[2*head],im=row[2*head+1],c=Math.cos(position),s=Math.sin(position);
  return [re*c-im*s,re*s+im*c];
 });
 const qr=q.map((row,i)=>rotate(row,i+shift)),kr=k.map((row,i)=>rotate(row,i+shift));
 // Non-contiguous physical KV slots verify request-index lookup preserves logical order.
 const slots=[4,1,5,0],kc=[],vc=[];for(let t=0;t<4;t++){kc[slots[t]]=kr[t];vc[slots[t]]=v[t];}
 const flatOutput=q.map((_,m)=>[0,1].flatMap(h=>{
  const logits=slots.map((slot,n)=>n>m?-Infinity:(qr[m][2*h]*kc[slot][2*h]+qr[m][2*h+1]*kc[slot][2*h+1])/Math.sqrt(2));
  const exp=logits.map(z=>Math.exp(z-Math.max(...logits))),den=exp.reduce((s,x)=>s+x,0),p=exp.map(x=>x/den);
  return [0,1].map(c=>slots.reduce((s,slot,n)=>s+p[n]*vc[slot][2*h+c],0));
 }));
 for(let m=0;m<4;m++)for(let c=0;c<4;c++){
  near(flatOutput[m][c],model.concatenated[m][c]);checkedValues++;
  const y=WEIGHTS.o.reduce((s,row,i)=>s+flatOutput[m][i]*row[c],0);
  near(y,model.output[m][c]);checkedValues++;
 }
 configurations++;
}
const result={revision:'7ae368efde14f0b2abe769a5fbb99b8154b2a9b7',excerptIds,configurations,checkedValues,tolerance:1e-10,scope:'Independent mathematical and layout oracle; no SGLang, PyTorch, cache allocator, CPU/GPU kernel execution.'};
writeFileSync(new URL('review-source-oracle.json',import.meta.url),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
