export const DEEPSEEK = Object.freeze({layers:61,denseLayers:3,hidden:7168,denseWidth:18432,expertWidth:2048,routed:256,active:8,shared:1,vocab:129280});
export const FFN_DEFAULTS = Object.freeze({layer:0,input:'context',delta:0});
export const INPUTS = {
 context:[[1,-1,0.5,2],[0,1,-2,1],[2,0,-1,0.5]],
 contrast:[[-1,2,-0.5,1],[1,-2,0,0.5],[0.5,1,2,-1]],
 zero:[[0,0,0,0],[0,0,0,0],[0,0,0,0]],
};
export const GAMMA=[1,0.8,1.2,1];
export const EPS=1e-6;
export const EXPERTS=['shared','routed7','routed42'];
export const COEFFICIENTS=[1,1.5,1];
export const isMoE=layer=>layer>=DEEPSEEK.denseLayers;
export function validFFNConfig(x) {
 return x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===3&&
 Number.isInteger(x.layer)&&x.layer>=0&&x.layer<61&&Object.hasOwn(INPUTS,x.input)&&
 typeof x.delta==='number'&&Number.isFinite(x.delta)&&x.delta>=-2&&x.delta<=2;
}
export function normalizeFFNConfig(x={}) {
 return {layer:Number.isInteger(x.layer)?Math.max(0,Math.min(60,x.layer)):0,input:Object.hasOwn(INPUTS,x.input)?x.input:'context',delta:Number.isFinite(x.delta)?Math.max(-2,Math.min(2,x.delta)):0};
}
export const sigmoid=x=>1/(1+Math.exp(-x));
export const silu=x=>x*sigmoid(x);
export const matmul=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((sum,x,k)=>sum+x*b[k][j],0)));
export const add=(a,b)=>a.map((row,i)=>row.map((x,j)=>x+b[i][j]));
export const scale=(a,s)=>a.map(row=>row.map(x=>x*s));
export const transpose=a=>a[0].map((_,i)=>a.map(row=>row[i]));
export function weightsFor(kind='dense') {
 const width=kind==='dense'?6:3;
 const phase={dense:0,shared:1,routed7:2,routed42:3}[kind]??0;
 const gate=Array.from({length:4},(_,i)=>Array.from({length:width},(_,j)=>((((i+1)*(j+2)+phase*3)%9)-4)/4));
 const up=Array.from({length:4},(_,i)=>Array.from({length:width},(_,j)=>((((i+2)*(j+1)+phase*2)%11)-5)/4));
 const down=Array.from({length:width},(_,i)=>Array.from({length:4},(_,j)=>((((i+2)*(j+3)+phase)%9)-4)/5));
 return {gate,up,down,width};
}
export function swiglu(x,w) {
 const g=matmul(x,w.gate),u=matmul(x,w.up),s=g.map(row=>row.map(silu));
 const z=s.map((row,i)=>row.map((v,j)=>v*u[i][j]));
 return {g,u,s,z,f:matmul(z,w.down)};
}
export function computeFFN(x,kind) {
 const w=weightsFor(kind);
 return {kind,w,...swiglu(x,w)};
}
export function deriveFFN(config=FFN_DEFAULTS) {
 const c=normalizeFFNConfig(config),moe=isMoE(c.layer);
 const r=INPUTS[c.input].map(row=>[...row]);r[1][0]+=c.delta;
 const stats=r.map(row=>{const meanSquare=row.reduce((s,v)=>s+v*v,0)/4;return {meanSquare,rms:Math.sqrt(meanSquare+EPS)}});
 const x=r.map((row,i)=>row.map((v,j)=>v/stats[i].rms*GAMMA[j]));
 const dense=computeFFN(x,'dense'),experts=EXPERTS.map(kind=>computeFFN(x,kind));
 const contributions=experts.map((e,i)=>scale(e.f,COEFFICIENTS[i]));
 const aggregate=contributions.reduce((a,b)=>add(a,b),x.map(row=>row.map(()=>0)));
 const update=moe?aggregate:dense.f;
 return {config:c,moe,r,x,stats,dense,experts,contributions,update,y:add(r,update),blocks:Array.from({length:61},(_,id)=>({id,moe:isMoE(id),selected:id===c.layer})),realWidth:moe?2048:18432};
}
export function inspectFFN(model,{expert='shared',token=1,channel=0,output=0}={}) {
 const calc=model.moe?model.experts[EXPERTS.includes(expert)?EXPERTS.indexOf(expert):0]:model.dense;
 const row=Math.max(0,Math.min(2,token)),col=Math.max(0,Math.min(calc.w.width-1,channel)),out=Math.max(0,Math.min(3,output));
 return {calc,row,col,out,gateTerms:model.x[row].map((v,i)=>v*calc.w.gate[i][col]),upTerms:model.x[row].map((v,i)=>v*calc.w.up[i][col]),downTerms:calc.z[row].map((v,i)=>v*calc.w.down[i][out])};
}
export const FORMULAS={
 block:'R=H_{\\ell}+\\operatorname{MLA}_{\\ell}(\\operatorname{RMSNorm}(H_{\\ell}))',
 residual:'H_{\\ell+1}=R+\\operatorname{FFN}_{\\ell}(\\operatorname{RMSNorm}(R))',
 full:'F(X)=\\big[\\operatorname{SiLU}(XW_g)\\odot(XW_u)\\big]W_d',
 norm:'X_{t,j}=\\frac{R_{t,j}}{\\sqrt{\\frac1d\\sum_{k=0}^{d-1}R_{t,k}^{2}+\\varepsilon}}\\,\\gamma_j',
 project:'G=XW_g,\\qquad U=XW_u',
 silu:'S=\\operatorname{SiLU}(G)=G\\odot\\sigma(G),\\qquad\\sigma(g)=\\frac1{1+e^{-g}}',
 gate:'Z=S\\odot U',
 down:'F=ZW_d',
 return:'Y=R+F',
 moe:'F_{\\mathrm{toy}}=F_{\\mathrm{shared}}+1.5F_7+1.0F_{42}',
 nonlinear:'f(x)=\\operatorname{SiLU}(x)\\,x,\\quad f(2)\\ne2f(1)',
};
