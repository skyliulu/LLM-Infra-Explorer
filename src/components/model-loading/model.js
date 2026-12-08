export const HF_REV = '0352df43ab9ad7b90c37b473adbcdda2d4a7a66b';
export const SGL_REV = '49c9d75462ff8b7192c20f117bbd861d4dffd3ad';
export const hf = path => `https://huggingface.co/moonshotai/Kimi-K3/blob/${HF_REV}/${path}`;
export const source = (path,line) => `https://github.com/sgl-project/sglang/blob/${SGL_REV}/python/sglang/srt/${path}${line?`#L${line}`:''}`;
export const FILES = [
 ['config.json','config','config'],['configuration_kimi_k3.py','config','configClass'],['generation_config.json','config','generation'],
 ['tokenizer_config.json','token','tokenConfig'],['tokenization_kimi.py','token','tokenCode'],['tiktoken.model','token','vocab'],['encoding_k3.py','token','encoding'],
 ['preprocessor_config.json','vision','preConfig'],['kimi_k3_processor.py','vision','processor'],['kimi_k3_vision_processing.py','vision','image'],['media_utils.py','vision','media'],
 ['modeling_kimi_k3.py','code','wrapper'],['modeling_kimi_linear.py','code','language'],['model.safetensors.index.json','weights','index'],
 ...Array.from({length:96},(_,i)=>[`model-${String(i+1).padStart(5,'0')}-of-000096.safetensors`,'weights','shard']),
 ['README.md','info','readme'],['LICENSE','info','license'],['.gitattributes','info','git'],['assets/kimi-logo.png','info','logo'],
 ...['apex-agents','deep-swe','gpqa','hle','moonshotai__Kimi-K3'].map(n=>[`.eval_results/${n}.yaml`,'info','eval']),
].map(([name,group,kind])=>({name,group,kind}));
export const TENSORS = {
 q:{name:'language_model.model.layers.0.self_attn.q_proj.weight',rows:12288,cols:7168,shard:1,parts:['Q','K','V','G'],target:'model.layers.0.self_attn.fused_qkvg_proj.weight',slot:0,sourceLine:3994},
 gate:{name:'language_model.model.layers.0.mlp.gate_proj.weight',rows:33792,cols:7168,shard:1,parts:['gate','up'],target:'model.layers.0.mlp.gate_up_proj.weight',slot:0,sourceLine:4031},
 embed:{name:'language_model.model.embed_tokens.weight',rows:163840,cols:7168,shard:94,parts:['vocab'],target:'model.embed_tokens.weight',slot:0,sourceLine:3502},
};
export const DEFAULTS = {tensor:'q',tp:4,rank:0};
export function validConfig(v){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===3&&Object.hasOwn(TENSORS,v.tensor)&&[1,2,4,8,16].includes(v.tp)&&Number.isInteger(v.rank)&&v.rank>=0&&v.rank<v.tp;}
export function deriveLoading(config,step=0,missing=false,cache=false,warm=false){
 const c=validConfig(config)?config:DEFAULTS,t=TENSORS[c.tensor];
 const phase=Math.max(0,Math.min(missing?2:4,Math.trunc(step)||0));
 const blocked=missing&&phase>=2,written=!blocked&&phase>=3,loaded=!blocked&&phase===4;
 const shardRows=t.rows/c.tp;
 return {...c,t,phase,blocked,written,loaded,cache:loaded&&cache,warm:loaded&&cache&&warm,ready:loaded&&cache&&warm,
  start:c.rank*shardRows,end:(c.rank+1)*shardRows,shardRows,globalBytes:t.rows*t.cols*2,localBytes:shardRows*t.cols*2,
  targetRows:shardRows*t.parts.length,filename:`model-${String(t.shard).padStart(5,'0')}-of-000096.safetensors`,
  ranks:Array.from({length:c.tp},(_,r)=>({rank:r,start:r*shardRows,end:(r+1)*shardRows,selected:r===c.rank})),
 };
}
export const fullLayers = [4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,93];
export const layerType = i => fullLayers.includes(i+1)?'MLA':'KDA';
export const FOLDERS=[
 {name:'.',kind:'rootFolder',isFolder:true},
 {name:'assets',kind:'assetFolder',isFolder:true},
 {name:'.eval_results',kind:'evalFolder',isFolder:true},
 {name:'@weights',kind:'weightCollection',isCollection:true},
];
export function deriveExperts(ep=4,expert=224){
 const size=[1,2,4,8].includes(ep)?ep:4,id=Math.max(0,Math.min(895,Math.trunc(expert)||0)),local=896/size;
 return {ep:size,expert:id,owner:Math.floor(id/local),localId:id%local,local,ranks:Array.from({length:size},(_,rank)=>({rank,start:rank*local,end:(rank+1)*local,selected:rank===Math.floor(id/local)}))};
}
export const STAGE_SOURCES = [source('configs/model_config.py',756),source('model_loader/loader.py',311),source('model_loader/weight_utils.py',1329),source('models/kimi_k3.py',4821),source('model_loader/loader.py',1134)];

// Reference topology: two eight-GPU nodes, TP16, one rank per GPU.
// This models three BF16 tensors only, not the complete mixed-format checkpoint.
export function deriveFleet(phase=0,blocked=false){
 const tp=16;
 return Array.from({length:tp},(_,rank)=>({rank,node:Math.floor(rank/8),gpu:rank%8,allocated:phase>=1,written:phase>=3&&!blocked,
  tensors:Object.entries(TENSORS).map(([id,t])=>({id,...t,start:rank*t.rows/tp,end:(rank+1)*t.rows/tp,localRows:t.rows/tp,bytes:t.rows/tp*t.cols*2}))
 }));
}
export const PACKAGE_BYTES=1560860324864;
export const BF16_ESTIMATE_BYTES=2.8e12*2;
export function capacityEstimate(cards,gb=141){return {cards,gb,capacity:cards*gb*1e9,releasePerGpu:PACKAGE_BYTES/cards,bf16PerGpu:BF16_ESTIMATE_BYTES/cards,releaseFits:PACKAGE_BYTES<=cards*gb*1e9,bf16Fits:BF16_ESTIMATE_BYTES<=cards*gb*1e9};}

export function decode4BitCode(format,code,scale=.5){
 const index=Math.max(0,Math.min(15,Math.trunc(code)||0));
 const e2m1=[0,.5,1,1.5,2,3,4,6,-0,-.5,-1,-1.5,-2,-3,-4,-6];
 const value=format==='mxfp4'?e2m1[index]:index<8?index:index-16;
 return {code:index,value,scale,restored:value*scale};
}
