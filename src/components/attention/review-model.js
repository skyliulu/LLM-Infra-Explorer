import {delta,normalizeRms} from './history-model.js';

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
