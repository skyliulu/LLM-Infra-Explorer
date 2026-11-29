// Formula-level comparison of pinned SGLang v0.5.6 scaling classes.
// LongRoPE factors are an explicit illustrative configuration, not search results.
export const ROPE_TYPES = ['default','linear','dynamic','yarn','longrope','llama3'];
export const TYPES_DIM = 16, TYPES_BASE = 10000, TYPES_L0 = 8192;
export const TYPES_DEFAULTS = Object.freeze({type:'linear',factor:4,pair:6,gap:8192,table:'long'});
export function validRoPETypesConfig(c) {
  return Boolean(c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).length===5&&ROPE_TYPES.includes(c.type)&&[1,2,4,8].includes(c.factor)&&Number.isInteger(c.pair)&&c.pair>=0&&c.pair<8&&Number.isInteger(c.gap)&&c.gap>=0&&c.gap<=32768&&['short','long'].includes(c.table)&&Object.keys(c).every(k=>Object.hasOwn(TYPES_DEFAULTS,k)));
}
export function normalizeRoPETypesConfig(input={}) {
  const c={...TYPES_DEFAULTS,...input};
  if(!ROPE_TYPES.includes(c.type))c.type=TYPES_DEFAULTS.type;
  if(![1,2,4,8].includes(c.factor))c.factor=TYPES_DEFAULTS.factor;
  for(const [key,max]of [['pair',7],['gap',32768]])c[key]=Number.isFinite(c[key])?Math.min(max,Math.max(0,Math.round(c[key]))):TYPES_DEFAULTS[key];
  if(!['short','long'].includes(c.table))c.table=TYPES_DEFAULTS.table;
  return Object.fromEntries(Object.keys(TYPES_DEFAULTS).map(key=>[key,c[key]]));
}
const clamp=x=>Math.max(0,Math.min(1,x));
export function deriveRoPETypes(input={}) {
  const config=normalizeRoPETypesConfig(input),{type,factor:s,pair,gap,table}=config;
  const dim=TYPES_DIM,base=TYPES_BASE,originalLength=TYPES_L0,targetLength=originalLength*s;
  const dynamicMultiplier=s*targetLength/originalLength-(s-1);
  const effectiveBase=type==='dynamic'?base*dynamicMultiplier**(dim/(dim-2)):base;
  const yarnLow=Math.max(0,Math.floor(dim*Math.log(originalLength/(32*2*Math.PI))/(2*Math.log(base))));
  const yarnHigh=Math.min(dim-1,Math.ceil(dim*Math.log(originalLength/(2*Math.PI))/(2*Math.log(base))));
  const shortFactors=Array.from({length:dim/2},()=>1);
  const longFactors=shortFactors.map((_,i)=>Number((s**(i/(dim/2-1))).toFixed(4)));
  const rescaleFactors=table==='short'?shortFactors:longFactors;
  const amplitude=type==='yarn'?1+.1*Math.log(s):type==='longrope'&&s>1?Math.sqrt(1+Math.log(s)/Math.log(originalLength)):1;
  const rows=shortFactors.map((_,i)=>{
    const frequency=base**(-2*i/dim),wavelength=2*Math.PI/frequency;
    let scaled=frequency,keep=1,band='unchanged';
    if(type==='linear'){scaled=frequency/s;band='uniform';}
    if(type==='dynamic'){scaled=effectiveBase**(-2*i/dim);band=i===0?'unchanged':'base';}
    if(type==='yarn'){
      keep=1-clamp((i-yarnLow)/(yarnHigh-yarnLow||.001));
      scaled=frequency*(keep+(1-keep)/s);band=keep===1?'high':keep===0?'low':'blend';
    }
    if(type==='longrope'){scaled=frequency/rescaleFactors[i];band='configured';}
    if(type==='llama3'){
      keep=clamp((originalLength/wavelength-1)/(4-1));
      scaled=frequency*(keep+(1-keep)/s);band=keep===1?'high':keep===0?'low':'blend';
    }
    const angle=gap*scaled,baselineAngle=gap*frequency;
    return {id:i,frequency,scaled,wavelength,ratio:scaled/frequency,keep,band,angle,baselineAngle,turns:angle/(2*Math.PI),baselineTurns:baselineAngle/(2*Math.PI),score:amplitude**2*Math.cos(angle),baselineScore:Math.cos(baselineAngle)};
  });
  const selected=rows[pair],q=[amplitude,0],k=[amplitude*Math.cos(selected.angle),amplitude*Math.sin(selected.angle)];
  const cacheRows=[0,1,2].map(position=>({position,cos:amplitude*Math.cos(position*selected.scaled),sin:amplitude*Math.sin(position*selected.scaled)}));
  const configPreview={rope_type:type};
  if(type!=='default'&&type!=='longrope')configPreview.factor=s;
  if(type==='yarn')Object.assign(configPreview,{beta_fast:32,beta_slow:1});
  if(type==='longrope')Object.assign(configPreview,{short_factor:shortFactors,long_factor:longFactors.map(n=>Number(n.toFixed(4)))});
  if(type==='llama3')Object.assign(configPreview,{low_freq_factor:1,high_freq_factor:4,original_max_position_embeddings:originalLength});
  return {config,dim,base,originalLength,targetLength,effectiveBase,dynamicMultiplier,yarnLow,yarnHigh,shortFactors,longFactors,rescaleFactors,amplitude,rows,selected,q,k,cacheRows,configPreview};
}
export const TYPE_FORMULAS = {
  pipeline:String.raw`\text{config}\ \longrightarrow\ \theta'_i,a\ \longrightarrow\ \bigl(a\cos(m\theta'_i),a\sin(m\theta'_i)\bigr)`,
  default:String.raw`\theta'_i=\theta_i=B^{-2i/d_{\mathrm{rot}}}`,
  linear:String.raw`\alpha'_i(m)=\frac{m}{s}\theta_i=m\frac{\theta_i}{s}`,
  dynamic:String.raw`\begin{aligned}L&=sL_0,\quad B'=B\left(s\frac{L}{L_0}-(s-1)\right)^{d_{\mathrm{rot}}/(d_{\mathrm{rot}}-2)}\\\theta'_i&=(B')^{-2i/d_{\mathrm{rot}}}\end{aligned}`,
  yarn:String.raw`\theta'_i=\gamma_i\theta_i+(1-\gamma_i)\frac{\theta_i}{s},\quad a=1+0.1\ln s`,
  longrope:String.raw`\theta'_i=\frac{\theta_i}{c_i},\quad a=\sqrt{1+\frac{\ln s}{\ln L_0}}\quad(s>1)`,
  llama3:String.raw`\begin{aligned}\lambda_i&=2\pi/\theta_i\\\theta'_i&=\begin{cases}\theta_i&\lambda_i<L_0/4\\\theta_i/s&\lambda_i>L_0\\\gamma_i\theta_i+(1-\gamma_i)\theta_i/s&L_0/4\le\lambda_i\le L_0\end{cases}\end{aligned}`,
  pair:String.raw`q_i=\begin{bmatrix}1\\0\end{bmatrix},\quad k_i=\begin{bmatrix}1\\0\end{bmatrix},\quad q'_i{}^{\!\top}k'_i=a^2\cos(\Delta m\,\theta'_i)`,
};
