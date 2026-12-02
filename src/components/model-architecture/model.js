export const ARCHITECTURE=Object.freeze({layers:61,denseLayers:3,hidden:7168,vocab:129280,routed:256,active:8,shared:1});
export const TOY_ROUTES=Object.freeze([[0,2],[1,2],[0,3]]);
export function deriveArchitecture({layer=3,token=1,expert=2}={}){
 const l=Number.isInteger(layer)?Math.max(0,Math.min(60,layer)):3;
 const t=Number.isInteger(token)?Math.max(0,Math.min(2,token)):1;
 const e=Number.isInteger(expert)?Math.max(0,Math.min(3,expert)):2;
 const start=Math.max(0,Math.min(58,l-1));
 return {layer:l,token:t,expert:e,moe:l>=3,
  window:Array.from({length:3},(_,i)=>({id:start+i,selected:start+i===l,moe:start+i>=3})),
  routes:TOY_ROUTES.map((ids,id)=>({id,ids,selected:id===t})),
  experts:Array.from({length:4},(_,id)=>({id,active:TOY_ROUTES[t].includes(id),selected:id===e,tokens:TOY_ROUTES.flatMap((ids,k)=>ids.includes(id)?[k]:[])})),
  previous:l===0?null:l-1,next:l===60?null:l+1,
 };
}
export const FORMULAS={
 norm:String.raw`\begin{aligned}r_t&=\sqrt{\frac1d\sum_{j=1}^{d}X_{t,j}^2+\varepsilon}\\Y_{t,j}&=\gamma_j\frac{X_{t,j}}{r_t}\end{aligned}`,
 residual:String.raw`\begin{aligned}R&=H+A\\H_{\ell+1}&=R+F\end{aligned}`,

 recurrence:String.raw`H_{\ell+1}=\operatorname{Block}_{\ell}(H_{\ell})`,
 attention:String.raw`R=H_{\ell}+\operatorname{Attention}_{\ell}(\operatorname{RMSNorm}(H_{\ell}))`,
 ffn:String.raw`H_{\ell+1}=R+\operatorname{FFN}_{\ell}(\operatorname{RMSNorm}(R))`,
 dense:String.raw`f_{\mathrm{Dense}}(x_t)=\operatorname{MLP}(x_t)`,
 moe:String.raw`f_{\mathrm{MoE}}(x_t)=E_{\mathrm{shared}}(x_t)+\sum_{i\in S_t}a_{t,i}E_i(x_t)`,
};
