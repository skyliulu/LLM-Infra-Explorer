import {source} from './model.js';

export const LING_REV='fcc60a52b34c69c6271d0ac8a8cb0815020b6a43';
export const LING_CONFIG_URL=`https://huggingface.co/inclusionAI/Ling-3.0-flash/blob/${LING_REV}/config.json`;
export const POOL_DEFAULTS=Object.freeze({tp:4,pageSize:4,tokenCapacity:8});
export const POOL_REQUESTS=4, POOL_STATE_SLOTS=4, POOL_CONTEXT=8;
export const POOL_PROMPT=Object.freeze([11,12,13]);
export const POOL_SAMPLES=Object.freeze([201,202,203]);
export const LING_LAYERS=Object.freeze(Array.from({length:42},(_,id)=>Object.freeze({id,kind:(id+1)%6===0?'mla':'kda',poolIndex:(id+1)%6===0?Math.floor(id/6):id-Math.floor(id/6)})));
export const POOL_IDS=Object.freeze(['request','stateMap','temporal','conv','mla','kvAllocator','stateAllocator','sampling']);
export function validPoolConfig(c){return !!c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).length===3&&[2,4,8].includes(c.tp)&&[1,4].includes(c.pageSize)&&[4,8].includes(c.tokenCapacity);}
export function normalizePoolConfig(c={}){return {tp:[2,4,8].includes(c.tp)?c.tp:4,pageSize:[1,4].includes(c.pageSize)?c.pageSize:4,tokenCapacity:[4,8].includes(c.tokenCapacity)?c.tokenCapacity:8};}

const boot=['budget','request','state','mla','allocator','prepared'].map(kind=>({kind,phase:'init'}));
const forward=(pass,phase)=>LING_LAYERS.map(layer=>({kind:'forward',phase,pass,layer:layer.id}));
export const POOL_EVENTS=Object.freeze([
 ...boot,{kind:'admit',phase:'admit'},{kind:'reserve',phase:'prefill',pass:0},...forward(0,'prefill'),{kind:'sample',phase:'sample',pass:0},
 {kind:'reserve',phase:'decode1',pass:1},...forward(1,'decode1'),{kind:'sample',phase:'sample',pass:1},
 {kind:'reserve',phase:'decode2',pass:2},...forward(2,'decode2'),{kind:'sample',phase:'sample',pass:2},
].map((e,index)=>Object.freeze({...e,index})));
export const POOL_LAST=POOL_EVENTS.length-1;
export const POOL_LANDMARKS=Object.freeze([
 {key:'initialize',step:0},{key:'prepared',step:5},{key:'prefill',step:7},
 {key:'firstOutput',step:50},{key:'decode1',step:51},{key:'decode2',step:95},{key:'thirdOutput',step:138},
]);
const tensorBytes=(shape,itemSize)=>shape.reduce((a,b)=>a*b,1)*itemSize;
export const shapeLatex=shape=>String.raw`\left[${shape.join(',\\,')}\right]`;
export const historyLatex=count=>String.raw`S^{(${count})}`;

export function poolSource(event,layer){
 if(event.kind==='forward')return layer.kind==='kda'?source('layers/attention/linear/kda_backend.py',event.pass===0?1089:803):source('mem_cache/memory_pool.py',5268);
 if(event.kind==='reserve')return source('mem_cache/allocation.py',event.pass===0?364:681);
 if(event.kind==='admit')return source('mem_cache/allocation.py',316);
 if(event.kind==='sample')return source('sampling/sampling_params_pool.py',104);
 return source('mem_cache/kv_cache_configurator.py',event.kind==='budget'?3380:594);
}

/** A post-operation snapshot. Real layer/head dimensions; deliberately tiny slot capacities.
 * No kernel values or hardware timing are synthesized. Recurrent versions are processed lengths.
 */
export function derivePoolState(rawStep=0,rawConfig=POOL_DEFAULTS){
 const config=normalizePoolConfig(rawConfig),{tp,pageSize:P,tokenCapacity:N}=config;
 const events=POOL_EVENTS,requested=Math.max(0,Math.min(POOL_LAST,Math.trunc(Number(rawStep)||0)));
 const blockingStep=N<5?events.findIndex(e=>e.kind==='reserve'&&e.pass===2):-1;
 const step=blockingStep>=0?Math.min(requested,blockingStep):requested;
 const event=events[step],blocked=step===blockingStep;
 const heads=32/tp,convChannels=3*heads*128,rowWidth=POOL_CONTEXT+P;
 let admitted=false,allocatedTokens=0,mappedLength=0,processedLength=0,outputs=[];
 const layerLengths=Array(42).fill(0);
 const enteredOutputs=new Set();
 const poolReady={request:false,stateMap:false,temporal:false,conv:false,mla:false,kvAllocator:false,stateAllocator:false,sampling:false};
 for(const e of events.slice(0,step+1)){
  if(e.kind==='request')poolReady.request=true;
  if(e.kind==='state')for(const id of ['stateMap','temporal','conv','stateAllocator'])poolReady[id]=true;
  if(e.kind==='mla')poolReady.mla=true;
  if(e.kind==='allocator')for(const id of ['kvAllocator','sampling'])poolReady[id]=true;
  if(e.kind==='admit')admitted=true;
  if(e.kind==='reserve'&&!(blocked&&e.index===step)){
   mappedLength=POOL_PROMPT.length+e.pass;
   allocatedTokens=Math.ceil(mappedLength/P)*P;
  }
  if(e.kind==='forward'){
   if(e.pass>0)enteredOutputs.add(POOL_SAMPLES[e.pass-1]);
   layerLengths[e.layer]=POOL_PROMPT.length+e.pass;
   if(e.layer===41)processedLength=POOL_PROMPT.length+e.pass;
  }
  if(e.kind==='sample')outputs.push(POOL_SAMPLES[e.pass]);
 }
 const inputPass=event.pass??0;
 const inputTokens=event.kind==='forward'||event.kind==='reserve'?inputPass===0?[...POOL_PROMPT]:[POOL_SAMPLES[inputPass-1]]:[];
 const currentLayer=event.kind==='forward'?LING_LAYERS[event.layer]:null;
 const allocatedPages=allocatedTokens/P,capacityPages=N/P;
 const reservePrevious=event.kind==='reserve'?Math.ceil((inputPass===0?0:POOL_PROMPT.length+inputPass-1)/P)*P:allocatedTokens;
 const newPages=event.kind==='reserve'&&!blocked?(allocatedTokens-reservePrevious)/P:0;
 const requestRow=admitted?POOL_REQUESTS:null,stateSlot=admitted?1:null;
 const currentWriteLocations=event.kind==='forward'&&currentLayer.kind==='mla'
  ?(event.pass===0?POOL_PROMPT.map((_,i)=>P+i):[P+POOL_PROMPT.length+event.pass-1]):[];
 const tokenAt=i=>i<3?POOL_PROMPT[i]:POOL_SAMPLES[i-3];
 const mapping=Array.from({length:rowWidth},(_,position)=>({position,loc:position<mappedLength?P+position:0,valid:position<mappedLength,token:position<mappedLength?tokenAt(position):null}));
 const mlaLayers=LING_LAYERS.filter(l=>l.kind==='mla').map(l=>({...l,processed:layerLengths[l.id],
  cells:Array.from({length:N+P},(_,loc)=>{
   const position=loc-P,valid=position>=0&&position<layerLengths[l.id],reserved=position>=0&&position<allocatedTokens;
   return {loc,position,token:valid?tokenAt(position):null,status:loc<P?'padding':valid?'valid':reserved?'reserved':'free',write:currentLayer?.id===l.id&&currentWriteLocations.includes(loc),read:event.kind==='forward'&&event.pass>0&&currentLayer?.id===l.id&&valid&&position<POOL_PROMPT.length+event.pass-1};
  })}));
 const kdaLayers=LING_LAYERS.filter(l=>l.kind==='kda').map(l=>({...l,processed:layerLengths[l.id],write:currentLayer?.id===l.id,
  convSources:Array.from({length:3},(_,i)=>{const pos=layerLengths[l.id]-3+i;return pos>=0?tokenAt(pos):null;})}));
 const descriptors=[
  {id:'request',shape:[POOL_REQUESTS+1,rowWidth],dtype:'INT32',bytes:4,source:source('mem_cache/memory_pool.py',489)},
  {id:'stateMap',shape:[POOL_REQUESTS+1],dtype:'INT32',bytes:4,source:source('mem_cache/memory_pool.py',1754)},
  {id:'temporal',shape:[35,POOL_STATE_SLOTS+1,heads,128,128],dtype:'FP32',bytes:4,source:source('mem_cache/memory_pool.py',871)},
  {id:'conv',shape:[35,POOL_STATE_SLOTS+1,3,convChannels],dtype:'BF16',bytes:2,source:source('mem_cache/memory_pool.py',849)},
  {id:'mla',shape:[N+P,1,576],copies:7,dtype:'BF16',bytes:2,source:source('mem_cache/memory_pool.py',5186)},
  {id:'kvAllocator',shape:[N/P],dtype:'INT64',bytes:8,source:source(`mem_cache/allocator/${P===1?'token':'paged'}.py`,P===1?42:436)},
  {id:'stateAllocator',shape:[POOL_STATE_SLOTS],dtype:'INT64',bytes:8,source:source('mem_cache/allocator/mamba.py',94)},
  {id:'sampling',shape:[9,POOL_REQUESTS+1],dtype:'INT32',bytes:4,source:source('sampling/sampling_params_pool.py',124)},
 ].map(p=>({...p,allocated:poolReady[p.id],capacityBytes:tensorBytes(p.shape,p.bytes)*(p.copies||1)}));
 const activePool=event.kind==='forward'?(currentLayer.kind==='mla'?'mla':'temporal'):event.kind==='reserve'?'kvAllocator':event.kind==='admit'?'request':event.kind==='state'?'temporal':event.kind==='allocator'?'kvAllocator':event.kind==='sample'?'sampling':event.kind==='mla'?'mla':event.kind==='request'?'request':null;
 const ranks=Array.from({length:tp},(_,rank)=>({rank,gpu:rank,node:0,headStart:rank*heads,headEnd:(rank+1)*heads,heads,pools:descriptors,activePool}));
 const accessedPools=event.kind==='forward'?(currentLayer.kind==='kda'?['temporal','conv']:['mla']):event.kind==='reserve'?['request','kvAllocator']:event.kind==='admit'?['request','stateMap','sampling']:activePool?[activePool]:[];
 return {step,requested,config,event,phase:step===0?'idle':blocked?'blocked':step===POOL_LAST?'done':'running',done:step===POOL_LAST,blocked,maxStep:blockingStep>=0?blockingStep:POOL_LAST,
  heads,rowWidth,requestRow,stateSlot,mapping,inputTokens,outputs,outputPending:outputs.length>0&&!enteredOutputs.has(outputs.at(-1)),currentLayer,activePool,accessedPools,ranks,poolReady,mlaLayers,kdaLayers,
  admitted,allocatedTokens,mappedLength,processedLength,allocatedPages,capacityPages,newPages,freePages:capacityPages-allocatedPages,
  freeRequests:POOL_REQUESTS-(admitted?1:0),freeStates:POOL_STATE_SLOTS-(admitted?1:0),
  nextToken:outputs.length?outputs.at(-1):null,storageBytes:descriptors.filter(p=>['temporal','conv','mla'].includes(p.id)&&p.allocated).reduce((a,p)=>a+p.capacityBytes,0),
  source:poolSource(event,currentLayer),
 };
}

// Independent addressing example, not another allocation in the main no-prefix scenario.
export const ADDRESS_LAST=3;
export const ADDRESS_PAGES=Object.freeze([3,1]);
export const ADDRESS_LOCS=Object.freeze([12,13,14,15,4,5]);
export function deriveAddressState(rawStep=0,rawPosition=4){
 const step=Math.max(0,Math.min(3,Math.trunc(Number(rawStep)||0))),position=Math.max(0,Math.min(5,Math.trunc(Number(rawPosition)||0)));
 const pageIndex=Math.floor(position/4),offset=position%4,page=ADDRESS_PAGES[pageIndex],loc=page*4+offset;
 return {step,position,pageIndex,offset,page,loc,requestRow:4,pageSize:4,done:step===3,addressKnown:position<4||step>=1,
  mapping:step>=2?[...ADDRESS_LOCS]:Array(6).fill(null),prefix:step>=0?[12,13,14,15]:[],suffix:step>=1?[4,5]:[],
  slots:Array.from({length:16},(_,id)=>({id,kind:id<4?'padding':id<8?(step>=1?'suffix':'free'):id<12?'other':'prefix',active:step===3&&id===loc,hasKV:id>=12,allocated:id>=12||(step>=1&&id>=4&&id<8)}))};
}
